import { afterEach, describe, expect, it } from 'vitest';
import { hideCartImageLinks } from '../../src/components/cart-item-links';

afterEach(() => {
	document.body.innerHTML = '';
});

describe('hideCartImageLinks', () => {
	it('odkaz obrázku bez alt vyřadí z Tabu a čtečky, odkaz s názvem nechá', () => {
		document.body.innerHTML = `<div class="cart-content"><table><tr>
			<td><a id="img" href="/p/"><img alt="" src="x.jpg"></a></td>
			<td><a id="name" href="/p/">Whey</a></td></tr></table></div>`;
		hideCartImageLinks();
		hideCartImageLinks();
		const img = document.getElementById('img') as HTMLElement;
		expect(img.getAttribute('tabindex')).toBe('-1');
		expect(img.getAttribute('aria-hidden')).toBe('true');
		expect(document.getElementById('name')?.hasAttribute('tabindex')).toBe(false);
	});
});
