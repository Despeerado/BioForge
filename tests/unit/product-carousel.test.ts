import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildProductCarouselDom, findGroupTitle, findProductGroups, initProductCarousel, initProductCarousels } from '../../src/components/product-carousel';

function card(id: number): string {
	return `<div class="product"><div class="p" data-micro="product" data-testid="productItem"><a href="/produkt-${id}/" class="image"><img src="data:image/svg+xml,%3Csvg%3E%3C/svg%3E" data-src="https://cdn.example/${id}.png" alt="Produkt ${id}" width="423" height="318" /></a><a href="/produkt-${id}/" class="name"><span data-testid="productCardName">Produkt ${id}</span></a><form action="/action/Cart/addCartItem/" method="post"><button type="submit" class="btn btn-cart add-to-cart-button" data-testid="buttonAddToCart">Do košíku</button></form></div></div>`;
}

function group(n: number, count: number, title: string, withTestId = true): string {
	const cards = Array.from({ length: count }, (_, index) => card(n * 100 + index)).join('');
	return `<div class="homepage-group-title homepage-products-heading-${n} h4">${title}</div><div id="products-${n}" class="products products-block homepage-products-${n}"${withTestId ? ` data-testid="productGroup_${n}"` : ''}>${cards}</div>`;
}

function page(...groups: string[]): HTMLElement {
	document.body.innerHTML = `<main class="content"><div class="benefitBanner"></div>${groups.join('')}</main>`;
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

describe('findProductGroups', () => {
	it('najde skupiny podle struktury, ne podle nadpisu ani pořadí', () => {
		const root = page(group(7, 3, 'Bestsellery'), group(2, 2, 'Něco úplně jiného'), group(5, 4, ''));
		expect(findProductGroups(root).map((element) => element.id)).toEqual(['products-7', 'products-2', 'products-5']);
	});

	it('najde skupinu i bez data-testid (podle třídy homepage-products-N)', () => {
		const root = page(group(1, 2, 'Akční zboží', false));
		expect(findProductGroups(root).map((element) => element.id)).toEqual(['products-1']);
	});

	it('nevybere jiné výpisy produktů (související, kategorie)', () => {
		const root = page(group(1, 2, 'Novinky'));
		root.insertAdjacentHTML('beforeend', '<div class="products products-block products-related"><div class="product"></div></div><div class="products products-block products-page"></div>');
		expect(findProductGroups(root)).toHaveLength(1);
	});

	it('bez skupin vrací prázdné pole', () => {
		const root = page();
		expect(findProductGroups(root)).toEqual([]);
		expect(initProductCarousels(root)).toEqual([]);
	});
});

describe('findGroupTitle', () => {
	it('vrací nejbližšího předchozího sourozence .homepage-group-title bez ohledu na text', () => {
		const root = page(group(1, 2, 'Libovolný nadpis'), group(2, 2, 'Jiný'));
		const groups = findProductGroups(root);
		expect(findGroupTitle(groups[0] as HTMLElement)?.textContent).toBe('Libovolný nadpis');
		expect(findGroupTitle(groups[1] as HTMLElement)?.textContent).toBe('Jiný');
	});

	it('nevezme nadpis jiné skupiny, když ta vlastní žádný nemá', () => {
		const root = page(group(1, 2, 'První'));
		root.insertAdjacentHTML('beforeend', `<div id="products-2" class="products products-block homepage-products-2" data-testid="productGroup_2">${card(1)}</div>`);
		expect(findGroupTitle(root.querySelector('#products-2') as HTMLElement)).toBeNull();
	});

	it('najde nadpis i u přestavěné skupiny', () => {
		const root = page(group(1, 2, 'Novinky'));
		const target = root.querySelector('#products-1') as HTMLElement;
		buildProductCarouselDom(target);
		expect(findGroupTitle(target)?.textContent).toBe('Novinky');
	});
});

describe('buildProductCarouselDom', () => {
	it('obalí skupinu do regionu a nechá Shoptet id, třídy a data-testid', () => {
		const root = page(group(1, 3, 'Akční zboží'));
		const target = root.querySelector('#products-1') as HTMLElement;
		const dom = buildProductCarouselDom(target);

		expect(dom?.container).toBe(target);
		expect(target.parentElement).toBe(dom?.viewport);
		expect(dom?.viewport.parentElement).toBe(dom?.stage);
		expect(dom?.stage.parentElement).toBe(dom?.root);
		expect(dom?.root.previousElementSibling?.classList.contains('homepage-group-title')).toBe(true);
		expect(target.id).toBe('products-1');
		expect(target.dataset.testid).toBe('productGroup_1');
		expect(target.classList.contains('products-block')).toBe(true);
		expect(target.classList.contains('homepage-products-1')).toBe(true);
		expect(target.classList.contains('product-carousel__container')).toBe(true);
	});

	it('nastaví přístupnost regionu a slidů, nadpis dostane id pro aria-labelledby', () => {
		const root = page(group(1, 3, 'Cokoli'));
		const dom = buildProductCarouselDom(root.querySelector('#products-1') as HTMLElement);
		const title = root.querySelector('.homepage-group-title') as HTMLElement;

		expect(dom?.root.getAttribute('role')).toBe('region');
		expect(dom?.root.getAttribute('aria-roledescription')).toBe('carousel');
		expect(title.id).toBe('products-1-title');
		expect(dom?.root.getAttribute('aria-labelledby')).toBe('products-1-title');
		expect(dom?.root.hasAttribute('aria-label')).toBe(false);
		dom?.slides.forEach((slide, index) => {
			expect(slide.getAttribute('role')).toBe('group');
			expect(slide.getAttribute('aria-roledescription')).toBe('slide');
			expect(slide.getAttribute('aria-label')).toBe(`${index + 1} z 3`);
		});
	});

	it('zachová existující id nadpisu', () => {
		const root = page(group(1, 2, 'Novinky'));
		(root.querySelector('.homepage-group-title') as HTMLElement).id = 'moje-id';
		const dom = buildProductCarouselDom(root.querySelector('#products-1') as HTMLElement);
		expect(dom?.root.getAttribute('aria-labelledby')).toBe('moje-id');
	});

	it('bez nadpisu použije aria-label', () => {
		document.body.innerHTML = `<main class="content">${card(1)}<div id="products-9" class="products products-block homepage-products-9" data-testid="productGroup_9">${card(9)}</div></main>`;
		const dom = buildProductCarouselDom(document.querySelector('#products-9') as HTMLElement);
		expect(dom?.root.hasAttribute('aria-labelledby')).toBe(false);
		expect(dom?.root.getAttribute('aria-label')).toBe('Produkty');
	});

	it('nemění HTML karet: odkazy, formulář, tlačítko Do košíku, data-testid i obrázky zůstanou', () => {
		const root = page(group(1, 2, 'Akční zboží'));
		const target = root.querySelector('#products-1') as HTMLElement;
		const before = Array.from(target.querySelectorAll('.p')).map((element) => element.outerHTML.replace(/ draggable="false"/g, ''));
		const dom = buildProductCarouselDom(target);
		const after = (dom?.slides ?? []).map((slide) => (slide.querySelector('.p') as HTMLElement).outerHTML.replace(/ draggable="false"/g, ''));

		expect(after).toEqual(before);
		expect(target.querySelectorAll('[data-testid="buttonAddToCart"]')).toHaveLength(2);
		expect(target.querySelector('form')?.getAttribute('action')).toBe('/action/Cart/addCartItem/');
		expect(target.querySelector('img')?.getAttribute('data-src')).toBe('https://cdn.example/100.png');
	});

	it('zabrání nativnímu tažení odkazů a obrázků', () => {
		const root = page(group(1, 2, 'Novinky'));
		buildProductCarouselDom(root.querySelector('#products-1') as HTMLElement);
		root.querySelectorAll('.product a, .product img').forEach((element) => expect(element.getAttribute('draggable')).toBe('false'));
	});

	it('je idempotentní: druhé volání vrací stejné prvky a nic nezdvojí', () => {
		const root = page(group(1, 3, 'Novinky'));
		const target = root.querySelector('#products-1') as HTMLElement;
		const first = buildProductCarouselDom(target);
		const second = buildProductCarouselDom(target);

		expect(second?.root).toBe(first?.root);
		expect(second?.viewport).toBe(first?.viewport);
		expect(second?.slides).toHaveLength(3);
		expect(root.querySelectorAll('.product-carousel')).toHaveLength(1);
		expect(root.querySelectorAll('.product-carousel__viewport')).toHaveLength(1);
	});

	it('skupina bez karet zůstane beze změny a vrací null', () => {
		const root = page(group(1, 0, 'Prázdná'));
		const target = root.querySelector('#products-1') as HTMLElement;
		expect(buildProductCarouselDom(target)).toBeNull();
		expect(target.parentElement).toBe(root);
		expect(root.querySelector('.product-carousel')).toBeNull();
	});
});

describe('initProductCarousel', () => {
	it('spustí Embla, přidá šipky (před slidy) a je idempotentní', () => {
		const root = page(group(1, 4, 'Novinky'));
		const target = root.querySelector('#products-1') as HTMLElement;
		const handle = initProductCarousel(target);

		expect(handle).not.toBeNull();
		expect(initProductCarousel(target)).toBe(handle);
		const stage = handle?.root.querySelector('.product-carousel__stage') as HTMLElement;
		expect(stage.children[0]?.classList.contains('product-carousel__arrow--prev')).toBe(true);
		expect(stage.children[1]?.classList.contains('product-carousel__viewport')).toBe(true);
		expect(stage.children[2]?.classList.contains('product-carousel__arrow--next')).toBe(true);
		expect(handle?.root.querySelectorAll('.product-carousel__arrow')).toHaveLength(2);
		expect(handle?.root.querySelector('.product-carousel__dots')).toBeNull();
		handle?.destroy();
	});

	it('šipky jsou tlačítka s českým aria-label', () => {
		const root = page(group(1, 4, 'Novinky'));
		const handle = initProductCarousel(root.querySelector('#products-1') as HTMLElement);
		const buttons = Array.from(handle?.root.querySelectorAll<HTMLButtonElement>('.product-carousel__arrow') ?? []);

		expect(buttons.map((button) => button.tagName)).toEqual(['BUTTON', 'BUTTON']);
		expect(buttons.map((button) => button.type)).toEqual(['button', 'button']);
		expect(buttons.map((button) => button.getAttribute('aria-label'))).toEqual(['Předchozí produkty', 'Další produkty']);
		handle?.destroy();
	});

	it('destroy odstraní ovládání a umožní novou inicializaci', () => {
		const root = page(group(1, 4, 'Novinky'));
		const target = root.querySelector('#products-1') as HTMLElement;
		const handle = initProductCarousel(target);
		handle?.destroy();

		expect(root.querySelector('.product-carousel__arrow')).toBeNull();
		const again = initProductCarousel(target);
		expect(again).not.toBe(handle);
		expect(root.querySelectorAll('.product-carousel')).toHaveLength(1);
		expect(root.querySelectorAll('.product-carousel__arrow')).toHaveLength(2);
		again?.destroy();
	});

	it('initProductCarousels spustí všechny skupiny, i když se jmenují jinak a je jich víc', () => {
		const root = page(group(1, 3, 'Doporučujeme'), group(2, 2, 'Zdravá výživa'), group(3, 5, 'Výprodej'));
		const handles = initProductCarousels(root);

		expect(handles).toHaveLength(3);
		expect(root.querySelectorAll('.product-carousel')).toHaveLength(3);
		expect(initProductCarousels(root)).toEqual(handles);
		expect(root.querySelectorAll('.product-carousel')).toHaveLength(3);
		handles.forEach((handle) => handle.destroy());
	});
});
