import { afterEach, describe, expect, it } from 'vitest';
import { SEARCH_EMPTY_TEXT, initSearchEmpty, isEmptySearch } from '../../src/components/search-empty';

const NAV = `<nav id="navigation"><ul class="menu-level-1">
	<li class="menu-item-781"><a href="/sortiment/"><b>Veškerý sortiment</b></a></li>
	<li class="menu-item-706"><a href="/proteiny/"><b>Proteiny</b></a></li>
	<li class="menu-item-707"><a href="/sportovni-vyziva/"><b>Sportovní výživa</b></a></li>
</ul></nav>`;

const EMPTY = `${NAV}<main id="content"><h2>Výsledky vyhledávání <strong>"xyzqq"</strong></h2>
<div id="products-found" class="search-results"><h4 class="search-products-heading">Produkty nebyly nalezeny</h4></div></main>`;

const FOUND = `${NAV}<main id="content"><div id="products-found" class="search-results"><div class="product"><div class="p"></div></div></div></main>`;

afterEach(() => {
	document.body.innerHTML = '';
});

describe('initSearchEmpty', () => {
	it('zachová nativní text a doplní tipy, tlačítko a dlaždice kategorií', () => {
		document.body.innerHTML = EMPTY;
		const box = initSearchEmpty(document);
		expect(box).not.toBeNull();
		expect(document.querySelector('.search-products-heading')?.textContent).toBe('Produkty nebyly nalezeny');
		expect(box?.querySelectorAll('.me-search-empty__tip')).toHaveLength(SEARCH_EMPTY_TEXT.tips.length);
		expect(box?.querySelector('.me-search-empty__all')?.getAttribute('href')).toBe('/sortiment/');
		const tiles = Array.from(box?.querySelectorAll('.me-tile__link') ?? []).map((a) => a.getAttribute('href'));
		expect(tiles).toEqual(['/proteiny/', '/sportovni-vyziva/']);
	});

	it('je idempotentní', () => {
		document.body.innerHTML = EMPTY;
		initSearchEmpty(document);
		expect(initSearchEmpty(document)).toBeNull();
		expect(document.querySelectorAll('.me-search-empty')).toHaveLength(1);
	});

	it('při nalezených produktech nic nevkládá', () => {
		document.body.innerHTML = FOUND;
		expect(isEmptySearch(document)).toBe(false);
		expect(initSearchEmpty(document)).toBeNull();
		expect(document.querySelector('.me-search-empty')).toBeNull();
	});

	it('mimo vyhledávání (bez #products-found) nic nevkládá', () => {
		document.body.innerHTML = NAV;
		expect(initSearchEmpty(document)).toBeNull();
	});
});
