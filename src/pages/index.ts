import { initBannerCarousel } from '../components/banner-carousel';
import { initProductCarousels } from '../components/product-carousel';
import { devLog } from '../core/log';

export function init(): void {
	devLog('page init: index');
	initBannerCarousel();
	initProductCarousels();
}
