import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Plugin } from 'vite';

export interface ShoptetProxyOptions {
	shopUrl: string;
}

// Paths served by Vite itself, everything else goes to the shop
const VITE_PREFIXES = ['/@vite', '/@id', '/@fs', '/@react-refresh', '/src/', '/node_modules/', '/tools/', '/__vite'];

const DEV_SNIPPET = '<script type="module" src="/@vite/client"></script><script type="module" src="/src/dev.ts"></script>';
// Vite vkládá SCSS přes JS (~600 ms po prvním vykreslení), do té doby by stránka bez našich stylů probliknula.
// Zákryt skryje html, src/dev.ts ho po načtení stylů odstraní, pojistka ho sundá nejpozději po 3 s.
const DEV_CLOAK = '<style id="me-dev-cloak">html{visibility:hidden}</style><script>setTimeout(function(){var e=document.getElementById("me-dev-cloak");if(e)e.remove()},3000)</script>';
// NOTE: Shoptet strips HTML comments from the slot, so the production loader is matched by its jsDelivr URL
const LOADER_RE = /<link[^>]+cdn\.jsdelivr\.net\/gh\/[^>]+\/dist\/my-eshop\.css[^>]*>|<script[^>]+cdn\.jsdelivr\.net\/gh\/[^>]+\/dist\/my-eshop\.js[^>]*><\/script>/g;
const SKIP_REQUEST_HEADERS = new Set(['host', 'origin', 'referer', 'accept-encoding', 'content-length', 'connection']);
const SKIP_RESPONSE_HEADERS = new Set(['content-encoding', 'content-length', 'transfer-encoding', 'connection', 'set-cookie', 'location', 'strict-transport-security']);

function isViteRequest(url: string): boolean {
	return VITE_PREFIXES.some((p) => url.startsWith(p));
}

async function readBody(req: IncomingMessage): Promise<Buffer | undefined> {
	if (req.method === 'GET' || req.method === 'HEAD') return undefined;
	const chunks: Buffer[] = [];
	for await (const chunk of req) chunks.push(chunk as Buffer);
	return Buffer.concat(chunks);
}

function rewriteLocation(location: string, shop: URL, localOrigin: string): string {
	return location.split(shop.origin).join(localOrigin);
}

function rewriteCookie(cookie: string): string {
	// Drop Domain so the cookie binds to localhost, keep Secure (dev runs on https)
	return cookie.replace(/;\s*domain=[^;]*/gi, '');
}

export function shoptetProxy({ shopUrl }: ShoptetProxyOptions): Plugin {
	const shop = new URL(shopUrl);

	return {
		name: 'my-eshop:shoptet-proxy',
		apply: 'serve',
		configureServer(server) {
			server.middlewares.use(async (req: IncomingMessage, res: ServerResponse, next) => {
				const url = req.url ?? '/';
				if (isViteRequest(url)) return next();

				const localOrigin = `https://${req.headers.host ?? 'localhost:5173'}`;

				try {
					const headers = new Headers();
					for (const [key, value] of Object.entries(req.headers)) {
						if (key.startsWith(':') || SKIP_REQUEST_HEADERS.has(key) || value === undefined) continue;
						headers.set(key, Array.isArray(value) ? value.join(', ') : value);
					}
					headers.set('host', shop.host);
					headers.set('accept-encoding', 'identity');
					if (req.headers.origin) headers.set('origin', rewriteLocation(String(req.headers.origin), new URL(localOrigin), shop.origin));
					if (req.headers.referer) headers.set('referer', String(req.headers.referer).split(localOrigin).join(shop.origin));

					const body = await readBody(req);
					const upstream = await fetch(new URL(url, shop.origin), {
						method: req.method,
						headers,
						body: body && body.length > 0 ? new Uint8Array(body) : undefined,
						redirect: 'manual',
					});

					res.statusCode = upstream.status;
					upstream.headers.forEach((value, key) => {
						if (!SKIP_RESPONSE_HEADERS.has(key.toLowerCase())) res.setHeader(key, value);
					});

					const location = upstream.headers.get('location');
					if (location) res.setHeader('location', rewriteLocation(location, shop, localOrigin));

					const cookies = upstream.headers.getSetCookie();
					if (cookies.length > 0) res.setHeader('set-cookie', cookies.map(rewriteCookie));

					const contentType = upstream.headers.get('content-type') ?? '';
					if (contentType.includes('text/html')) {
						let html = await upstream.text();
						html = html.split(shop.origin).join(localOrigin);
						// JSON-escaped form used in inline scripts
						html = html.split(shop.origin.replace(/\//g, '\\/')).join(localOrigin.replace(/\//g, '\\/'));
						html = html.replace(LOADER_RE, '');
						// Ajax odpovědi Shoptetu (JSON našeptávače, fragmenty) jsou taky text/html: snippet jen do celých stránek,
						// jinak by rozbil JSON.parse v handleru Shoptetu
						// Modaly colorbox se načítají XHR jako celé dokumenty; snippet v nich skryje stránku pod modalem
						const isAjax = req.headers['x-requested-with'] === 'XMLHttpRequest';
						const isPage = !isAjax && (html.includes('</body>') || /<html[\s>]/i.test(html));
						if (isPage && html.includes('</head>')) html = html.replace('</head>', `${DEV_CLOAK}</head>`);
						if (html.includes('</body>') && !isAjax) html = html.replace('</body>', `${DEV_SNIPPET}</body>`);
						else if (isPage) html += DEV_SNIPPET;
						res.end(html);
						return;
					}

					res.end(Buffer.from(await upstream.arrayBuffer()));
				} catch (error) {
					res.statusCode = 502;
					res.end(`Proxy error: ${(error as Error).message}`);
				}
			});
		},
	};
}
