import { initDetailFavorite } from '../components/favorite-button';
import { initSimilarProducts } from '../components/similar-products';
import { initPriceMeasure } from '../components/price-measure';
import { initQuantityPresets } from '../components/quantity-presets';
import { initStickyCartBar } from '../components/sticky-cart-bar';
import { initTrustBlock } from '../components/trust-block';
import { initVariantPicker } from '../components/variant-picker';
import { fixDetailHeadings } from '../core/headings';
import { devLog } from '../core/log';

export function init(): void {
	devLog('page init: detail');
	fixDetailHeadings();
	initDetailFavorite();
	initPriceMeasure();
	initVariantPicker();
	initQuantityPresets();
	initTrustBlock();
	initStickyCartBar();
	initSimilarProducts();
}
