import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { trackGlobalListeners } from './helpers-listeners';

type Picker = typeof import('../../src/components/variant-picker');
let picker: Picker;

trackGlobalListeners();

const NBSP = ' ';
const option = (value: string, text: string, extra = ''): string => `<option value="${value}"${extra}>${text}</option>`;
const SELECT = (options: string): string =>
	`<table><tbody><tr class="variant-list"><th><label for="simple-variants-select">Varianta</label></th><td><div id="simple-variants"><select id="simple-variants-select" name="priceId"><option value="">Zvolte variantu</option>${options}</select></div></td></tr></tbody></table>`;
const TWO_PARAMS = SELECT(
	[
		option('58', `Gramáž: 1 000 g, Příchuť: čokoláda${NBSP}- Skladem${NBSP} (799 Kč)`),
		option('64', `Gramáž: 1 000 g, Příchuť: vanilka${NBSP}- Skladem${NBSP} (799 Kč)`),
		option('61', `Gramáž: 2 000 g, Příchuť: čokoláda${NBSP}- Skladem${NBSP} (1 449 Kč)`),
		option('67', `Gramáž: 2 000 g, Příchuť: vanilka${NBSP}- Skladem${NBSP} (1 449 Kč)`),
	].join(''),
);
const ONE_PARAM = SELECT([option('1', `Gramáž: 300 g${NBSP}- Skladem${NBSP} (349 Kč)`), option('2', `Gramáž: 500 g${NBSP}- Skladem${NBSP} (549 Kč)`)].join(''));

const select = (): HTMLSelectElement => document.querySelector<HTMLSelectElement>('#simple-variants-select')!;
const radio = (value: string): HTMLInputElement => document.querySelector<HTMLInputElement>(`.me-variants input[value="${value}"]`)!;

beforeEach(async () => {
	vi.resetModules();
	picker = await import('../../src/components/variant-picker');
	document.body.innerHTML = TWO_PARAMS;
});

afterEach(() => {
	vi.unstubAllGlobals();
});

describe('parseOptionLabel', () => {
	it('rozdělí parametry a odstraní dostupnost a cenu', () => {
		expect(picker.parseOptionLabel(`Gramáž: 1 000 g, Příchuť: čokoláda${NBSP}- Skladem${NBSP} (799 Kč)`)).toEqual([
			['Gramáž', '1 000 g'],
			['Příchuť', 'čokoláda'],
		]);
	});

	it('hodnota s pomlčkou nebo „bez příchutě“ zůstane celá', () => {
		expect(picker.parseOptionLabel('Balení: box 12 ks, Příchuť: arašídy - karamel - Skladem (549 Kč)')).toEqual([
			['Balení', 'box 12 ks'],
			['Příchuť', 'arašídy - karamel'],
		]);
	});

	it('text bez dvojtečky nejde rozparsovat', () => {
		expect(picker.parseOptionLabel('Velká')).toBeNull();
	});
});

describe('parseVariants', () => {
	it('vrátí názvy parametrů a kombinace', () => {
		const model = picker.parseVariants(select());
		expect(model?.names).toEqual(['Gramáž', 'Příchuť']);
		expect(model?.options).toHaveLength(4);
		expect(picker.valuesOf(model!, 1)).toEqual(['čokoláda', 'vanilka']);
	});

	it('jeden parametr nebo nerozparsovatelný text vrací null', () => {
		document.body.innerHTML = ONE_PARAM;
		expect(picker.parseVariants(select())).toBeNull();
		document.body.innerHTML = SELECT(option('1', 'Velká'));
		expect(picker.parseVariants(select())).toBeNull();
	});
});

describe('initVariantPicker', () => {
	it('postaví radiogroup pro každý parametr, označí host a předvolí první kombinaci s change na selectu', () => {
		const changes = vi.fn();
		select().addEventListener('change', changes);
		const handle = picker.initVariantPicker();
		expect(handle).not.toBeNull();
		expect(document.querySelectorAll('.me-variants [role="radiogroup"]')).toHaveLength(2);
		expect(document.querySelector('#simple-variants')?.hasAttribute('data-me-variants')).toBe(true);
		expect(select().value).toBe('58');
		expect(changes).toHaveBeenCalledTimes(1);
		expect(radio('1 000 g').checked).toBe(true);
		expect(radio('čokoláda').checked).toBe(true);
	});

	it('výběr parametru přepne nativní select a vyvolá change', () => {
		picker.initVariantPicker();
		const changes = vi.fn();
		select().addEventListener('change', changes);
		radio('2 000 g').click();
		expect(select().value).toBe('61');
		radio('vanilka').click();
		expect(select().value).toBe('67');
		expect(changes).toHaveBeenCalledTimes(2);
	});

	it('změna nativního selectu přepne přepínače', () => {
		picker.initVariantPicker();
		select().value = '64';
		select().dispatchEvent(new Event('change', { bubbles: true }));
		expect(radio('1 000 g').checked).toBe(true);
		expect(radio('vanilka').checked).toBe(true);
		select().value = '';
		select().dispatchEvent(new Event('change', { bubbles: true }));
		expect(document.querySelectorAll('.me-variants input:checked')).toHaveLength(0);
	});

	it('předvybranou variantu (např. z adresy) nepřepíše', () => {
		select().value = '67';
		const changes = vi.fn();
		select().addEventListener('change', changes);
		picker.initVariantPicker();
		expect(select().value).toBe('67');
		expect(changes).not.toHaveBeenCalled();
		expect(radio('2 000 g').checked).toBe(true);
	});

	it('nedostupná kombinace vypne hodnotu a option bez dostupnosti ji neposkytne', () => {
		document.querySelector('option[value="67"]')!.setAttribute('disabled', '');
		picker.initVariantPicker();
		radio('2 000 g').click();
		expect(radio('vanilka').disabled).toBe(true);
		expect(select().value).toBe('61');
	});

	it('radia jsou mimo formulář a skupiny mají popisky', () => {
		picker.initVariantPicker();
		expect(radio('1 000 g').getAttribute('form')).toBe('me-variants-none');
		const group = document.querySelector('.me-variants [role="radiogroup"]')!;
		expect(document.getElementById(group.getAttribute('aria-labelledby')!)?.textContent).toBe('Gramáž');
	});

	it('produkt s jedním parametrem nebo bez selectu se nemění', () => {
		document.body.innerHTML = ONE_PARAM;
		expect(picker.initVariantPicker()).toBeNull();
		expect(document.querySelector('.me-variants')).toBeNull();
		expect(select().value).toBe('');
		document.body.innerHTML = '<div></div>';
		expect(picker.initVariantPicker()).toBeNull();
	});

	it('je idempotentní a destroy vrátí původní stav', () => {
		const handle = picker.initVariantPicker();
		expect(picker.initVariantPicker()).toBeNull();
		expect(document.querySelectorAll('.me-variants')).toHaveLength(1);
		handle?.destroy();
		expect(document.querySelector('.me-variants')).toBeNull();
		expect(document.querySelector('#simple-variants')?.hasAttribute('data-me-variants')).toBe(false);
	});
});
