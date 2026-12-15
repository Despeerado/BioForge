import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { trackGlobalListeners } from './helpers-listeners';

type Page = typeof import('../../src/pages/favorites');
type Store = typeof import('../../src/core/favorites');
let page: Page;
let store: Store;

trackGlobalListeners();

const CARD = (id: string): string =>
	`<div class="product"><div class="p" data-micro="product" data-micro-product-id="${id}"><a href="/p-${id}/" class="image"><img alt=""></a><a href="/p-${id}/" class="name"><span data-testid="productCardName">Produkt ${id}</span></a><div class="p-tools"><form action="/action/Cart/addCartItem/" method="post" class="pr-action"><input type="hidden" name="productId" value="${id}"><button type="submit" class="btn btn-cart add-to-cart-button">Do košíku</button></form></div></div></div>`;
const LISTING = `<html><body><div id="products" class="products products-page products-block">${['46', '52', '61'].map(CARD).join('')}</div></body></html>`;

const PAGE = `<div id="content"><article class="pageArticleDetail"><header><h1>Oblíbené</h1></header><div itemprop="about"><p class="me-favorites-intro">Úvod</p></div></article></div>`;

function mockFetch(impl: () => Promise<Response>): ReturnType<typeof vi.fn> {
	const spy = vi.fn(impl);
	vi.stubGlobal('fetch', spy);
	return spy;
}

const ok = (): Promise<Response> => Promise.resolve(new Response(LISTING, { status: 200 }));
const flush = async (): Promise<void> => {
	// Response.text() dokončí čtení až v další úloze
	for (let i = 0; i < 3; i += 1) await new Promise((resolve) => setTimeout(resolve, 0));
};

beforeEach(async () => {
	window.localStorage.clear();
	vi.resetModules();
	page = await import('../../src/pages/favorites');
	store = await import('../../src/core/favorites');
	document.body.innerHTML = PAGE;
	document.head.innerHTML = '';
});

afterEach(() => {
	vi.unstubAllGlobals();
});

describe('parseProductCards', () => {
	it('vybere karty podle data-micro-product-id', () => {
		const cards = page.parseProductCards(LISTING);
		expect([...cards.keys()]).toEqual(['46', '52', '61']);
	});
});

describe('unveilImages', () => {
	it('přenese data-src do src a odstraní data-src', () => {
		const card = document.createElement('div');
		card.innerHTML = '<img src="data:image/svg+xml,x" data-src="https://cdn.example/a.png" alt=""><img src="/b.png" alt="">';
		page.unveilImages(card);
		const [first, second] = [...card.querySelectorAll('img')];
		expect(first?.getAttribute('src')).toBe('https://cdn.example/a.png');
		expect(first?.hasAttribute('data-src')).toBe(false);
		expect(first?.loading).toBe('lazy');
		expect(second?.getAttribute('src')).toBe('/b.png');
	});

	it('karty vložené do seznamu mají obrázky odložené Shoptetem odkryté', async () => {
		store.addFavorite('46');
		mockFetch(() => Promise.resolve(new Response(LISTING.replace('<img alt="">', '<img src="data:," data-src="/real.png" alt="">'), { status: 200 })));
		page.init();
		await flush();
		expect(document.querySelector('.me-favorites .p img')?.getAttribute('src')).toBe('/real.png');
	});
});

describe('loadCards', () => {
	it('stáhne /sortiment/ s cookies a výsledek drží v paměti', async () => {
		const fetchSpy = mockFetch(ok);
		await page.loadCards(fetchSpy as unknown as typeof fetch);
		await page.loadCards(fetchSpy as unknown as typeof fetch);
		expect(fetchSpy).toHaveBeenCalledTimes(1);
		expect(fetchSpy).toHaveBeenCalledWith('/sortiment/', { credentials: 'include' });
	});

	it('chybný status je chyba', async () => {
		const fetchSpy = mockFetch(() => Promise.resolve(new Response('x', { status: 500 })));
		await expect(page.loadCards(fetchSpy as unknown as typeof fetch)).rejects.toThrow('HTTP 500');
	});
});

