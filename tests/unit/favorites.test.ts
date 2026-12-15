import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FAVORITES_KEY } from '../../src/core/favorites';

import { trackGlobalListeners } from './helpers-listeners';

type Store = typeof import('../../src/core/favorites');
let store: Store;

trackGlobalListeners();

beforeEach(async () => {
	window.localStorage.clear();
	vi.resetModules();
	store = await import('../../src/core/favorites');
});

afterEach(() => {
	vi.restoreAllMocks();
});

describe('úložiště oblíbených', () => {
	it('ukládá ID v pořadí přidání s verzí dat', () => {
		store.addFavorite('46');
		store.addFavorite('52');
		expect(store.getFavorites()).toEqual(['46', '52']);
		expect(JSON.parse(window.localStorage.getItem(FAVORITES_KEY) ?? '')).toEqual({ v: 1, ids: ['46', '52'] });
	});

	it('nepřidá duplicitu ani prázdné ID, remove a toggle fungují', () => {
		expect(store.addFavorite('46')).toBe(true);
		expect(store.addFavorite('46')).toBe(false);
		expect(store.addFavorite('  ')).toBe(false);
		expect(store.hasFavorite('46')).toBe(true);
		expect(store.toggleFavorite('46')).toBe(false);
		expect(store.hasFavorite('46')).toBe(false);
		expect(store.toggleFavorite('46')).toBe(true);
		expect(store.removeFavorite('46')).toBe(true);
		expect(store.removeFavorite('46')).toBe(false);
	});

	it('poškozená nebo jinak verzovaná data bere jako prázdný seznam', () => {
		window.localStorage.setItem(FAVORITES_KEY, '{nesmysl');
		expect(store.getFavorites()).toEqual([]);
		window.localStorage.setItem(FAVORITES_KEY, JSON.stringify({ v: 99, ids: ['1'] }));
		expect(store.getFavorites()).toEqual([]);
		window.localStorage.setItem(FAVORITES_KEY, JSON.stringify({ v: 1, ids: ['1', 1, '1', null, { a: 1 }, '2'] }));
		expect(store.getFavorites()).toEqual(['1', '2']);
		store.addFavorite('3');
		expect(store.getFavorites()).toEqual(['1', '2', '3']);
	});

	it('nedostupný localStorage nahradí paměť stránky', () => {
		vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
			throw new DOMException('blocked', 'SecurityError');
		});
		vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
			throw new DOMException('blocked', 'SecurityError');
		});
		expect(store.getFavorites()).toEqual([]);
		store.addFavorite('46');
		expect(store.getFavorites()).toEqual(['46']);
		expect(store.hasFavorite('46')).toBe(true);
	});

	it('plná kvóta při zápisu nezahodí změnu v rámci stránky', () => {
		vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
			throw new DOMException('full', 'QuotaExceededError');
		});
		store.addFavorite('46');
		expect(store.getFavorites()).toEqual(['46']);
	});

	it('změna zavolá odběratele a vyšle me:favorites-count', () => {
		const listener = vi.fn();
		const counts: number[] = [];
		const onCount = (event: Event): void => {
			counts.push((event as CustomEvent<{ count: number }>).detail.count);
		};
		document.addEventListener('me:favorites-count', onCount);
		const off = store.subscribeFavorites(listener);
		store.addFavorite('46');
		store.addFavorite('52');
		store.removeFavorite('46');
		off();
		store.addFavorite('61');
		document.removeEventListener('me:favorites-count', onCount);
		expect(listener).toHaveBeenCalledTimes(3);
		expect(listener).toHaveBeenLastCalledWith(['52']);
		expect(counts).toEqual([1, 2, 1, 2]);
	});

	it('změna z jiné záložky (storage) přepočítá stav a upozorní odběratele', () => {
		store.initFavoritesSync();
		store.initFavoritesSync();
		const listener = vi.fn();
		store.subscribeFavorites(listener);
		window.localStorage.setItem(FAVORITES_KEY, JSON.stringify({ v: 1, ids: ['7', '8'] }));
		window.dispatchEvent(new StorageEvent('storage', { key: FAVORITES_KEY }));
		expect(listener).toHaveBeenCalledTimes(1);
		expect(listener).toHaveBeenCalledWith(['7', '8']);
		window.dispatchEvent(new StorageEvent('storage', { key: 'jiny-klic' }));
		expect(listener).toHaveBeenCalledTimes(1);
	});
});
