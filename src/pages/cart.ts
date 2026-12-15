import { hideCartImageLinks } from '../components/cart-item-links';
import { initEmptyCart } from '../components/empty-cart';
import { initFreeShippingBar } from '../components/free-shipping-bar';
import { initFreeShippingFill } from '../components/free-shipping-fill';
import { fixEmptyCartHeadings } from '../core/headings';
import { devLog } from '../core/log';
import { onShoptet } from '../core/shoptet';

// Košík a objednávka (body.ordering-process). Krok 1 košíku: lišta dopravy zdarma a pod ní návrhy produktů do dopravy zdarma,
// prázdný košík: tlačítko.
// Shoptet po změně množství a odebrání vymění obsah košíku a pustí ShoptetDOMCartContentLoaded.
export function init(): void {
	devLog('page init: cart');
	const run = (): void => {
		initFreeShippingFill(initFreeShippingBar());
		initEmptyCart();
		fixEmptyCartHeadings();
		hideCartImageLinks();
	};
	run();
	onShoptet('ShoptetDOMCartContentLoaded', run);
}
