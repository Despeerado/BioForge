import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { HEADER_ICONS } from '../../src/core/icons';
import { buildAccountAction, cartLabel, decorateCart, initHeaderActions, isLoggedIn, readCartCount, readCartPrice, setFavoritesCount } from '../../src/components/header-actions';

const CART_EMPTY = `<a href="/kosik/" class="btn btn-icon toggle-window cart-count" data-target="cart"><span class="sr-only">Nákupní košík</span><span class="cart-price visible-lg-inline-block">Prázdný košík</span></a>`;
const CART_FULL = (count: number, price: string): string =>
	`<a href="/kosik/" class="btn btn-icon toggle-window cart-count full" data-target="cart"><span class="sr-only">Nákupní košík</span><span class="cart-price visible-lg-inline-block">\n  ${price}\n</span><i data-testid="headerCartCount">${count}</i></a>`;

function page(cart: string, topBar = '<button class="top-nav-button top-nav-button-login toggle-window" data-target="login">Přihlášení</button>'): void {
	document.body.innerHTML = `<div class="top-navigation-bar"><div class="top-navigation-tools">${topBar}</div></div>
		<header id="header"><div class="header-top"><div class="search"><form class="search-form"><fieldset>
			<input type="search" class="search-input" placeholder="Napište, co hledáte"><button type="submit" class="btn btn-default">Hledat</button>
		</fieldset></form></div><div class="navigation-buttons">${cart}</div></div></header>`;
}

beforeEach(() => {
	document.documentElement.removeAttribute('data-me-header-actions');
});

afterEach(() => {
	document.body.innerHTML = '';
});

describe('ikony hlavičky', () => {
	it('vloží dekorativní SVG 24 px', () => {
		const host = document.createElement('span');
		host.insertAdjacentHTML('beforeend', HEADER_ICONS.heart);
		const svg = host.querySelector('svg') as SVGSVGElement;
		expect(svg.getAttribute('viewBox')).toBe('0 0 24 24');
		expect(svg.getAttribute('aria-hidden')).toBe('true');
		expect(svg.classList.contains('me-icon--heart')).toBe(true);
		expect(svg.querySelectorAll('path').length).toBeGreaterThan(0);
	});
});

describe('readCartCount a readCartPrice', () => {
	it('prázdný košík: 0 a bez ceny', () => {
		document.body.innerHTML = CART_EMPTY;
		const cart = document.querySelector('a.cart-count');
		expect(readCartCount(cart)).toBe(0);
		expect(readCartPrice(cart)).toBe('');
	});

	it('plný košík: počet z odznaku a ořezaná cena', () => {
		document.body.innerHTML = CART_FULL(3, '1 598 Kč');
		const cart = document.querySelector('a.cart-count');
		expect(readCartCount(cart)).toBe(3);
		expect(readCartPrice(cart)).toBe('1 598 Kč');
	});

	it('null element nespadne', () => {
		expect(readCartCount(null)).toBe(0);
		expect(readCartPrice(null)).toBe('');
	});
});

describe('cartLabel', () => {
	it.each([
		[0, '', 'Nákupní košík, prázdný'],
		[1, '799 Kč', 'Nákupní košík, 1 kus, 799 Kč'],
		[2, '1 598 Kč', 'Nákupní košík, 2 kusy, 1 598 Kč'],
		[5, '', 'Nákupní košík, 5 kusů'],
	])('%i ks, cena "%s"', (count, price, expected) => {
		expect(cartLabel(count, price)).toBe(expected);
	});
});

describe('účet', () => {
	it('nepřihlášený: tlačítko, které otevře přihlašovací okno Shoptetu', () => {
		page(CART_EMPTY);
		expect(isLoggedIn(document)).toBe(false);
		const action = buildAccountAction(document);
		expect(action.tagName).toBe('BUTTON');
		expect(action.classList.contains('toggle-window')).toBe(true);
		expect(action.dataset.target).toBe('login');
	});

	it('přihlášený: odkaz do klientské sekce', () => {
		page(CART_EMPTY, '<a class="top-nav-button top-nav-button-account" href="/klient/">Můj účet</a>');
		expect(isLoggedIn(document)).toBe(true);
		const action = buildAccountAction(document);
		expect(action.tagName).toBe('A');
		expect(action.getAttribute('href')).toBe('/klient/');
	});
});

