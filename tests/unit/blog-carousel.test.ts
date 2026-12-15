import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildBlogSection, initBlogCarousel, MAX_ARTICLES, parseArticles } from '../../src/components/blog-carousel';

function item(n: number, extra = ''): string {
	return `<div class="news-item"><div class="text"><a href="/nase-novinky/clanek-${n}/" class="title" data-testid="textArticleTitle">
		Článek ${n}
	</a><time datetime="2026-12-10 21:0${n % 10}:05">
		1${n % 10}.12.2026
	</time><div class="description"><p><strong>Perex ${n}</strong></p>${extra}</div></div></div>`;
}

function listing(count: number, extra = ''): string {
	const items = Array.from({ length: count }, (_, index) => item(index + 1, extra)).join('');
	return `<html><body><div id="newsWrapper" class="news-wrapper">${items}</div></body></html>`;
}

class ObserverStub {
	observe(): void {}
	unobserve(): void {}
	disconnect(): void {}
	takeRecords(): [] {
		return [];
	}
}

beforeEach(() => {
	vi.stubGlobal('ResizeObserver', ObserverStub);
	vi.stubGlobal('IntersectionObserver', ObserverStub);
	document.body.innerHTML = '<main class="content"><div id="products-2" class="products products-block homepage-products-2" data-testid="productGroup_2"><div class="product"></div></div></main>';
});

afterEach(() => {
	vi.unstubAllGlobals();
});

describe('parseArticles', () => {
	it('vyparsuje nadpis, odkaz a datum, bez obrázku je image null', () => {
		const articles = parseArticles(listing(3));
		expect(articles).toHaveLength(3);
		expect(articles[0]).toEqual({ title: 'Článek 1', url: '/nase-novinky/clanek-1/', date: '11.12.2026', dateTime: '2026-12-10 21:01:05', image: null });
	});

	it('vezme první obrázek z položky včetně rozměrů a ignoruje data URI', () => {
		const withImage = parseArticles(listing(1, '<img src="data:image/gif;base64,AAAA" data-src="https://cdn.example/a.jpg" alt="Alt" width="800" height="600">'));
		expect(withImage[0]?.image).toEqual({ src: 'https://cdn.example/a.jpg', alt: 'Alt', width: 800, height: 600 });
		const placeholderOnly = parseArticles(listing(1, '<img src="data:image/gif;base64,AAAA">'));
		expect(placeholderOnly[0]?.image).toBeNull();
	});

	it('omezí počet na 10 a přeskočí položky bez nadpisu nebo odkazu', () => {
		expect(parseArticles(listing(14))).toHaveLength(MAX_ARTICLES);
		const broken = '<div id="newsWrapper" class="news-wrapper"><div class="news-item"><div class="text"><time>1.1.2026</time></div></div></div>';
		expect(parseArticles(broken)).toEqual([]);
	});

	it('prázdný výpis i cizí HTML vrátí prázdné pole', () => {
		expect(parseArticles('')).toEqual([]);
		expect(parseArticles('<html><body><p>nic</p></body></html>')).toEqual([]);
	});
});

describe('buildBlogSection', () => {
	it('bez článků vrátí null', () => {
		expect(buildBlogSection([])).toBeNull();
	});

	it('sestaví nadpis, odkaz Zobrazit vše a karty s odkazem jen v nadpisu', () => {
		const root = buildBlogSection(parseArticles(listing(3))) as HTMLElement;
		expect(root.querySelector('h2')?.textContent).toBe('Z našeho blogu');
		expect(root.querySelector<HTMLAnchorElement>('.me-blog__all')?.getAttribute('href')).toBe('/nase-novinky/');
		const cards = root.querySelectorAll('.me-blog__slide');
		expect(cards).toHaveLength(3);
		expect(cards[0]?.getAttribute('aria-label')).toBe('1 z 3');
		expect(cards[0]?.querySelectorAll('a')).toHaveLength(1);
		expect(cards[0]?.querySelector('h3 > a')?.getAttribute('href')).toBe('/nase-novinky/clanek-1/');
		expect(cards[0]?.querySelector('.me-blog__media--empty')).not.toBeNull();
		expect(cards[0]?.querySelector('time')?.textContent).toBe('11.12.2026');
	});

	it('karta s obrázkem má lazy, rozměry a bez placeholderu', () => {
		const root = buildBlogSection(parseArticles(listing(1, '<img data-src="https://cdn.example/a.jpg" alt="" width="800" height="600">'))) as HTMLElement;
		const img = root.querySelector<HTMLImageElement>('img');
		expect(img?.getAttribute('loading')).toBe('lazy');
		expect(img?.getAttribute('width')).toBe('800');
		expect(root.querySelector('.me-blog__media--empty')).toBeNull();
	});
});

describe('initBlogCarousel', () => {
	it('vloží sekci za poslední produktovou skupinu a podruhé nic nepřidá', async () => {
		const fetchMock = vi.fn().mockResolvedValue({ ok: true, text: () => Promise.resolve(listing(3)) });
		vi.stubGlobal('fetch', fetchMock);
		const root = await initBlogCarousel();
		expect(root).not.toBeNull();
		expect(document.getElementById('products-2')?.nextElementSibling).toBe(root);
		expect(document.querySelectorAll('.me-blog__arrow')).toHaveLength(2);

		await Promise.all([initBlogCarousel(), initBlogCarousel()]);
		expect(document.querySelectorAll('.me-blog')).toHaveLength(1);
		expect(fetchMock).toHaveBeenCalledTimes(1);
	});

	it('při souběžném volání vloží sekci jen jednou', async () => {
		vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, text: () => Promise.resolve(listing(2)) }));
		await Promise.all([initBlogCarousel(), initBlogCarousel()]);
		expect(document.querySelectorAll('.me-blog')).toHaveLength(1);
	});

	it('prázdný výpis, chyba HTTP i výjimka fetch nic nevloží', async () => {
		vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, text: () => Promise.resolve(listing(0)) }));
		expect(await initBlogCarousel()).toBeNull();
		vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, text: () => Promise.resolve('') }));
		expect(await initBlogCarousel()).toBeNull();
		vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
		expect(await initBlogCarousel()).toBeNull();
		expect(document.querySelector('.me-blog')).toBeNull();
	});
});
