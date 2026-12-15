#!/usr/bin/env node
// Záloha veřejného obsahu živého Shoptet e-shopu (produkty, kategorie, stránky, články, bannery, obrázky).
// Použití: node scripts/backup.mjs [--out <složka>] [--shop <url>]
// Výchozí výstup: ~/Desktop/BioForge/backup/<dnešní datum>/site. Do repa se nic nezapisuje.
// Šetrně: sekvenčně, 300 ms mezi požadavky, obecný User-Agent. Závislosti: Node 20+ a jsdom (devDependency).
import { mkdir, writeFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import { homedir } from 'node:os';
import path from 'node:path';
import { JSDOM } from 'jsdom';

const args = process.argv.slice(2);
const arg = (name, def) => {
	const i = args.indexOf(`--${name}`);
	return i >= 0 && args[i + 1] ? args[i + 1] : def;
};
const SHOP = arg('shop', 'https://832694.myshoptet.com').replace(/\/$/, '');
const today = new Date().toISOString().slice(0, 10);
const OUT = path.resolve(arg('out', path.join(homedir(), 'Desktop', 'BioForge', 'backup', today, 'site')));
const UA = 'Mozilla/5.0 (compatible; shop-backup/1.0)';
const DELAY = 300;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const failures = [];
let last = 0;

async function http(url) {
	const wait = last + DELAY - Date.now();
	if (wait > 0) await sleep(wait);
	try {
		const res = await fetch(url, { headers: { 'User-Agent': UA }, redirect: 'follow' });
		last = Date.now();
		if (!res.ok) {
			failures.push(`${url}: HTTP ${res.status}`);
			return null;
		}
		return Buffer.from(await res.arrayBuffer());
	} catch (e) {
		last = Date.now();
		failures.push(`${url}: ${e.message}`);
		return null;
	}
}

const abs = (u, base = SHOP + '/') => {
	if (!u) return '';
	try {
		return new URL(u, base).href;
	} catch {
		return '';
	}
};
const clean = (s) =>
	(s ?? '')
		.replace(/\u00a0/g, ' ')
		.replace(/\s+/g, ' ')
		.trim();
const isPlaceholder = (u) => !u || u.startsWith('data:') || /missing_images|templates\/frontend_templates|\/img\/common\//.test(u);

async function page(url) {
	const buf = await http(url);
	if (!buf) return null;
	const html = buf.toString('utf8');
	const dom = new JSDOM(html, { url });
	return { html, doc: dom.window.document };
}

const meta = (doc, sel) => doc.querySelector(sel)?.getAttribute('content') ?? '';
const seo = (doc) => ({
	title: clean(doc.querySelector('title')?.textContent),
	description: meta(doc, 'meta[name="description"]'),
	ogTitle: meta(doc, 'meta[property="og:title"]'),
	ogDescription: meta(doc, 'meta[property="og:description"]'),
	ogImage: meta(doc, 'meta[property="og:image"]'),
	ogType: meta(doc, 'meta[property="og:type"]'),
	canonical: doc.querySelector('link[rel="canonical"]')?.getAttribute('href') ?? '',
});
const imgSrc = (img) => abs(img.getAttribute('data-src') || img.getAttribute('src'));
const inner = (el) => (el ? el.innerHTML.trim() : '');
const pathOf = (u) => new URL(u).pathname;

function bodyType(doc) {
	const c = doc.body.className;
	if (/\bin-404\b/.test(c)) return '404';
	if (/\btype-detail\b|\btype-product\b/.test(c)) return 'product';
	if (/\btype-category\b/.test(c)) return 'category';
	if (/\btype-posts-listing\b/.test(c)) return 'posts-listing';
	if (/\btype-post\b/.test(c)) return 'post';
	if (/\btype-index\b/.test(c)) return 'index';
	if (/\btype-page\b/.test(c)) return 'page';
	return 'other';
}

function dataLayerShoptet(html) {
	const m = html.match(/dataLayer\.push\(\{'shoptet'\s*:\s*(\{[\s\S]*?\n\})\s*\}\);/);
	if (!m) return null;
	try {
		return JSON.parse(m[1]);
	} catch {
		return null;
	}
}

// ---------- sitemap ----------
async function readSitemap(url, seen = new Set()) {
	if (seen.has(url)) return [];
	seen.add(url);
	const buf = await http(url);
	if (!buf) return [];
	let xml;
	try {
		xml = (url.endsWith('.gz') ? gunzipSync(buf) : buf).toString('utf8');
	} catch {
		xml = buf.toString('utf8');
	}
	const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim());
	if (/<sitemapindex/.test(xml)) {
		const all = [];
		for (const l of locs) all.push(...(await readSitemap(l, seen)));
		return all;
	}
	return locs;
}

