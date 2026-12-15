import { readPhone } from '../core/contact';
import { buildSupportContact } from './support-contact';
import { CONTACT_FALLBACK, PAYMENT_METHODS, SHIPPING_METHODS, SOCIALS } from '../data/contact';

// Patička: brand + sítě, kategorie, dva sloupce odkazů, zákaznická podpora, řádek dopravy a plateb.
// Odkazy sloupců 3 a 4 se berou z nativního seznamu `.custom-footer__articles` podle slugu (název a URL tedy
// řídí administrace), kategorie z hlavního menu. Nativní bloky zůstávají v DOM skryté (bez JS je patička
// funkční). Spodní lišta (copyright, cookies, #signature) je nativní, jen přestylovaná. Styly:
// src/styles/layout/_footer.scss. Kontakty a sítě: src/data/contact.ts.

const SVG_NS = 'http://www.w3.org/2000/svg';
const MOBILE_QUERY = '(max-width: 767px)';

export interface FooterLink {
	label: string;
	href: string;
}

export interface FooterColumn {
	id: string;
	title: string;
	links: FooterLink[];
}

interface ColumnSpec {
	id: string;
	title: string;
	slugs: readonly string[];
}

// Pevné odkazy, když je nativní seznam i menu bez nich (Blog je v menu externí odkaz, Kontakty stránka)
const FALLBACK_LINKS: Record<string, FooterLink> = {
	'jak-nakupovat': { label: 'Jak nakupovat', href: '/jak-nakupovat/' },
	'doprava-a-platba': { label: 'Doprava a platba', href: '/doprava-a-platba/' },
	'reklamace-a-vraceni': { label: 'Reklamace a vrácení', href: '/reklamace-a-vraceni/' },
	'caste-dotazy': { label: 'Časté dotazy', href: '/caste-dotazy/' },
	'obchodni-podminky': { label: 'Obchodní podmínky', href: '/obchodni-podminky/' },
	'podminky-ochrany-osobnich-udaju': { label: 'Ochrana osobních údajů', href: '/podminky-ochrany-osobnich-udaju/' },
	'o-nas': { label: 'O nás', href: '/o-nas/' },
	'kvalita-a-testovani': { label: 'Kvalita a testování', href: '/kvalita-a-testovani/' },
	'nase-novinky': { label: 'Blog', href: '/nase-novinky/' },
	kontakty: { label: 'Kontakty', href: '/kontakty/' },
};

const PURCHASE_SPEC: ColumnSpec = {
	id: 'purchase',
	title: 'Vše o nákupu',
	slugs: ['jak-nakupovat', 'doprava-a-platba', 'reklamace-a-vraceni', 'caste-dotazy', 'obchodni-podminky', 'podminky-ochrany-osobnich-udaju'],
};
const ABOUT_SPEC: ColumnSpec = {
	id: 'about',
	title: 'O BioForge',
	slugs: ['o-nas', 'kvalita-a-testovani', 'nase-novinky', 'kontakty'],
};

// Kategorie 1. úrovně: stránky v menu (Obchodní podmínky, Kontakty) mají také třídu menu-item-<id>, liší se jen slugem
const NON_CATEGORY_SLUGS: readonly string[] = [
	'obchodni-podminky',
	'kontakty',
	'o-nas',
	'jak-nakupovat',
	'doprava-a-platba',
	'reklamace-a-vraceni',
	'caste-dotazy',
	'kvalita-a-testovani',
	'podminky-ochrany-osobnich-udaju',
];

const FALLBACK_CATEGORIES: readonly FooterLink[] = [
	{ label: 'Veškerý sortiment', href: '/sortiment/' },
	{ label: 'Proteiny', href: '/proteiny/' },
	{ label: 'Sportovní výživa', href: '/sportovni-vyziva/' },
	{ label: 'Vitamíny a minerály', href: '/vitaminy-a-mineraly/' },
	{ label: 'Zdraví a vitalita', href: '/zdravi-a-vitalita/' },
	{ label: 'Zdravé potraviny', href: '/zdrave-potraviny/' },
];

export type FooterIconName = 'facebook' | 'instagram' | 'youtube' | 'phone' | 'mail' | 'clock' | 'chevron';

