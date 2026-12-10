import { defineConfig, devices } from '@playwright/test';

const shopUrl = process.env.SHOP_URL || 'https://832694.myshoptet.com';

export default defineConfig({
	testDir: 'tests/e2e',
	workers: 1,
	reporter: 'list',
	use: { ignoreHTTPSErrors: true },
	webServer: {
		command: 'npm run dev',
		url: 'https://localhost:5173/',
		ignoreHTTPSErrors: true,
		reuseExistingServer: true,
		timeout: 60_000,
	},
	projects: [
		{ name: 'dev', testMatch: /dev\.spec\.ts/, use: { ...devices['Desktop Chrome'], baseURL: 'https://localhost:5173', ignoreHTTPSErrors: true } },
		{ name: 'production', testMatch: /prod\.spec\.ts/, use: { ...devices['Desktop Chrome'], baseURL: shopUrl } },
	],
});
