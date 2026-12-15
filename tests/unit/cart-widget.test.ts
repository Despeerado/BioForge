import { afterEach, describe, expect, it } from 'vitest';
import { EMPTY_WIDGET_CTA, initCartWidget, isWidgetEmpty, syncCartWidget } from '../../src/components/cart-widget';

const ITEM = '<div class="cart-widget-product" data-micro="cartItem"><div class="cart-widget-product-name"><strong><a href="/a/">A</a></strong><span>449 Kč</span></div></div>';
const EMPTY = '<div class="cart-widget-product" data-testid="cartTitle">Váš nákupní košík je prázdný</div>';

function page(items: string, price = '728 Kč'): void {
	const cart = price
		? `<a href="/kosik/" class="cart-count full"><span class="cart-price">\n ${price}\n</span><i>2</i></a>`
		: '<a href="/kosik/" class="cart-count"><span class="cart-price">Prázdný košík</span></a>';
	document.body.innerHTML = `<header id="header"><div class="navigation-buttons">${cart}</div></header>
		<div id="cart-widget" class="popup-widget cart-widget"><div class="place-cart-here"><div class="cart-widget-products-inner">${items}</div></div>
		<div class="cart-widget-button"><a href="/kosik/" class="btn btn-conversion">Pokračovat do košíku</a></div></div>`;
}

const widget = (): HTMLElement => document.querySelector<HTMLElement>('#cart-widget') as HTMLElement;

afterEach(() => {
	document.body.innerHTML = '';
});

describe('isWidgetEmpty', () => {
	it('rozliší prázdný a plný widget', () => {
		page(EMPTY, '');
		expect(isWidgetEmpty(widget())).toBe(true);
		page(ITEM);
		expect(isWidgetEmpty(widget())).toBe(false);
	});
});

describe('syncCartWidget', () => {
	it('plný widget dostane řádek Celkem s cenou z hlavičky', () => {
		page(ITEM);
		syncCartWidget();
		const total = widget().querySelector('.me-cart-widget__total');
		expect(total?.querySelector('.me-cart-widget__total-label')?.textContent).toBe('Celkem');
		expect(total?.querySelector('.me-cart-widget__total-value')?.textContent).toBe('728 Kč');
		expect(widget().classList.contains('me-cart-widget--empty')).toBe(false);
		expect(widget().querySelector('.btn')?.getAttribute('href')).toBe('/kosik/');
	});

	it('je idempotentní', () => {
		page(ITEM);
		syncCartWidget();
		syncCartWidget();
		expect(widget().querySelectorAll('.me-cart-widget__total').length).toBe(1);
	});

	it('prázdný widget přepne tlačítko a bez součtu', () => {
		page(EMPTY, '');
		syncCartWidget();
		const button = widget().querySelector('.btn');
		expect(widget().classList.contains('me-cart-widget--empty')).toBe(true);
		expect(button?.textContent).toBe(EMPTY_WIDGET_CTA.text);
		expect(button?.getAttribute('href')).toBe(EMPTY_WIDGET_CTA.href);
		expect(widget().querySelector('.me-cart-widget__total')).toBeNull();
	});

	it('po naplnění košíku vrátí původní tlačítko a doplní součet', () => {
		page(EMPTY, '');
		syncCartWidget();
		document.querySelector('.cart-widget-products-inner')!.innerHTML = ITEM;
		document.querySelector('a.cart-count')!.classList.add('full');
		document.querySelector('.cart-price')!.textContent = '449 Kč';
		syncCartWidget();
		const button = widget().querySelector('.btn');
		expect(button?.textContent).toBe('Pokračovat do košíku');
		expect(button?.getAttribute('href')).toBe('/kosik/');
		expect(widget().querySelector('.me-cart-widget__total-value')?.textContent).toBe('449 Kč');
	});

	it('bez widgetu nic nedělá', () => {
		document.body.innerHTML = '<div></div>';
		expect(() => syncCartWidget()).not.toThrow();
	});
});

describe('initCartWidget', () => {
	it('inicializuje jen jednou a reaguje na změnu obsahu', async () => {
		page(EMPTY, '');
		initCartWidget();
		initCartWidget();
		expect(widget().dataset.meCartWidget).toBe('1');
		document.querySelector('a.cart-count')!.classList.add('full');
		document.querySelector('.cart-price')!.textContent = '449 Kč';
		document.querySelector('.cart-widget-products-inner')!.innerHTML = ITEM;
		await Promise.resolve();
		await new Promise((resolve) => setTimeout(resolve, 0));
		expect(widget().querySelectorAll('.me-cart-widget__total').length).toBe(1);
	});
});
