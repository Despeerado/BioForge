import { decorateProductCard } from '../components/favorite-button';
import { loadCards, LISTING_URL, parseProductCards, unveilImages } from '../core/catalog';
import { getFavorites, initFavoritesSync, subscribeFavorites } from '../core/favorites';
import { devLog } from '../core/log';

// Stránka Oblíbené (/oblibene/, body.in-oblibene, stránka z adminu s úvodním odstavcem). Shoptet Free nemá
// wishlist, proto stránka stáhne výpis /sortiment/ (všechny produkty, bez stránkování), vybere z něj karty
// produktů uložených v oblíbených a vloží je do stejné struktury jako výpis kategorie, takže platí
// stávající styly karet a formulář Do košíku zůstane nativní (obyčejný POST na action formuláře i bez JS Shoptetu).
// Bez JS zůstane jen text z adminu. Styly: src/styles/components/_favorites.scss.

// Sdílená logika výpisu je v src/core/catalog.ts, zde zůstává pro zpětnou kompatibilitu importů.
export { LISTING_URL, loadCards, parseProductCards, unveilImages };
const BLOCK = 'me-favorites';
const MAX_SKELETON = 4;
export const RECOMMENDED_MAX = 4;

type State = 'loading' | 'ready' | 'error';

interface Elements {
	root: HTMLElement;
	list: HTMLElement;
	status: HTMLElement;
}

export function ensureNoindex(doc: Document = document): void {
	if (doc.head.querySelector('meta[name="robots"]')) {
		for (const meta of doc.head.querySelectorAll<HTMLMetaElement>('meta[name="robots"]')) meta.content = 'noindex';
		return;
	}
	const meta = doc.createElement('meta');
	meta.name = 'robots';
	meta.content = 'noindex';
	doc.head.append(meta);
}

function link(href: string, text: string, variant: 'primary' | 'secondary' = 'primary'): HTMLAnchorElement {
	const anchor = document.createElement('a');
	anchor.className = `btn ${variant === 'primary' ? 'btn-primary' : 'btn-default'} ${BLOCK}__link ${BLOCK}__link--${variant}`;
	anchor.href = href;
	anchor.textContent = text;
	return anchor;
}

/** Prázdný stav (i chyba): text a odkaz na sortiment; u prázdného stavu pod ním doporučené produkty. */
function message(text: string, extra?: string, empty = false): HTMLElement {
	const box = document.createElement('div');
	box.className = `${BLOCK}__message${empty ? ` ${BLOCK}__message--empty` : ''}`;
	box.tabIndex = -1;
	const title = document.createElement('p');
	title.className = `${BLOCK}__message-text`;
	title.textContent = text;
	box.append(title);
	if (extra) {
		const note = document.createElement('p');
		note.className = `${BLOCK}__message-note`;
		note.textContent = extra;
		box.append(note);
	}
	const actions = document.createElement('div');
	actions.className = `${BLOCK}__actions`;
	actions.append(link(LISTING_URL, 'Veškerý sortiment'));
	box.append(actions);
	return box;
}

export function buildSkeleton(count: number): HTMLElement {
	const grid = document.createElement('div');
	grid.className = `${BLOCK}__skeleton`;
	grid.setAttribute('aria-hidden', 'true');
	for (let i = 0; i < Math.min(Math.max(count, 1), MAX_SKELETON); i += 1) {
		const item = document.createElement('div');
		item.className = `${BLOCK}__skeleton-card`;
		grid.append(item);
	}
	return grid;
}

function mount(): Elements | null {
	const article = document.querySelector<HTMLElement>('#content .pageArticleDetail');
	if (!article) return null;
	const existing = document.querySelector<HTMLElement>(`#content .${BLOCK}`);
	if (existing) {
		const list = existing.querySelector<HTMLElement>(`.${BLOCK}__list`);
		const status = existing.querySelector<HTMLElement>(`.${BLOCK}__status`);
		return list && status ? { root: existing, list, status } : null;
	}
	const root = document.createElement('section');
	root.className = BLOCK;
	root.setAttribute('aria-label', 'Oblíbené produkty');
	const status = document.createElement('div');
	status.className = `${BLOCK}__status`;
	const list = document.createElement('div');
	list.className = `${BLOCK}__list`;
	root.append(status, list);
	// Vedle článku, ne v něm: typografie obsahu statické stránky (_page.scss) by přepsala karty produktů
	article.after(root);
	return { root, list, status };
}

function setState(els: Elements, state: State): void {
	els.root.dataset.meFavState = state;
	els.root.setAttribute('aria-busy', String(state === 'loading'));
}

