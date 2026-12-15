import { afterEach, describe, expect, it } from 'vitest';
import { findMatches, initSearchWhisperer, searchUrl } from '../../src/components/search-whisperer';

function page(whisperer = true): HTMLInputElement {
	document.body.innerHTML = `<header id="header"><form class="search-form"><fieldset>
		<input class="search-input" value="prot">${whisperer ? '<div class="search-whisperer active"></div>' : ''}
	</fieldset></form></header>`;
	return document.querySelector<HTMLInputElement>('.search-input') as HTMLInputElement;
}

function fill(): HTMLElement {
	const w = document.querySelector('.search-whisperer') as HTMLElement;
	w.innerHTML = `<div class="search-whisperer-documents">
		<a href="/proteiny/" class="search-whisperer-document search-whisperer-category"><em></em> <span>Proteiny</span></a>
		<a href="/clanek/" class="search-whisperer-document"><em>Článek</em> <span>Jak vybrat protein</span></a></div>
		<ul class="search-whisperer-products"><li><a href="/p/"><span class="p-info"><span class="p-name"> Proteinová tyčinka</span></span></a></li></ul>`;
	return w;
}

const tick = (): Promise<void> => new Promise((r) => setTimeout(r, 0));

afterEach(() => {
	document.body.innerHTML = '';
});

describe('findMatches', () => {
	it('najde shodu bez ohledu na diakritiku a velikost písmen', () => {
		expect(findMatches('Syrovátkové PROTEINY', 'protein')).toEqual([[12, 19]]);
		expect(findMatches('Tyčinka', 'tycin')).toEqual([[0, 5]]);
	});

	it('sloučí překrývající se slova a ignoruje prázdný dotaz', () => {
		expect(findMatches('protein', 'pro prot')).toEqual([[0, 4]]);
		expect(findMatches('protein', '  ')).toEqual([]);
	});
});

describe('searchUrl', () => {
	it('kóduje dotaz', () => {
		expect(searchUrl('a b&c')).toBe('/vyhledavani/?string=a%20b%26c');
	});
});

describe('initSearchWhisperer', () => {
	it('nastaví ARIA combobox, zvýrazní shodu a přidá odkaz na všechny výsledky', async () => {
		const input = page();
		initSearchWhisperer();
		expect(input.getAttribute('role')).toBe('combobox');
		fill();
		await tick();
		expect(document.querySelectorAll('.me-whisperer__mark').length).toBe(3);
		expect(document.querySelector('.me-whisperer__all')?.getAttribute('href')).toBe('/vyhledavani/?string=prot');
		expect(input.getAttribute('aria-expanded')).toBe('true');
	});

	it('počká na kontejner, který Shoptet vytvoří později, a je idempotentní', async () => {
		const input = page(false);
		initSearchWhisperer();
		initSearchWhisperer();
		const w = document.createElement('div');
		w.className = 'search-whisperer active';
		document.querySelector('fieldset')?.append(w);
		await tick();
		expect(input.getAttribute('role')).toBe('combobox');
		fill();
		await tick();
		expect(document.querySelectorAll('.me-whisperer__all')).toHaveLength(1);
	});

	it('šipky procházejí výsledky a Escape zavře panel a vrátí fokus do pole', async () => {
		const input = page();
		initSearchWhisperer();
		const w = fill();
		await tick();
		input.focus();
		const form = document.querySelector('.search-form') as HTMLElement;
		const key = (k: string): void => {
			(document.activeElement ?? form).dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true }));
		};
		key('ArrowDown');
		expect((document.activeElement as HTMLElement).getAttribute('href')).toBe('/proteiny/');
		key('ArrowDown');
		key('ArrowDown');
		expect((document.activeElement as HTMLElement).getAttribute('href')).toBe('/p/');
		key('ArrowUp');
		key('ArrowUp');
		key('ArrowUp');
		expect(document.activeElement).toBe(input);
		key('ArrowDown');
		key('Escape');
		expect(w.hasAttribute('data-me-closed')).toBe(true);
		expect(document.activeElement).toBe(input);
		expect(input.getAttribute('aria-expanded')).toBe('false');
		input.dispatchEvent(new Event('input', { bubbles: true }));
		expect(w.hasAttribute('data-me-closed')).toBe(false);
	});

	it('bez formuláře nespadne', () => {
		document.body.innerHTML = '';
		expect(() => initSearchWhisperer()).not.toThrow();
	});
});
