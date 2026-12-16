// Inline SVG ikony jako pevné řetězce markupu. Vkládají se přes `el.insertAdjacentHTML('beforeend', ICON_X)`.
// Společné atributy skládá `svgIcon()` jednou při načtení modulu. Do ikon patří jen pevné řetězce,
// nikdy data z DOM nebo od uživatele (markup se vkládá jako HTML).
// `me-icon` jsou inline SVG ikony hlavičky a patičky, nezaměňovat s `me-glyph` (CSS maska v obsahových blocích).

export interface SvgIconOptions {
	/** Výchozí `0 0 24 24` */
	viewBox?: string;
	/** Atributy width a height (stejné číslo); bez hodnoty se neuvedou */
	size?: number;
	/** Obrysová ikona: fill none, stroke currentColor, tato šířka čáry. Bez hodnoty se atributy obrysu neuvedou */
	strokeWidth?: number;
	/** Výchozí true (u obrysové ikony). false vynechá stroke-linejoin */
	linejoin?: boolean;
	/** Třídy kořenového prvku (atribut class je poslední) */
	className?: string;
	/** Výchozí true; false vynechá aria-hidden (dekoraci pak skrývá rodič) */
	ariaHidden?: boolean;
}

/** Jeden `<path>`; `attrs` jsou další atributy (např. fill a stroke u šipek karuselu). */
export function pathMarkup(d: string, attrs: Record<string, string> = {}): string {
	const extra = Object.entries(attrs)
		.map(([name, value]) => ` ${name}="${value}"`)
		.join('');
	return `<path d="${d}"${extra}/>`;
}

/**
 * Složí markup `<svg>` z dat cest (řetězce `d`) nebo z hotového vnitřního markupu (pak ho předat jako jediný
 * řetězec začínající `<`). Pořadí atributů: viewBox, width, height, obrys, aria-hidden, focusable, class.
 */
export function svgIcon(paths: string | readonly string[], opts: SvgIconOptions = {}): string {
	const { viewBox = '0 0 24 24', size, strokeWidth, linejoin = true, className, ariaHidden = true } = opts;
	const list = typeof paths === 'string' ? [paths] : paths;
	const inner = list.map((item) => (item.startsWith('<') ? item : pathMarkup(item))).join('');
	const attrs: string[] = [`viewBox="${viewBox}"`];
	if (size !== undefined) attrs.push(`width="${size}"`, `height="${size}"`);
	if (strokeWidth !== undefined) {
		attrs.push('fill="none"', 'stroke="currentColor"', `stroke-width="${strokeWidth}"`, 'stroke-linecap="round"');
		if (linejoin) attrs.push('stroke-linejoin="round"');
	}
	if (ariaHidden) attrs.push('aria-hidden="true"');
	attrs.push('focusable="false"');
	if (className) attrs.push(`class="${className}"`);
	return `<svg ${attrs.join(' ')}>${inner}</svg>`;
}

/** Vloží ikonu na konec prvku a vrátí vložený `<svg>` (pro kód, který mu dál nastavuje třídu apod.). */
export function appendIcon(host: Element, markup: string): SVGSVGElement {
	host.insertAdjacentHTML('beforeend', markup);
	return host.lastElementChild as SVGSVGElement;
}

// Zpět nahoru
export const ICON_ARROW_UP = svgIcon('M12 19V5M5 12l7-7 7 7', { size: 24, strokeWidth: 2, className: 'me-icon me-icon--arrow-up' });

