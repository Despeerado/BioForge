import { beforeEach, describe, expect, it } from 'vitest';
import { enhanceDiscount, initDiscountFlags, readDiscount } from '../../src/components/discount-flag';

const FLAG = '<span class="flag flag-discount"> od <span class="price-standard"><span>149 Kč</span></span> až <span class="price-save">–13 %</span> </span>';

function card(extra = FLAG, prices = '<div class="prices"><div class="price price-final"><strong><small>od</small> 129 Kč</strong></div></div>'): string {
	return `<div class="product"><div class="p"><a href="/x/" class="image"><img alt="x"><div class="flags flags-default"><span class="flag flag-action">Akce</span></div><div class="flags flags-extra">${extra}</div></a>${prices}</div></div>`;
}

beforeEach(() => {
	document.body.innerHTML = '';
});

describe('readDiscount', () => {
	it('rozloží původní cenu a procenta', () => {
		document.body.innerHTML = card();
		expect(readDiscount(document.querySelector('.flag-discount')!)).toEqual({ standard: 'od 149 Kč', save: '–13 %' });
	});

	it('jiný tvar textu vrací null', () => {
		document.body.innerHTML = card('<span class="flag flag-discount">Sleva</span>');
		expect(readDiscount(document.querySelector('.flag-discount')!)).toBeNull();
	});
});

describe('enhanceDiscount', () => {
	it('přesune štítek mezi ostatní a původní cenu k ceně karty', () => {
		document.body.innerHTML = card();
		initDiscountFlags();
		const flag = document.querySelector<HTMLElement>('.flags-default .flag-discount');
		expect(flag?.textContent).toBe('až –13 %');
		expect(document.querySelector('.flags-extra')).toBeNull();
		const old = document.querySelector('.prices del.me-price-old');
		expect(old?.textContent).toBe('od 149 Kč');
		expect(old?.previousElementSibling?.classList.contains('price-final')).toBe(true);
	});

	it('je idempotentní', () => {
		document.body.innerHTML = card();
		initDiscountFlags();
		initDiscountFlags();
		expect(document.querySelectorAll('.me-price-old')).toHaveLength(1);
		expect(document.querySelectorAll('.flag-discount')).toHaveLength(1);
	});

	it('vytvoří skupinu štítků, když chybí', () => {
		document.body.innerHTML = card().replace('<div class="flags flags-default"><span class="flag flag-action">Akce</span></div>', '');
		initDiscountFlags();
		expect(document.querySelector('a.image > .flags-default > .flag-discount')).not.toBeNull();
	});

	it('bez ceny v kartě nic nemění', () => {
		document.body.innerHTML = card(FLAG, '');
		const flag = document.querySelector<HTMLElement>('.flag-discount')!;
		expect(enhanceDiscount(flag)).toBe(false);
		expect(flag.closest('.flags-extra')).not.toBeNull();
	});
});
