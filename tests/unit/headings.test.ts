import { beforeEach, describe, expect, it } from 'vitest';
import { fixDetailHeadings, fixEmptyCartHeadings, retagHeadings } from '../../src/core/headings';

beforeEach(() => {
	document.body.innerHTML = '';
});

describe('retagHeadings', () => {
	it('zachová atributy a obsah, je idempotentní', () => {
		document.body.innerHTML = '<div><h3 class="x" id="a">Text <b>tučně</b></h3></div>';
		expect(retagHeadings('h3', 'h2')).toBe(1);
		const h = document.querySelector('h2');
		expect(h?.className).toBe('x');
		expect(h?.id).toBe('a');
		expect(h?.innerHTML).toBe('Text <b>tučně</b>');
		expect(retagHeadings('h3', 'h2')).toBe(0);
	});
});

describe('fixDetailHeadings', () => {
	it('sníží h3 popisu a parametrů na h2', () => {
		document.body.innerHTML = '<div class="p-detail-tabs-wrapper"><div class="basic-description"><h3>Popis</h3></div><div class="extended-description"><h3>Parametry</h3></div></div>';
		expect(fixDetailHeadings()).toBe(2);
		expect(document.querySelectorAll('h2')).toHaveLength(2);
		expect(document.querySelector('h3')).toBeNull();
	});
});

describe('fixEmptyCartHeadings', () => {
	it('mění jen boxy prázdného košíku', () => {
		document.body.innerHTML = '<div class="cart-inner cart-empty"><h1>Prázdný</h1><div class="empty-cart-boxes"><h3>Nabídka</h3><h3>Hledání</h3></div></div><h3 class="jine">Jiné</h3>';
		expect(fixEmptyCartHeadings()).toBe(2);
		expect(document.querySelector('.jine')?.localName).toBe('h3');
	});
});
