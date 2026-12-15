// Úložiště oblíbených produktů. Shoptet Free nemá nativní wishlist, seznam ID produktů
// (`data-micro-product-id`, na detailu `input[name=productId]`) žije v localStorage pod klíčem `me-favorites`.
// Formát: {"v":1,"ids":["46","52"]}, pořadí je pořadí přidání. Nedostupný localStorage (soukromý režim,
// zablokované úložiště, plná kvóta) nahradí paměť stránky, poškozená data se berou jako prázdný seznam.
// Každá změna zavolá odběratele a vyšle `me:favorites-count` (počet v hlavičce); změna v jiné záložce
// přijde přes událost `storage` (viz initFavoritesSync).

export const FAVORITES_KEY = 'me-favorites';
export const FAVORITES_VERSION = 1;
export const FAVORITES_COUNT_EVENT = 'me:favorites-count';

export type FavoritesListener = (ids: readonly string[]) => void;

const MAX_IDS = 200;
const MAX_ID_LENGTH = 32;

const listeners = new Set<FavoritesListener>();
let memory: string[] = [];
let storageFailed = false;
let syncStarted = false;

function sanitize(value: unknown): string[] {
	if (!Array.isArray(value)) return [];
	const seen = new Set<string>();
	for (const item of value) {
		const id = typeof item === 'number' ? String(item) : item;
		if (typeof id === 'string' && id.length > 0 && id.length <= MAX_ID_LENGTH && !seen.has(id)) seen.add(id);
		if (seen.size >= MAX_IDS) break;
	}
	return [...seen];
}

function read(): string[] {
	if (storageFailed) return memory;
	try {
		const raw = window.localStorage.getItem(FAVORITES_KEY);
		if (raw === null) return [];
		const data = JSON.parse(raw) as { v?: unknown; ids?: unknown } | null;
		if (data === null || typeof data !== 'object' || data.v !== FAVORITES_VERSION) return [];
		return sanitize(data.ids);
	} catch (error) {
		// SecurityError při zablokovaném úložišti: dál se pracuje jen s pamětí. SyntaxError (poškozený JSON) je jen prázdný seznam.
		if (!(error instanceof SyntaxError)) storageFailed = true;
		return storageFailed ? memory : [];
	}
}

function write(ids: string[]): void {
	memory = ids;
	if (storageFailed) return;
	try {
		window.localStorage.setItem(FAVORITES_KEY, JSON.stringify({ v: FAVORITES_VERSION, ids }));
	} catch {
		storageFailed = true;
	}
}

function notify(ids: readonly string[]): void {
	for (const listener of [...listeners]) {
		try {
			listener(ids);
		} catch (error) {
			console.error('[my-eshop] favorites listener', error);
		}
	}
	document.dispatchEvent(new CustomEvent(FAVORITES_COUNT_EVENT, { detail: { count: ids.length, ids: [...ids] } }));
}

/** Kopie seznamu ID v pořadí přidání. */
export function getFavorites(): string[] {
	return [...read()];
}

export function hasFavorite(id: string): boolean {
	return read().includes(id);
}

export function addFavorite(id: string): boolean {
	const key = String(id).trim();
	if (!key || key.length > MAX_ID_LENGTH) return false;
	const ids = read();
	if (ids.includes(key)) return false;
	const next = [...ids, key].slice(-MAX_IDS);
	write(next);
	notify(next);
	return true;
}

export function removeFavorite(id: string): boolean {
	const ids = read();
	if (!ids.includes(id)) return false;
	const next = ids.filter((item) => item !== id);
	write(next);
	notify(next);
	return true;
}

/** Přepne stav a vrátí nový (true = je v oblíbených). */
export function toggleFavorite(id: string): boolean {
	if (hasFavorite(id)) {
		removeFavorite(id);
		return false;
	}
	return addFavorite(id);
}

/** Přihlásí odběr změn (i z jiných záložek po initFavoritesSync). Vrací funkci pro odhlášení. */
export function subscribeFavorites(listener: FavoritesListener): () => void {
	listeners.add(listener);
	return () => {
		listeners.delete(listener);
	};
}

/** Změna z jiné záložky: událost `storage` se v té, která zapisuje, nespustí. Idempotentní. */
export function initFavoritesSync(): void {
	if (syncStarted) return;
	syncStarted = true;
	window.addEventListener('storage', (event) => {
		// key === null znamená vyčištění celého úložiště
		if (event.key !== null && event.key !== FAVORITES_KEY) return;
		notify(read());
	});
}