describe('ensureNoindex', () => {
	it('doplní meta robots noindex jen jednou', () => {
		page.ensureNoindex();
		page.ensureNoindex();
		const metas = document.head.querySelectorAll<HTMLMetaElement>('meta[name="robots"]');
		expect(metas).toHaveLength(1);
		expect(metas[0]?.content).toBe('noindex');
	});

	it('přepíše existující robots index', () => {
		document.head.innerHTML = '<meta name="robots" content="index,follow">';
		page.ensureNoindex();
		expect(document.head.querySelector<HTMLMetaElement>('meta[name="robots"]')?.content).toBe('noindex');
	});
});

describe('stránka Oblíbené', () => {
	it('prázdný stav: text, jeden odkaz na sortiment a doporučené produkty z katalogu', async () => {
		const fetchSpy = mockFetch(ok);
		page.init();
		await flush();
		expect(fetchSpy).toHaveBeenCalledTimes(1);
		expect(document.querySelector('.me-favorites__recommended-title')?.textContent).toBe('Doporučujeme');
		expect(document.querySelectorAll('.me-favorites__recommended .product')).toHaveLength(3);
		expect(document.querySelectorAll('.me-favorites__message a')).toHaveLength(1);
		const link = document.querySelector<HTMLAnchorElement>('.me-favorites__message a');
		expect(link?.getAttribute('href')).toBe('/sortiment/');
		expect(link?.textContent).toBe('Veškerý sortiment');
		expect(document.querySelector('meta[name="robots"]')).not.toBeNull();
	});

	it('načítání: skeleton, pak jen karty z oblíbených v pořadí přidání', async () => {
		store.addFavorite('61');
		store.addFavorite('46');
		mockFetch(ok);
		page.init();
		expect(document.querySelector('.me-favorites')?.getAttribute('aria-busy')).toBe('true');
		expect(document.querySelector('.me-favorites__skeleton')).not.toBeNull();
		await flush();
		const ids = [...document.querySelectorAll<HTMLElement>('.me-favorites .product .p')].map((el) => el.dataset.microProductId);
		expect(ids).toEqual(['61', '46']);
		expect(document.querySelector('.me-favorites')?.getAttribute('aria-busy')).toBe('false');
		expect(document.querySelector('.me-favorites__skeleton')).toBeNull();
		expect(document.querySelector('.me-favorites .products.products-block')).not.toBeNull();
		expect(document.querySelectorAll('.me-favorites .me-fav-toggle')).toHaveLength(2);
		expect(document.querySelector('.me-favorites form.pr-action')?.getAttribute('action')).toBe('/action/Cart/addCartItem/');
	});

	it('odebrání odstraní kartu bez reloadu, poslední zobrazí prázdný stav', async () => {
		store.addFavorite('46');
		store.addFavorite('52');
		mockFetch(ok);
		page.init();
		await flush();
		store.removeFavorite('46');
		expect([...document.querySelectorAll<HTMLElement>('.me-favorites .p')].map((el) => el.dataset.microProductId)).toEqual(['52']);
		store.removeFavorite('52');
		expect(document.querySelectorAll('.me-favorites .product')).toHaveLength(0);
		expect(document.querySelector('.me-favorites__message')).not.toBeNull();
	});

	it('přidání v jiné záložce (storage) se projeví', async () => {
		store.addFavorite('46');
		mockFetch(ok);
		page.init();
		await flush();
		window.localStorage.setItem('me-favorites', JSON.stringify({ v: 1, ids: ['46', '52'] }));
		window.dispatchEvent(new StorageEvent('storage', { key: 'me-favorites' }));
		expect(document.querySelectorAll('.me-favorites .product')).toHaveLength(2);
		expect(store.getFavorites()).toEqual(['46', '52']);
	});

	it('chyba sítě: text s odkazem na sortiment', async () => {
		store.addFavorite('46');
		mockFetch(() => Promise.reject(new TypeError('offline')));
		page.init();
		await flush();
		expect(document.querySelector('.me-favorites')?.getAttribute('data-me-fav-state')).toBe('error');
		expect(document.querySelector('.me-favorites__message a')?.getAttribute('href')).toBe('/sortiment/');
		expect(document.querySelector('.me-favorites__skeleton')).toBeNull();
	});

	it('produkt, který už ve výpisu není, vypíše poznámku místo prázdných karet', async () => {
		store.addFavorite('999');
		mockFetch(ok);
		page.init();
		await flush();
		expect(document.querySelector('.me-favorites__message-note')?.textContent).toContain('už nejsou v nabídce');
	});
});
