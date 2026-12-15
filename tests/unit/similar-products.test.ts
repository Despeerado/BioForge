import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { trackGlobalListeners } from './helpers-listeners';

type Related = typeof import('../../src/components/similar-products');
let related: Related;

trackGlobalListeners();

const CARD = (id: string): string =>
	`<div class="product"><div class="p" data-micro-product-id="${id}"><a href="/p-${id}/" class="image"><img src="data:," data-src="/img-${id}.png" alt=""></a><a href="/p-${id}/" class="name"><span data-testid="productCardName">Produkt ${id}</span></a><form class="pr-action"><button type="submit" class="add-to-cart-button">Do košíku</button></form></div></div>`;
const listing = (ids: string[]): string => `<html><body><div class="products">${ids.map(CARD).join('')}</div></body></html>`;

const PAGE = `<div class="breadcrumbs"><a href="/">Domů</a><a href="/proteiny/">Proteiny</a><a href="/syrovatkove-proteiny/">Syrovátkové</a><span>Whey</span></div>
<div class="p-detail"><form class="pr-action"><input type="hidden" name="productId" value="1"><div class="add-to-cart"></div></form><div class="p-detail-tabs-wrapper">tabs</div></div>`;

function fetcher(map: Record<string, string | number>): typeof fetch {
	return vi.fn((url: string) => {
		const body = map[url];
		if (typeof body === 'number' || body === undefined) return Promise.resolve(new Response('x', { status: typeof body === 'number' ? body : 404 }));
		return Promise.resolve(new Response(body));
	}) as unknown as typeof fetch;
}

const flush = async (): Promise<void> => {
	for (let i = 0; i < 4; i += 1) await new Promise((resolve) => setTimeout(resolve, 0));
};

// IntersectionObserver okamžitě hlásí průnik
class ImmediateObserver {
	constructor(private readonly callback: IntersectionObserverCallback) {}
	observe(): void {
		this.callback([{ isIntersecting: true } as IntersectionObserverEntry], this as unknown as IntersectionObserver);
	}
	disconnect(): void {}
}

beforeEach(async () => {
	vi.resetModules();
	vi.stubGlobal('IntersectionObserver', ImmediateObserver);
	vi.stubGlobal('requestIdleCallback', (task: () => void) => task());
	related = await import('../../src/components/similar-products');
	document.body.innerHTML = PAGE;
	window.history.replaceState(null, '', '/whey-80/');
});

afterEach(() => {
	vi.unstubAllGlobals();
});

describe('readCategoryUrl', () => {
	it('vezme poslední odkaz drobečkové navigace, ne domů ani aktuální stránku', () => {
		expect(related.readCategoryUrl(document, '/whey-80/')).toBe('/syrovatkove-proteiny/');
		document.querySelector('.breadcrumbs')!.innerHTML = '<a href="/">Domů</a>';
		expect(related.readCategoryUrl(document, '/whey-80/')).toBeNull();
	});
});

describe('readManualPaths', () => {
	const description = (html: string): void => {
		document.body.innerHTML = `<div class="p-detail-tabs-wrapper"><div class="basic-description">${html}</div></div>`;
	};

	it('vezme odkazy z odstavce „Hodí se k:“ v pořadí v textu, bez duplicit a bez cizích odkazů', () => {
		description(
			`<p>Text <a href="/p-9/">jiný</a></p><p><strong>Hodí se k:</strong> <a href="${window.location.origin}/p-3/">Tři</a> a <a href="/p-2">Dva</a>, <a href="/p-3/">Tři znovu</a>, <a href="https://jinde.example/p-4/">cizí</a>.</p><p><strong>Přečtěte si:</strong> <a href="/clanek/">Článek</a></p>`,
		);
		expect(related.readManualPaths()).toEqual(['/p-3/', '/p-2/']);
	});

	it('bez odstavce „Hodí se k:“ vrací prázdný seznam', () => {
		description('<p>Další produkty najdete v kategorii <a href="/proteiny/">Proteiny</a>.</p>');
		expect(related.readManualPaths()).toEqual([]);
	});
});

