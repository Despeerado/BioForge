import { readFileSync } from 'node:fs';
import { defineConfig, loadEnv } from 'vite';
import basicSsl from '@vitejs/plugin-basic-ssl';
import { shoptetProxy } from './tools/shoptet-proxy.ts';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf-8')) as { version: string };

export default defineConfig(({ mode }) => {
	const env = loadEnv(mode, process.cwd(), '');
	const shopUrl = env.SHOP_URL || 'https://832694.myshoptet.com';

	return {
		define: {
			__APP_VERSION__: JSON.stringify(pkg.version),
			// Režim knihovny process.env nenahrazuje a wheel-gestures (embla-carousel-wheel-gestures) ho čte;
			// v prohlížeči by vyhodil ReferenceError a modul stránky by se nespustil
			'process.env.NODE_ENV': JSON.stringify(mode === 'production' ? 'production' : 'development'),
		},
		plugins: [basicSsl(), shoptetProxy({ shopUrl })],
		server: { port: 5173, strictPort: true },
		build: {
			target: 'es2020',
			sourcemap: true,
			cssCodeSplit: false,
			lib: {
				entry: 'src/main.ts',
				name: 'MyEshop',
				formats: ['iife'],
				fileName: () => 'my-eshop.js',
				cssFileName: 'my-eshop',
			},
		},
		test: {
			environment: 'jsdom',
			include: ['tests/unit/**/*.test.ts'],
		},
	};
});
