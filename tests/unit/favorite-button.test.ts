import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { trackGlobalListeners } from './helpers-listeners';

type Component = typeof import('../../src/components/favorite-button');
type Store = typeof import('../../src/core/favorites');
let c: Component;
let store: Store;

trackGlobalListeners();

const CARD = (id: string): string =>
	`<div class="product"><div class="p" data-micro="product" data-micro-product-id="${id}"><a href="/p-${id}/" class="image"><img alt=""></a><div class="p-in"><a href="/p-${id}/" class="name">Produkt ${id}</a></div></div></div>`;

beforeEach(async () => {
	window.localStorage.clear();
	vi.resetModules();
	c = await import('../../src/components/favorite-button');
	store = await import('../../src/core/favorites');
});

afterEach(() => {
	document.body.innerHTML = '';
});

describe('srdíčko na kartě', () => {
	it('vloží tlačítko za obrázek karty, jen jednou', () => {
		document.body.innerHTML = `<div class="products products-block">${CARD('46')}</div>`;
		c.decorateProductCards();
		c.decorateProductCards();
		const card = document.querySelector<HTMLElement>('.p') as HTMLElement;
		expect(card.querySelectorAll('.me-fav-toggle')).toHaveLength(1);
		expect(card.querySelector('a.image')?.nextElementSibling?.classList.contains('me-fav-toggle')).toBe(true);
		const button = card.querySelector<HTMLButtonElement>('.me-fav-toggle');
		expect(button?.type).toBe('button');
		expect(button?.getAttribute('aria-pressed')).toBe('false');
		expect(button?.getAttribute('aria-label')).toBe('Přidat Produkt 46 do oblíbených');
		expect(button?.querySelector('svg.me-icon')).not.toBeNull();
	});

	it('karta bez ID dostane null', () => {
		document.body.innerHTML = '<div class="product"><div class="p"></div></div>';
		expect(c.decorateProductCard(document.querySelector('.p') as HTMLElement)).toBeNull();
	});

	it('klik přepne stav, aria a úložiště, a nespustí odkaz', () => {
		document.body.innerHTML = `<div class="products products-block">${CARD('46')}${CARD('52')}</div>`;
		c.initFavoriteButtons();
		const [first, second] = [...document.querySelectorAll<HTMLButtonElement>('.me-fav-toggle')];
		const click = new MouseEvent('click', { bubbles: true, cancelable: true });
		first?.dispatchEvent(click);
		expect(click.defaultPrevented).toBe(true);
		expect(store.getFavorites()).toEqual(['46']);
		expect(first?.getAttribute('aria-pressed')).toBe('true');
		expect(first?.getAttribute('aria-label')).toBe('Odebrat Produkt 46 z oblíbených');
		expect(second?.getAttribute('aria-pressed')).toBe('false');
		first?.click();
		expect(store.getFavorites()).toEqual([]);
		expect(first?.getAttribute('aria-pressed')).toBe('false');
	});

	it('karta přidaná po Ajaxu dostane srdíčko po události Shoptetu a odpovídá úložišti', () => {
		window.localStorage.setItem('me-favorites', JSON.stringify({ v: 1, ids: ['52'] }));
		document.body.innerHTML = `<div class="products products-block">${CARD('46')}</div>`;
		c.initFavoriteButtons();
		document.querySelector('.products')?.insertAdjacentHTML('beforeend', CARD('52'));
		expect(document.querySelectorAll('.me-fav-toggle')).toHaveLength(1);
		document.dispatchEvent(new CustomEvent('ShoptetDOMPageMoreProductsLoaded'));
		const buttons = document.querySelectorAll<HTMLButtonElement>('.me-fav-toggle');
		expect(buttons).toHaveLength(2);
		expect(buttons[1]?.getAttribute('aria-pressed')).toBe('true');
	});

	it('změna z jiné záložky přepne srdíčka', () => {
		document.body.innerHTML = `<div class="products products-block">${CARD('46')}</div>`;
		c.initFavoriteButtons();
		window.localStorage.setItem('me-favorites', JSON.stringify({ v: 1, ids: ['46'] }));
		window.dispatchEvent(new StorageEvent('storage', { key: 'me-favorites' }));
		expect(document.querySelector('.me-fav-toggle')?.getAttribute('aria-pressed')).toBe('true');
	});
});

