import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { trackGlobalListeners } from './helpers-listeners';

type Toolbar = typeof import('../../src/components/category-toolbar');
let toolbar: Toolbar;

trackGlobalListeners();

function page(min = 49, max = 1449, checked = false): string {
	return `<div class="content-wrapper-in"><aside class="sidebar"><div class="box-filters">
<div class="filters-wrapper"><div class="filters-unveil-button-wrapper"><a class="unveil-button" href="#">Otevřít filtr</a></div>
<div id="filters" class="filters"><div class="slider-wrapper"><span id="min">${min}</span><span id="max">${max}</span>
<span id="categoryMinValue">49</span><span id="categoryMaxValue">1449</span></div>
<form><input type="hidden" id="price-value-min" value="${min}"><input type="hidden" id="price-value-max" value="${max}"></form>
<div class="filter-sections"><label><input type="checkbox" ${checked ? 'checked' : ''}> Vegan (3)</label></div></div></div></div></aside>
<main><div class="category-content-wrapper"><div id="category-header" class="category-header"><div class="listSorting js-listSorting"><ul class="listSorting__controls">
<li><button type="button" class="listSorting__control listSorting__control--current" data-sort="priority">Doporučujeme</button></li>
<li><button type="button" class="listSorting__control" data-sort="price">Nejlevnější</button></li></ul></div>
<div class="listItemsTotal"><strong>10</strong> položek celkem</div></div><div id="products"><div class="product"></div></div></div></main></div>`;
}

const q = <T extends Element>(selector: string): T => document.querySelector<T>(selector) as T;

beforeEach(async () => {
	vi.resetModules();
	toolbar = await import('../../src/components/category-toolbar');
	document.documentElement.removeAttribute('data-me-cat-toolbar');
	document.body.className = 'type-category';
	document.body.innerHTML = page();
	Element.prototype.scrollIntoView = vi.fn();
});

afterEach(() => {
	document.body.innerHTML = '';
});

describe('initCategoryToolbar', () => {
	it('postaví toolbar a panel filtrů', () => {
		toolbar.initCategoryToolbar();
		expect(q('.category-content-wrapper').firstElementChild).toBe(q('.me-cat-toolbar'));
		expect(q('[data-me-cat-toggle="filters"]').textContent).toContain('Zobrazit filtr');
		expect(q('[data-me-cat-toggle="sorting"]').textContent).toContain('Doporučujeme');
		expect(q('[data-me-cat-toggle="sorting"]').getAttribute('aria-label')).toBe('Řazení: Doporučujeme');
		expect(q('.filters-wrapper').getAttribute('role')).toBe('dialog');
		expect(q('.filters-wrapper').getAttribute('aria-modal')).toBe('true');
		expect(document.documentElement.hasAttribute('data-me-cat-toolbar')).toBe(true);
		expect(q('.me-cat-filters__apply').textContent).toBe('Zobrazit produkty (10)');
	});

	it('po změně řazení ukáže novou volbu, bez aktuální volby Řadit', () => {
		toolbar.initCategoryToolbar();
		q('.listSorting__control--current').classList.remove('listSorting__control--current');
		toolbar.initCategoryToolbar();
		expect(q('.me-cat-toolbar__sort-label').textContent).toBe('Řadit');
		q('[data-sort="priority"]').classList.add('listSorting__control--current');
		q('[data-sort="priority"]').textContent = '  Nejlevnější ';
		toolbar.initCategoryToolbar();
		expect(q('.me-cat-toolbar__sort-label').textContent).toBe('Nejlevnější');
	});

	it('je idempotentní', () => {
		toolbar.initCategoryToolbar();
		toolbar.initCategoryToolbar();
		expect(document.querySelectorAll('.me-cat-toolbar')).toHaveLength(1);
		expect(document.querySelectorAll('.me-cat-filters__head')).toHaveLength(1);
		expect(document.querySelectorAll('.me-cat-filters__foot')).toHaveLength(1);
	});

	it('bez filtrů ani řazení nic nepostaví', () => {
		document.body.innerHTML = '<div class="category-content-wrapper"></div>';
		toolbar.initCategoryToolbar();
		expect(document.querySelector('.me-cat-toolbar')).toBeNull();
	});
});

