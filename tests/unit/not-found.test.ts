import { afterEach, describe, expect, it } from 'vitest';
import { NOT_FOUND_TEXT, buildCategoryTiles, initNotFound } from '../../src/components/not-found';

const NAV = `<nav id="navigation"><ul class="menu-level-1">
	<li class="menu-item-781"><a href="/sortiment/"><b>Veškerý sortiment</b></a></li>
	<li class="menu-item-706"><a href="/proteiny/"><b>Proteiny</b></a></li>
	<li class="menu-item-707"><a href="/sportovni-vyziva/"><b>Sportovní výživa</b></a></li>
	<li class="menu-item-29"><a href="/kontakty/"><b>Kontakty</b></a></li>
</ul></nav>`;

const PAGE = `${NAV}<main><div class="empty-content empty-content-404">
	<h1>A safra! Něco se pokazilo.</h1><h2>Stránka nebyla nalezena.</h2>
	<p>Můžete se ale podívat na naše produkty.</p>
	<p><a href="/" class="btn btn-default" data-testid="buttonBackToShop">Zpět do obchodu</a></p>
</div></main>`;

afterEach(() => {
	document.body.innerHTML = '';
});

describe('initNotFound', () => {
	it('přepíše texty, zachová nativní tlačítko a přidá vyhledávání, dlaždice a kontakt', () => {
		document.body.innerHTML = PAGE;
		const box = initNotFound(document);
		expect(box).not.toBeNull();
		expect(box?.querySelector('h1')?.textContent).toBe(NOT_FOUND_TEXT.title);
		expect(box?.querySelector('[data-testid="buttonBackToShop"]')?.textContent).toBe('Zpět do obchodu');
		expect(box?.querySelector('form[role="search"] input[name="string"]')).not.toBeNull();
		const tiles = Array.from(box?.querySelectorAll('.me-tile__link') ?? []).map((a) => a.getAttribute('href'));
		expect(tiles).toEqual(['/proteiny/', '/sportovni-vyziva/']);
		expect(box?.querySelector('a[href="/kontakty/"]')).not.toBeNull();
		expect(box?.querySelector('.me-404__code')?.getAttribute('aria-hidden')).toBe('true');
	});

	it('je idempotentní a mimo 404 nic nedělá', () => {
		document.body.innerHTML = PAGE;
		initNotFound(document);
		expect(initNotFound(document)).toBeNull();
		expect(document.querySelectorAll('.me-404__extra')).toHaveLength(1);
		document.body.innerHTML = '<main></main>';
		expect(initNotFound(document)).toBeNull();
	});
});

describe('buildCategoryTiles', () => {
	it('vynechá Veškerý sortiment, omezí počet a bez kategorií vrátí null', () => {
		const many = Array.from({ length: 9 }, (_, i) => ({ label: `K${i}`, href: `/k${i}/` }));
		expect(buildCategoryTiles([{ label: 'Veškerý sortiment', href: '/sortiment/' }, ...many])?.querySelectorAll('.me-tile__link')).toHaveLength(6);
		expect(buildCategoryTiles([])).toBeNull();
	});
});