describe('Oblíbené', () => {
	it('je odkaz na /oblibene/ a počáteční počet bere z úložiště', () => {
		window.localStorage.setItem('me-favorites', JSON.stringify({ v: 1, ids: ['46', '52'] }));
		page(CART_EMPTY);
		initHeaderActions();
		const link = document.querySelector<HTMLAnchorElement>('a[data-me-favorites]');
		expect(link?.getAttribute('href')).toBe('/oblibene/');
		expect(document.querySelector('[data-me-favorites-badge]')?.textContent).toBe('2');
		expect(link?.getAttribute('aria-label')).toBe('Oblíbené, 2');
		window.localStorage.clear();
	});

	it('počet zobrazí v odznaku a v aria-label, nula ho skryje', () => {
		page(CART_EMPTY);
		initHeaderActions();
		const button = document.querySelector<HTMLElement>('[data-me-favorites]');
		const badge = document.querySelector<HTMLElement>('[data-me-favorites-badge]');
		expect(button?.getAttribute('aria-label')).toBe('Oblíbené');
		expect(badge?.hidden).toBe(true);

		setFavoritesCount(4);
		expect(badge?.textContent).toBe('4');
		expect(badge?.hidden).toBe(false);
		expect(button?.getAttribute('aria-label')).toBe('Oblíbené, 4');

		document.dispatchEvent(new CustomEvent('me:favorites-count', { detail: { count: 0 } }));
		expect(badge?.hidden).toBe(true);
	});
});

describe('decorateCart', () => {
	it('je idempotentní a drží popisek podle stavu košíku', () => {
		page(CART_FULL(2, '1 598 Kč'));
		const cart = document.querySelector<HTMLElement>('a.cart-count') as HTMLElement;
		decorateCart(cart);
		decorateCart(cart);
		expect(cart.querySelectorAll('.me-icon--cart').length).toBe(1);
		expect(cart.classList.contains('me-has-items')).toBe(true);
		expect(cart.getAttribute('aria-label')).toBe('Nákupní košík, 2 kusy, 1 598 Kč');
	});
});

describe('initHeaderActions', () => {
	it('doplní placeholder, ikonu hledání a akce před košík, jen jednou', () => {
		page(CART_EMPTY);
		initHeaderActions();
		initHeaderActions();
		expect(document.querySelector<HTMLInputElement>('.search-input')?.placeholder).toBe('Hledat protein, kreatin, vitamín…');
		expect(document.querySelector('.search-form button .me-icon--search')).not.toBeNull();
		expect(document.querySelector('.search-form button')?.getAttribute('aria-label')).toBe('Hledat');
		const actions = [...document.querySelectorAll('.navigation-buttons > .me-header-action')].map((el) => el.className);
		expect(actions).toHaveLength(3);
		expect(actions[0]).toContain('--favorites');
		expect(actions[1]).toContain('--account');
		expect(actions[2]).toContain('--cart');
		expect(document.documentElement.hasAttribute('data-me-header-actions')).toBe(true);
	});

	it('po přepsání košíku Shoptetem doplní ikonu a popisek znovu', async () => {
		page(CART_EMPTY);
		initHeaderActions();
		const buttons = document.querySelector('.navigation-buttons') as HTMLElement;
		const old = buttons.querySelector('a.cart-count') as HTMLElement;
		old.outerHTML = CART_FULL(1, '799 Kč');
		await Promise.resolve();
		const cart = buttons.querySelector('a.cart-count') as HTMLElement;
		expect(cart.querySelectorAll('.me-icon--cart').length).toBe(1);
		expect(cart.getAttribute('aria-label')).toBe('Nákupní košík, 1 kus, 799 Kč');
	});

	it('bez navigation-buttons (objednávka) nespadne, hledání upraví', () => {
		document.body.innerHTML = '<header id="header"><form class="search-form"><input type="search"></form></header>';
		expect(() => initHeaderActions()).not.toThrow();
		expect(document.querySelector<HTMLInputElement>('input')?.placeholder).toContain('Hledat');
	});
});

describe('initHeaderActions v objednávce', () => {
	afterEach(() => {
		document.body.className = '';
		document.documentElement.removeAttribute('data-me-header-actions');
	});

	it('hlavička bez odkazu košíku dostane Oblíbené a Účet jen v objednávce', () => {
		page('');
		initHeaderActions();
		expect(document.querySelector('.me-header-action--favorites')).toBeNull();
		document.body.className = 'ordering-process';
		page('');
		initHeaderActions();
		initHeaderActions();
		expect(document.querySelectorAll('.me-header-action--favorites')).toHaveLength(1);
		expect(document.querySelectorAll('.me-header-action--account')).toHaveLength(1);
	});
});
