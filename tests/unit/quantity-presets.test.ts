import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { trackGlobalListeners } from './helpers-listeners';

type Qty = typeof import('../../src/components/quantity-presets');
let qty: Qty;

trackGlobalListeners();

const PAGE = (attrs = 'data-decimals="0" step="1" min="1" max="9999"'): string =>
	`<div class="p-detail"><form class="pr-action"><div class="add-to-cart"><span class="quantity"><label><input type="number" name="amount" value="1" class="amount" ${attrs}></label><button class="increase" type="button">+</button><button class="decrease" type="button">-</button></span><button type="submit" class="add-to-cart-button">Do košíku</button></div></form></div>`;

const amount = (): HTMLInputElement => document.querySelector<HTMLInputElement>('input.amount')!;
const radio = (value: string): HTMLInputElement => document.querySelector<HTMLInputElement>(`.me-qty input[value="${value}"]`)!;
const tick = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

beforeEach(async () => {
	vi.resetModules();
	qty = await import('../../src/components/quantity-presets');
	document.body.innerHTML = PAGE();
});

afterEach(() => {
	vi.unstubAllGlobals();
});

describe('initQuantityPresets', () => {
	it('vloží skupinu 1 ks, 2 ks, 3 ks před řádek košíku a označí aktuální hodnotu', () => {
		const handle = qty.initQuantityPresets();
		expect(handle).not.toBeNull();
		expect(document.querySelector('.add-to-cart')?.previousElementSibling?.classList.contains('me-qty')).toBe(true);
		expect([...document.querySelectorAll('.me-qty__text')].map((node) => node.textContent)).toEqual(['1 ks', '2 ks', '3 ks']);
		expect(radio('1').checked).toBe(true);
	});

	it('volba zapíše nativní pole a vyvolá input a change', () => {
		qty.initQuantityPresets();
		const events: string[] = [];
		amount().addEventListener('input', () => events.push('input'));
		amount().addEventListener('change', () => events.push('change'));
		radio('3').click();
		expect(amount().value).toBe('3');
		expect(events).toEqual(['input', 'change']);
		expect(radio('3').checked).toBe(true);
	});

	it('ruční zadání a tlačítka plus a minus přepínač synchronizují, jiná hodnota nic nevybere', async () => {
		qty.initQuantityPresets();
		radio('2').click();
		document.querySelector<HTMLElement>('.increase')!.click();
		amount().value = '3';
		await tick();
		expect(radio('3').checked).toBe(true);
		amount().value = '7';
		amount().dispatchEvent(new Event('input', { bubbles: true }));
		expect(document.querySelectorAll('.me-qty input:checked')).toHaveLength(0);
	});

	it('hodnoty mimo minimum a maximum jsou vypnuté', () => {
		document.body.innerHTML = PAGE('data-decimals="0" step="1" min="1" max="2"');
		qty.initQuantityPresets();
		expect(radio('3').disabled).toBe(true);
		expect(radio('2').disabled).toBe(false);
		amount().max = '9999';
		document.dispatchEvent(new CustomEvent('ShoptetVariantAvailable'));
		expect(radio('3').disabled).toBe(false);
	});

	it('radia jsou mimo formulář', () => {
		qty.initQuantityPresets();
		expect(radio('2').getAttribute('form')).toBe('me-qty-none');
		expect(document.querySelector('form.pr-action .me-qty')).not.toBeNull();
		expect([...(document.querySelector('form.pr-action') as HTMLFormElement).elements].filter((el) => (el as HTMLInputElement).type === 'radio')).toHaveLength(0);
	});

	it('desetinné množství nebo jiný krok se nemění', () => {
		document.body.innerHTML = PAGE('data-decimals="2" step="0.01" min="0.5" max="9999"');
		expect(qty.initQuantityPresets()).toBeNull();
		expect(document.querySelector('.me-qty')).toBeNull();
	});

	it('je idempotentní a destroy ho odstraní', () => {
		const handle = qty.initQuantityPresets();
		expect(qty.initQuantityPresets()).toBeNull();
		expect(document.querySelectorAll('.me-qty')).toHaveLength(1);
		handle?.destroy();
		expect(document.querySelector('.me-qty')).toBeNull();
	});
});
