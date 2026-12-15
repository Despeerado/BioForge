import { cardId, cardTitle, loadCards, unveilImages, type CardMap } from '../core/catalog';
import { devLog } from '../core/log';
import { formatCzk } from '../data/shop';
import { readFreeShippingState } from './free-shipping-bar';

// Blok „Doplňte do dopravy zdarma“ pod lištou dopravy v košíku (krok 1): až 3 produkty z katalogu, které nejsou
// v košíku, seřazené tak, aby první nejblíž dorovnal zbývající částku (nejlevnější produkt, který ji pokryje, pak
// nejdražší z těch, které ji nepokryjí). Karty se berou z /sortiment/ (`src/core/catalog.ts`), takže ceny, názvy
// i obrázky jsou skutečné a nic se nevymýšlí. U produktu bez variant je tlačítko Přidat (klon nativního formuláře
// Do košíku z karty, Shoptet ho odešle přes Ajax a obnoví košík, což pustí ShoptetDOMCartContentLoaded a blok se
// sestaví znovu), u produktu s variantami odkaz na detail. Dosažená doprava zdarma blok odstraní. Bez JS se nic
// nemění. Selhání sítě blok odstraní. Styly: src/styles/components/_free-shipping-fill.scss.

const BLOCK = 'me-fill';
export const FILL_MAX = 3;

export interface FillCandidate {
	id: string;
	path: string;
	name: string;
	price: number;
	hasVariants: boolean;
	card: HTMLElement;
}

function normalizePath(path: string): string {
	return path.endsWith('/') ? path : `${path}/`;
}

/** Cesty produktů v košíku (odkazy v tabulce košíku), s koncovým lomítkem. */
export function readCartPaths(root: ParentNode = document): Set<string> {
	const paths = new Set<string>();
	for (const link of root.querySelectorAll<HTMLAnchorElement>('.cart-table a[href]')) {
		const url = new URL(link.getAttribute('href') ?? '', window.location.origin);
		if (url.origin === window.location.origin && url.pathname !== '/') paths.add(normalizePath(url.pathname));
	}
	return paths;
}

/** Údaje z karty výpisu; null, když chybí odkaz nebo cena. Cena je u variant nejnižší („od“). */
export function readCandidate(card: HTMLElement): FillCandidate | null {
	const id = cardId(card);
	const href = card.querySelector<HTMLAnchorElement>('a.name, a.image')?.getAttribute('href');
	const price = Number.parseFloat(card.querySelector<HTMLElement>('[data-micro-price]')?.dataset.microPrice ?? '');
	if (!id || !href || !Number.isFinite(price) || price <= 0) return null;
	const url = new URL(href, window.location.origin);
	return { id, path: normalizePath(url.pathname), name: cardTitle(card), price, hasVariants: card.querySelector('form.pr-action') === null, card };
}

/**
 * Kandidáti mimo košík: nejdřív ti, jejichž cena pokryje zbývající částku (od nejlevnějšího, ten dorovná nejtěsněji),
 * pak ti, kteří ji nepokryjí (od nejdražšího, ten se jí blíží nejvíc). Nejvýš `max`.
 */
export function rankFillers(cards: CardMap, remaining: number, inCart: ReadonlySet<string>, max: number = FILL_MAX): FillCandidate[] {
	const candidates: FillCandidate[] = [];
	for (const card of cards.values()) {
		const candidate = readCandidate(card);
		if (candidate && !inCart.has(candidate.path)) candidates.push(candidate);
	}
	const covering = candidates.filter((item) => item.price >= remaining).sort((a, b) => a.price - b.price);
	const short = candidates.filter((item) => item.price < remaining).sort((a, b) => b.price - a.price);
	return [...covering, ...short].slice(0, max);
}

