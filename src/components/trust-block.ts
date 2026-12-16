import { TRUST_ICONS, type TrustIconName } from '../core/icons';
import { PAYMENT_METHODS, SHIPPING_METHODS } from '../data/contact';
import { FREE_SHIPPING_FROM, formatCzk } from '../data/shop';

// Dva řádky faktů pod tlačítkem Přidat do košíku na detailu produktu (doprava a platba, vrácení), bez panelu
// a nadpisu (rozhodnutí 2026-12-14). Jen údaje, které e-shop opravdu nabízí
// (doprava zdarma od částky, platby a dopravci z src/data, zákonná lhůta 14 dnů pro vrácení).
// Žádné sliby o rychlosti odeslání. Bez JS blok nevznikne (nic se neslibuje) a CSS rezervuje jeho místo
// jen při zapnutém skriptování. Styly: src/styles/components/_trust-block.scss.

const BLOCK = 'me-trust';
const RETURN_DAYS = 14;
const SHIPPING_SHOWN = 3;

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
		li.insertAdjacentHTML('beforeend', TRUST_ICONS[item.icon]);
		li.append(text);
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
