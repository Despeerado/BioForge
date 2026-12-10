// Shoptet fires these as native CustomEvents on document (verified in main-3g.js of Classic 11)
export type ShoptetEventName =
	| 'ShoptetDOMContentLoaded'
	| 'ShoptetDOMContentChanged'
	| 'ShoptetDOMPageContentLoaded'
	| 'ShoptetDOMPageMoreProductsLoaded'
	| 'ShoptetDOMCartContentLoaded'
	| 'ShoptetDOMCartCountUpdated'
	| 'ShoptetDOMSearchResultsLoaded'
	| 'ShoptetDOMAdvancedOrderLoaded'
	| 'ShoptetVariantAvailable'
	| 'ShoptetVariantUnavailable'
	| 'ShoptetCartAddCartItem'
	| 'ShoptetCartUpdated'
	| 'ShoptetPageSortingChanged';

export type ShoptetHandler = (event: CustomEvent) => void;

export function onShoptet(event: ShoptetEventName, handler: ShoptetHandler): () => void {
	const listener = (e: Event): void => handler(e as CustomEvent);
	document.addEventListener(event, listener);
	return () => document.removeEventListener(event, listener);
}

const INIT_FLAG = 'myEshopInit';

/** Runs init once per element, even when Shoptet re-renders and fires the event again. */
export function initOnce(element: HTMLElement, init: (element: HTMLElement) => void): boolean {
	if (element.dataset[INIT_FLAG] === '1') return false;
	element.dataset[INIT_FLAG] = '1';
	init(element);
	return true;
}