// ---------- navigace ----------
function parseNav(doc) {
	const nav = doc.querySelector('#navigation');
	const walk = (ul, level, parent) => {
		const items = [];
		let order = 0;
		for (const li of ul.children) {
			if (li.tagName !== 'LI') continue;
			const a = li.querySelector(':scope > a');
			if (!a) continue;
			const idm = li.className.match(/menu-item-(external-\d+|\d+)/);
			const href = abs(a.getAttribute('href'));
			const node = {
				id: idm ? idm[1] : null,
				name: clean(a.querySelector('b')?.textContent || a.textContent),
				url: href,
				external: !href.startsWith(SHOP) || /external/.test(li.className),
				level,
				parent,
				order: order++,
				children: [],
			};
			const sub = li.querySelector(':scope > ul');
			if (sub) node.children = walk(sub, level + 1, node.url);
			items.push(node);
		}
		return items;
	};
	const root = nav?.querySelector('ul.menu-level-1');
	return root ? walk(root, 1, null) : [];
}
const flatten = (tree) => tree.flatMap((n) => [n, ...flatten(n.children)]);

// ---------- stahování obrázků ----------
const manifest = new Map(); // url -> { local, bytes, type }
const usedNames = new Map();
async function download(url, type) {
	if (!url || isPlaceholder(url)) return null;
	if (manifest.has(url)) return manifest.get(url).local;
	const u = new URL(url);
	let base = decodeURIComponent(path.basename(u.pathname)) || 'image';
	base = base.replace(/[^\w.-]+/g, '_');
	const key = `${type}/${base}`;
	let name = base;
	if (usedNames.has(key) && usedNames.get(key) !== url) {
		const n = [...usedNames.keys()].filter((k) => k.startsWith(`${type}/`) && k.endsWith(base)).length;
		name = `${n}_${base}`;
	}
	usedNames.set(`${type}/${name}`, url);
	const buf = await http(url);
	if (!buf) return null;
	const rel = path.posix.join('images', type, name);
	await mkdir(path.dirname(path.join(OUT, rel)), { recursive: true });
	await writeFile(path.join(OUT, rel), buf);
	manifest.set(url, { local: rel, bytes: buf.length, type });
	return rel;
}

