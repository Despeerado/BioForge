import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { initCookieReserve, measureReserve } from '../../src/components/cookie-reserve';

let resizeCallbacks: Array<() => void> = [];

function popup(top: number, height: number): HTMLElement {
	const el = document.createElement('div');
	el.dataset.testid = 'cookiesPopup';
	el.getBoundingClientRect = () => ({ top, height, bottom: top + height, left: 0, right: 0, width: 0, x: 0, y: top, toJSON: () => ({}) });
	document.body.append(el);
	return el;
}

const reserve = (): string => document.body.style.getPropertyValue('--me-cookie-height');
const flush = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

beforeEach(() => {
	document.body.innerHTML = '';
	document.body.removeAttribute('style');
	delete document.body.dataset.meCookieReserve;
	resizeCallbacks = [];
	vi.stubGlobal('innerHeight', 800);
	vi.stubGlobal(
		'ResizeObserver',
		class {
			constructor(callback: () => void) {
				resizeCallbacks.push(callback);
			}
			observe(): void {}
			disconnect(): void {}
		},
	);
});

afterEach(() => {
	vi.unstubAllGlobals();
});

describe('measureReserve', () => {
	it('vrací 0 bez lišty a pro skrytou lištu', () => {
		expect(measureReserve(null)).toBe(0);
		expect(measureReserve(popup(0, 0))).toBe(0);
	});

	it('počítá výšku od horní hrany lišty ke spodku okna plus mezeru', () => {
		expect(measureReserve(popup(671, 121))).toBe(129 + 8);
	});
});

describe('initCookieReserve', () => {
	it('bez lišty zapíše 0 px', () => {
		initCookieReserve();
		expect(reserve()).toBe('0px');
	});

	it('zapíše výšku viditelné lišty a po skrytí 0 px', () => {
		const el = popup(671, 121);
		initCookieReserve();
		expect(reserve()).toBe('137px');
		el.getBoundingClientRect = () => ({ top: 0, height: 0 }) as DOMRect;
		resizeCallbacks.forEach((callback) => callback());
		expect(reserve()).toBe('0px');
	});

	it('po odstranění lišty (souhlas) zapíše 0 px', async () => {
		const el = popup(671, 121);
		initCookieReserve();
		el.remove();
		await flush();
		expect(reserve()).toBe('0px');
	});

	it('je idempotentní a destroy uklidí', () => {
		popup(671, 121);
		const handle = initCookieReserve();
		expect(initCookieReserve()).toBeNull();
		handle?.destroy();
		expect(reserve()).toBe('');
		expect(document.body.dataset.meCookieReserve).toBeUndefined();
	});
});
