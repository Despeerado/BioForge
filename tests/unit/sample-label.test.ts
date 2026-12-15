import { beforeEach, describe, expect, it } from 'vitest';
import { buildSampleLabel, initSampleLabels, pricePer100g, readSample, splitPack } from '../../src/components/sample-label';

function card(name: string, extra = '', price = '49.00', from = false): string {
	return `<div class="product"><div class="p" data-micro="product">
		<a href="/x/" class="image"><img data-micro-image="/cms/img/common/missing_images/big.png" alt="Detail">${extra}</a>
		<a href="/x/" class="name"><span data-testid="productCardName">${name}</span></a>
		<div data-micro="offer" data-micro-price="${price}"><div class="price-final"><strong>${from ? '<small>od</small> ' : ''}${price} Kč</strong></div></div>
	</div></div>`;
}

beforeEach(() => {
	document.body.innerHTML = '';
});

describe('splitPack', () => {
	it('vytáhne balení z názvu', () => {
		expect(splitPack('Proteinová tyčinka Crunch 60 g')).toMatchObject({ title: 'Proteinová tyčinka Crunch', pack: '60 g', amount: 60, unit: 'g' });
		expect(splitPack('Kreatin 1,5 kg').pack).toBe('1,5 kg');
	});

	it('bez balení vrátí celý název', () => {
		expect(splitPack('Vegan Protein Blend')).toEqual({ title: 'Vegan Protein Blend', pack: null, amount: null, unit: null });
	});
});

describe('pricePer100g', () => {
	it('počítá za 100 g jen pro g a kg', () => {
		expect(pricePer100g(49, 60, 'g')).toBe('81,67 Kč / 100 g');
		expect(pricePer100g(500, 1, 'kg')).toBe('50,00 Kč / 100 g');
		expect(pricePer100g(99, 90, 'ks')).toBeNull();
		expect(pricePer100g(49, null, null)).toBeNull();
	});
});

describe('readSample', () => {
	it('hodnota je vlastní štítek, štítek Novinka se přeskočí', () => {
		document.body.innerHTML = card('Vegan Blend', '<div class="flags"><span class="flag flag-new">Novinka</span><span class="flag flag-custom2">Vegan</span></div>');
		expect(readSample(document.querySelector<HTMLElement>('.p')!)?.value).toBe('Vegan');
	});

	it('bez štítku je hodnota cena za 100 g, u ceny "od" žádná', () => {
		document.body.innerHTML = card('Tyčinka 60 g');
		expect(readSample(document.querySelector<HTMLElement>('.p')!)?.value).toBe('81,67 Kč / 100 g');
		document.body.innerHTML = card('Tyčinka 60 g', '', '49.00', true);
		expect(readSample(document.querySelector<HTMLElement>('.p')!)?.value).toBeNull();
	});
});

describe('initSampleLabels', () => {
	it('vloží štítek do karty bez fotografie, dekorativní, idempotentně', () => {
		document.body.innerHTML = card('Tyčinka Crunch 60 g');
		initSampleLabels();
		initSampleLabels();
		const labels = document.querySelectorAll('.me-sample');
		expect(labels).toHaveLength(1);
		expect(labels[0]?.getAttribute('aria-hidden')).toBe('true');
		expect(labels[0]?.querySelector('.me-sample__pack')?.textContent).toBe('60 g');
	});

	it('kartu s fotografií nechá být', () => {
		document.body.innerHTML = '<div class="product"><div class="p"><a class="image"><img src="/foto.jpg"></a><a class="name"><span data-testid="productCardName">X</span></a></div></div>';
		initSampleLabels();
		expect(document.querySelector('.me-sample')).toBeNull();
	});
});

describe('buildSampleLabel', () => {
	it('vynechá prázdné části', () => {
		const label = buildSampleLabel({ title: 'Název', pack: null, value: null });
		expect(label.children).toHaveLength(1);
	});
});