// ---------- parsery ----------
function parseProduct(url, p) {
	const { doc, html } = p;
	const dl = dataLayerShoptet(html);
	const prod = dl?.product ?? {};
	const q = (s) => doc.querySelector(s);
	const name = clean(q('.p-detail-inner-header h1')?.textContent) || prod.name || '';
	const params = {};
	let manufacturer = '';
	let ean = '';
	const extraCategories = [];
	for (const tr of doc.querySelectorAll('.extended-description .detail-parameters tr')) {
		const label = clean(tr.querySelector('th')?.textContent).replace(/:$/, '');
		const td = tr.querySelector('td');
		const val = clean(td?.textContent);
		if (/^Kategori/i.test(label)) {
			for (const a of td.querySelectorAll('a')) extraCategories.push({ name: clean(a.textContent), url: abs(a.getAttribute('href')) });
		} else if (/^Výrobce$/i.test(label)) manufacturer = val;
		else if (/^EAN$/i.test(label)) ean = val;
		else if (label) params[label] = val;
	}
	if (!manufacturer) manufacturer = clean(q('[itemprop="brand"] [itemprop="name"], [data-micro="brand"]')?.textContent) || meta(doc, '[itemprop="brand"]');
	if (!ean) ean = meta(doc, '[itemprop="gtin13"], [itemprop="gtin"]');

	const crumbs = (meta(doc, 'meta[itemprop="category"]') || '')
		.split(' > ')
		.map((s) => s.trim())
		.filter((s) => s && s !== 'Úvodní stránka' && s !== name);
	const defaultCategory = (prod.defaultCategory || '')
		.split('|')
		.map((s) => s.trim())
		.filter(Boolean);

	const flags = [...doc.querySelectorAll('.p-detail-info .flags .flag')].map((f) => ({
		text: clean(f.textContent),
		class: [...f.classList].find((c) => c.startsWith('flag-') && c !== 'flag') ?? '',
	}));
	const discountFlag = clean(doc.querySelector('.flags-extra .flag-discount')?.textContent.replace(/(\d)\s*[A-Za-zČč].*$/, '$1'));

	// varianty
	const codeSpans = [...doc.querySelectorAll('.p-code .choose-variant')]
		.filter((s) => !s.classList.contains('default-variant'))
		.map((s) => ({ idx: Number((s.className.match(/no-display\s+(\d+)/) || [])[1]), code: clean(s.textContent) }));
	const stdSpans = [...doc.querySelectorAll('.price-standard .choose-variant')]
		.filter((s) => !s.classList.contains('default-variant'))
		.map((s) => ({ idx: Number((s.className.match(/no-display\s+(\d+)/) || [])[1]), value: clean(s.textContent) }));
	const variants = [];
	const options = [...doc.querySelectorAll('select[data-testid="selectVariant"] option')].filter((o) => o.value);
	for (const o of options) {
		const idx = Number(o.getAttribute('data-index'));
		const raw = clean(o.textContent);
		const m = raw.match(/^(.*?)\s*-\s*([^()]*?)\s*\(([\d\s.,]+)\s*([^)]*)\)$/);
		const label = m ? m[1] : raw;
		const parameters = {};
		for (const part of label.split(/,\s*(?=[^,:]+:)/)) {
			const [k, ...v] = part.split(':');
			if (v.length) parameters[clean(k)] = clean(v.join(':'));
		}
		variants.push({
			id: o.value,
			code: codeSpans.find((c) => c.idx === idx)?.code ?? '',
			label,
			parameters,
			price: Number(o.getAttribute('data-customerprice')),
			standardPrice: stdSpans.find((c) => c.idx === idx)?.value || null,
			availability: m ? clean(m[2]) : '',
			hasPromotion: !!o.getAttribute('data-haspromotion'),
		});
	}
	const singleCode = clean(q('.p-code .p-code-label + span, .p-code span:not(.p-code-label)')?.textContent) || meta(doc, 'meta[itemprop="sku"]');
	const price = variants.length ? null : Number(meta(doc, 'meta[itemprop="price"]')) || prod.priceWithVatMin || null;

	// obrázky: jen originály, placeholdery se zahodí
	const images = new Set();
	for (const a of doc.querySelectorAll('.p-image a[href], .p-thumbnails a[href], .p-thumbnails-wrapper a[href]')) images.add(abs(a.getAttribute('href')));
	const imgs = [...images].filter((i) => !isPlaceholder(i));

	return {
		id: prod.id ?? null,
		guid: prod.guid ?? null,
		name,
		url,
		code: variants.length ? null : singleCode,
		ean,
		manufacturer,
		defaultCategory: defaultCategory.length ? defaultCategory : crumbs,
		breadcrumbs: crumbs,
		extraCategories,
		shortDescription: inner(q('.p-short-description')),
		description: q('.basic-description')
			? inner(q('.basic-description'))
					.replace(/^\s*<h3>[\s\S]*?<\/h3>/, '')
					.trim()
			: '',
		price,
		priceMin: prod.priceWithVatMin ?? null,
		priceMax: prod.priceWithVatMax ?? null,
		standardPrice: variants.length ? null : clean(q('.price-standard')?.textContent) || null,
		discountFlag: discountFlag || null,
		currency: prod.currency || dl?.currency || 'CZK',
		variants,
		variantNote: variants.length ? '' : 'bez variant',
		flags,
		availability: clean(q('.availability-value .availability-label')?.textContent) || meta(doc, 'link[itemprop="availability"]') || '',
		availabilitySchema: doc.querySelector('link[itemprop="availability"]')?.getAttribute('href') ?? '',
		parameters: params,
		images: imgs,
		placeholderImageOnly: imgs.length === 0,
		seo: seo(doc),
	};
}

function parseCategory(url, p, navNode) {
	const { doc } = p;
	const perex = doc.querySelector('.category-perex');
	const og = seo(doc).ogImage;
	const subs = [...doc.querySelectorAll('ul.subcategories li a')].map((a) => ({
		name: clean(a.querySelector('.text')?.textContent || a.textContent),
		url: abs(a.getAttribute('href')),
		image: (() => {
			const i = a.querySelector('img');
			const s = i ? imgSrc(i) : '';
			return isPlaceholder(s) ? '' : s;
		})(),
	}));
	return {
		id: navNode?.id ?? (doc.body.className.match(/\bid-(\d+)/) || [])[1] ?? null,
		name: clean(doc.querySelector('h1.category-title, .category-title')?.textContent) || navNode?.name || '',
		url,
		parent: navNode?.parent ?? null,
		order: navNode?.order ?? null,
		level: navNode?.level ?? null,
		description: inner(perex),
		image: isPlaceholder(og) || /logo/.test(og) ? '' : og,
		subcategories: subs,
		seo: seo(doc),
	};
}

