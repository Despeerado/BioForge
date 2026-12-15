import { initCategoryToolbar } from '../components/category-toolbar';
import { devLog } from '../core/log';
import { onShoptet } from '../core/shoptet';

export function init(): void {
	devLog('page init: category');
	initCategoryToolbar();
	// Shoptet po změně filtru, ceny nebo řazení přepíše #filters a výpis
	onShoptet('ShoptetDOMPageContentLoaded', initCategoryToolbar);
}
