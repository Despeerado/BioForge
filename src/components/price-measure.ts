import { onShoptet } from '../core/shoptet';

// Řádek „Měrná cena:“ na detailu. Shoptet vykreslí `.price-measure` s popiskem (sr-only) i tehdy, když produkt
// měrnou cenu nemá, takže zůstane prázdný řádek s odsazením (a čtečka přečte popisek bez hodnoty). Prázdný řádek
// se skryje atributem `hidden`. U variant Shoptet hodnotu doplňuje po volbě varianty (přepíná `.no-display`
// na textech varianty), proto se stav přepočítá při změně obsahu i při událostech variant.
// Bez JS zůstane nativní řádek. Styly: src/styles/pages/_detail.scss (`.price-measure[hidden]`).

const SELECTOR = '.p-detail .price-measure';

/** Viditelný obsah řádku bez popisku (`.sr-only`) a skrytých variant (`.no-display`). */
export function measureValue(node: HTMLElement): string {
	const copy = node.cloneNode(true) as HTMLElement;
	copy.querySelectorAll('.sr-only, .no-display').forEach((part) => part.remove());
	return copy.textContent?.replace(/\s+/g, ' ').trim() ?? '';
}

/** Skryje prázdné řádky měrné ceny, naplněné odkryje; vrací počet skrytých. */
export function syncPriceMeasure(root: ParentNode = document): number {
	let hidden = 0;
	for (const node of root.querySelectorAll<HTMLElement>(SELECTOR)) {
		const empty = measureValue(node) === '';
		if (node.hidden !== empty) node.hidden = empty;
		if (empty) hidden += 1;
	}
	return hidden;
}

export interface PriceMeasureHandle {
	destroy(): void;
}

export function initPriceMeasure(root: Document = document): PriceMeasureHandle | null {
	const nodes = root.querySelectorAll<HTMLElement>(SELECTOR);
	if (nodes.length === 0) return null;
	syncPriceMeasure(root);

	const cleanups: Array<() => void> = [];
	if (typeof MutationObserver !== 'undefined') {
		const observer = new MutationObserver(() => syncPriceMeasure(root));
		for (const node of nodes) observer.observe(node, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['class'] });
		cleanups.push(() => observer.disconnect());
	}
	for (const event of ['ShoptetVariantAvailable', 'ShoptetVariantUnavailable', 'ShoptetDOMContentChanged'] as const) {
		cleanups.push(onShoptet(event, () => syncPriceMeasure(root)));
	}
	return {
		destroy() {
			for (const cleanup of cleanups.splice(0)) cleanup();
		},
	};
}
