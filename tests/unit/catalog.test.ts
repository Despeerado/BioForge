import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

type Catalog = typeof import('../../src/core/catalog');
let catalog: Catalog;

const CARD = (id: string): string => `<div class="product"><div class="p" data-micro-product-id="${id}"><a class="name" href="/p-${id}/">P${id}</a></div></div>`;
const html = (ids: string[]): string => `<div class="products">${ids.map(CARD).join('')}</div>`;

beforeEach(async () => {
	vi.resetModules();
	catalog = await import('../../src/core/catalog');
});

afterEach(() => {
	vi.unstubAllGlobals();
});

describe('loadCards podle adresy', () => {
	it('každý výpis stáhne jednou a drží zvlášť', async () => {
		const fetcher = vi.fn((url: string) => Promise.resolve(new Response(url === '/sortiment/' ? html(['1', '2', '3']) : html(['2']))));
		const spy = fetcher as unknown as typeof fetch;
		const all = await catalog.loadCards(spy);
		const cat = await catalog.loadCards(spy, '/proteiny/');
		await catalog.loadCards(spy);
		await catalog.loadCards(spy, '/proteiny/');
		expect(fetcher).toHaveBeenCalledTimes(2);
		expect(fetcher).toHaveBeenCalledWith('/proteiny/', { credentials: 'include' });
		expect([...all.keys()]).toEqual(['1', '2', '3']);
		expect([...cat.keys()]).toEqual(['2']);
	});

	it('souběžná volání sdílí jeden požadavek', async () => {
		const fetcher = vi.fn(() => Promise.resolve(new Response(html(['1']))));
		const spy = fetcher as unknown as typeof fetch;
		await Promise.all([catalog.loadCards(spy), catalog.loadCards(spy)]);
		expect(fetcher).toHaveBeenCalledTimes(1);
	});

	it('prázdný výpis a chybný status jsou chyba a nezapamatují se', async () => {
		const spy = vi.fn(() => Promise.resolve(new Response('x', { status: 404 }))) as unknown as typeof fetch;
		await expect(catalog.loadCards(spy, '/x/')).rejects.toThrow('HTTP 404');
		const empty = vi.fn(() => Promise.resolve(new Response('<p>nic</p>'))) as unknown as typeof fetch;
		await expect(catalog.loadCards(empty, '/x/')).rejects.toThrow('žádné produkty');
		const ok = vi.fn(() => Promise.resolve(new Response(html(['9'])))) as unknown as typeof fetch;
		expect([...(await catalog.loadCards(ok, '/x/')).keys()]).toEqual(['9']);
	});
});

describe('cardId', () => {
	it('přečte ID z karty', () => {
		const card = document.createElement('div');
		card.innerHTML = CARD('5');
		expect(catalog.cardId(card)).toBe('5');
		expect(catalog.cardId(document.createElement('div'))).toBeNull();
	});
});