/** Karty podle pořadí přidání; stávající uzly se znovu použijí, nové se naklonují z výpisu. */
export function renderCards(els: Elements, ids: readonly string[], cards: Map<string, HTMLElement>): string[] {
	const current = new Map<string, HTMLElement>();
	for (const node of els.list.querySelectorAll<HTMLElement>(':scope > .products > .product')) {
		const id = node.querySelector<HTMLElement>('.p[data-micro-product-id]')?.dataset.microProductId;
		if (id) current.set(id, node);
	}
	const shown: string[] = [];
	const nodes: HTMLElement[] = [];
	for (const id of ids) {
		const node = current.get(id) ?? cards.get(id)?.cloneNode(true);
		if (!(node instanceof HTMLElement)) continue;
		unveilImages(node);
		decorateProductCard(node.querySelector<HTMLElement>('.p[data-micro-product-id]') ?? node);
		nodes.push(node);
		shown.push(id);
	}
	let grid = els.list.querySelector<HTMLElement>(':scope > .products');
	if (!grid) {
		grid = document.createElement('div');
		grid.className = 'products products-page products-block';
		grid.dataset.testid = 'productCards';
		els.list.replaceChildren(grid);
	}
	grid.replaceChildren(...nodes);
	return shown;
}

/** Doporučené produkty (první z katalogu) pod prázdným stavem; chyba sítě je tiché vynechání. */
async function showRecommended(els: Elements): Promise<void> {
	let cards: Map<string, HTMLElement>;
	try {
		cards = await loadCards();
	} catch (error) {
		devLog('recommended load failed', error);
		return;
	}
	// Mezitím mohl přibýt oblíbený produkt (jiná záložka): seznam už patří kartám oblíbených
	if (getFavorites().length > 0 || els.list.querySelector(`.${BLOCK}__recommended`)) return;
	const section = document.createElement('section');
	section.className = `${BLOCK}__recommended`;
	const heading = document.createElement('h2');
	heading.className = `${BLOCK}__recommended-title`;
	heading.textContent = 'Doporučujeme';
	const grid = document.createElement('div');
	grid.className = 'products products-page products-block';
	grid.dataset.testid = 'productCards';
	for (const card of [...cards.values()].slice(0, RECOMMENDED_MAX)) {
		const node = card.cloneNode(true) as HTMLElement;
		unveilImages(node);
		decorateProductCard(node.querySelector<HTMLElement>('.p[data-micro-product-id]') ?? node);
		grid.append(node);
	}
	section.append(heading, grid);
	els.list.replaceChildren(section);
	document.dispatchEvent(new CustomEvent('ShoptetDOMPageMoreProductsLoaded'));
}

function showEmpty(els: Elements, note?: string): void {
	els.list.replaceChildren();
	els.status.replaceChildren(message('Zatím tu nic nemáte. Produkt uložíte srdíčkem u jeho karty nebo na detailu.', note, true));
	setState(els, 'ready');
	void showRecommended(els);
}

function showError(els: Elements): void {
	els.list.replaceChildren();
	els.status.replaceChildren(message('Oblíbené se nepodařilo načíst. Zkuste obnovit stránku, nebo pokračujte v nákupu.'));
	setState(els, 'error');
}

function focusAfterRemoval(els: Elements, index: number): void {
	const cards = els.list.querySelectorAll<HTMLElement>('.me-fav-toggle');
	const next = cards[Math.min(index, cards.length - 1)];
	(next ?? els.status.querySelector<HTMLElement>(`.${BLOCK}__message`))?.focus();
}

function update(els: Elements, ids: readonly string[], cards: Map<string, HTMLElement>, removedIndex = -1): void {
	if (ids.length === 0) return showEmpty(els);
	const shown = renderCards(els, ids, cards);
	if (shown.length === 0) {
		showEmpty(els, 'Uložené produkty už nejsou v nabídce.');
		return;
	}
	els.status.replaceChildren();
	setState(els, 'ready');
	if (removedIndex >= 0) focusAfterRemoval(els, removedIndex);
}

export function init(): void {
	devLog('page init: favorites');
	ensureNoindex();
	initFavoritesSync();
	const els = mount();
	if (!els) return;

	const ids = getFavorites();
	if (ids.length === 0) {
		showEmpty(els);
	} else {
		setState(els, 'loading');
		els.list.replaceChildren(buildSkeleton(ids.length));
	}

	let cards: Map<string, HTMLElement> | null = null;
	let known = ids;
	subscribeFavorites((next) => {
		const removed = known.find((id) => !next.includes(id));
		const removedIndex = removed ? known.indexOf(removed) : -1;
		known = [...next];
		if (cards) update(els, next, cards, removedIndex);
		else if (next.length === 0) showEmpty(els);
	});

	if (ids.length === 0) {
		// Výpis pro doporučené produkty stáhne už showEmpty; po přidání z jiné záložky se použije znovu
		subscribeFavorites((next) => {
			if (next.length > 0 && !cards) void load();
		});
		return;
	}
	void load();

	async function load(): Promise<void> {
		const current = els as Elements;
		try {
			cards = await loadCards();
		} catch (error) {
			devLog('favorites load failed', error);
			showError(current);
			return;
		}
		update(current, getFavorites(), cards);
		// Obrázky a další skripty Shoptetu u nově vložených karet
		document.dispatchEvent(new CustomEvent('ShoptetDOMPageMoreProductsLoaded'));
	}
}
