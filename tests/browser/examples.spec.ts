import { expect, test, type Page } from '@playwright/test';

async function geometry(page: Page): Promise<number[]> {
  return page.locator('.canvas').evaluate((node: HTMLElement): number[] => {
    const parent = node.parentElement;
    if (!parent) throw new Error('画布未挂载');
    const outer = parent.getBoundingClientRect();
    const inner = node.getBoundingClientRect();
    return [inner.x - outer.x, inner.y - outer.y, inner.width, inner.height].map(Math.round);
  });
}

for (const engine of ['vanilla', 'react', 'vue']) {
  test(engine + ' 切换模式、更新尺寸及关闭后滚动再恢复', async ({ page }): Promise<void> => {
    const errors: string[] = [];
    page.on('pageerror', (error: Error): void => {
      errors.push(error.message);
    });
    await page.goto('/');
    await page.locator('.canvas').waitFor();
    await page.locator(`[data-engine="${engine}"]`).click();
    await expect(page.locator(`[data-engine="${engine}"]`)).toHaveAttribute('aria-pressed', 'true');
    const box = page.locator('.viewport');
    await box.evaluate((node: HTMLElement): void => {
      node.style.width = '640px';
      node.style.height = '400px';
    });
    await expect.poll(() => geometry(page)).toEqual([0, 20, 640, 360]);
    await page.locator(`[data-engine="${engine}"]`).click();
    await page.getByLabel('左上角').check();
    await expect.poll(() => geometry(page)).toEqual([0, 0, 640, 360]);
    await page.getByLabel('拉伸铺满').check();
    await expect.poll(() => geometry(page)).toEqual([0, 0, 640, 400]);
    await page.getByRole('switch').uncheck();
    await expect(page.locator('.canvas')).toHaveCSS('transform', 'none');
    await expect.poll(() => geometry(page)).toEqual([0, 0, 1920, 1080]);
    await box.evaluate((node: HTMLElement): void => node.scrollTo(120, 80));
    await expect.poll(() => geometry(page)).toEqual([-120, -80, 1920, 1080]);
    await page.getByRole('switch').check();
    await expect.poll(() => geometry(page)).toEqual([0, 0, 640, 400]);
    await page.getByLabel('等比适配').check();
    await page.getByLabel('设计宽度').fill('800');
    await page.getByLabel('设计高度').fill('800');
    await expect.poll(() => geometry(page)).toEqual([0, 0, 400, 400]);
    await page.getByLabel('居中').check();
    await expect.poll(() => geometry(page)).toEqual([120, 0, 400, 400]);
    await page.getByRole('button', { name: '32:9' }).click();
    await expect.poll(() => geometry(page)).toEqual([0, 110, 640, 180]);
    await expect(page.locator('.canvas')).toHaveCSS('width', '5120px');
    expect(errors).toEqual([]);
  });
}

test('容器不受设计分辨率影响，单独调节外层、切换框架和重置', async ({ page }): Promise<void> => {
  await page.goto('/');
  const canvas = page.locator('.canvas');
  const box = page.locator('.viewport');
  await expect(canvas).toHaveCSS('width', '1920px');
  const initial = await box.boundingBox();
  if (!initial) throw new Error('找不到容器');
  expect(initial.height).toBeLessThan(720);
  await page.getByRole('button', { name: '22:9' }).click();
  await expect(canvas).toHaveCSS('height', '2160px');
  expect(await box.boundingBox()).toEqual(initial);
  await page.getByLabel('容器宽度').press('Home');
  await expect
    .poll(async (): Promise<number> => (await canvas.boundingBox())?.width ?? 0)
    .toBeCloseTo(initial.width / 4, 1);
  for (const engine of ['react', 'vue', 'vanilla']) {
    await page.locator(`[data-engine="${engine}"]`).click();
    await expect(page.locator(`[data-engine="${engine}"]`)).toHaveAttribute('aria-pressed', 'true');
    await expect(canvas).toHaveCount(1);
    await expect(canvas).toHaveCSS('width', '5280px');
  }
  await page.getByRole('button', { name: '重置' }).click();
  await expect(canvas).toHaveCSS('width', '1920px');
  expect(await box.boundingBox()).toEqual(initial);
  await page.setViewportSize({ width: 390, height: 844 });
  await expect.poll(async (): Promise<number> => (await canvas.boundingBox())?.width ?? 0).toBeLessThan(390);
  expect(await page.evaluate((): boolean => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
