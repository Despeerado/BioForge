import './styles/main.scss';
import { initHeaderActions } from './components/header-actions';
import { initMainMenu } from './components/main-menu';
import { watchSampleLabels } from './components/sample-label';
import { initSiteFooter } from './components/site-footer';
import { initRouter } from './core/router';
import { markReady } from './core/ready';

const version = __APP_VERSION__;

window.myEshop = { version };
document.documentElement.dataset.myEshop = version;
console.info(`[my-eshop] v${version}`);

// Hlavička a patička jsou na všech stránkách, proto mimo router
initHeaderActions();
initMainMenu();
initSiteFooter();
watchSampleLabels();
void markReady(document.documentElement, initRouter());
