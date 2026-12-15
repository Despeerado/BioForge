import { FREE_SHIPPING_FROM, formatCzk } from '../data/shop';

// Lišta „Do dopravy zdarma zbývá X“ s progress barem na začátku košíku (krok 1). Shoptet sám vypisuje zbývající
// částku v bloku `.extra.delivery` (Dárky a slevy, dole v košíku) a po dosažení hlásí „Dopravu máte zdarma!“.
// Komponenta bere nativní údaj jako zdroj pravdy: práh = celkem za zboží + zbývá. Bez nativního bloku počítá
// s FREE_SHIPPING_FROM z src/data/shop.ts. Po Ajaxu Shoptet vymění `.cart-content`, proto se lišta vkládá znovu
// při ShoptetDOMCartContentLoaded. Bez JS zůstává nativní blok. Styly: src/styles/pages/_cart.scss.

const BLOCK = 'me-free-shipping';
const SVG_NS = 'http://www.w3.org/2000/svg';
const TRUCK_PATHS = ['M2.5 6.5h10.5v9H2.5z', 'M13 9.5h4l3.5 3.5v2.5H13', 'M7 19.2a1.7 1.7 0 1 0 0-.1', 'M17 19.2a1.7 1.7 0 1 0 0-.1'];

export interface FreeShippingState {
	/** Celkem za zboží (Kč). */
	total: number;
	/** Zbývá do dopravy zdarma (Kč), 0 = doprava zdarma. */
	remaining: number;
	/** Práh dopravy zdarma (Kč). */
	threshold: number;
}

/** Částka z textu typu „1 121 Kč“ (nezlomitelné mezery, desetinná čárka); bez čísla vrací null. */
export function parseCzk(text: string | null | undefined): number | null {
	const cleaned = (text ?? '').replace(/[^\d,.]/g, '').replace(',', '.');
	if (!/\d/.test(cleaned)) return null;
	const value = Number.parseFloat(cleaned);
	return Number.isFinite(value) ? value : null;
}

/** Stav z DOM košíku: nativní `.extra.delivery` má přednost, jinak výpočet z celkové ceny a FREE_SHIPPING_FROM. */
export function readFreeShippingState(root: ParentNode, fallbackThreshold: number = FREE_SHIPPING_FROM): FreeShippingState | null {
	const total = parseCzk(root.querySelector('[data-testid="recapFullPrice"]')?.textContent);
	const native = root.querySelector('.extra.delivery');
	const nativeText = native?.textContent ?? '';
	const nativeRemaining = /ještě/i.test(nativeText) ? parseCzk(native?.querySelector('strong')?.textContent) : null;
	const nativeFree = native !== null && nativeRemaining === null && /zdarma/i.test(nativeText);

	if (total === null) return null;
	if (nativeFree) return { total, remaining: 0, threshold: fallbackThreshold };
	if (nativeRemaining !== null) return { total, remaining: nativeRemaining, threshold: total + nativeRemaining };
	return { total, remaining: Math.max(0, fallbackThreshold - total), threshold: fallbackThreshold };
}

/** Podíl splněného prahu v procentech (0 až 100, celé číslo). */
export function progressPercent(state: FreeShippingState): number {
	if (state.remaining <= 0) return 100;
	if (state.threshold <= 0) return 0;
	return Math.max(0, Math.min(100, Math.floor((state.total / state.threshold) * 100)));
}

function createTruck(): SVGSVGElement {
	const svg = document.createElementNS(SVG_NS, 'svg');
	for (const [name, value] of Object.entries({
		viewBox: '0 0 24 24',
		width: '28',
		height: '28',
		fill: 'none',
		stroke: 'currentColor',
		'stroke-width': '1.75',
		'stroke-linecap': 'round',
		'stroke-linejoin': 'round',
		'aria-hidden': 'true',
		focusable: 'false',
	})) {
		svg.setAttribute(name, value);
	}
	svg.setAttribute('class', `${BLOCK}__icon`);
	for (const d of TRUCK_PATHS) {
		const path = document.createElementNS(SVG_NS, 'path');
		path.setAttribute('d', d);
		svg.append(path);
	}
	return svg;
}

export function buildFreeShippingBar(state: FreeShippingState): HTMLElement {
	const free = state.remaining <= 0;
	const percent = progressPercent(state);

	const root = document.createElement('div');
	root.className = `${BLOCK}${free ? ` ${BLOCK}--done` : ''}`;

	const text = document.createElement('p');
	text.className = `${BLOCK}__text`;
	if (free) {
		text.textContent = 'Máte dopravu zdarma';
	} else {
		text.append('Do dopravy zdarma zbývá ');
		const amount = document.createElement('strong');
		amount.textContent = formatCzk(state.remaining);
		text.append(amount);
	}

	const track = document.createElement('div');
	track.className = `${BLOCK}__track`;
	track.setAttribute('role', 'progressbar');
	track.setAttribute('aria-label', 'Postup k dopravě zdarma');
	track.setAttribute('aria-valuemin', '0');
	track.setAttribute('aria-valuemax', '100');
	track.setAttribute('aria-valuenow', String(percent));
	track.setAttribute('aria-valuetext', free ? 'Doprava zdarma' : `Zbývá ${formatCzk(state.remaining)}`);
	const fill = document.createElement('span');
	fill.className = `${BLOCK}__fill`;
	// Poměr 0 až 1 pro transform: scaleX (animace bez přepočtu layoutu)
	fill.style.setProperty('--me-progress', String(percent / 100));
	track.append(fill);

	const body = document.createElement('div');
	body.className = `${BLOCK}__body`;
	body.append(text, track);
	root.append(createTruck(), body);
	return root;
}

/** Vloží (nebo obnoví) lištu za kroky košíku. Vrací lištu, nebo null mimo krok 1 košíku. */
export function initFreeShippingBar(doc: Document = document): HTMLElement | null {
	const content = doc.querySelector<HTMLElement>('.cart-content:has(> .cart-table)');
	if (!content) return null;
	const state = readFreeShippingState(content.closest('.cart-inner') ?? doc);
	if (!state) return null;

	const bar = buildFreeShippingBar(state);
	const existing = content.querySelector<HTMLElement>(`:scope > .${BLOCK}`);
	if (existing) {
		existing.replaceWith(bar);
	} else {
		const anchor = content.querySelector('.cart-header');
		if (anchor) anchor.after(bar);
		else content.prepend(bar);
	}
	return bar;
}
