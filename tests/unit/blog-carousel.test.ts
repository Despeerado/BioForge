import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildBlogCarouselDom, findBlogWrapper, initBlogCarousel } from '../../src/components/blog-carousel';

function item(id: number): string {
	return `<div class="news-item"><a href="/nase-novinky/clanek-${id}/" title="Článek ${id}"><div class="image"><img src="data:image/svg+xml,%3Csvg%3E%3C/svg%3E" data-src="https://cdn.example/${id}.jpg" alt="Článek ${id}" width="1600" height="900" /></div><div class="text"><span class="title">Článek ${id}</span><div class="description">Perex ${id}</div><span class="read-article">Číst článek</span></div></a></div>`;
}

function page(count = 4): HTMLElement {
	const items = Array.from({ length: count }, (_, index) => item(index + 1)).join('');
	document.body.innerHTML = `<main class="content"><div id="products-1" class="products-block"></div><div class="homepage-blog-wrapper row blog-wrapper"><div class="homepage-group-title h4">Nové články</div>${items}</div><div class="welcome-wrapper"></div></main>`;
	return document.querySelector('main.content') as HTMLElement;
}

// jsdom nemá ResizeObserver ani IntersectionObserver, které Embla používá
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
	document.body.innerHTML = '';
});

afterEach(() => {
	vi.unstubAllGlobals();
});

describe('findBlogWrapper', () => {
	it('najde nativní blok, bez něj vrátí null', () => {
		expect(findBlogWrapper()).toBeNull();
		page();
		expect(findBlogWrapper()).toBeInstanceOf(HTMLElement);
	});
});

describe('buildBlogCarouselDom', () => {
	it('obalí wrapper do regionu, nadpis přesune do hlavičky a přidá odkaz Zobrazit vše', () => {
		const main = page();
		const wrapper = findBlogWrapper() as HTMLElement;
		const dom = buildBlogCarouselDom(wrapper);
		expect(dom?.slides).toHaveLength(4);
		expect(main.querySelector('.me-blog')).toBe(dom?.root);
		expect(dom?.root.getAttribute('role')).toBe('region');
		const title = dom?.root.querySelector('.me-blog__head .homepage-group-title');
		expect(title?.textContent).toBe('Nové články');
		expect(dom?.root.getAttribute('aria-labelledby')).toBe(title?.id);
		expect(dom?.root.querySelector<HTMLAnchorElement>('.me-blog__all')?.getAttribute('href')).toBe('/nase-novinky/');
		expect(wrapper.classList.contains('me-blog__container')).toBe(true);
		expect(wrapper.querySelector('.homepage-group-title')).toBeNull();
	});

	it('nemění obsah karet a označí slidy', () => {
		page();
		const wrapper = findBlogWrapper() as HTMLElement;
		const dom = buildBlogCarouselDom(wrapper);
		const first = dom?.slides[0] as HTMLElement;
		expect(first.classList.contains('me-blog__slide')).toBe(true);
		expect(first.getAttribute('aria-label')).toBe('1 z 4');
		expect(first.querySelector('a')?.getAttribute('href')).toBe('/nase-novinky/clanek-1/');
		expect(first.querySelector('img')?.getAttribute('data-src')).toBe('https://cdn.example/1.jpg');
	});

	it('opakované volání nevytvoří druhý region', () => {
		page();
		const wrapper = findBlogWrapper() as HTMLElement;
		buildBlogCarouselDom(wrapper);
		buildBlogCarouselDom(wrapper);
		expect(document.querySelectorAll('.me-blog')).toHaveLength(1);
	});

	it('bez článků nic nestaví', () => {
		document.body.innerHTML = '<main class="content"><div class="homepage-blog-wrapper"><div class="homepage-group-title">Nové články</div></div></main>';
		expect(buildBlogCarouselDom(findBlogWrapper() as HTMLElement)).toBeNull();
		expect(document.querySelector('.me-blog')).toBeNull();
	});
});

describe('initBlogCarousel', () => {
	it('spustí karusel se šipkami a je idempotentní', () => {
		page();
		const handle = initBlogCarousel();
		expect(handle).not.toBeNull();
		expect(initBlogCarousel()).toBe(handle);
		expect(document.querySelectorAll('.me-blog__arrow')).toHaveLength(2);
		expect(document.querySelectorAll('.me-blog')).toHaveLength(1);
	});

	it('bez nativního bloku vrátí null a nic nevloží', () => {
		document.body.innerHTML = '<main class="content"></main>';
		expect(initBlogCarousel()).toBeNull();
		expect(document.querySelector('.me-blog')).toBeNull();
	});

	it('destroy odstraní šipky', () => {
		page();
		initBlogCarousel()?.destroy();
		expect(document.querySelectorAll('.me-blog__arrow')).toHaveLength(0);
	});
});