describe('selectSimilar', () => {
	const cards = (ids: string[]): Map<string, HTMLElement> => {
		const map = new Map<string, HTMLElement>();
		for (const id of ids) {
			const box = document.createElement('div');
			box.innerHTML = CARD(id);
			map.set(id, box.firstElementChild as HTMLElement);
		}
		return map;
	};

	it('nejdřív kategorie bez aktuálního produktu, pak doplnění z ostatních, max 4', () => {
		const result = related.selectSimilar('1', cards(['1', '2', '3']), cards(['1', '3', '4', '5', '6']), '/p-1/');
		expect(result.map((card) => card.querySelector('.p')?.getAttribute('data-micro-product-id'))).toEqual(['2', '3', '4', '5']);
	});

	it('ruční odkazy z popisu mají přednost před kategorií a zbytkem, v pořadí v textu', () => {
		const result = related.selectSimilar('1', cards(['1', '2']), cards(['1', '2', '3', '4', '5', '6']), '/p-1/', ['/p-5/', '/p-3/', '/clanek/', '/p-1/']);
		expect(result.map((card) => card.querySelector('.p')?.getAttribute('data-micro-product-id'))).toEqual(['5', '3', '2', '4']);
	});

	it('ruční odkaz na produkt mimo karty (nebo na aktuální) se přeskočí', () => {
		const result = related.selectSimilar('1', null, cards(['1', '2', '3']), '/p-1/', ['/p-99/', '/p-1/', '/p-3/']);
		expect(result.map((card) => card.querySelector('.p')?.getAttribute('data-micro-product-id'))).toEqual(['3', '2']);
	});

	it('bez kategorie použije jen celý výpis', () => {
		expect(related.selectSimilar('1', null, cards(['1', '2']), '/p-1/')).toHaveLength(1);
		expect(related.selectSimilar('1', null, null)).toHaveLength(0);
	});
});

describe('initSimilarProducts', () => {
	it('vloží kostru pod záložky a po stažení vykreslí karty s obrázky, srdíčkem a formulářem', async () => {
		const spy = fetcher({ '/syrovatkove-proteiny/': listing(['1', '2']), '/sortiment/': listing(['1', '2', '3', '4', '5']) });
		const section = related.initSimilarProducts(document, spy);
		expect(section?.previousElementSibling?.classList.contains('p-detail-tabs-wrapper')).toBe(true);
		expect(section?.dataset.meSimilarState).toBe('loading');
		await flush();
		expect(section?.dataset.meSimilarState).toBe('ready');
		const ids = [...document.querySelectorAll('.me-similar .p')].map((node) => node.getAttribute('data-micro-product-id'));
		expect(ids).toEqual(['2', '3', '4', '5']);
		expect(document.querySelector('.me-similar .p img')?.getAttribute('src')).toBe('/img-2.png');
		expect(document.querySelector('.me-similar .me-fav-toggle')).not.toBeNull();
		expect(document.querySelector('.me-similar form.pr-action button')).not.toBeNull();
	});

	it('u produktu s ručními odkazy „Hodí se k:“ je nabídne jako první, ne produkty z celého katalogu', async () => {
		document.body.innerHTML = PAGE.replace(
			'<div class="p-detail-tabs-wrapper">tabs</div>',
			'<div class="p-detail-tabs-wrapper"><div class="basic-description"><p><strong>Hodí se k:</strong> <a href="/p-5/">Pět</a> a <a href="/p-4/">Čtyři</a>.</p></div></div>',
		);
		const spy = fetcher({ '/syrovatkove-proteiny/': listing(['1']), '/sortiment/': listing(['1', '2', '3', '4', '5']) });
		related.initSimilarProducts(document, spy);
		await flush();
		const ids = [...document.querySelectorAll('.me-similar .p')].map((node) => node.getAttribute('data-micro-product-id'));
		expect(ids).toEqual(['5', '4', '2', '3']);
	});

	it('je idempotentní', () => {
		const spy = fetcher({ '/sortiment/': listing(['2']) });
		const first = related.initSimilarProducts(document, spy);
		expect(related.initSimilarProducts(document, spy)).toBe(first);
		expect(document.querySelectorAll('.me-similar')).toHaveLength(1);
	});

	it('chyba sítě sekci odstraní', async () => {
		const spy = fetcher({ '/syrovatkove-proteiny/': 500, '/sortiment/': 500 });
		related.initSimilarProducts(document, spy);
		await flush();
		expect(document.querySelector('.me-similar')).toBeNull();
	});

	it('když kategorie selže, doplní se z celého výpisu', async () => {
		const spy = fetcher({ '/syrovatkove-proteiny/': 500, '/sortiment/': listing(['1', '2']) });
		related.initSimilarProducts(document, spy);
		await flush();
		expect(document.querySelectorAll('.me-similar .product')).toHaveLength(1);
	});

	it('bez ID produktu nebo záložek nic nevloží', () => {
		document.body.innerHTML = '<div class="p-detail"></div>';
		expect(related.initSimilarProducts(document, fetcher({}))).toBeNull();
	});
});
