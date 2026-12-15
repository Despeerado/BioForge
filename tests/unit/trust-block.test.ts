import { beforeEach, describe, expect, it } from 'vitest';
import { buildTrustBlock, initTrustBlock, paymentText, shippingText, trustItems } from '../../src/components/trust-block';

beforeEach(() => {
	document.body.innerHTML = '<div class="p-detail"><form><div class="add-to-cart"></div><div class="p-short-description">Popis</div></form></div>';
});

describe('texty', () => {
	it('platby jako věta s „nebo“, první velkým písmenem', () => {
		expect(paymentText(['Dobírka', 'Bankovní převod předem'])).toBe('Dobírka nebo bankovní převod předem');
	});

	it('dopravci: první tři a „a další“', () => {
		expect(shippingText(['Zásilkovna', 'Balíkovna', 'PPL', 'DPD'])).toBe('Zásilkovna, Balíkovna, PPL a další');
		expect(shippingText(['Zásilkovna', 'PPL'])).toBe('Zásilkovna a PPL');
		expect(shippingText([])).toBe('');
	});

	it('položky obsahují dopravu zdarma a lhůtu 14 dnů, ne slib rychlosti odeslání', () => {
		const text = trustItems()
			.map((item) => item.text)
			.join('|');
		expect(text).toMatch(/Doprava zdarma od 1\s500\sKč/);
		expect(text).toContain('do 14 dnů');
		expect(text).not.toMatch(/24/);
	});
});

describe('buildTrustBlock', () => {
	it('dva řádky, bez nadpisu, s popiskem seznamu', () => {
		const block = buildTrustBlock();
		expect(block.querySelectorAll('.me-trust__item')).toHaveLength(2);
		expect(block.querySelector('.me-trust__title')).toBeNull();
		expect(block.querySelector('ul')?.getAttribute('aria-label')).toBe('Doprava a platba');
	});

	it('seznam s ikonou u každé položky, ikony skryté před čtečkou', () => {
		const block = buildTrustBlock();
		const items = block.querySelectorAll('.me-trust__item');
		expect(items.length).toBeGreaterThanOrEqual(2);
		for (const item of items) expect(item.querySelector('svg[aria-hidden="true"]')).not.toBeNull();
	});
});

describe('initTrustBlock', () => {
	it('vloží blok hned za řádek košíku a je idempotentní', () => {
		const block = initTrustBlock();
		expect(document.querySelector('.add-to-cart')?.nextElementSibling).toBe(block);
		expect(initTrustBlock()).toBe(block);
		expect(document.querySelectorAll('.me-trust')).toHaveLength(1);
	});

	it('bez řádku košíku nic nevloží', () => {
		document.body.innerHTML = '<div></div>';
		expect(initTrustBlock()).toBeNull();
		expect(document.querySelector('.me-trust')).toBeNull();
	});
});