describe('tlačítko na detailu', () => {
	const DETAIL = `<div class="p-detail"><div class="p-detail-inner-header"><h1>BioForge  Whey 80</h1></div><form class="pr-action" id="product-detail-form"><input type="hidden" name="productId" value="46"><div class="add-to-cart"><button type="submit" class="add-to-cart-button">Do košíku</button></div></form></div>`;

	it('ID vezme ze skrytého vstupu, jinak z mikrodat', () => {
		document.body.innerHTML = DETAIL;
		expect(c.readDetailProductId()).toBe('46');
		document.body.innerHTML = '<meta itemprop="productID" content="99">';
		expect(c.readDetailProductId()).toBe('99');
		document.body.innerHTML = '';
		expect(c.readDetailProductId()).toBeNull();
	});

	it('vloží čtvercové tlačítko jen s ikonou do řádku košíku za tlačítko, jen jednou', () => {
		document.body.innerHTML = DETAIL;
		c.initDetailFavorite();
		c.initDetailFavorite();
		const buttons = document.querySelectorAll<HTMLButtonElement>('.me-fav-toggle--detail');
		expect(buttons).toHaveLength(1);
		const button = buttons[0] as HTMLButtonElement;
		expect(button.parentElement?.classList.contains('add-to-cart')).toBe(true);
		expect(button.previousElementSibling?.classList.contains('add-to-cart-button')).toBe(true);
		expect(button.type).toBe('button');
		expect(button.textContent).toBe('');
		expect(button.querySelector('svg.me-icon')).not.toBeNull();
		expect(button.getAttribute('aria-label')).toBe('Přidat BioForge Whey 80 do oblíbených');
		expect(button.title).toBe('Přidat BioForge Whey 80 do oblíbených');
	});

	it('klik přepne aria-pressed, popisek i tooltip a nepošle formulář', () => {
		document.body.innerHTML = DETAIL;
		const button = c.initDetailFavorite() as HTMLButtonElement;
		c.initFavoriteButtons();
		const submit = vi.fn((event: Event) => event.preventDefault());
		document.querySelector('form')?.addEventListener('submit', submit);
		button.click();
		expect(submit).not.toHaveBeenCalled();
		expect(button.getAttribute('aria-pressed')).toBe('true');
		expect(button.getAttribute('aria-label')).toBe('Odebrat BioForge Whey 80 z oblíbených');
		expect(button.title).toBe('Odebrat BioForge Whey 80 z oblíbených');
		expect(store.getFavorites()).toEqual(['46']);
	});

	it('bez řádku košíku nebo ID nic nevloží', () => {
		document.body.innerHTML = '<div class="p-detail"></div>';
		expect(c.initDetailFavorite()).toBeNull();
	});
});

describe('buildFavoriteButton', () => {
	it('převezme stav z úložiště', () => {
		window.localStorage.setItem('me-favorites', JSON.stringify({ v: 1, ids: ['5'] }));
		expect(c.buildFavoriteButton('5').getAttribute('aria-pressed')).toBe('true');
		expect(c.buildFavoriteButton('6').getAttribute('aria-pressed')).toBe('false');
	});
});

describe('hideImageLink', () => {
	it('odkaz obrázku v kartě vyřadí z Tabu a čtečky (i při dekoraci karty)', async () => {
		const { decorateProductCard } = await import('../../src/components/favorite-button');
		document.body.innerHTML = '<div class="product"><div class="p" data-micro-product-id="7"><a class="image" href="/x/"><img alt="Detail"></a><a class="name" href="/x/">X</a></div></div>';
		const card = document.querySelector<HTMLElement>('.p')!;
		decorateProductCard(card);
		decorateProductCard(card);
		const image = card.querySelector('a.image')!;
		expect(image.getAttribute('tabindex')).toBe('-1');
		expect(image.getAttribute('aria-hidden')).toBe('true');
		expect(card.querySelector('a.name')?.hasAttribute('tabindex')).toBe(false);
	});
});
