import './styles/main.scss';
import { initBackToTop } from './components/back-to-top';
import { initCartConfirm } from './components/cart-confirm';
import { initCartWidget } from './components/cart-widget';
import { initCookieReserve } from './components/cookie-reserve';
import { watchDiscountFlags } from './components/discount-flag';
import { initFavoriteButtons } from './components/favorite-button';
import { initHeaderActions } from './components/header-actions';
import { initMainMenu } from './components/main-menu';
import { initModalA11y } from './components/modal-a11y';
import { watchSampleLabels } from './components/sample-label';
import { initSearchWhisperer } from './components/search-whisperer';
import { initSiteFooter } from './components/site-footer';
import { initSupportContact } from './components/support-contact';
import { initToast } from './components/toast';
import { initRouter } from './core/router';
import { markReady } from './core/ready';

const version = __APP_VERSION__;

window.myEshop = { version };
document.documentElement.dataset.myEshop = version;
console.info(`[my-eshop] v${version}`);

// Hlavička a patička jsou na všech stránkách, proto mimo router
initHeaderActions();
initMainMenu();
initSearchWhisperer();
initSiteFooter();
initSupportContact();
initFavoriteButtons();
initModalA11y();
initToast();
initBackToTop();
initCartConfirm();
initCartWidget();
initCookieReserve();
watchSampleLabels();
watchDiscountFlags();
void markReady(document.documentElement, initRouter());
