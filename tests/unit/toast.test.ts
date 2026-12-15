import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

type Toast = typeof import('../../src/components/toast');
type Store = typeof import('../../src/core/favorites');
let toast: Toast;
let store: Store;

beforeEach(async () => {
	vi.useFakeTimers();
	window.localStorage.clear();
	vi.resetModules();
	toast = await import('../../src/components/toast');
	store = await import('../../src/core/favorites');
	document.body.innerHTML = '';
});

afterEach(() => {
	vi.useRealTimers();
});

describe('showToast', () => {
	it('vytvoří jednu živou oblast a znovu ji použije', () => {
		toast.showToast({ message: 'A' });
		toast.showToast({ message: 'B' });
		const regions = document.querySelectorAll('.me-toast-region');
		expect(regions).toHaveLength(1);
		expect(regions[0]?.getAttribute('aria-live')).toBe('polite');
		expect(regions[0]?.getAttribute('role')).toBe('status');
		expect(regions[0]?.querySelectorAll('.me-toast')).toHaveLength(2);
	});

	it('vykreslí text a odkaz akce', () => {
		const el = toast.showToast({ message: 'Přidáno', action: { label: 'Zobrazit', href: '/oblibene/' } });
		expect(el.querySelector('.me-toast__text')?.textContent).toBe('Přidáno');
		expect(el.querySelector('a')?.getAttribute('href')).toBe('/oblibene/');
	});

	it('po 4 s toast skryje', () => {
		const el = toast.showToast({ message: 'A' });
		vi.advanceTimersByTime(toast.TOAST_DURATION_MS - 1);
		expect(el.isConnected).toBe(true);
		vi.advanceTimersByTime(1);
		vi.advanceTimersByTime(500);
		expect(el.isConnected).toBe(false);
	});

	it('při najetí myší odpočet zastaví a po opuštění znovu spustí', () => {
		const el = toast.showToast({ message: 'A' });
		vi.advanceTimersByTime(1000);
		el.dispatchEvent(new MouseEvent('mouseenter'));
		vi.advanceTimersByTime(10_000);
		expect(el.isConnected).toBe(true);
		el.dispatchEvent(new MouseEvent('mouseleave'));
		vi.advanceTimersByTime(3000 + 500);
		expect(el.isConnected).toBe(false);
	});

	it('při fokusu odpočet zastaví', () => {
		const el = toast.showToast({ message: 'A', action: { label: 'Zobrazit', href: '/x/' } });
		el.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
		vi.advanceTimersByTime(10_000);
		expect(el.isConnected).toBe(true);
	});

	it('křížek toast zavře', () => {
		const el = toast.showToast({ message: 'A' });
		el.querySelector<HTMLButtonElement>('.me-toast__close')?.click();
		vi.advanceTimersByTime(500);
		expect(el.isConnected).toBe(false);
	});

	it('drží nejvýše 3 toasty', () => {
		for (let i = 0; i < 5; i += 1) toast.showToast({ message: String(i) });
		expect(document.querySelectorAll('.me-toast')).toHaveLength(3);
	});
});

describe('posun nad spodní lišty', () => {
	const bar = (selector: string, top: number): void => {
		const el = document.createElement('div');
		if (selector.startsWith('.')) el.className = selector.slice(1);
		else el.setAttribute('data-testid', 'cookiesPopup');
		el.getBoundingClientRect = () => ({ top, height: 100, bottom: top + 100 }) as DOMRect;
		document.body.append(el);
	};

	it('bez lišt je posun 0', () => {
		const el = toast.showToast({ message: 'A' });
		expect(el.parentElement?.style.getPropertyValue('--me-toast-offset-bottom')).toBe('0px');
	});

	it('toast stojí nad cookie lištou', () => {
		bar('cookie', window.innerHeight - 120);
		const el = toast.showToast({ message: 'A' });
		expect(el.parentElement?.style.getPropertyValue('--me-toast-offset-bottom')).toBe('112px');
	});

	it('nad nejvyšší z lišt (lišta košíku nad cookie lištou)', () => {
		bar('cookie', window.innerHeight - 120);
		bar('.me-sticky-cart', window.innerHeight - 190);
		const el = toast.showToast({ message: 'A' });
		expect(el.parentElement?.style.getPropertyValue('--me-toast-offset-bottom')).toBe('182px');
	});

	it('schovanou lištu mimo okno ignoruje', () => {
		bar('.me-sticky-cart', window.innerHeight + 10);
		const el = toast.showToast({ message: 'A' });
		expect(el.parentElement?.style.getPropertyValue('--me-toast-offset-bottom')).toBe('0px');
	});
});

describe('initToast', () => {
	it('po přidání do oblíbených ukáže toast s odkazem Zobrazit, po odebrání bez odkazu', () => {
		toast.initToast();
		store.addFavorite('46');
		let el = document.querySelector('.me-toast');
		expect(el?.textContent).toContain('Přidáno do oblíbených');
		expect(el?.querySelector('a')?.getAttribute('href')).toBe('/oblibene/');
		document.body.innerHTML = '';
		store.removeFavorite('46');
		el = document.querySelector('.me-toast');
		expect(el?.textContent).toContain('Odebráno z oblíbených');
		expect(el?.querySelector('a')).toBeNull();
	});

	it('úvodní načtení stránky s uloženými oblíbenými toast nevyvolá', () => {
		store.addFavorite('46');
		document.body.innerHTML = '';
		toast.initToast();
		expect(document.querySelector('.me-toast')).toBeNull();
	});

	it('na stránce Oblíbené u přidání neodkazuje na sebe', () => {
		document.body.className = 'in-oblibene';
		toast.initToast();
		store.addFavorite('7');
		expect(document.querySelector('.me-toast a')).toBeNull();
		document.body.className = '';
	});

	it('je idempotentní', () => {
		toast.initToast();
		toast.initToast();
		store.addFavorite('1');
		expect(document.querySelectorAll('.me-toast')).toHaveLength(1);
	});
});
