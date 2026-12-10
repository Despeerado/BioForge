import { beforeEach, describe, expect, it, vi } from 'vitest';
import { buildCarouselDom, disableBootstrapCarousel, loadSlideImages } from '../../src/components/banner-carousel';

const PLACEHOLDER = 'data:image/svg+xml,%3Csvg%20width%3D%22760%22%20height%3D%221140%22%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%3E%3C%2Fsvg%3E';

function shoptetCarousel(count: number): HTMLElement {
	const items = Array.from({ length: count }, (_, index) => {
		const first = index === 0;
		const image = first
			? `<img src="https://cdn.example/banner-1.png" fetchpriority="high" alt="Banner 1" width="760" height="1140" />`
			: `<img data-src="https://cdn.example/banner-${index + 1}.png" src="${PLACEHOLDER}" fetchpriority="low" alt="Banner ${index + 1}" width="760" height="1140" />`;
		return `<div class="item${first ? ' active' : ''}"><a href="/akce-${index + 1}" data-ec-promo-id="${32 + index}" class="extended-empty">${image}<span class="extended-banner-texts"></span></a></div>`;
	}).join('');
	document.body.innerHTML = `
		<div class="wide-carousel">
			<div id="carousel" class="carousel slide" data-ride="carousel" data-interval="5000" data-testid="carousel">
				<div class="carousel-inner">${items}</div>
				<a class="carousel-control left" href="#carousel" role="button" data-slide="prev"><span class="sr-only">Předchozí</span></a>
				<a class="carousel-control right" href="#carousel" role="button" data-slide="next"><span class="sr-only">Následující</span></a>
			</div>
		</div>`;
	return document.getElementById('carousel') as HTMLElement;
}

describe('buildCarouselDom', () => {
	beforeEach(() => {
		document.body.innerHTML = '';
	});

	it('přestaví Bootstrap strukturu na viewport, container a slidy', () => {
		const root = shoptetCarousel(3);
		const dom = buildCarouselDom(root);

		expect(dom).not.toBeNull();
		expect(dom?.slides).toHaveLength(3);
		expect(root.classList.contains('banner-carousel')).toBe(true);
		expect(root.classList.contains('carousel')).toBe(false);
		expect(root.classList.contains('slide')).toBe(false);
		expect(root.id).toBe('carousel');
		expect(root.dataset.testid).toBe('carousel');
		expect(root.getAttribute('role')).toBe('region');
		expect(root.getAttribute('aria-roledescription')).toBe('carousel');
		expect(root.querySelector('.carousel-inner')).toBeNull();
		expect(root.querySelector('.carousel-control')).toBeNull();
		expect(root.querySelector('[data-slide]')).toBeNull();
		expect(root.querySelector('.banner-carousel__viewport > .banner-carousel__container')).not.toBeNull();
	});

	it('nastaví přístupnost slidů a zachová odkazy, promo id a alt texty', () => {
		const root = shoptetCarousel(3);
		const dom = buildCarouselDom(root);

		dom?.slides.forEach((slide, index) => {
			expect(slide.classList.contains('banner-carousel__slide')).toBe(true);
			expect(slide.classList.contains('item')).toBe(false);
			expect(slide.classList.contains('active')).toBe(false);
			expect(slide.getAttribute('role')).toBe('group');
			expect(slide.getAttribute('aria-roledescription')).toBe('slide');
			expect(slide.getAttribute('aria-label')).toBe(`${index + 1} z 3`);
			const link = slide.querySelector('a');
			expect(link?.getAttribute('href')).toBe(`/akce-${index + 1}`);
			expect(link?.getAttribute('data-ec-promo-id')).toBe(String(32 + index));
			expect(slide.querySelector('img')?.getAttribute('alt')).toBe(`Banner ${index + 1}`);
			expect(slide.querySelector('img')?.getAttribute('draggable')).toBe('false');
		});
	});

	it('je idempotentní: druhé volání vrací stejné prvky a nic nezdvojí', () => {
		const root = shoptetCarousel(3);
		const first = buildCarouselDom(root);
		const second = buildCarouselDom(root);

		expect(second?.container).toBe(first?.container);
		expect(second?.slides).toHaveLength(3);
		expect(root.querySelectorAll('.banner-carousel__viewport')).toHaveLength(1);
		expect(root.querySelectorAll('.banner-carousel__slide')).toHaveLength(3);
	});

	it.each([1, 5])('funguje pro %i slidů', (count) => {
		const root = shoptetCarousel(count);
		const dom = buildCarouselDom(root);

		expect(dom?.slides).toHaveLength(count);
		expect(dom?.slides[count - 1]?.getAttribute('aria-label')).toBe(`${count} z ${count}`);
	});

	it('bez slidů vrací null a DOM nechá být', () => {
		document.body.innerHTML = '<div id="carousel" class="carousel slide"><div class="carousel-inner"></div></div>';
		const root = document.getElementById('carousel') as HTMLElement;

		expect(buildCarouselDom(root)).toBeNull();
		expect(root.classList.contains('carousel')).toBe(true);
	});
});

describe('loadSlideImages', () => {
	it('nastaví src z data-src, odstraní data-src a zvýší prioritu viditelným slidům', () => {
		const root = shoptetCarousel(3);
		const dom = buildCarouselDom(root);
		loadSlideImages(dom?.slides ?? [], [0, 1]);

		const images = Array.from(root.querySelectorAll('img'));
		expect(images.map((image) => image.getAttribute('src'))).toEqual(['https://cdn.example/banner-1.png', 'https://cdn.example/banner-2.png', 'https://cdn.example/banner-3.png']);
		expect(root.querySelector('img[data-src]')).toBeNull();
		expect(images[0]?.getAttribute('fetchpriority')).toBe('high');
		expect(images[1]?.hasAttribute('fetchpriority')).toBe(false);
		expect(images[2]?.getAttribute('fetchpriority')).toBe('low');
	});
});

describe('disableBootstrapCarousel', () => {
	it('odebere data-ride a data-interval a bez jQuery nespadne', () => {
		const root = shoptetCarousel(2);
		disableBootstrapCarousel(root, undefined);

		expect(root.hasAttribute('data-ride')).toBe(false);
		expect(root.hasAttribute('data-interval')).toBe(false);
	});

	it('zastaví interval, odpojí události a smaže data instance', () => {
		const root = shoptetCarousel(2);
		const calls: string[] = [];
		const instance = {
			carousel: (command: string) => calls.push(`carousel:${command}`),
			off: (namespace: string) => calls.push(`off:${namespace}`),
			removeData: (key: string) => calls.push(`removeData:${key}`),
		};
		const jquery = Object.assign(
			vi.fn(() => instance),
			{ fn: { carousel: () => undefined } },
		);
		disableBootstrapCarousel(root, jquery);

		expect(jquery).toHaveBeenCalledWith(root);
		expect(calls).toEqual(['carousel:pause', 'off:.bs.carousel', 'removeData:bs.carousel']);
	});

	it('nesáhne na jQuery bez pluginu carousel', () => {
		const root = shoptetCarousel(2);
		const jquery = Object.assign(vi.fn(), { fn: {} });
		disableBootstrapCarousel(root, jquery);

		expect(jquery).not.toHaveBeenCalled();
	});
});
