import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildFill, FILL_MAX, rankFillers, readCandidate, readCartPaths } from '../../src/components/free-shipping-fill';
import { initFreeShippingBar } from '../../src/components/free-shipping-bar';
import type { CardMap } from '../../src/core/catalog';

type Catalog = typeof import('../../src/core/catalog');

const FORM = (id: string): string =>
	`<form action="/action/Cart/addCartItem/" method="post" class="pr-action"><input type="hidden" name="productId" value="${id}"><button type="submit" class="btn btn-cart add-to-cart-button"><span>Do košíku</span></button></form>`;

// Karta jako ve výpisu: `variants` = bez formuláře (odkaz Detail)
function card(id: string, name: string, price: number, variants = false): HTMLElement {
	const box = document.createElement('div');
	box.innerHTML = `<div class="product"><div class="p" data-micro-product-id="${id}"><a href="/p-${id}/" class="image"><img src="data:," data-src="/img-${id}.png" alt="${name}" width="423"></a><a href="/p-${id}/" class="name"><span data-testid="productCardName">${name}</span></a><div data-micro="offer" data-micro-price="${price}.00"><div class="p-tools">${variants ? `<a href="/p-${id}/" class="btn">Detail</a>` : FORM(id)}</div></div></div></div>`;
	return box.firstElementChild as HTMLElement;
}

const cards = (...list: HTMLElement[]): CardMap => new Map(list.map((item) => [item.querySelector('.p')!.getAttribute('data-micro-product-id')!, item]));
const names = (list: ReadonlyArray<{ name: string }>): string[] => list.map((item) => item.name);

const CART = (total: string, extra: string, rows = '<tr><td><a href="/p-1/" class="main-link">Jedna</a></td></tr>'): string =>
	`<main><div class="cart-inner"><div class="cart-row"><div class="cart-content"><ol class="cart-header"><li>Košík</li></ol><table class="cart-table"><tbody>${rows}</tbody></table><div class="cart-summary"><div class="extras-wrapper">${extra}</div></div></div><div class="summary-wrapper"><strong data-testid="recapFullPrice">${total}</strong></div></div></div></main>`;
const REMAINING = '<div class="extra delivery"><span>Objednejte ještě za <strong>1 000 Kč</strong> a budete mít dopravu <strong>ZDARMA</strong>.</span></div>';
const FREE = '<div class="extra delivery"><span><strong>Dopravu máte zdarma!</strong></span></div>';

const flush = async (): Promise<void> => {
	for (let i = 0; i < 4; i += 1) await new Promise((resolve) => setTimeout(resolve, 0));
};

describe('readCartPaths a readCandidate', () => {
	it('cesty z tabulky košíku s koncovým lomítkem', () => {
		document.body.innerHTML = CART('500 Kč', REMAINING, '<tr><td><a href="/p-1/">a</a></td><td><a href="https://localhost/p-2">b</a></td></tr>');
		expect([...readCartPaths(document)]).toEqual(['/p-1/']);
		document.body.innerHTML = CART('500 Kč', REMAINING, `<tr><td><a href="${window.location.origin}/p-2">b</a></td></tr>`);
		expect([...readCartPaths(document)]).toEqual(['/p-2/']);
	});

	it('karta s formulářem má pevnou cenu, bez formuláře je to varianta; bez ceny null', () => {
		expect(readCandidate(card('1', 'Jedna', 279))).toMatchObject({ price: 279, hasVariants: false, path: '/p-1/', name: 'Jedna' });
		expect(readCandidate(card('2', 'Dvě', 799, true))?.hasVariants).toBe(true);
		const broken = card('3', 'Tři', 100);
		broken.querySelector('[data-micro-price]')!.removeAttribute('data-micro-price');
		expect(readCandidate(broken)).toBeNull();
	});
});

describe('rankFillers', () => {
	const all = cards(card('1', 'A 100', 100), card('2', 'B 350', 350), card('3', 'C 500', 500), card('4', 'D 800', 800), card('5', 'E 200', 200), card('6', 'F 1200', 1200));

	it('nejdřív nejlevnější, který pokryje zbytek, pak nejdražší z těch, které ho nepokryjí', () => {
		expect(names(rankFillers(all, 450, new Set()))).toEqual(['C 500', 'D 800', 'F 1200']);
		expect(names(rankFillers(all, 1500, new Set()))).toEqual(['F 1200', 'D 800', 'C 500']);
		expect(names(rankFillers(all, 120, new Set()))).toEqual(['E 200', 'B 350', 'C 500']);
	});

	it('vynechá produkty z košíku a drží maximum', () => {
		expect(names(rankFillers(all, 450, new Set(['/p-3/'])))).toEqual(['D 800', 'F 1200', 'B 350'].slice(0, FILL_MAX));
		expect(rankFillers(all, 450, new Set(), 2)).toHaveLength(2);
	});
});

