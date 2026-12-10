import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

const pkg = JSON.parse(readFileSync('package.json', 'utf-8')) as { version: string };

test('homepage via dev proxy exposes window.myEshop', async ({ page }) => {
	await page.goto('/');
	await expect(page.locator('html[data-my-eshop]')).toHaveAttribute('data-my-eshop', pkg.version);
	expect(await page.evaluate(() => window.myEshop?.version)).toBe(pkg.version);
});
