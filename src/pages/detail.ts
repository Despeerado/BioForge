import { initDetailFavorite } from '../components/favorite-button';
import { initSimilarProducts } from '../components/similar-products';
import { initStickyCartBar } from '../components/sticky-cart-bar';
import { initTrustBlock } from '../components/trust-block';
import { fixDetailHeadings } from '../core/headings';
import { devLog } from '../core/log';

export function init(): void {
	devLog('page init: detail');
	fixDetailHeadings();
	initDetailFavorite();
	initTrustBlock();
	initStickyCartBar();
	initSimilarProducts();
}