function contentImages(el) {
	if (!el) return [];
	return [...el.querySelectorAll('img')].map(imgSrc).filter((s) => s && !isPlaceholder(s));
}

function parsePage(url, p) {
	const { doc } = p;
	const art = doc.querySelector('article.pageArticleDetail, #content .content-inner');
	const body = doc.querySelector('[itemprop="about"]') ?? art;
	return {
		title: clean(art?.querySelector('h1')?.textContent) || clean(doc.querySelector('h1')?.textContent),
		url,
		date: meta(doc, 'meta[itemprop="datePublished"]') || null,
		modified: meta(doc, 'meta[itemprop="dateModified"]') || null,
		content: inner(body),
		images: contentImages(body),
		seo: seo(doc),
	};
}

function parsePost(url, p) {
	const { doc } = p;
	const text = doc.querySelector('.news-item-detail .text');
	const time = doc.querySelector('.news-item-detail time');
	return {
		title: clean(doc.querySelector('.news-item-detail h1')?.textContent),
		url,
		date: meta(doc, 'meta[itemprop="datePublished"]') || time?.getAttribute('datetime') || null,
		modified: meta(doc, 'meta[itemprop="dateModified"]') || null,
		dateDisplay: clean(time?.textContent),
		content: inner(text),
		images: contentImages(text),
		seo: seo(doc),
	};
}

function parseBanners(doc) {
	const out = [];
	const where = (el) => {
		const box = el.closest('.homepage-box');
		return box ? [...box.classList].filter((c) => c !== 'homepage-box').join(' ') || 'homepage-box' : 'unknown';
	};
	const car = doc.querySelector('#carousel');
	let i = 0;
	for (const item of car?.querySelectorAll('.item') ?? []) {
		const a = item.querySelector('a');
		const img = item.querySelector('img');
		out.push({
			position: 'carousel',
			zone: where(car),
			index: i++,
			image: img ? imgSrc(img) : '',
			alt: img?.getAttribute('alt') ?? '',
			link: a ? abs(a.getAttribute('href')) : '',
			texts: [...item.querySelectorAll('.extended-banner-texts > *')].map((t) => clean(t.textContent)).filter(Boolean),
			width: img?.getAttribute('width') ?? '',
			height: img?.getAttribute('height') ?? '',
		});
	}
	let j = 0;
	for (const w of doc.querySelectorAll('.banner-wrapper')) {
		if (car?.contains(w)) continue;
		const a = w.querySelector('a');
		const img = w.querySelector('img');
		const col = w.parentElement?.className.match(/col-\w+-\d+/)?.[0] ?? '';
		out.push({
			position: where(w),
			column: col,
			index: j++,
			image: img ? imgSrc(img) : '',
			alt: img?.getAttribute('alt') ?? '',
			link: a ? abs(a.getAttribute('href')) : '',
			texts: [...w.querySelectorAll('.extended-banner-texts span')].map((t) => clean(t.textContent)).filter(Boolean),
			width: img?.getAttribute('width') ?? '',
			height: img?.getAttribute('height') ?? '',
		});
	}
	return out;
}

