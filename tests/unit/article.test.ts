import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const CARD = (id: string, name: string, href: string): string =>
	`<div class="product"><div class="p" data-micro="product" data-micro-product-id="${id}"><a href="${href}" class="image"><img alt="" data-src="/img/${id}.jpg" src="data:image/svg+xml,"></a><a href="${href}" class="name"><span data-testid="productCardName">${name}</span></a></div></div>`;
const LISTING = `<html><body>${[
	CARD('1', 'Hořčík bisglycinát', '/horcik/'),
	CARD('2', 'BioForge Whey 80', '/whey-80/'),
	CARD('3', 'Kreatin monohydrát', '/kreatin/'),
	CARD('4', 'Vitamín D3 + K2', '/vitamin-d/'),
	CARD('5', 'Arašídové máslo 100 %', '/arasidove/'),
].join('')}</body></html>`;

const ARTICLE = (body: string, title = 'Kreatin bez mýtů'): string =>
	`<main id="content"><div class="content-inner"><div class="news-item-detail"><h1>${title}</h1><time datetime="10.12.2026">10.12.2026</time><div class="text">${body}</div></div><div class="next-prev"></div></div></main>`;

const flush = async (): Promise<void> => {
	for (let i = 0; i < 4; i += 1) await new Promise((resolve) => setTimeout(resolve, 0));
};

type Catalog = typeof import('../../src/core/catalog');
let article: typeof import('../../src/components/article');
let catalog: Catalog;

beforeEach(async () => {
	vi.resetModules();
	article = await import('../../src/components/article');
	catalog = await import('../../src/core/catalog');
	document.head.innerHTML = '';
	vi.stubGlobal(
		'fetch',
		vi.fn(() => Promise.resolve(new Response(LISTING, { status: 200 }))),
	);
});

afterEach(() => {
	document.body.innerHTML = '';
	vi.unstubAllGlobals();
});

describe('čistá logika', () => {
	it('readingMinutes počítá 200 slov za minutu, minimum 1', () => {
		expect(article.readingMinutes('')).toBe(1);
		expect(article.readingMinutes('slovo '.repeat(200))).toBe(1);
		expect(article.readingMinutes('slovo '.repeat(201))).toBe(2);
		expect(article.readingMinutes('slovo '.repeat(1000))).toBe(5);
	});

	it('stems ignoruje diakritiku, velikost a krátká slova', () => {
		expect(article.stems('Hořčík a kreatinu')).toEqual(['horci', 'kreat']);
	});

	it('pickRelated řadí podle shody slov a odkazů, zbytek doplní pořadím výpisu', () => {
		const cards = new Map<string, HTMLElement>();
		document.body.innerHTML = LISTING;
		for (const c of document.querySelectorAll<HTMLElement>('.product')) {
			cards.set(c.querySelector<HTMLElement>('.p')?.dataset.microProductId ?? '', c);
		}
		const byTitle = article.pickRelated(cards, 'Kreatin bez mýtů', 'Kreatin monohydrát je prozkoumaný', []);
		expect(byTitle[0]?.querySelector('a.name')?.getAttribute('href')).toBe('/kreatin/');
		expect(byTitle).toHaveLength(4);
		const byLink = article.pickRelated(cards, 'Nic', 'text', ['https://x.cz/whey-80/']);
		expect(byLink[0]?.querySelector('a.name')?.getAttribute('href')).toBe('/whey-80/');
		const none = article.pickRelated(cards, 'Nic', 'nic', []);
		expect(none[0]?.querySelector('a.name')?.getAttribute('href')).toBe('/horcik/');
	});

	it('ogImage ignoruje logo obchodu', () => {
		document.head.innerHTML = '<meta property="og:image" content="https://cdn.x.cz/user/logos/bioforge-logo.svg?t=1">';
		expect(article.ogImage(document)).toBeNull();
		document.head.innerHTML = '<meta property="og:image" content="https://cdn.x.cz/user/article.jpg">';
		expect(article.ogImage(document)).toBe('https://cdn.x.cz/user/article.jpg');
	});
});

describe('úvodní obrázek', () => {
	it('přesune první obrázek z obsahu a odstraní prázdný odstavec', () => {
		document.body.innerHTML = ARTICLE('<p><img src="/a.jpg" alt="A" width="800" height="600"></p><p>Text</p>');
		const el = document.querySelector<HTMLElement>('.news-item-detail');
		const cover = article.buildCover(el as HTMLElement, document);
		expect(cover?.querySelector('img')?.getAttribute('src')).toBe('/a.jpg');
		expect(cover?.querySelector('img')?.hasAttribute('width')).toBe(false);
		expect(el?.querySelectorAll('.text p')).toHaveLength(1);
	});

	it('bez obrázku v obsahu a bez og:image nevytvoří nic', () => {
		document.body.innerHTML = ARTICLE('<p>Text</p>');
		expect(article.buildCover(document.querySelector('.news-item-detail') as HTMLElement, document)).toBeNull();
	});

	it('použije og:image, když není logo', () => {
		document.head.innerHTML = '<meta property="og:image" content="https://cdn.x.cz/user/article.jpg">';
		document.body.innerHTML = ARTICLE('<p>Text</p>');
		const cover = article.buildCover(document.querySelector('.news-item-detail') as HTMLElement, document);
		expect(cover?.querySelector('img')?.getAttribute('src')).toBe('https://cdn.x.cz/user/article.jpg');
	});
});

describe('initArticle', () => {
	it('doplní čas čtení vedle data a Související produkty na konec', async () => {
		document.body.innerHTML = ARTICLE(`<p>${'kreatin '.repeat(450)}</p>`);
		const related = article.initArticle(document);
		expect(related).not.toBeNull();
		expect(document.querySelector('.me-article__meta time')).not.toBeNull();
		expect(document.querySelector('.me-article__read')?.textContent).toBe('3 min čtení');
		expect(related?.getAttribute('aria-busy')).toBe('true');
		await flush();
		expect(related?.getAttribute('aria-busy')).toBe('false');
		expect(document.querySelector('.content-inner')?.lastElementChild).toBe(related);
		const hrefs = Array.from(related?.querySelectorAll('.product a.name') ?? [], (a) => a.getAttribute('href'));
		expect(hrefs).toHaveLength(4);
		expect(hrefs[0]).toBe('/kreatin/');
		expect(related?.querySelector('img')?.getAttribute('src')).toBe('/img/3.jpg');
		expect(related?.querySelector('.me-fav-toggle')).not.toBeNull();
	});

	it('je idempotentní', () => {
		document.body.innerHTML = ARTICLE('<p>Text</p>');
		article.initArticle(document);
		expect(article.initArticle(document)).toBeNull();
		expect(document.querySelectorAll('.me-related')).toHaveLength(1);
		expect(document.querySelectorAll('.me-article__meta')).toHaveLength(1);
	});

	it('při chybě načtení výpisu blok Související produkty odstraní, článek zůstane', async () => {
		vi.stubGlobal(
			'fetch',
			vi.fn(() => Promise.resolve(new Response('', { status: 500 }))),
		);
		document.body.innerHTML = ARTICLE('<p>Text</p>');
		article.initArticle(document);
		await flush();
		expect(document.querySelector('.me-related')).toBeNull();
		expect(document.querySelector('.news-item-detail .text')).not.toBeNull();
		expect(catalog.LISTING_URL).toBe('/sortiment/');
	});
});
