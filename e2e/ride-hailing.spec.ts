import { expect, test } from '@playwright/test';
import {
  launchApp,
  longPressAndPin,
  startCleanPhone,
  touchSwipe,
} from './helpers/phone';

test.describe('Grap (Ride-Hailing) Cau Giay Map & Trip History', () => {
  test('opens activity history, inspects simulated Cau Giay route map, pins evidence, and navigates back', async ({ page }) => {
    const errors = await startCleanPhone(page, 'case_02');

    await launchApp(page, 'ride-hailing');

    // Switch to Hoạt động tab in Grap bottom navigation
    const nav = page.getByRole('navigation', { name: 'Điều hướng Grap' });
    await expect(nav).toBeVisible();
    await nav.getByRole('button', { name: 'Hoạt động' }).click();
    await expect(page.getByRole('heading', { name: 'Hoạt động' })).toBeVisible();

    // Tap a multi-street Cau Giay trip card (Indochina Plaza -> Chung cu An Binh) to open full-screen route map
    const multiStreetTrip = page.locator('[data-app-instance]:not([hidden]) [role="button"]').filter({
      hasText: 'Indochina Plaza',
    }).first();
    await multiStreetTrip.scrollIntoViewIfNeeded();
    await expect(multiStreetTrip).toBeVisible();
    await multiStreetTrip.click();

    const map = page.locator('[data-cau-giay-map="true"]');
    await expect(map).toBeVisible();
    await expect(map).toContainText('Quận Cầu Giấy, Hà Nội');
    await expect(page.locator('[data-route-eta-pill="true"]')).toBeVisible();

    // Verify map control touch targets >= 44x44px and test zoom / recenter
    const zoomIn = page.getByRole('button', { name: 'Phóng to bản đồ' });
    const recenter = page.getByRole('button', { name: 'Căn giữa tuyến đường' });
    const zoomBox = await zoomIn.boundingBox();
    expect(zoomBox).not.toBeNull();
    expect(zoomBox!.width).toBeGreaterThanOrEqual(44);
    expect(zoomBox!.height).toBeGreaterThanOrEqual(44);
    await zoomIn.click();
    await recenter.click();

    // Dragging inside the map pans without dismissing the route detail view
    const mapBox = await map.boundingBox();
    expect(mapBox).not.toBeNull();
    const cx = mapBox!.x + mapBox!.width / 2;
    const cy = mapBox!.y + mapBox!.height / 2;
    await touchSwipe(page, { x: cx, y: cy }, { x: cx + 70, y: cy + 40 });
    await expect(map).toBeVisible();

    // Expand bottom receipt sheet and pin route evidence via 380ms long-press
    const expandToggle = page.getByRole('button', { name: 'Mở rộng chi tiết chuyến đi' });
    await expect(expandToggle).toBeVisible();
    await expandToggle.click();

    const routeReceiptTarget = page
      .locator('[data-detail-layer] [data-evidence-target="true"]')
      .last();
    await expect(routeReceiptTarget).toBeVisible();
    await longPressAndPin(page, routeReceiptTarget);
    await expect(page.locator('[data-notebook-tab]')).toHaveAttribute('aria-label', /[1-9]\d* manh mối/);

    // Return to Hoạt động list using top-left Back button
    const backBtn = page.getByRole('button', { name: 'Quay lại lịch sử chuyến đi' });
    await expect(backBtn).toBeVisible();
    await backBtn.click();
    await expect(map).toBeHidden();
    await expect(page.getByRole('heading', { name: 'Hoạt động' })).toBeVisible();

    expect(errors).toEqual([]);
  });
});
