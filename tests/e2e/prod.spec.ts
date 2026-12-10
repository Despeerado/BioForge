import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

const pkg = JSON.parse(readFileSync('package.json', 'utf-8')) as { version: string };

// TODO: remove skip once the loader is pasted into the Shoptet slots
test.skip(true, 'Loader is not in the production slot yet');

test('production homepage loads the jsDelivr build', async ({ page }) => {
	await page.goto('/');
	await expect(page.locator('html[data-my-eshop]')).toHaveAttribute('data-my-eshop', pkg.version);
});
