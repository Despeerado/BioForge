/// <reference types="vite/client" />

declare const __APP_VERSION__: string;

interface MyEshopGlobal {
	version: string;
}

interface Window {
	myEshop?: MyEshopGlobal;
}
