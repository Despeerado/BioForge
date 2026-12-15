// Sdílené načtení výpisu /sortiment/ (všechny produkty, bez stránkování). Shoptet Free nemá API produktů,
// proto stránky, které potřebují karty produktů mimo výpis (Oblíbené, Související produkty u článku), stáhnou
// HTML výpisu a vyberou z něj karty `.product` podle `data-micro-product-id`. Stahuje se jednou za stránku.

export const LISTING_URL = '/sortiment/';

export type CardMap = Map<string, HTMLElement>;

// Každý výpis (výchozí /sortiment/, u detailu i kategorie) se stahuje jednou za stránku.
const cache = new Map<string, CardMap>();
const pending = new Map<string, Promise<CardMap>>();

/** ID produktu z karty (`.p[data-micro-product-id]` uvnitř `.product`). */
export function cardId(card: ParentNode): string | null {
	return card.querySelector<HTMLElement>('.p[data-micro-product-id]')?.dataset.microProductId ?? null;
}

/** Karty `.product` z HTML výpisu podle `data-micro-product-id` (v pořadí výpisu). */
export function parseProductCards(html: string): CardMap {
	const doc = new DOMParser().parseFromString(html, 'text/html');
	const cards: CardMap = new Map();
	for (const card of doc.querySelectorAll<HTMLElement>('.product')) {
		const id = cardId(card);
		if (id && !cards.has(id)) cards.set(id, document.adoptNode(card));
	}
	return cards;
}

/** Výpis se stahuje jednou za stránku (credentials kvůli cenám přihlášeného zákazníka). Výchozí je /sortiment/. */
export function loadCards(fetcher: typeof fetch = fetch, url: string = LISTING_URL): Promise<CardMap> {
	const cached = cache.get(url);
	if (cached) return Promise.resolve(cached);
	let request = pending.get(url);
	if (!request) {
		request = fetcher(url, { credentials: 'include' })
			.then((response) => {
				if (!response.ok) throw new Error(`HTTP ${response.status}`);
				return response.text();
			})
			.then((html) => {
				const cards = parseProductCards(html);
				if (cards.size === 0) throw new Error('Výpis neobsahuje žádné produkty');
				cache.set(url, cards);
				return cards;
			})
			.finally(() => {
				pending.delete(url);
			});
		pending.set(url, request);
	}
	return request;
}

/**
 * Shoptet odkládá obrázky karet: `src` je prázdné SVG a skutečná adresa je v `data-src`, kterou nahrazuje
 * až jeho unveil při načtení stránky. U karet vložených z /sortiment/ se nespustí, proto se adresa přenese zde.
 */
export function unveilImages(card: ParentNode): void {
	for (const img of card.querySelectorAll<HTMLImageElement>('img[data-src]')) {
		const src = img.dataset.src?.trim();
		if (!src) continue;
		img.loading = 'lazy';
		img.src = src;
		img.removeAttribute('data-src');
	}
}

/** Název produktu z karty (pro výběr podle shody slov). */
export function cardTitle(card: ParentNode): string {
	const node = card.querySelector('[data-testid="productCardName"]') ?? card.querySelector('a.name');
	return node?.textContent?.replace(/\s+/g, ' ').trim() ?? '';
}
