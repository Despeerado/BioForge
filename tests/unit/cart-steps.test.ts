import { afterEach, describe, expect, it } from 'vitest';
import { moveCartSteps } from '../../src/components/cart-steps';

const cart = (steps = '<ol class="cart-header step-0"><li class="step step-1 active"></li></ol>'): string =>
	`<div class="cart-wrapper"><div class="col-md-8"><div class="cart-content">${steps}<table class="cart-table"></table></div></div></div>`;

afterEach(() => {
	document.body.innerHTML = '';
});

describe('moveCartSteps', () => {
	it('přesune kroky z karty před ni a opakované volání nic nezmění', () => {
		document.body.innerHTML = cart();
		const steps = moveCartSteps();
		moveCartSteps();
		const column = document.querySelector('.col-md-8') as HTMLElement;
		expect(column.firstElementChild).toBe(steps);
		expect(column.children[1]?.classList.contains('cart-content')).toBe(true);
		expect(document.querySelectorAll('.cart-header')).toHaveLength(1);
		expect(document.querySelector('.cart-content > .cart-header')).toBeNull();
	});

	it('po Ajaxu nahradí dříve přesunuté kroky novými', () => {
		document.body.innerHTML = cart();
		moveCartSteps();
		const content = document.querySelector('.cart-content') as HTMLElement;
		content.insertAdjacentHTML('afterbegin', '<ol class="cart-header" id="new"></ol>');
		moveCartSteps();
		expect(document.querySelectorAll('.cart-header')).toHaveLength(1);
		expect(document.querySelector('.col-md-8')?.firstElementChild?.id).toBe('new');
	});

	it('v krocích 2 a 3 (kroky nejsou v kartě) nic nedělá', () => {
		document.body.innerHTML = '<div class="cart-wrapper"><div class="col-md-8"><ol class="cart-header"></ol><div class="cart-content"></div></div></div>';
		expect(moveCartSteps()).toBeNull();
	});
});
