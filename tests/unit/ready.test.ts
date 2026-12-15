import { afterEach, describe, expect, it, vi } from 'vitest';
import { markReady } from '../../src/core/ready';

describe('markReady', () => {
	afterEach(() => {
		vi.restoreAllMocks();
	});

	it('nastaví data-me-ready až po doběhnutí inicializace', async () => {
		const root = document.createElement('html');
		let finish!: () => void;
		const pending = new Promise<void>((resolve) => {
			finish = resolve;
		});
		const done = markReady(root, pending);
		await new Promise((r) => setTimeout(r, 50));
		expect(root.hasAttribute('data-me-ready')).toBe(false);
		finish();
		await done;
		expect(root.hasAttribute('data-me-ready')).toBe(true);
	});

	it('nastaví data-me-ready i po chybě v inicializaci', async () => {
		const root = document.createElement('html');
		await markReady(root, Promise.reject(new Error('selhalo')));
		expect(root.hasAttribute('data-me-ready')).toBe(true);
	});
});
