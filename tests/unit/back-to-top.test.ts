import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createBackToTopButton, focusPageStart, initBackToTop, isPastThreshold } from '../../src/components/back-to-top';

describe('isPastThreshold', () => {
	it('do 1,5 výšky okna skryté, za ní vidět', () => {
		expect(isPastThreshold(0, 800)).toBe(false);
		expect(isPastThreshold(1200, 800)).toBe(false);
		expect(isPastThreshold(1201, 800)).toBe(true);
		expect(isPastThreshold(5000, 800)).toBe(true);
	});
});

describe('tlačítko', () => {
	beforeEach(() => {
		document.body.innerHTML = '<main id="content"></main>';
		document.body.className = '';
		document.body.removeAttribute('data-me-back-to-top');
		vi.stubGlobal('scrollTo', vi.fn());
		vi.stubGlobal('requestAnimationFrame', (cb: () => void) => {
			cb();
			return 1;
		});
	});
	afterEach(() => vi.unstubAllGlobals());

	it('vytvoří button s popiskem a ikonou', () => {
		const button = createBackToTopButton();
		expect(button.type).toBe('button');
		expect(button.getAttribute('aria-label')).toBe('Zpět nahoru');
		expect(button.querySelector('svg.me-icon')).not.toBeNull();
	});

	it('je idempotentní', () => {
		expect(initBackToTop()).not.toBeNull();
		expect(initBackToTop()).toBeNull();
		expect(document.querySelectorAll('.me-back-to-top')).toHaveLength(1);
	});

	it('v košíku a pokladně se nespustí', () => {
		document.body.classList.add('ordering-process');
		expect(initBackToTop()).toBeNull();
		expect(document.querySelector('.me-back-to-top')).toBeNull();
	});

	it('klik posune nahoru a dá fokus na #content', () => {
		const handle = initBackToTop();
		handle?.button.click();
		expect(window.scrollTo).toHaveBeenCalledWith(expect.objectContaining({ top: 0 }));
		expect(document.activeElement?.id).toBe('content');
		handle?.destroy();
		expect(document.querySelector('.me-back-to-top')).toBeNull();
	});

	it('focusPageStart bez #content použije body', () => {
		document.body.innerHTML = '';
		focusPageStart();
		expect(document.activeElement).toBe(document.body);
	});
});
