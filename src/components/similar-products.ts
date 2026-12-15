import { loadCards, unveilImages, type CardMap } from '../core/catalog';
import { whenIdle } from '../core/idle';
import { devLog } from '../core/log';
import { decorateProductCard, readDetailProductId } from './favorite-button';

// „Hodí se k tomuto produktu“: karty produktů ze stejné kategorie pod popisem detailu. Shoptet Free nemá
// související produkty, proto se karty berou z HTML výpisu kategorie (poslední odkaz drobečkové navigace)
// a chybějící se doplní z /sortiment/. Pořadí: nejdřív ruční odkazy „Hodí se k:“ z popisu produktu (editor je
// vloží do textu, rozhodnutí 2026-12-10), pak kategorie, pak zbytek katalogu. Karty mají strukturu výpisu (`.products-block > .product`), takže
// platí styly karet, srdíčko Oblíbené i nativní formulář Do košíku. Sekce se vloží hned jako kostra
// s rezervovanou výškou (bez CLS), karty se stáhnou až poblíž okna nebo ve volné chvíli. Chyba sítě sekci odstraní.
// Styly: src/styles/components/_similar-products.scss.

const BLOCK = 'me-similar';
export const SIMILAR_MAX = 4;
const LOAD_MARGIN = '400px 0px';

/** Adresa kategorie z drobečkové navigace: poslední odkaz, který není úvodní strana ani aktuální stránka. */
export function readCategoryUrl(root: ParentNode = document, currentPath: string = window.location.pathname): string | null {
	const links = Array.from(root.querySelectorAll<HTMLAnchorElement>('.breadcrumbs a[href]'));
	for (const link of links.reverse()) {
		const url = new URL(link.href, window.location.origin);
		if (url.origin === window.location.origin && url.pathname !== '/' && url.pathname !== currentPath) return url.pathname;
	}
	return null;
}

function cardPath(card: HTMLElement): string | null {
	const href = card.querySelector<HTMLAnchorElement>('a.name, a.image')?.getAttribute('href');
	return href ? new URL(href, window.location.origin).pathname : null;
}

/** Adresa jako cesta s koncovým lomítkem (porovnání odkazů z popisu s adresami karet). */
function normalizePath(path: string): string {
	return path.endsWith('/') ? path : `${path}/`;
}

/**
 * Ruční odkazy „Hodí se k:“ z popisu produktu: odstavec, jehož tučný úvod začíná „Hodí se k“, a jeho odkazy
 * na stejný web (v pořadí v textu, bez duplicit). Odkazy mimo web a bez cesty se ignorují.
 */
export function readManualPaths(root: ParentNode = document): string[] {
	const paths: string[] = [];
	for (const paragraph of root.querySelectorAll<HTMLElement>('.p-detail-tabs-wrapper .basic-description p, #description p')) {
		const intro = paragraph.querySelector('strong')?.textContent ?? '';
		if (!/^\s*hodí se k/i.test(intro)) continue;
		for (const link of paragraph.querySelectorAll<HTMLAnchorElement>('a[href]')) {
			const url = new URL(link.getAttribute('href') ?? '', window.location.origin);
			const path = normalizePath(url.pathname);
			if (url.origin !== window.location.origin || path === '/' || paths.includes(path)) continue;
			paths.push(path);
		}
	}
	return paths;
}

/**
 * Karty do `max`: ruční odkazy z popisu (`manualPaths`, v pořadí v textu), pak karty z kategorie, pak zbytek
 * katalogu (v pořadí výpisu). Aktuální produkt se nikdy nenabízí.
 */
export function selectSimilar(
	currentId: string,
	categoryCards: CardMap | null,
	allCards: CardMap | null,
	currentPath: string = window.location.pathname,
	manualPaths: readonly string[] = [],
	max: number = SIMILAR_MAX,
): HTMLElement[] {
	const picked = new Map<string, HTMLElement>();
	const consider = (id: string, card: HTMLElement): void => {
		if (picked.size >= max || id === currentId || cardPath(card) === currentPath || picked.has(id)) return;
		picked.set(id, card);
	};
	const pool = new Map<string, HTMLElement>([...(allCards ?? []), ...(categoryCards ?? [])]);
	for (const path of manualPaths) {
		for (const [id, card] of pool) {
			const cardUrl = cardPath(card);
			if (cardUrl && normalizePath(cardUrl) === normalizePath(path)) consider(id, card);
		}
	}
	for (const source of [categoryCards, allCards]) {
		for (const [id, card] of source ?? []) consider(id, card);
	}
	return Array.from(picked.values());
}

