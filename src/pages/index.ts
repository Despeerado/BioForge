import { initBannerCarousel } from '../components/banner-carousel';
import { initBlogCarousel } from '../components/blog-carousel';
import { initProductCarousels } from '../components/product-carousel';
import { whenIdle } from '../core/idle';
import { devLog } from '../core/log';

export function init(): void {
	devLog('page init: index');
	// Banner je nad ohybem, proto hned (jinak by přeskočil až při dodatečné přestavbě)
	initBannerCarousel();
	// Produktové skupiny a blog jsou pod ohybem: mimo první úkol, každé v samostatné úloze
	whenIdle(() => {
		initProductCarousels();
	});
	whenIdle(() => {
		void initBlogCarousel();
	});
}
