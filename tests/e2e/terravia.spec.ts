import { expect, test } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const SCREENSHOT_DIR = path.resolve('deliverables/screenshots');
fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

test.describe('TERRAVIA End-to-End Architectural & Rendering QA', () => {
  test('renders 3D estate, traverses all 11 scenes forward/backward, tests all 6 modes & engineering studio', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    const failedAssets: string[] = [];

    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text());
      }
    });
    page.on('pageerror', (err) => {
      pageErrors.push(String(err));
    });
    page.on('response', (res) => {
      if (res.status() >= 400) {
        failedAssets.push(`${res.status()} ${res.url()}`);
      }
    });

    await page.goto('/', { waitUntil: 'domcontentloaded' });

    // Wait for loading screen to disappear and WebGL canvas to report active telemetry
    await page.waitForFunction(
      () => {
        const loader = document.querySelector('.terravia-loader');
        const tel = (window as unknown as Record<string, unknown>).__TERRAVIA_TELEMETRY__ as
          | { triangles?: number }
          | undefined;
        return Boolean(loader?.classList.contains('is-ready')) && (tel?.triangles ?? 0) > 1000;
      },
      undefined,
      { polling: 250, timeout: 45000 }
    );

    // Let CSS fade-out and initial frames settle completely
    await page.waitForTimeout(1250);

    const initialTel = await page.evaluate(
      () => (window as unknown as Record<string, unknown>).__TERRAVIA_TELEMETRY__ as {
        cameraPos: [number, number, number];
        drawCalls: number;
        triangles: number;
      }
    );
    expect(initialTel.drawCalls).toBeGreaterThan(5);
    expect(initialTel.triangles).toBeGreaterThan(5000);

    // Capture Scene 01
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'scene-01-aerial-intro.png') });

    // Verify all 11 scene chapter jumps & key screenshots
    const jumpAndCapture = async (sceneCode: string, filename?: string) => {
      await page.getByRole('button', { name: new RegExp(`Jump to Scene ${sceneCode}:`) }).click();
      await page.waitForTimeout(950);
      await expect(page.locator('.terravia-kicker')).toContainText(`Scene ${sceneCode} / 11`);
      if (filename) {
        await page.screenshot({ path: path.join(SCREENSHOT_DIR, filename) });
      }
    };

    await jumpAndCapture('03', 'scene-03-courtyard-arrival.png');
    await jumpAndCapture('04', 'scene-04-vineyard-terraces.png');
    await jumpAndCapture('05', 'scene-05-building-facade.png');
    await jumpAndCapture('06', 'scene-06-conceptual-interior.png');
    await jumpAndCapture('07', 'scene-07-sunset-terrace-amphitheater.png');
    await jumpAndCapture('08');
    await jumpAndCapture('09', 'scene-09-golden-hour.png');
    await jumpAndCapture('10', 'scene-10-night-lighting.png');
    await jumpAndCapture('11', 'scene-11-panoramic-finale.png');

    const scene11Pos = await page.evaluate(
      () => ((window as unknown as Record<string, unknown>).__TERRAVIA_TELEMETRY__ as { cameraPos: number[] }).cameraPos
    );

    // Verify reversible backward scroll (Scene 11 -> Scene 02)
    await page.getByRole('button', { name: /Jump to Scene 02:/ }).click();
    await page.waitForTimeout(1000);
    await expect(page.locator('.terravia-kicker')).toContainText('Scene 02 / 11');
    const scene02Pos = await page.evaluate(
      () => ((window as unknown as Record<string, unknown>).__TERRAVIA_TELEMETRY__ as { cameraPos: number[] }).cameraPos
    );
    expect(scene02Pos[0]).not.toEqual(scene11Pos[0]);

    // Test Environment Mode + Overlays
    await page.getByRole('button', { name: 'Environment', exact: true }).click();
    await page.waitForTimeout(900);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'scene-08-sustainable-solar-overlays.png') });

    // Test Day / Night Mode slider & presets
    await page.getByRole('button', { name: 'Day / Night', exact: true }).click();
    await page.waitForTimeout(600);
    await page.getByRole('button', { name: 'Golden Hour' }).click();
    await page.waitForTimeout(500);
    await expect(page.locator('.terravia-ctrl-label')).toContainText('17:');

    // Test Architectural Inspection Mode & Landmarks
    await page.getByRole('button', { name: 'Inspect', exact: true }).click();
    await page.waitForTimeout(650);
    await page.getByRole('button', { name: 'Amphitheater', exact: true }).click();
    await page.waitForTimeout(750);
    await expect(page.locator('.terravia-info-title')).toContainText('Terraced Hillside Amphitheater');

    // Test Walk Mode + movement + collision stability
    await page.getByRole('button', { name: 'Walk', exact: true }).click();
    await page.waitForTimeout(450);
    const walkStart = await page.evaluate(
      () => ((window as unknown as Record<string, unknown>).__TERRAVIA_TELEMETRY__ as { cameraPos: number[] }).cameraPos
    );
    await page.keyboard.down('w');
    await page.waitForTimeout(450);
    await page.keyboard.up('w');
    const walkMoved = await page.evaluate(
      () => ((window as unknown as Record<string, unknown>).__TERRAVIA_TELEMETRY__ as { cameraPos: number[] }).cameraPos
    );
    expect(Math.hypot(walkMoved[0] - walkStart[0], walkMoved[2] - walkStart[2])).toBeGreaterThan(0.3);

    // Test Drone Mode
    await page.getByRole('button', { name: 'Drone', exact: true }).click();
    await page.waitForTimeout(400);
    const droneStart = await page.evaluate(
      () => ((window as unknown as Record<string, unknown>).__TERRAVIA_TELEMETRY__ as { cameraPos: number[] }).cameraPos
    );
    await page.keyboard.down('e');
    await page.waitForTimeout(350);
    await page.keyboard.up('e');
    const droneUp = await page.evaluate(
      () => ((window as unknown as Record<string, unknown>).__TERRAVIA_TELEMETRY__ as { cameraPos: number[] }).cameraPos
    );
    expect(droneUp[1]).toBeGreaterThan(droneStart[1]);

    // Test Graphics Quality Switcher & Reduced Motion Toggle
    await page.getByLabel('Graphics Quality').selectOption('medium');
    await page.waitForTimeout(350);
    await page.getByLabel('Graphics Quality').selectOption('high');
    await page.waitForTimeout(350);

    await page.getByRole('button', { name: 'Toggle reduced motion' }).click();
    await page.getByRole('button', { name: 'Toggle reduced motion' }).click();

    // Test Engineering Workspace Drawer + Assumptions from elevated Golden Hour / Inspect view
    await page.getByRole('button', { name: 'Inspect', exact: true }).click();
    await page.waitForTimeout(650);
    await page.getByRole('button', { name: /Engineering/i }).click();
    await expect(page.locator('.terravia-sim-banner')).toContainText('SIMULATED CONCEPTUAL ENGINEERING MODEL');
    await page.getByRole('button', { name: /Formulas & Units/i }).click();
    await expect(page.locator('.terravia-assumptions')).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'engineering-workspace.png') });
    await page.getByRole('button', { name: 'Close Engineering Workspace' }).click();

    // Test Reset View (R)
    await page.getByRole('button', { name: 'Reset camera view' }).click();
    await page.waitForTimeout(700);
    await expect(page.locator('.terravia-kicker')).toContainText('Scene 01 / 11');

    // Test Mobile Responsive Layout (390x844)
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(600);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 2
    );
    expect(overflow).toBe(false);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'mobile-viewport.png') });

    expect(failedAssets).toEqual([]);
    expect(pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });
});
