import { beforeEach, describe, expect, it, vi } from 'vitest';
import { trackGlobalListeners } from './helpers-listeners';

trackGlobalListeners();

beforeEach(() => {
	vi.resetModules();
	vi.stubGlobal(
		'fetch',
		vi.fn(() => Promise.reject(new Error('offline'))),
	);
	document.body.innerHTML = `<div class="p-detail-inner-header"><h1>Whey</h1></div><div class="p-detail"><form class="pr-action"><input type="hidden" name="productId" value="1"><div class="add-to-cart"><button type="submit" class="add-to-cart-button">Do košíku</button></div></form><div class="p-detail-tabs-wrapper"></div></div>`;
});

describe('stránka detailu', () => {
	it('spustí srdce, blok Proč u nás, lištu košíku a sekci Hodí se k', async () => {
		const page = await import('../../src/pages/detail');
		page.init();
		expect(document.querySelector('.me-fav-toggle--detail')).not.toBeNull();
		expect(document.querySelector('.me-trust')).not.toBeNull();
		expect(document.querySelector('.me-sticky-cart')).not.toBeNull();
		expect(document.querySelector('.me-similar')).not.toBeNull();
	});
});