function buildSkeleton(): HTMLElement {
	const grid = document.createElement('div');
	grid.className = `${BLOCK}__skeleton`;
	grid.setAttribute('aria-hidden', 'true');
	for (let i = 0; i < SIMILAR_MAX; i += 1) {
		const card = document.createElement('div');
		card.className = `${BLOCK}__skeleton-card`;
		grid.append(card);
	}
	return grid;
}

function buildSection(): HTMLElement {
	const root = document.createElement('section');
	root.className = BLOCK;
	root.dataset.meSimilarState = 'loading';
	root.setAttribute('aria-labelledby', `${BLOCK}-title`);
	root.setAttribute('aria-busy', 'true');
	const title = document.createElement('h2');
	title.className = `${BLOCK}__title`;
	title.id = `${BLOCK}-title`;
	title.textContent = 'Hodí se k tomuto produktu';
	const list = document.createElement('div');
	list.className = `${BLOCK}__list`;
	list.append(buildSkeleton());
	root.append(title, list);
	return root;
}

/** Vykreslí karty do mřížky výpisu (klony karet z výpisu, obrázky odkryté, srdíčko doplněno). */
export function renderSimilar(section: HTMLElement, cards: readonly HTMLElement[]): void {
	const grid = document.createElement('div');
	grid.className = 'products products-page products-block';
	grid.dataset.testid = 'productCards';
	for (const card of cards) {
		const node = card.cloneNode(true) as HTMLElement;
		unveilImages(node);
		decorateProductCard(node.querySelector<HTMLElement>('.p[data-micro-product-id]') ?? node);
		grid.append(node);
	}
	section.querySelector(`.${BLOCK}__list`)?.replaceChildren(grid);
	section.dataset.meSimilarState = 'ready';
	section.setAttribute('aria-busy', 'false');
	// Shoptet tak zpracuje nové karty (obrázky, další skripty)
	document.dispatchEvent(new CustomEvent('ShoptetDOMPageMoreProductsLoaded'));
}

async function load(section: HTMLElement, currentId: string, fetcher: typeof fetch): Promise<void> {
	const categoryUrl = readCategoryUrl();
	try {
		const [category, all] = await Promise.all([categoryUrl ? loadCards(fetcher, categoryUrl).catch(() => null) : Promise.resolve(null), loadCards(fetcher).catch(() => null)]);
		const cards = selectSimilar(currentId, category, all, window.location.pathname, readManualPaths());
		if (cards.length === 0) throw new Error('Žádné karty k zobrazení');
		renderSimilar(section, cards);
	} catch (error) {
		devLog('related products failed', error);
		section.remove();
	}
}

/** Vloží sekci pod záložky detailu a načte karty, jakmile se blíží k oknu. Idempotentní. */
export function initSimilarProducts(root: ParentNode = document, fetcher: typeof fetch = fetch): HTMLElement | null {
	const existing = root.querySelector<HTMLElement>(`.${BLOCK}`);
	if (existing) return existing;
	const currentId = readDetailProductId(root);
	const anchor = root.querySelector<HTMLElement>('.p-detail-tabs-wrapper') ?? root.querySelector<HTMLElement>('.p-detail');
	if (!currentId || !anchor) return null;
	const section = buildSection();
	if (anchor.classList.contains('p-detail')) anchor.append(section);
	else anchor.after(section);

	let started = false;
	const start = (): void => {
		if (started) return;
		started = true;
		void load(section, currentId, fetcher);
	};
	whenIdle(() => {
		if (!section.isConnected) return;
		if (typeof IntersectionObserver === 'undefined') return start();
		const observer = new IntersectionObserver(
			(entries) => {
				if (!entries.some((entry) => entry.isIntersecting)) return;
				observer.disconnect();
				start();
			},
			{ rootMargin: LOAD_MARGIN },
		);
		observer.observe(section);
	});
	return section;
}
