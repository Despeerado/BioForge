import { afterEach, describe, expect, it } from 'vitest';
import { promoteSearchHeading } from '../../src/pages/search';

afterEach(() => {
	document.body.innerHTML = '';
});

describe('promoteSearchHeading', () => {
	it('h2 výsledků vymění za h1 a zachová třídy i obsah', () => {
		document.body.innerHTML = '<div class="content"><h2 class="res">Výsledky pro <span class="highlight">protein</span></h2></div>';
		const h1 = promoteSearchHeading();
		expect(h1?.tagName).toBe('H1');
		expect(h1?.className).toBe('res');
		expect(h1?.querySelector('.highlight')?.textContent).toBe('protein');
		expect(document.querySelectorAll('h1, h2')).toHaveLength(1);
	});

	it('je idempotentní a bez nadpisu nespadne', () => {
		document.body.innerHTML = '<div class="content"></div>';
		expect(promoteSearchHeading()).toBeNull();
		document.body.innerHTML = '<div class="content"><h2>A</h2></div>';
		promoteSearchHeading();
		expect(promoteSearchHeading()).toBeNull();
		expect(document.querySelectorAll('h1')).toHaveLength(1);
	});
});
