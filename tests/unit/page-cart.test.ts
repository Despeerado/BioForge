import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { init } from '../../src/pages/cart';

const cart = (total: string, extra: string): string => `<div class="cart-inner"><div class="cart-content">
	<ol class="cart-header"></ol><table class="cart-table"></table><div class="extras-wrapper">${extra}</div></div>
	<strong data-testid="recapFullPrice">${total}</strong></div>`;

beforeEach(() => {
	vi.stubGlobal(
		'fetch',
		vi.fn(() => Promise.reject(new Error('offline'))),
	);
});

afterEach(() => {
	vi.unstubAllGlobals();
	document.body.innerHTML = '';
});

describe('pages/cart init', () => {
	it('vloží lištu a po ShoptetDOMCartContentLoaded ji obnoví podle nového obsahu', () => {
		document.body.innerHTML = cart('379 Kč', '<div class="extra delivery"><span>Objednejte ještě za <strong>1 121 Kč</strong></span></div>');
		init();
		expect(document.querySelector('.me-free-shipping')?.textContent).toContain('zbývá');

		document.body.innerHTML = cart('1 600 Kč', '<div class="extra delivery"><span><strong>Dopravu máte zdarma!</strong></span></div>');
		document.dispatchEvent(new CustomEvent('ShoptetDOMCartContentLoaded'));
		expect(document.querySelector('.me-free-shipping')?.textContent).toContain('Máte dopravu zdarma');
	});

	it('prázdný košík dostane tlačítko Pokračovat v nákupu', () => {
		document.body.innerHTML = '<div class="cart-inner cart-empty"><h1 class="cart-heading">Prázdný</h1></div>';
		init();
		expect(document.querySelector('.me-empty-cart__cta')?.getAttribute('href')).toBe('/');
	});
});