describe('buildFill', () => {
	it('produkt bez variant má formulář Přidat, produkt s variantami odkaz na detail', () => {
		const picked = rankFillers(cards(card('1', 'Pevný', 400), card('2', 'Varianty', 600, true)), 350, new Set());
		const section = buildFill(picked, 350);
		expect(section.querySelector('h2')?.textContent).toBe('Doplňte do dopravy zdarma');
		const items = [...section.querySelectorAll('.me-fill__item')];
		expect(items).toHaveLength(2);
		expect(items[0]?.querySelector('form.me-fill__form button')?.textContent).toBe('Přidat');
		expect(items[0]?.querySelector('input[name="productId"]')?.getAttribute('value')).toBe('1');
		expect(items[0]?.querySelector('.me-fill__price')?.textContent).toMatch(/400/);
		expect(items[1]?.querySelector('.me-fill__price')?.textContent).toMatch(/^od /);
		expect(items[1]?.querySelector('a.me-fill__choose')?.getAttribute('href')).toBe('/p-2/');
		expect(items[1]?.querySelector('form')).toBeNull();
		expect(items[0]?.querySelector('img')?.getAttribute('src')).toBe('/img-1.png');
	});
});

describe('initFreeShippingFill', () => {
	let loadCards: ReturnType<typeof vi.fn>;

	beforeEach(async () => {
		vi.resetModules();
		loadCards = vi.fn(() => Promise.resolve(cards(card('1', 'V košíku', 300), card('2', 'Dva', 1000), card('3', 'Tři', 400))));
		vi.doMock('../../src/core/catalog', async (original) => ({ ...(await original<Catalog>()), loadCards }));
	});

	afterEach(() => {
		vi.doUnmock('../../src/core/catalog');
		document.body.innerHTML = '';
	});

	it('vloží kostru pod tabulku košíku a po načtení ji nahradí návrhy bez produktů z košíku', async () => {
		const mod = await import('../../src/components/free-shipping-fill');
		document.body.innerHTML = CART('500 Kč', REMAINING);
		const section = mod.initFreeShippingFill(initFreeShippingBar());
		expect(section?.previousElementSibling?.classList.contains('cart-table')).toBe(true);
		expect(section?.dataset.meFillState).toBe('loading');
		await flush();
		const names = [...document.querySelectorAll('.me-fill__name')].map((node) => node.textContent);
		expect(names).toEqual(['Dva', 'Tři']);
		expect(document.querySelectorAll('.me-fill')).toHaveLength(1);
		expect(document.querySelector('.me-fill')?.previousElementSibling?.classList.contains('cart-table')).toBe(true);
	});

	it('při dosažené dopravě zdarma blok neexistuje a starý se odstraní', async () => {
		const mod = await import('../../src/components/free-shipping-fill');
		document.body.innerHTML = CART('500 Kč', REMAINING);
		mod.initFreeShippingFill(initFreeShippingBar());
		await flush();
		document.body.innerHTML = CART('1 600 Kč', FREE);
		document.body.querySelector('.cart-content')!.insertAdjacentHTML('afterbegin', '<section class="me-fill"></section>');
		expect(mod.initFreeShippingFill(initFreeShippingBar())).toBeNull();
		expect(document.querySelector('.me-fill')).toBeNull();
	});

	it('chyba sítě nebo prázdný výběr blok odstraní', async () => {
		const mod = await import('../../src/components/free-shipping-fill');
		loadCards.mockReturnValueOnce(Promise.reject(new Error('offline')));
		document.body.innerHTML = CART('500 Kč', REMAINING);
		mod.initFreeShippingFill(initFreeShippingBar());
		await flush();
		expect(document.querySelector('.me-fill')).toBeNull();
	});

	it('bez lišty nic nevloží', async () => {
		const mod = await import('../../src/components/free-shipping-fill');
		document.body.innerHTML = '<div class="cart-content"></div>';
		expect(mod.initFreeShippingFill(null)).toBeNull();
	});
});
