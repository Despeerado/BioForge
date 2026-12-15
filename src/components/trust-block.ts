import { PAYMENT_METHODS, SHIPPING_METHODS } from '../data/contact';
import { FREE_SHIPPING_FROM, formatCzk } from '../data/shop';

// Dva řádky faktů pod tlačítkem Přidat do košíku na detailu produktu (doprava a platba, vrácení), bez panelu
// a nadpisu (rozhodnutí 2026-12-14). Jen údaje, které e-shop opravdu nabízí
// (doprava zdarma od částky, platby a dopravci z src/data, zákonná lhůta 14 dnů pro vrácení).
// Žádné sliby o rychlosti odeslání. Bez JS blok nevznikne (nic se neslibuje) a CSS rezervuje jeho místo
// jen při zapnutém skriptování. Styly: src/styles/components/_trust-block.scss.

const BLOCK = 'me-trust';
const SVG_NS = 'http://www.w3.org/2000/svg';
const RETURN_DAYS = 14;
const SHIPPING_SHOWN = 3;

type TrustIconName = 'truck' | 'wallet';

const ICON_PATHS: Record<TrustIconName, readonly string[]> = {
	truck: ['M3 6h11v10H3z', 'M14 9h4l3 3v4h-7', 'M7 19a1.75 1.75 0 1 0 0-3.5A1.75 1.75 0 0 0 7 19z', 'M17 19a1.75 1.75 0 1 0 0-3.5A1.75 1.75 0 0 0 17 19z'],
	wallet: ['M3 7a2 2 0 0 1 2-2h13v4', 'M3 7v10a2 2 0 0 0 2 2h14a1 1 0 0 0 1-1V10a1 1 0 0 0-1-1H5a2 2 0 0 1-2-2z', 'M16 14h2'],
};

export interface TrustItem {
	icon: TrustIconName;
	text: string;
}

/** Text o platbách: „Dobírka nebo bankovní převod předem“ (první slovo velkým, ostatní malým písmenem). */
export function paymentText(methods: readonly string[] = PAYMENT_METHODS): string {
	return methods.map((method, index) => (index === 0 ? method : method.charAt(0).toLowerCase() + method.slice(1))).join(' nebo ');
}

/** Dopravci: první tři jmenovitě, ostatní „a další“; u kratšího seznamu „A, B a C“. */
export function shippingText(methods: readonly string[] = SHIPPING_METHODS): string {
	const shown = methods.slice(0, SHIPPING_SHOWN);
	if (methods.length > shown.length) return `${shown.join(', ')} a další`;
	const last = shown.pop();
	if (!last) return '';
	return shown.length > 0 ? `${shown.join(', ')} a ${last}` : last;
}

export function trustItems(): TrustItem[] {
	const shipping = shippingText();
	const delivery = `Doprava zdarma od ${formatCzk(FREE_SHIPPING_FROM)}`;
	return [
		{ icon: 'truck', text: shipping ? `${delivery}. ${shipping}.` : `${delivery}.` },
		{ icon: 'wallet', text: `${paymentText()}. Vrácení zboží do ${RETURN_DAYS} dnů.` },
	];
}

function buildIcon(name: TrustIconName): SVGSVGElement {
	const svg = document.createElementNS(SVG_NS, 'svg');
	svg.setAttribute('viewBox', '0 0 24 24');
	svg.setAttribute('fill', 'none');
	svg.setAttribute('stroke', 'currentColor');
	svg.setAttribute('stroke-width', '1.75');
	svg.setAttribute('stroke-linecap', 'round');
	svg.setAttribute('stroke-linejoin', 'round');
	svg.setAttribute('aria-hidden', 'true');
	svg.setAttribute('focusable', 'false');
	svg.classList.add(`${BLOCK}__icon`);
	for (const d of ICON_PATHS[name]) {
		const path = document.createElementNS(SVG_NS, 'path');
		path.setAttribute('d', d);
		svg.append(path);
	}
	return svg;
}

export function buildTrustBlock(items: readonly TrustItem[] = trustItems()): HTMLElement {
	const root = document.createElement('div');
	root.className = BLOCK;
	root.dataset.meTrust = '';
	const list = document.createElement('ul');
	list.className = `${BLOCK}__list`;
	list.setAttribute('aria-label', 'Doprava a platba');
	for (const item of items) {
		const li = document.createElement('li');
		li.className = `${BLOCK}__item`;
		const text = document.createElement('span');
		text.className = `${BLOCK}__text`;
		text.textContent = item.text;
		li.append(buildIcon(item.icon), text);
		list.append(li);
	}
	root.append(list);
	return root;
}

/** Vloží blok za řádek množství a košíku (`.add-to-cart`). Idempotentní, bez řádku nedělá nic. */
export function initTrustBlock(root: ParentNode = document): HTMLElement | null {
	const anchor = root.querySelector<HTMLElement>('.p-detail .add-to-cart') ?? root.querySelector<HTMLElement>('.add-to-cart');
	if (!anchor) return null;
	const existing = anchor.parentElement?.querySelector<HTMLElement>(`:scope > .${BLOCK}`);
	if (existing) return existing;
	const block = buildTrustBlock();
	anchor.after(block);
	return block;
}