// Jednoduché obrysové glyfy, 24px, stroke 1.75 (stejná sada pravidel jako ikony hlavičky)
const ICON_PATHS: Record<FooterIconName, string[]> = {
	facebook: ['M14.5 20v-7.5h2.6l.4-3h-3V7.7c0-.9.3-1.4 1.5-1.4h1.6V3.6c-.3 0-1.2-.1-2.3-.1-2.3 0-3.8 1.4-3.8 3.9v2.1H9v3h2.5V20'],
	instagram: ['M8 3h8a5 5 0 0 1 5 5v8a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5V8a5 5 0 0 1 5-5z', 'M12 8.2a3.8 3.8 0 1 0 0 7.6 3.8 3.8 0 0 0 0-7.6z', 'M17.2 6.8h.01'],
	youtube: ['M3 8.5A3.5 3.5 0 0 1 6.5 5h11A3.5 3.5 0 0 1 21 8.5v7a3.5 3.5 0 0 1-3.5 3.5h-11A3.5 3.5 0 0 1 3 15.5v-7z', 'M10 9.5v5l4.5-2.5-4.5-2.5z'],
	phone: ['M5 4h3.5l1.5 4-2 1.3a11 11 0 0 0 5.7 5.7L15 13l4 1.5V18a2 2 0 0 1-2 2A13 13 0 0 1 3 6a2 2 0 0 1 2-2z'],
	mail: ['M4 5h16a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z', 'M3.5 6.5 12 13l8.5-6.5'],
	clock: ['M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z', 'M12 7.5V12l3 2'],
	chevron: ['M6 9.5l6 6 6-6'],
};

export function createFooterIcon(name: FooterIconName): SVGSVGElement {
	const svg = document.createElementNS(SVG_NS, 'svg');
	svg.setAttribute('viewBox', '0 0 24 24');
	svg.setAttribute('width', '24');
	svg.setAttribute('height', '24');
	svg.setAttribute('fill', 'none');
	svg.setAttribute('stroke', 'currentColor');
	svg.setAttribute('stroke-width', '1.75');
	svg.setAttribute('stroke-linecap', 'round');
	svg.setAttribute('stroke-linejoin', 'round');
	svg.setAttribute('aria-hidden', 'true');
	svg.setAttribute('focusable', 'false');
	svg.classList.add('me-icon', `me-icon--${name}`);
	for (const d of ICON_PATHS[name]) {
		const path = document.createElementNS(SVG_NS, 'path');
		path.setAttribute('d', d);
		svg.append(path);
	}
	return svg;
}

// Ikona loga (šestiúhelník, list, jiskra), zdroj ~/Desktop/BioForge/logo/bioforge-icon.svg. Barvy dává CSS.
const LOGO_ICON_LINES =
	'M5.46 148V218.75L128 289.5L250.54 218.75V77.25L128 6.5C70 40 5.46 70 5.46 148M128 6.5V82C128 128 70 148 5.46 148' +
	'M13.46 140C45 105 70 70 98 52M70.84 148V181L128 214L185.16 181V115L128 82M185.16 115L250.54 77.25' +
	'M185.16 181L250.54 218.75M128 214V289.5M70.84 181L5.46 218.75M156.58 98.5L189.27 41.88M185.16 148H250.54' +
	'M156.58 197.5L189.27 254.12M99.42 197.5L66.73 254.13M70.84 148H5.46';
const LOGO_ICON_STAR = 'M128 106C131.52 135.92 142.08 146.48 172 150C142.08 153.52 131.52 164.08 128 194' + 'C124.48 164.08 113.92 153.52 84 150C113.92 146.48 124.48 135.92 128 106Z';

export function createLogoIcon(): SVGSVGElement {
	const svg = document.createElementNS(SVG_NS, 'svg');
	svg.setAttribute('viewBox', '0 0 256 296');
	svg.setAttribute('aria-hidden', 'true');
	svg.setAttribute('focusable', 'false');
	svg.classList.add('me-footer__logo-icon');
	const lines = document.createElementNS(SVG_NS, 'path');
	lines.setAttribute('d', LOGO_ICON_LINES);
	lines.classList.add('me-footer__logo-lines');
	const star = document.createElementNS(SVG_NS, 'path');
	star.setAttribute('d', LOGO_ICON_STAR);
	star.classList.add('me-footer__logo-star');
	svg.append(lines, star);
	return svg;
}

function el<K extends keyof HTMLElementTagNameMap>(tag: K, className?: string, text?: string): HTMLElementTagNameMap[K] {
	const node = document.createElement(tag);
	if (className) node.className = className;
	if (text !== undefined) node.textContent = text;
	return node;
}

/** Poslední segment cesty odkazu ("/o-nas/" a "https://x.cz/o-nas/" dají "o-nas"); jinak prázdný řetězec. */
export function slugOf(href: string): string {
	try {
		const parts = new URL(href, 'https://example.invalid').pathname.split('/').filter(Boolean);
		return parts[parts.length - 1] ?? '';
	} catch {
		return '';
	}
}

function linkOf(anchor: Element): FooterLink | null {
	const href = anchor.getAttribute('href') ?? '';
	const label = (anchor.querySelector('b, span') ?? anchor).textContent?.replace(/\s+/g, ' ').trim() ?? '';
	return href && label ? { label, href } : null;
}

