import { readCategories, type FooterLink } from './site-footer';

// Stránka 404 (body.in-404). Text chybové stránky je pevně v šabloně Classicu a na tarifu Free ho administrace
// nenabízí, proto se nativní obsah (.empty-content-404) doplní: přátelský nadpis a text, vyhledávání, kategorie
// z hlavního menu jako odkazy v řádku a odkaz na kontakt. Nativní tlačítko "Zpět do obchodu" zůstává (včetně atributů).
// Bez JS je stránka funkční, jen s původním textem. Styly: src/styles/pages/_not-found.scss, odkazy v řádku.

const MAX_TILES = 6;
const SKIP_SLUGS: readonly string[] = ['sortiment'];

export const NOT_FOUND_TEXT = {
	title: 'Tuhle stránku jsme nenašli',
	lead: 'Odkaz je možná zastaralý, nebo je v adrese překlep.',
	hint: 'Zkuste vyhledávání, nebo si vyberte kategorii.',
	searchLabel: 'Hledat v obchodě',
	searchPlaceholder: 'Například protein, kreatin, vitamin D',
	searchButton: 'Hledat',
	categories: 'Podívejte se do kategorií',
	contact: 'Nenašli jste, co hledáte? Napište nám na',
	contactLink: 'kontakty',
} as const;

function el<K extends keyof HTMLElementTagNameMap>(tag: K, className?: string, text?: string): HTMLElementTagNameMap[K] {
	const node = document.createElement(tag);
	if (className) node.className = className;
	if (text !== undefined) node.textContent = text;
	return node;
}

function slugOf(href: string): string {
	return href.split('/').filter(Boolean).pop() ?? '';
}

function buildSearch(): HTMLFormElement {
	const form = el('form', 'me-404__search');
	form.action = '/vyhledavani/';
	form.method = 'get';
	form.setAttribute('role', 'search');

	const label = el('label', 'me-404__search-label', NOT_FOUND_TEXT.searchLabel);
	label.htmlFor = 'me-404-search';
	const input = el('input', 'me-404__search-input');
	input.id = 'me-404-search';
	input.type = 'search';
	input.name = 'string';
	input.placeholder = NOT_FOUND_TEXT.searchPlaceholder;
	input.autocomplete = 'off';
	input.required = true;
	const button = el('button', 'me-btn me-btn--primary', NOT_FOUND_TEXT.searchButton);
	button.type = 'submit';

	const row = el('div', 'me-404__search-row');
	row.append(input, button);
	form.append(label, row);
	return form;
}

export function buildCategoryTiles(categories: readonly FooterLink[]): HTMLElement | null {
	const links = categories.filter((c) => !SKIP_SLUGS.includes(slugOf(c.href))).slice(0, MAX_TILES);
	if (links.length === 0) return null;

	const root = el('div', 'me-tiles me-tiles--3');
	const list = el('ul', 'me-tiles__list');
	for (const link of links) {
		const item = el('li', 'me-tile');
		const heading = el('h3', 'me-tile__title');
		const anchor = el('a', 'me-tile__link', link.label);
		anchor.href = link.href;
		heading.append(anchor);
		item.append(heading);
		list.append(item);
	}
	root.append(list);
	return root;
}

/** Kategorie jako odkazy v jednom řádku (zalamují se), pro 404; dlaždice (buildCategoryTiles) zůstávají u hledání. */
export function buildCategoryLinks(categories: readonly FooterLink[]): HTMLElement | null {
	const links = categories.filter((c) => !SKIP_SLUGS.includes(slugOf(c.href))).slice(0, MAX_TILES);
	if (links.length === 0) return null;

	const list = el('ul', 'me-404__links');
	for (const link of links) {
		const item = el('li', 'me-404__links-item');
		const anchor = el('a', 'me-404__link', link.label);
		anchor.href = link.href;
		item.append(anchor);
		list.append(item);
	}
	return list;
}

function buildContact(): HTMLElement {
	const p = el('p', 'me-404__contact', `${NOT_FOUND_TEXT.contact} `);
	const a = el('a', undefined, NOT_FOUND_TEXT.contactLink);
	a.href = '/kontakty/';
	p.append(a, '.');
	return p;
}

/** Doplní 404 stránku. Vrací kořen nebo null (jiná stránka, nebo už upraveno). */
export function initNotFound(root: ParentNode = document): HTMLElement | null {
	const box = root.querySelector<HTMLElement>('.empty-content-404');
	if (!box || box.dataset.meReady === 'true') return null;
	box.dataset.meReady = 'true';

	const code = el('p', 'me-404__code', '404');
	code.setAttribute('aria-hidden', 'true');
	box.prepend(code);

	const h1 = box.querySelector('h1');
	if (h1) h1.textContent = NOT_FOUND_TEXT.title;
	const h2 = box.querySelector('h2');
	if (h2) h2.textContent = NOT_FOUND_TEXT.lead;
	const hint = box.querySelector('p:not(.me-404__code)');
	if (hint && !hint.querySelector('a')) hint.textContent = NOT_FOUND_TEXT.hint;

	const extra = el('div', 'me-404__extra');
	extra.append(buildSearch());
	const tiles = buildCategoryLinks(readCategories(document));
	if (tiles) {
		extra.append(el('h2', 'me-404__heading', NOT_FOUND_TEXT.categories), tiles);
	}
	extra.append(buildContact());
	box.append(extra);
	return box;
}