// ---------- CSV ----------
const csvCell = (v) => {
	const s = v == null ? '' : String(v);
	return /[;"\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
const toCsv = (cols, rows, sep = ';') => '﻿' + [cols.join(sep), ...rows.map((r) => cols.map((c) => csvCell(r[c])).join(sep))].join('\r\n') + '\r\n';

function buildImportCsv(products) {
	const rows = [];
	const variantCols = new Set();
	let maxCats = 0;
	let maxImgs = 1;
	for (const p of products) {
		const def = p.defaultCategory.join(' > ');
		const others = [...new Set(p.extraCategories.map((c) => c.name))].filter((n) => n !== p.defaultCategory.at(-1));
		maxCats = Math.max(maxCats, others.length);
		maxImgs = Math.max(maxImgs, p.localImages.length);
		const base = {
			name: p.name,
			shortDescription: p.shortDescription,
			description: p.description,
			currency: p.currency,
			manufacturer: p.manufacturer,
			defaultCategory: def,
			ean: p.ean,
			availability: p.availability,
			visibility: 'visible',
		};
		others.forEach((n, i) => (base[`categoryText${i ? i + 1 : ''}`] = n));
		p.localImages.forEach((img, i) => (base[`image${i ? i + 1 : ''}`] = img));
		if (p.variants.length) {
			const pair = p.url
				.split('/')
				.filter(Boolean)
				.pop()
				.replace(/[^A-Za-z0-9]/g, '')
				.toUpperCase();
			for (const v of p.variants) {
				const row = { ...base, code: v.code, pairCode: pair, price: v.price, availability: v.availability || base.availability };
				if (v.standardPrice) row.standardPrice = v.standardPrice.replace(/[^\d,.]/g, '').replace(',', '.');
				for (const [k, val] of Object.entries(v.parameters)) {
					row[`variant:${k}`] = val;
					variantCols.add(`variant:${k}`);
				}
				rows.push(row);
			}
		} else {
			const row = { ...base, code: p.code, pairCode: '', price: p.price };
			if (p.standardPrice) row.standardPrice = p.standardPrice.replace(/[^\d,.]/g, '').replace(',', '.');
			rows.push(row);
		}
	}
	const cols = [
		'code',
		'pairCode',
		'name',
		'shortDescription',
		'description',
		'price',
		'standardPrice',
		'currency',
		'manufacturer',
		'defaultCategory',
		...Array.from({ length: maxCats }, (_, i) => `categoryText${i ? i + 1 : ''}`),
		...Array.from({ length: maxImgs }, (_, i) => `image${i ? i + 1 : ''}`),
		'ean',
		'availability',
		'visibility',
		...variantCols,
	];
	return toCsv(cols, rows);
}

// ---------- hlavní běh ----------
async function save(name, data) {
	await writeFile(path.join(OUT, name), typeof data === 'string' ? data : JSON.stringify(data, null, 2) + '\n');
}

async function main() {
	await mkdir(OUT, { recursive: true });
	console.log(`Výstup: ${OUT}`);
	const sitemapUrls = [...new Set(await readSitemap(`${SHOP}/sitemap.xml`))];
	console.log(`Sitemap: ${sitemapUrls.length} URL`);

	const home = await page(`${SHOP}/`);
	if (!home) throw new Error('Nelze stáhnout titulní stranu');
	const navTree = parseNav(home.doc);
	const navFlat = flatten(navTree);
	const navByUrl = new Map(navFlat.map((n) => [n.url, n]));

	// URL k procházení: sitemap bez značek (znacka/ jsou pozůstatek demo dat), plus odkazy z menu
	const brandUrls = sitemapUrls.filter((u) => pathOf(u).startsWith('/znacka/'));
	const crawl = [...new Set([...sitemapUrls, ...navFlat.filter((n) => !n.external).map((n) => n.url)])].filter((u) => u.startsWith(SHOP) && !pathOf(u).startsWith('/znacka/') && pathOf(u) !== '/');

	const products = [],
		categories = [],
		pages = [],
		posts = [],
		urlRows = [];
	const brandRow = (u) => urlRows.push({ url: u, path: pathOf(u), type: 'brand', title: '', note: 'stránka značky (demo data Shoptetu), neprocházeno' });
	urlRows.push({ url: `${SHOP}/`, path: '/', type: 'index', title: seo(home.doc).title, note: '' });

	for (const [i, url] of crawl.entries()) {
		process.stdout.write(`\r[${i + 1}/${crawl.length}] ${pathOf(url).slice(0, 60).padEnd(60)}`);
		const p = await page(url);
		if (!p) {
			urlRows.push({ url, path: pathOf(url), type: 'error', title: '', note: 'nepodařilo se stáhnout' });
			continue;
		}
		const type = bodyType(p.doc);
		let title = clean(p.doc.querySelector('h1')?.textContent);
		if (type === 'product') {
			const prod = parseProduct(url, p);
			products.push(prod);
			title = prod.name;
		} else if (type === 'category') {
			const c = parseCategory(url, p, navByUrl.get(url));
			categories.push(c);
			title = c.name;
		} else if (type === 'post') {
			const post = parsePost(url, p);
			posts.push(post);
			title = post.title;
		} else if (type === 'page' || type === 'posts-listing') {
			const pg = parsePage(url, p);
			pg.kind = type;
			pages.push(pg);
			title = pg.title;
		}
		urlRows.push({ url, path: pathOf(url), type, title, note: '' });
	}
	process.stdout.write('\n');
	brandUrls.forEach(brandRow);

	// kategorie ze stromu, které nejsou v sitemapě
	for (const n of navFlat.filter((n) => !n.external && !categories.some((c) => c.url === n.url) && !pages.some((p) => p.url === n.url))) {
		failures.push(`menu položka bez stránky v sitemapě: ${n.url}`);
	}

	// obrázky
	console.log('Stahuji obrázky');
	const logoEl = home.doc.querySelector('.site-name img');
	const logo = logoEl ? imgSrc(logoEl) : '';
	await download(logo, 'logo');
	const banners = parseBanners(home.doc);
	for (const b of banners) b.localImage = (await download(b.image, 'banners')) ?? '';
	for (const p of products) {
		p.localImages = [];
		for (const i of p.images) {
			const l = await download(i, 'products');
			if (l) p.localImages.push(l);
		}
	}
	for (const c of categories) {
		c.localImage = c.image ? ((await download(c.image, 'categories')) ?? '') : '';
		for (const s of c.subcategories) if (s.image) s.localImage = (await download(s.image, 'categories')) ?? '';
	}
	for (const x of [...posts, ...pages]) {
		x.localImages = [];
		const type = posts.includes(x) ? 'posts' : 'pages';
		for (const i of x.images) {
			const l = await download(i, type);
			if (l) x.localImages.push(l);
		}
		const og = x.seo.ogImage;
		if (og && !isPlaceholder(og) && !/logo/.test(og)) x.ogLocalImage = (await download(og, type)) ?? '';
	}

	// obsah titulní strany
	const welcome = home.doc.querySelector('.welcome');
	const homepageHtml = welcome ? inner(welcome) : '';

	// patička a navigace
	const footerEl = home.doc.querySelector('#footer');
	const footerLinks = footerEl
		? [...footerEl.querySelectorAll('a[href]')].map((a) => ({ name: clean(a.textContent), url: abs(a.getAttribute('href')) })).filter((l) => l.name && l.url && !/shoptet\.cz|^.*#$/.test(l.url))
		: [];
	const topLinks = [...home.doc.querySelectorAll('.top-navigation-bar a[href], .top-navigation-menu a[href]')].map((a) => ({
		name: clean(a.textContent),
		url: abs(a.getAttribute('href')),
	}));

	const dedupBy = (arr, k) => [...new Map(arr.map((x) => [x[k], x])).values()];
	await save(
		'products.json',
		products.map(({ localImages, ...r }) => ({ ...r, localImages })),
	);
	// Podkategorie mají v menu název jen v CSS (aria-label), doplní se z detailu kategorie
	const nameByUrl = new Map(categories.map((c) => [c.url, c.name]));
	for (const node of flatten(navTree)) if (!node.name) node.name = nameByUrl.get(node.url) ?? '';
	await save('categories.json', { tree: navTree, categories });
	await save('pages.json', pages);
	await save('posts.json', posts);
	await save('banners.json', banners);
	await save('homepage.html', homepageHtml + '\n');
	await save('navigation.json', { tree: navTree, topLinks: dedupBy(topLinks, 'url') });
	await save('footer.json', {
		note: 'Nativní patička Shoptetu je v HTML prázdná (patičku staví vlastní JS z nativních odkazů a konstant), proto zde jen odkazy nalezené v #footer.',
		links: dedupBy(footerLinks, 'url'),
		logo,
	});
	await writeFile(
		path.join(OUT, 'redirects-urls.csv'),
		toCsv(
			['url', 'path', 'type', 'title', 'note'],
			urlRows.map((r) => ({ ...r })),
		),
	);
	await writeFile(path.join(OUT, 'products-import.csv'), buildImportCsv(products));
	const imgManifest = [...manifest].map(([url, v]) => ({ url, local: v.local, bytes: v.bytes, type: v.type }));
	await save('images.json', imgManifest);
	await save('_meta.json', {
		shop: SHOP,
		createdAt: new Date().toISOString(),
		counts: {
			products: products.length,
			variants: products.reduce((s, p) => s + p.variants.length, 0),
			categories: categories.length,
			pages: pages.length,
			posts: posts.length,
			banners: banners.length,
			images: imgManifest.length,
			urls: urlRows.length,
		},
		failures,
	});
	console.log(JSON.stringify({ products: products.length, categories: categories.length, pages: pages.length, posts: posts.length, banners: banners.length, images: imgManifest.length }));
	if (failures.length) console.log('Selhání:\n' + failures.join('\n'));
}

main().catch((e) => {
	console.error(e);
	process.exit(1);
});