/** Nativní odkazy patičky a hlavního menu podle slugu (název i URL řídí administrace). Menu má přednost jen pro Blog. */
export function collectNativeLinks(root: ParentNode): Map<string, FooterLink> {
	const map = new Map<string, FooterLink>();
	const add = (anchor: Element): void => {
		const link = linkOf(anchor);
		const slug = link ? slugOf(link.href) : '';
		if (link && slug && !map.has(slug)) map.set(slug, link);
	};
	root.querySelectorAll('.custom-footer__articles ul a').forEach(add);
	root.querySelectorAll('#navigation .menu-level-1 > li > a').forEach(add);
	return map;
}

/** Kategorie 1. úrovně z hlavního menu bez stránek a externích odkazů; bez menu pevný seznam. */
export function readCategories(root: ParentNode): FooterLink[] {
	const items = Array.from(root.querySelectorAll('#navigation .menu-level-1 > li')).filter((li) => !Array.from(li.classList).some((c) => c.startsWith('menu-item-external')));
	const categories: FooterLink[] = [];
	for (const li of items) {
		const anchor = li.querySelector(':scope > a');
		const link = anchor ? linkOf(anchor) : null;
		if (!link || NON_CATEGORY_SLUGS.includes(slugOf(link.href))) continue;
		categories.push(link);
	}
	return categories.length > 0 ? categories : [...FALLBACK_CATEGORIES];
}

/** Sloupce "Vše o nákupu" a "O BioForge". Neznámé nativní odkazy končí na konci sloupce 3. */
export function buildLinkColumns(root: ParentNode): FooterColumn[] {
	const native = collectNativeLinks(root);
	const known = new Set([...PURCHASE_SPEC.slugs, ...ABOUT_SPEC.slugs]);
	const resolve = (slug: string): FooterLink | undefined => native.get(slug) ?? FALLBACK_LINKS[slug];
	const fromSpec = (spec: ColumnSpec, extra: FooterLink[] = []): FooterColumn => ({
		id: spec.id,
		title: spec.title,
		links: [...spec.slugs.map(resolve).filter((l): l is FooterLink => Boolean(l)), ...extra],
	});

	const unknown: FooterLink[] = [];
	root.querySelectorAll('.custom-footer__articles ul a').forEach((anchor) => {
		const link = linkOf(anchor);
		if (link && !known.has(slugOf(link.href)) && !unknown.some((u) => u.href === link.href)) unknown.push(link);
	});
	return [fromSpec(PURCHASE_SPEC, unknown), fromSpec(ABOUT_SPEC)];
}

export interface FooterContact {
	phone: string;
	phoneHref: string;
	email: string;
	hours: string;
}

/** Telefon a e-mail z nativních prvků Shoptetu (nastavení obchodu), jinak ukázkové údaje z data/contact.ts. */
export function readContact(root: ParentNode): FooterContact {
	const { phone, phoneHref } = readPhone(root);

	const mailEl = root.querySelector<HTMLAnchorElement>('a.project-email, #header a[href^="mailto:"], .top-navigation-bar a[href^="mailto:"]');
	const mailHref = mailEl?.getAttribute('href') ?? '';
	const email = mailHref.startsWith('mailto:') ? decodeURIComponent(mailHref.slice(7).split('?')[0] ?? '').trim() : '';
	return { phone, phoneHref, email: email || CONTACT_FALLBACK.email, hours: CONTACT_FALLBACK.hours };
}

function buildLink(link: FooterLink): HTMLLIElement {
	const item = el('li');
	const anchor = el('a', 'me-footer__link', link.label);
	anchor.href = link.href;
	item.append(anchor);
	return item;
}

function buildBrand(): HTMLElement {
	const brand = el('div', 'me-footer__brand');
	const logo = el('a', 'me-footer__logo');
	logo.href = '/';
	logo.setAttribute('aria-label', 'BioForge, domů');
	const text = el('span', 'me-footer__logo-text');
	text.append(el('span', 'me-footer__logo-bio', 'Bio'), 'Forge');
	logo.append(createLogoIcon(), text);
	const tagline = el('p', 'me-footer__tagline', 'Funkční doplňky stravy pro sport a každodenní zdraví.');

	const socialTitle = el('h3', 'me-footer__subheading', 'Sledujte nás');
	const list = el('ul', 'me-footer__socials');
	for (const social of SOCIALS) {
		const item = el('li');
		const anchor = el('a', 'me-footer__social');
		anchor.href = social.href;
		anchor.target = '_blank';
		anchor.rel = 'noopener noreferrer';
		anchor.setAttribute('aria-label', social.ariaLabel);
		anchor.append(createFooterIcon(social.id));
		item.append(anchor);
		list.append(item);
	}
	brand.append(logo, tagline, socialTitle, list);
	return brand;
}