function buildItem(candidate: FillCandidate, remaining: number): HTMLElement {
	const item = document.createElement('li');
	item.className = `${BLOCK}__item`;

	const imageLink = document.createElement('a');
	imageLink.className = `${BLOCK}__image`;
	imageLink.href = candidate.path;
	imageLink.tabIndex = -1;
	imageLink.setAttribute('aria-hidden', 'true');
	const source = candidate.card.querySelector<HTMLImageElement>('a.image img');
	if (source) {
		const image = source.cloneNode(false) as HTMLImageElement;
		image.alt = '';
		image.removeAttribute('width');
		image.removeAttribute('height');
		image.removeAttribute('fetchpriority');
		image.removeAttribute('data-shp-lazy');
		image.removeAttribute('data-micro-image');
		imageLink.append(image);
		unveilImages(imageLink);
	}

	const info = document.createElement('div');
	info.className = `${BLOCK}__info`;
	const name = document.createElement('a');
	name.className = `${BLOCK}__name`;
	name.href = candidate.path;
	name.textContent = candidate.name;
	const price = document.createElement('span');
	price.className = `${BLOCK}__price`;
	price.textContent = `${candidate.hasVariants ? 'od ' : ''}${formatCzk(candidate.price)}`;
	const note = document.createElement('span');
	note.className = `${BLOCK}__note`;
	// U variant je `price` nejnižší cena, proto „s nejlevnější variantou“; pokrývá-li ji, platí pro všechny varianty
	const missing = remaining - candidate.price;
	if (missing <= 0) note.textContent = 'Po přidání máte dopravu zdarma';
	else note.textContent = candidate.hasVariants ? `S nejlevnější variantou zbývá ještě ${formatCzk(missing)}` : `Po přidání zbývá ještě ${formatCzk(missing)}`;
	info.append(name, price, note);

	let action: HTMLElement;
	const form = candidate.card.querySelector<HTMLFormElement>('form.pr-action');
	if (form) {
		const copy = form.cloneNode(true) as HTMLFormElement;
		const button = copy.querySelector<HTMLButtonElement>('button[type="submit"]');
		if (button) {
			button.classList.add(`${BLOCK}__add`);
			button.textContent = 'Přidat';
			button.setAttribute('aria-label', `Přidat do košíku ${candidate.name}`);
		}
		copy.classList.add(`${BLOCK}__form`);
		action = copy;
	} else {
		const link = document.createElement('a');
		link.className = `${BLOCK}__choose`;
		link.href = candidate.path;
		link.textContent = 'Vybrat variantu';
		link.setAttribute('aria-label', `Vybrat variantu: ${candidate.name}`);
		action = link;
	}
	item.append(imageLink, info, action);
	return item;
}

let uid = 0;

export function buildFill(candidates: readonly FillCandidate[], remaining: number): HTMLElement {
	const root = document.createElement('section');
	root.className = BLOCK;
	root.dataset.meFillState = 'ready';
	const titleId = `${BLOCK}-title-${(uid += 1)}`;
	root.setAttribute('aria-labelledby', titleId);
	const title = document.createElement('h2');
	title.className = `${BLOCK}__title`;
	title.id = titleId;
	title.textContent = 'Doplňte do dopravy zdarma';
	const list = document.createElement('ul');
	list.className = `${BLOCK}__list`;
	for (const candidate of candidates) list.append(buildItem(candidate, remaining));
	root.append(title, list);
	return root;
}

function skeleton(): HTMLElement {
	const root = document.createElement('section');
	root.className = BLOCK;
	root.dataset.meFillState = 'loading';
	root.setAttribute('aria-busy', 'true');
	root.setAttribute('aria-hidden', 'true');
	return root;
}

/**
 * Vloží blok pod tabulku košíku (položky zůstanou nahoře), bez tabulky za lištu dopravy zdarma (`bar`). Dosažená doprava zdarma blok odstraní. Vrací blok, nebo null.
 * Dokud se karty stahují, drží místo kostra (bez posunu obsahu), při chybě nebo bez kandidátů se odstraní.
 */
export function initFreeShippingFill(bar: HTMLElement | null, doc: Document = document, fetcher: typeof fetch = fetch): HTMLElement | null {
	const content = bar?.closest<HTMLElement>('.cart-content') ?? doc.querySelector<HTMLElement>('.cart-content:has(> .cart-table)');
	for (const old of doc.querySelectorAll(`.${BLOCK}`)) old.remove();
	if (!bar || !content) return null;
	const state = readFreeShippingState(content.closest('.cart-inner') ?? doc);
	if (!state || state.remaining <= 0) return null;

	const section = skeleton();
	const table = content.querySelector<HTMLElement>(':scope > .cart-table');
	(table ?? bar).after(section);
	const remaining = state.remaining;
	const inCart = readCartPaths(content);
	loadCards(fetcher)
		.then((cards) => {
			if (!section.isConnected) return;
			const picked = rankFillers(cards, remaining, inCart);
			if (picked.length === 0) throw new Error('Žádný produkt k doplnění');
			const ready = buildFill(picked, remaining);
			section.replaceWith(ready);
			// Shoptet tak zpracuje formuláře Do košíku ve vložených kartách
			document.dispatchEvent(new CustomEvent('ShoptetDOMPageMoreProductsLoaded'));
		})
		.catch((error: unknown) => {
			devLog('free shipping fill failed', error);
			section.remove();
		});
	return section;
}