// Šipky karuselu: obrys nesou cesty, ne kořenový prvek
const ARROW_PATH_ATTRS = { fill: 'none', stroke: 'currentColor', 'stroke-width': '2.5', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' };
export const ICON_CAROUSEL_PREV = svgIcon(pathMarkup('M15 5l-7 7 7 7', ARROW_PATH_ATTRS), { size: 24 });
export const ICON_CAROUSEL_NEXT = svgIcon(pathMarkup('M9 5l7 7-7 7', ARROW_PATH_ATTRS), { size: 24 });
export const ICON_CAROUSEL_PAUSE = svgIcon(pathMarkup('M8 5v14M16 5v14', { ...ARROW_PATH_ATTRS, fill: 'none' }), { size: 20 });
export const ICON_CAROUSEL_PLAY = svgIcon(pathMarkup('M8 5l11 7-11 7z', { ...ARROW_PATH_ATTRS, fill: 'currentColor' }), { size: 20 });

// Hlavička (24 px, stroke 1.75)
export type HeaderIconName = 'heart' | 'user' | 'cart' | 'search';
const HEADER_PATHS: Record<HeaderIconName, readonly string[]> = {
	heart: ['M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.7c0 5.6-7.5 10.2-7.5 10.2z'],
	user: ['M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z', 'M4.5 20.5a7.5 7.5 0 0 1 15 0'],
	cart: ['M3 4h2.4l2.1 11.2h9.9L19.5 8H6.2', 'M9 19.6a.9.9 0 1 0 0 .1', 'M17 19.6a.9.9 0 1 0 0 .1'],
	search: ['M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13z', 'M15.3 15.3 20 20'],
};
export const HEADER_ICONS = Object.fromEntries(
	(Object.keys(HEADER_PATHS) as HeaderIconName[]).map((name) => [name, svgIcon(HEADER_PATHS[name], { size: 24, strokeWidth: 1.75, className: `me-icon me-icon--${name}` })]),
) as Record<HeaderIconName, string>;

// Patička (24 px, stroke 1.75)
export type FooterIconName = 'facebook' | 'instagram' | 'youtube' | 'phone' | 'mail' | 'clock' | 'chevron';
const FOOTER_PATHS: Record<FooterIconName, readonly string[]> = {
	facebook: ['M14.5 20v-7.5h2.6l.4-3h-3V7.7c0-.9.3-1.4 1.5-1.4h1.6V3.6c-.3 0-1.2-.1-2.3-.1-2.3 0-3.8 1.4-3.8 3.9v2.1H9v3h2.5V20'],
	instagram: ['M8 3h8a5 5 0 0 1 5 5v8a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5V8a5 5 0 0 1 5-5z', 'M12 8.2a3.8 3.8 0 1 0 0 7.6 3.8 3.8 0 0 0 0-7.6z', 'M17.2 6.8h.01'],
	youtube: ['M3 8.5A3.5 3.5 0 0 1 6.5 5h11A3.5 3.5 0 0 1 21 8.5v7a3.5 3.5 0 0 1-3.5 3.5h-11A3.5 3.5 0 0 1 3 15.5v-7z', 'M10 9.5v5l4.5-2.5-4.5-2.5z'],
	phone: ['M5 4h3.5l1.5 4-2 1.3a11 11 0 0 0 5.7 5.7L15 13l4 1.5V18a2 2 0 0 1-2 2A13 13 0 0 1 3 6a2 2 0 0 1 2-2z'],
	mail: ['M4 5h16a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z', 'M3.5 6.5 12 13l8.5-6.5'],
	clock: ['M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z', 'M12 7.5V12l3 2'],
	chevron: ['M6 9.5l6 6 6-6'],
};
export const FOOTER_ICONS = Object.fromEntries(
	(Object.keys(FOOTER_PATHS) as FooterIconName[]).map((name) => [name, svgIcon(FOOTER_PATHS[name], { size: 24, strokeWidth: 1.75, className: `me-icon me-icon--${name}` })]),
) as Record<FooterIconName, string>;

// Logo v patičce (šestiúhelník, list, jiskra), zdroj ~/Desktop/BioForge/logo/bioforge-icon.svg. Barvy dává CSS.
const LOGO_ICON_LINES =
	'M5.46 148V218.75L128 289.5L250.54 218.75V77.25L128 6.5C70 40 5.46 70 5.46 148M128 6.5V82C128 128 70 148 5.46 148' +
	'M13.46 140C45 105 70 70 98 52M70.84 148V181L128 214L185.16 181V115L128 82M185.16 115L250.54 77.25' +
	'M185.16 181L250.54 218.75M128 214V289.5M70.84 181L5.46 218.75M156.58 98.5L189.27 41.88M185.16 148H250.54' +
	'M156.58 197.5L189.27 254.12M99.42 197.5L66.73 254.13M70.84 148H5.46';
const LOGO_ICON_STAR = 'M128 106C131.52 135.92 142.08 146.48 172 150C142.08 153.52 131.52 164.08 128 194C124.48 164.08 113.92 153.52 84 150C113.92 146.48 124.48 135.92 128 106Z';
export const ICON_LOGO = svgIcon([pathMarkup(LOGO_ICON_LINES, { class: 'me-footer__logo-lines' }), pathMarkup(LOGO_ICON_STAR, { class: 'me-footer__logo-star' })], {
	viewBox: '0 0 256 296',
	className: 'me-footer__logo-icon',
});

// Detail produktu: doprava a platba (24 px bez width/height, velikost dává CSS)
export type TrustIconName = 'truck' | 'wallet';
const TRUST_PATHS: Record<TrustIconName, readonly string[]> = {
	truck: ['M3 6h11v10H3z', 'M14 9h4l3 3v4h-7', 'M7 19a1.75 1.75 0 1 0 0-3.5A1.75 1.75 0 0 0 7 19z', 'M17 19a1.75 1.75 0 1 0 0-3.5A1.75 1.75 0 0 0 17 19z'],
	wallet: ['M3 7a2 2 0 0 1 2-2h13v4', 'M3 7v10a2 2 0 0 0 2 2h14a1 1 0 0 0 1-1V10a1 1 0 0 0-1-1H5a2 2 0 0 1-2-2z', 'M16 14h2'],
};
export const TRUST_ICONS = Object.fromEntries(
	(Object.keys(TRUST_PATHS) as TrustIconName[]).map((name) => [name, svgIcon(TRUST_PATHS[name], { strokeWidth: 1.75, className: 'me-trust__icon' })]),
) as Record<TrustIconName, string>;

// Lišta dopravy zdarma v košíku
export const ICON_FREE_SHIPPING_TRUCK = svgIcon(['M2.5 6.5h10.5v9H2.5z', 'M13 9.5h4l3.5 3.5v2.5H13', 'M7 19.2a1.7 1.7 0 1 0 0-.1', 'M17 19.2a1.7 1.7 0 1 0 0-.1'], {
	size: 28,
	strokeWidth: 1.75,
	className: 'me-free-shipping__icon',
});

// Zákaznická podpora: sluchátko s mikrofonem
export const ICON_HEADSET = svgIcon(['M4 14v-2a8 8 0 0 1 16 0v2', 'M4 14h2.5v4.5H5A1 1 0 0 1 4 17.5V14z', 'M20 14h-2.5v4.5H19a1 1 0 0 0 1-1V14z', 'M18 18.5c0 1.4-1.5 2-4 2'], {
	strokeWidth: 1.75,
	className: 'me-support__placeholder-icon',
});

// Blog: zástupná kniha bez fotky (dekoraci skrývá rodič)
export const ICON_BLOG_PLACEHOLDER = svgIcon('M4 4h6a2 2 0 0 1 2 2v14a2 2 0 0 0-2-2H4zM20 4h-6a2 2 0 0 0-2 2v14a2 2 0 0 1 2-2h6z', { ariaHidden: false, className: 'me-blog__placeholder' });

// Toolbar kategorie
export const ICON_FILTER = svgIcon('M3 5h18l-7 8v6l-4 2v-8z', { size: 18, strokeWidth: 2, className: 'me-cat-toolbar__icon' });
export const ICON_CHEVRON_DOWN = svgIcon('M6 9l6 6 6-6', { size: 16, strokeWidth: 2.2, className: 'me-cat-toolbar__chevron' });
export const ICON_CLOSE = svgIcon('M6 6l12 12M18 6L6 18', { size: 22, strokeWidth: 2.2, linejoin: false });