function buildContactRow(icon: FooterIconName, content: Node): HTMLLIElement {
	const item = el('li', 'me-footer__contact-item');
	const iconWrap = el('span', 'me-footer__contact-icon');
	iconWrap.append(createFooterIcon(icon));
	item.append(iconWrap, content);
	return item;
}

export function buildContact(contact: FooterContact): HTMLElement {
	const block = el('div', 'me-footer__contact');
	block.append(el('h3', 'me-footer__heading', 'Zákaznická podpora'));
	const list = el('ul', 'me-footer__contact-list');

	const mail = el('a', 'me-footer__link me-footer__link--contact', contact.email);
	mail.href = `mailto:${contact.email}`;
	list.append(buildContactRow('mail', mail));
	// Telefon a hodiny nese blok podpory s fotkou a stavem otevřeno (varianta pro tmavé pozadí)
	block.append(buildSupportContact({ phone: contact.phone, phoneHref: contact.phoneHref, variant: 'footer' }), list);
	return block;
}

function buildColumn(column: FooterColumn): HTMLElement {
	const section = el('section', `me-footer__col me-footer__col--${column.id}`);
	section.dataset.meFooterCol = column.id;
	const heading = el('h3', 'me-footer__heading');
	heading.dataset.title = column.title;
	const panel = el('div', 'me-footer__panel');
	panel.id = `me-footer-panel-${column.id}`;
	const list = el('ul', 'me-footer__list');
	column.links.forEach((link) => list.append(buildLink(link)));
	panel.append(list);
	section.append(heading, panel);
	return section;
}

/** Mobil: nadpis je tlačítko akordeonu (aria-expanded, aria-controls); jinak prostý text. */
export function setAccordionMode(section: HTMLElement, accordion: boolean): void {
	const heading = section.querySelector<HTMLElement>('.me-footer__heading');
	const panel = section.querySelector<HTMLElement>('.me-footer__panel');
	if (!heading || !panel) return;
	const title = heading.dataset.title ?? '';
	section.classList.toggle('is-accordion', accordion);
	if (!accordion) {
		section.classList.remove('is-open');
		heading.replaceChildren(document.createTextNode(title));
		return;
	}
	const button = el('button', 'me-footer__toggle');
	button.type = 'button';
	button.setAttribute('aria-controls', panel.id);
	button.setAttribute('aria-expanded', String(section.classList.contains('is-open')));
	button.append(el('span', 'me-footer__toggle-text', title), createFooterIcon('chevron'));
	button.addEventListener('click', () => {
		const open = !section.classList.contains('is-open');
		section.classList.toggle('is-open', open);
		button.setAttribute('aria-expanded', String(open));
	});
	heading.replaceChildren(button);
}

function buildChips(title: string, items: readonly string[], kind: string): HTMLElement {
	const group = el('div', `me-footer__chips me-footer__chips--${kind}`);
	const heading = el('h3', 'me-footer__subheading', title);
	const list = el('ul', 'me-footer__chip-list');
	for (const name of items) list.append(el('li', 'me-footer__chip', name));
	group.append(heading, list);
	return group;
}

function buildServices(): HTMLElement {
	const row = el('div', 'me-footer__services');
	row.append(buildChips('Doprava', SHIPPING_METHODS, 'shipping'), buildChips('Platba', PAYMENT_METHODS, 'payment'));
	return row;
}

export function buildFooter(root: ParentNode): HTMLElement {
	const footer = el('div', 'me-footer');
	const grid = el('div', 'me-footer__grid');
	const shop: FooterColumn = { id: 'shop', title: 'Nakupujte', links: readCategories(root) };
	const columns = [shop, ...buildLinkColumns(root)].map(buildColumn);
	grid.append(buildBrand(), ...columns, buildContact(readContact(root)));
	footer.append(grid, buildServices());
	return footer;
}

export function initSiteFooter(root: Document = document): void {
	const container = root.querySelector<HTMLElement>('#footer > .footer-rows');
	// Objednávkový proces má zjednodušenou patičku, tam nic nevkládáme
	if (!container || root.body.classList.contains('ordering-process')) return;
	if (container.querySelector('.me-footer')) return;

	const footer = buildFooter(root);
	container.prepend(footer);
	container.classList.add('me-footer-ready');
	root.documentElement.dataset.meSiteFooter = '';

	const sections = Array.from(footer.querySelectorAll<HTMLElement>('.me-footer__col'));
	const media = typeof window.matchMedia === 'function' ? window.matchMedia(MOBILE_QUERY) : null;
	const sync = (): void => sections.forEach((section) => setAccordionMode(section, media?.matches ?? false));
	sync();
	media?.addEventListener('change', sync);
}
