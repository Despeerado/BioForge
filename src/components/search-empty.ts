import { buildCategoryTiles } from './not-found';
import { readCategories } from './site-footer';

// Vyhledávání bez výsledků (body.type-search). Nativní text Shoptetu ("Výsledky vyhledávání", "Produkty nebyly nalezeny")
// zůstává, pod něj se doplní tipy, tlačítko na sortiment a dlaždice kategorií (sdílená logika z not-found.ts).
// Bez JS je stránka funkční, jen bez doplňků. Styly: src/styles/pages/_search.scss (blok me-search-empty).

export const SEARCH_EMPTY_TEXT = {
	title: 'Zkuste to jinak',
	tips: [
		'Hledejte podle látky nebo typu produktu, například „kreatin“, „hořčík“ nebo „vitamin D“.',
		'Napište méně slov nebo jen začátek názvu.',
		'Projděte kategorie níže, nebo si zobrazte celý sortiment.',
	],
	categories: 'Nebo se podívejte do kategorií',
	all: 'Veškerý sortiment',
	contact: 'Nenašli jste, co hledáte? Napište nám na',
	contactLink: 'kontakty',
} as const;

function el<K extends keyof HTMLElementTagNameMap>(tag: K, className?: string, text?: string): HTMLElementTagNameMap[K] {
	const node = document.createElement(tag);
	if (className) node.className = className;
	if (text !== undefined) node.textContent = text;
	return node;
}

/** Hledání nic nenašlo: v `#products-found` není žádná karta produktu. */
export function isEmptySearch(root: ParentNode = document): boolean {
	const found = root.querySelector('#products-found');
	return found !== null && found.querySelector('.product') === null;
}

export function buildSearchEmpty(root: ParentNode = document): HTMLElement {
	const box = el('section', 'me-search-empty');
	box.setAttribute('aria-labelledby', 'me-search-empty-title');

	const title = el('h3', 'me-search-empty__title', SEARCH_EMPTY_TEXT.title);
	title.id = 'me-search-empty-title';
	const tips = el('ul', 'me-search-empty__tips');
	for (const tip of SEARCH_EMPTY_TEXT.tips) tips.append(el('li', 'me-search-empty__tip', tip));
	const all = el('a', 'me-btn me-btn--primary me-search-empty__all', SEARCH_EMPTY_TEXT.all);
	all.href = '/sortiment/';
	box.append(title, tips, all);

	const tiles = buildCategoryTiles(readCategories(root));
	if (tiles) box.append(el('h3', 'me-search-empty__heading', SEARCH_EMPTY_TEXT.categories), tiles);

	const contact = el('p', 'me-search-empty__contact', `${SEARCH_EMPTY_TEXT.contact} `);
	const link = el('a', undefined, SEARCH_EMPTY_TEXT.contactLink);
	link.href = '/kontakty/';
	contact.append(link, '.');
	box.append(contact);
	return box;
}

/** Doplní prázdné hledání. Vrací vložený blok, nebo null (výsledky existují, už vloženo, jiná stránka). Idempotentní. */
export function initSearchEmpty(root: Document = document): HTMLElement | null {
	const found = root.querySelector<HTMLElement>('#products-found');
	if (!found || !isEmptySearch(root) || found.dataset.meReady === 'true') return null;
	found.dataset.meReady = 'true';
	const box = buildSearchEmpty(root);
	found.after(box);
	return box;
}
