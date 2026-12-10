import './styles/main.scss';
import { initRouter } from './core/router';

const version = __APP_VERSION__;

window.myEshop = { version };
document.documentElement.dataset.myEshop = version;
console.info(`[my-eshop] v${version}`);

initRouter();
