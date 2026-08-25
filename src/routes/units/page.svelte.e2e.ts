import { expect, test } from '@playwright/test';

test('converts 1 token to raw wei', async ({ page }) => {
	await page.goto('/units/');
	await page.locator('#units-human').fill('1');

	await expect(page.locator('#units-raw')).toHaveValue('1000000000000000000');
	await expect(page.getByText('1,000,000,000,000,000,000')).toBeVisible();
});

test('converts scientific notation back to human units', async ({ page }) => {
	await page.goto('/units/');
	await page.getByRole('button', { name: '6 · USDT' }).click();
	await page.locator('#units-raw').fill('1e6');

	await expect(page.locator('#units-human')).toHaveValue('1');
});