describe('filtry', () => {
	it('otevře panel, zamkne scroll a zavře křížkem s návratem focusu', () => {
		toolbar.initCategoryToolbar();
		const toggle = q<HTMLButtonElement>('[data-me-cat-toggle="filters"]');
		toggle.click();
		expect(q('.filters-wrapper').classList.contains('me-cat-filters--open')).toBe(true);
		expect(toggle.getAttribute('aria-expanded')).toBe('true');
		expect(document.body.classList.contains('me-cat-lock')).toBe(true);
		expect(document.activeElement).toBe(q('.filters-wrapper'));
		q<HTMLButtonElement>('.me-cat-filters__x').click();
		expect(q('.filters-wrapper').classList.contains('me-cat-filters--open')).toBe(false);
		expect(document.body.classList.contains('me-cat-lock')).toBe(false);
		expect(document.activeElement).toBe(toggle);
	});

	it('Escape zavře panel', () => {
		toolbar.initCategoryToolbar();
		q<HTMLButtonElement>('[data-me-cat-toggle="filters"]').click();
		document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
		expect(toolbar.isOpen()).toBeNull();
	});

	it('Zobrazit produkty zavře panel a sroluje na výpis', () => {
		toolbar.initCategoryToolbar();
		q<HTMLButtonElement>('[data-me-cat-toggle="filters"]').click();
		q<HTMLButtonElement>('.me-cat-filters__apply').click();
		expect(toolbar.isOpen()).toBeNull();
		expect(Element.prototype.scrollIntoView).toHaveBeenCalled();
	});

	it('obnoví otevřený panel po výměně DOM Shoptetem', () => {
		toolbar.initCategoryToolbar();
		q<HTMLButtonElement>('[data-me-cat-toggle="filters"]').click();
		document.body.innerHTML = page(500, 1449);
		toolbar.initCategoryToolbar();
		expect(document.querySelectorAll('.me-cat-toolbar')).toHaveLength(1);
		expect(q('.filters-wrapper').classList.contains('me-cat-filters--open')).toBe(true);
		expect(q('[data-me-cat-toggle="filters"]').getAttribute('aria-expanded')).toBe('true');
		expect(document.body.classList.contains('me-cat-lock')).toBe(true);
	});

	it('přeživší toolbar po výměně jen obsahu filtrů nezdvojí', () => {
		toolbar.initCategoryToolbar();
		q('#filters').innerHTML = '<div class="slider-wrapper"></div>';
		toolbar.initCategoryToolbar();
		expect(document.querySelectorAll('.me-cat-toolbar')).toHaveLength(1);
	});
});

describe('řazení', () => {
	it('otevře seznam a zavře ho Escape, klikem mimo a volbou', () => {
		toolbar.initCategoryToolbar();
		const toggle = q<HTMLButtonElement>('[data-me-cat-toggle="sorting"]');
		toggle.click();
		expect(q('.listSorting').classList.contains('me-cat-sort--open')).toBe(true);
		expect(toggle.getAttribute('aria-expanded')).toBe('true');
		document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
		expect(toggle.getAttribute('aria-expanded')).toBe('false');
		expect(document.activeElement).toBe(toggle);

		toggle.click();
		document.body.click();
		expect(toolbar.isOpen()).toBeNull();

		toggle.click();
		const handler = vi.fn();
		document.addEventListener('click', handler);
		q<HTMLButtonElement>('.listSorting__control[data-sort="price"]').click();
		expect(handler).toHaveBeenCalled();
		expect(toolbar.isOpen()).toBeNull();
		document.removeEventListener('click', handler);
	});

	it('jen jeden panel najednou', () => {
		toolbar.initCategoryToolbar();
		q<HTMLButtonElement>('[data-me-cat-toggle="sorting"]').click();
		q<HTMLButtonElement>('[data-me-cat-toggle="filters"]').click();
		expect(q('.listSorting').classList.contains('me-cat-sort--open')).toBe(false);
		expect(q('.filters-wrapper').classList.contains('me-cat-filters--open')).toBe(true);
	});
});

describe('počet aktivních filtrů', () => {
	it('bez zúžení je 0 a odznak skrytý', () => {
		expect(toolbar.countActiveFilters()).toBe(0);
		toolbar.initCategoryToolbar();
		expect(q<HTMLElement>('.me-cat-toolbar__badge').hidden).toBe(true);
	});

	it('počítá zúženou cenu i zaškrtnuté volby', () => {
		document.body.innerHTML = page(200, 1000, true);
		expect(toolbar.countActiveFilters()).toBe(2);
		toolbar.initCategoryToolbar();
		expect(q<HTMLElement>('.me-cat-toolbar__badge').textContent).toBe('2');
		expect(q<HTMLElement>('.me-cat-toolbar__badge').hidden).toBe(false);
	});

	it('počet produktů spadne na karty, když Shoptet ukáže 0', () => {
		q('.listItemsTotal strong').textContent = '0';
		expect(toolbar.readTotal()).toBe('1');
	});
});
