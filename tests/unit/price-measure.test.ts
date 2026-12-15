import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { trackGlobalListeners } from './helpers-listeners';

type Measure = typeof import('../../src/components/price-measure');
let measure: Measure;

trackGlobalListeners();

const EMPTY = '<span class="price-measure">\n<span class="sr-only">Měrná cena: </span>\n</span>';
const FILLED = '<span class="price-measure"><span class="sr-only">Měrná cena: </span>1 250 Kč / kg</span>';
const page = (row: string): string => `<div class="p-detail"><div class="p-final-price-wrapper">${row}</div></div>`;

beforeEach(async () => {
	vi.resetModules();
	measure = await import('../../src/components/price-measure');
	document.body.innerHTML = page(EMPTY);
});

afterEach(() => {
	vi.unstubAllGlobals();
});

describe('syncPriceMeasure', () => {
	it('skryje řádek, který má jen popisek', () => {
		expect(measure.syncPriceMeasure()).toBe(1);
		expect(document.querySelector<HTMLElement>('.price-measure')?.hidden).toBe(true);
	});

	it('řádek s hodnotou nechá viditelný', () => {
		document.body.innerHTML = page(FILLED);
		expect(measure.syncPriceMeasure()).toBe(0);
		expect(document.querySelector<HTMLElement>('.price-measure')?.hidden).toBe(false);
	});

	it('skryté varianty (.no-display) se nepočítají jako hodnota', () => {
		document.body.innerHTML = page('<span class="price-measure"><span class="sr-only">Měrná cena: </span><span class="choose-variant no-display 1">900 Kč / kg</span></span>');
		expect(measure.syncPriceMeasure()).toBe(1);
	});
});

describe('initPriceMeasure', () => {
	it('po volbě varianty hodnotu odkryje a po zrušení znovu skryje', async () => {
		document.body.innerHTML = page('<span class="price-measure"><span class="sr-only">Měrná cena: </span><span class="choose-variant no-display 1">900 Kč / kg</span></span>');
		const handle = measure.initPriceMeasure();
		const row = document.querySelector<HTMLElement>('.price-measure')!;
		expect(row.hidden).toBe(true);
		row.querySelector('.choose-variant')!.classList.remove('no-display');
		document.dispatchEvent(new CustomEvent('ShoptetVariantAvailable'));
		expect(row.hidden).toBe(false);
		row.querySelector('.choose-variant')!.classList.add('no-display');
		await new Promise((resolve) => setTimeout(resolve, 0));
		expect(row.hidden).toBe(true);
		handle?.destroy();
	});

	it('bez řádku nic nedělá', () => {
		document.body.innerHTML = '<div class="p-detail"></div>';
		expect(measure.initPriceMeasure()).toBeNull();
	});
});
