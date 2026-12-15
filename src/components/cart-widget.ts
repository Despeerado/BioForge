// Widget košíku v hlavičce (nativní `#cart-widget`): Shoptet v něm nemá součet a v prázdném stavu vede
// tlačítko do prázdného košíku. Komponenta doplní řádek "Celkem" (cena z nativního odkazu košíku v hlavičce)
// a v prázdném stavu přepne tlačítko na "Pokračovat v nákupu". Bez JS zůstává nativní widget.
// Styly: src/styles/components/_header-popups.scss.

import { onShoptet } from '../core/shoptet';
import { readCartPrice } from './header-actions';

const BLOCK = 'me-cart-widget';
const EMPTY_CLASS = `${BLOCK}--empty`;

export const EMPTY_WIDGET_CTA = { text: 'Pokračovat v nákupu', href: '/sortiment/' };

/** Widget je prázdný, když Shoptet místo položek vypíše jen hlášku `cartTitle`. */
export function isWidgetEmpty(widget: Element): boolean {
	return widget.querySelector('.cart-widget-product[data-micro="cartItem"]') === null;
}

function setText(el: Element, text: string): void {
	if (el.textContent !== text) el.textContent = text;
}

function syncButton(widget: HTMLElement, empty: boolean): void {
	const button = widget.querySelector<HTMLAnchorElement>('.cart-widget-button .btn');
	if (!button) return;
	if (button.dataset.meOrigText === undefined) {
		button.dataset.meOrigText = button.textContent?.trim() ?? '';
		button.dataset.meOrigHref = button.getAttribute('href') ?? '';
	}
	const text = empty ? EMPTY_WIDGET_CTA.text : (button.dataset.meOrigText ?? '');
	const href = empty ? EMPTY_WIDGET_CTA.href : (button.dataset.meOrigHref ?? '');
	setText(button, text);
	if (button.getAttribute('href') !== href) button.setAttribute('href', href);
}

function syncTotal(widget: HTMLElement, empty: boolean, price: string): void {
	const holder = widget.querySelector<HTMLElement>('.cart-widget-button');
	if (!holder) return;
	let total = holder.querySelector<HTMLElement>(`:scope > .${BLOCK}__total`);
	if (empty || !price) {
		total?.remove();
		return;
	}
	if (!total) {
		total = widget.ownerDocument.createElement('div');
		total.className = `${BLOCK}__total`;
		const label = widget.ownerDocument.createElement('span');
		label.className = `${BLOCK}__total-label`;
		label.textContent = 'Celkem';
		const value = widget.ownerDocument.createElement('strong');
		value.className = `${BLOCK}__total-value`;
		total.append(label, value);
		holder.prepend(total);
	}
	const value = total.querySelector<HTMLElement>(`.${BLOCK}__total-value`);
	if (value) setText(value, price);
}

/** Přizpůsobí widget aktuálnímu obsahu košíku. Idempotentní, mění DOM jen při změně. */
export function syncCartWidget(doc: Document = document): void {
	const widget = doc.querySelector<HTMLElement>('#cart-widget');
	if (!widget) return;
	const empty = isWidgetEmpty(widget);
	widget.classList.toggle(EMPTY_CLASS, empty);
	syncButton(widget, empty);
	syncTotal(widget, empty, readCartPrice(doc.querySelector('#header a.cart-count')));
}

export function initCartWidget(doc: Document = document): void {
	const widget = doc.querySelector<HTMLElement>('#cart-widget');
	if (!widget || widget.dataset.meCartWidget === '1') return;
	widget.dataset.meCartWidget = '1';
	syncCartWidget(doc);

	const sync = (): void => syncCartWidget(doc);
	const observer = new MutationObserver(sync);
	observer.observe(widget, { childList: true, subtree: true });
	// Cena je v odkazu košíku v hlavičce, Shoptet ji obnovuje zvlášť od obsahu widgetu
	const cart = doc.querySelector('#header a.cart-count');
	if (cart) observer.observe(cart, { childList: true, subtree: true, characterData: true });
	for (const name of ['ShoptetDOMCartContentLoaded', 'ShoptetDOMCartCountUpdated', 'ShoptetCartUpdated'] as const) {
		onShoptet(name, sync);
	}
}
