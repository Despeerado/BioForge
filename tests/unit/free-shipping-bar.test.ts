import { afterEach, describe, expect, it } from 'vitest';
import { buildFreeShippingBar, initFreeShippingBar, parseCzk, progressPercent, readFreeShippingState } from '../../src/components/free-shipping-bar';
import { initEmptyCart } from '../../src/components/empty-cart';

const nbsp = ' ';

function cart(total: string, extra: string): string {
	return `<main><div class="cart-inner"><div class="cart-row">
		<div class="cart-content"><ol class="cart-header"><li>Košík</li></ol><table class="cart-table"></table>
			<div class="cart-summary"><div class="extras-wrapper">${extra}</div></div></div>
		<div class="summary-wrapper"><strong data-testid="recapFullPrice">${total}</strong></div>
	</div></div></main>`;
}

const REMAINING = `<div class="extra delivery"><span>Objednejte ještě za <strong>1${nbsp}121 Kč</strong> a budete mít dopravu <strong>ZDARMA</strong>.</span></div>`;
const FREE = '<div class="extra delivery"><span><strong>Dopravu máte zdarma!</strong></span></div>';

afterEach(() => {
	document.body.innerHTML = '';
});

describe('parseCzk', () => {
	it('čte částky s nezlomitelnými mezerami a desetinnou čárkou', () => {
		expect(parseCzk(`1${nbsp}121 Kč`)).toBe(1121);
		expect(parseCzk('379 Kč')).toBe(379);
		expect(parseCzk('1 516,50 Kč')).toBe(1516.5);
	});

	it('bez čísla vrací null', () => {
		expect(parseCzk('Zdarma')).toBeNull();
		expect(parseCzk(null)).toBeNull();
	});
});

describe('readFreeShippingState', () => {
	it('bere zbývající částku z nativního bloku a práh dopočítá', () => {
		document.body.innerHTML = cart('379 Kč', REMAINING);
		expect(readFreeShippingState(document)).toEqual({ total: 379, remaining: 1121, threshold: 1500 });
	});

	it('nativní „Dopravu máte zdarma!“ znamená zbývá 0', () => {
		document.body.innerHTML = cart(`1${nbsp}516 Kč`, FREE);
		expect(readFreeShippingState(document)?.remaining).toBe(0);
	});

	it('bez nativního bloku počítá z FREE_SHIPPING_FROM', () => {
		document.body.innerHTML = cart('500 Kč', '');
		expect(readFreeShippingState(document)).toEqual({ total: 500, remaining: 1000, threshold: 1500 });
		expect(readFreeShippingState(document, 1000)?.remaining).toBe(500);
	});

	it('bez celkové ceny nic nevrací', () => {
		document.body.innerHTML = '<div></div>';
		expect(readFreeShippingState(document)).toBeNull();
	});
});

describe('progressPercent', () => {
	it('0 až 100 a po dosažení prahu 100', () => {
		expect(progressPercent({ total: 375, remaining: 1125, threshold: 1500 })).toBe(25);
		expect(progressPercent({ total: 2000, remaining: 0, threshold: 1500 })).toBe(100);
		expect(progressPercent({ total: 0, remaining: 1500, threshold: 1500 })).toBe(0);
	});
});

describe('buildFreeShippingBar', () => {
	it('zbývá X s progressbarem', () => {
		const bar = buildFreeShippingBar({ total: 379, remaining: 1121, threshold: 1500 });
		expect(bar.textContent).toContain('Do dopravy zdarma zbývá');
		expect(bar.querySelector('strong')?.textContent).toMatch(/1\s121\s?Kč/);
		const track = bar.querySelector('[role="progressbar"]');
		expect(track?.getAttribute('aria-valuenow')).toBe('25');
		expect((track?.firstElementChild as HTMLElement).style.getPropertyValue('--me-progress')).toBe('0.25');
		expect(bar.classList.contains('me-free-shipping--done')).toBe(false);
	});

	it('po dosažení hlásí dopravu zdarma', () => {
		const bar = buildFreeShippingBar({ total: 1600, remaining: 0, threshold: 1500 });
		expect(bar.textContent).toContain('Máte dopravu zdarma');
		expect(bar.classList.contains('me-free-shipping--done')).toBe(true);
		expect(bar.querySelector('[role="progressbar"]')?.getAttribute('aria-valuenow')).toBe('100');
	});
});

describe('initFreeShippingBar', () => {
	it('vloží lištu za kroky košíku a při opakování ji obnoví (idempotentní)', () => {
		document.body.innerHTML = cart('379 Kč', REMAINING);
		initFreeShippingBar();
		initFreeShippingBar();
		expect(document.querySelectorAll('.me-free-shipping')).toHaveLength(1);
		expect(document.querySelector('.cart-header + .me-free-shipping')).not.toBeNull();
	});

	it('po výměně obsahu košíku (Ajax) ukáže novou částku', () => {
		document.body.innerHTML = cart('379 Kč', REMAINING);
		initFreeShippingBar();
		document.body.innerHTML = cart(`1${nbsp}516 Kč`, FREE);
		initFreeShippingBar();
		expect(document.querySelector('.me-free-shipping')?.textContent).toContain('Máte dopravu zdarma');
	});

	it('mimo krok 1 košíku (bez tabulky položek) nic nedělá', () => {
		document.body.innerHTML = '<div class="cart-inner"><div class="cart-content"></div></div>';
		expect(initFreeShippingBar()).toBeNull();
		expect(document.querySelector('.me-free-shipping')).toBeNull();
	});
});

describe('initEmptyCart', () => {
	const EMPTY = '<div class="cart-inner cart-empty"><h1 class="cart-heading">Váš nákupní košík je prázdný</h1><div class="cart-row"></div></div>';

	it('vloží tlačítko na titulní stranu za nadpis, jednou', () => {
		document.body.innerHTML = EMPTY;
		const link = initEmptyCart();
		initEmptyCart();
		expect(link?.getAttribute('href')).toBe('/');
		expect(link?.textContent).toBe('Pokračovat v nákupu');
		expect(document.querySelectorAll('.me-empty-cart__cta')).toHaveLength(1);
		expect(document.querySelector('.cart-heading + .me-empty-cart__cta')).not.toBeNull();
	});

	it('v neprázdném košíku nic nevkládá', () => {
		document.body.innerHTML = cart('379 Kč', '');
		expect(initEmptyCart()).toBeNull();
	});
});
