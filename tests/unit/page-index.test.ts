import { afterEach, describe, expect, it, vi } from 'vitest';

const calls: string[] = [];

vi.mock('../../src/components/banner-carousel', () => ({ initBannerCarousel: () => calls.push('banner') }));
vi.mock('../../src/components/product-carousel', () => ({ initProductCarousels: () => calls.push('products') }));
vi.mock('../../src/components/blog-carousel', () => ({
	initBlogCarousel: () => {
		calls.push('blog');
		return Promise.resolve(null);
	},
}));

describe('pages/index init', () => {
	afterEach(() => {
		calls.length = 0;
		vi.useRealTimers();
	});

	it('banner spustí hned, produktové karusely a blog až odloženě', async () => {
		vi.useFakeTimers();
		const { init } = await import('../../src/pages/index');
		init();
		expect(calls).toEqual(['banner']);
		vi.runAllTimers();
		expect(calls).toEqual(['banner', 'products', 'blog']);
	});
});
