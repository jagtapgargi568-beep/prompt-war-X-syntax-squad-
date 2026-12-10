import { expect, test } from '@playwright/test';

test('FestFlow end-to-end dashboard, replan-on-change, feature modules, and Night Mode', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');

  await expect(
    page.getByRole('heading', { name: 'Fest Control Center' })
  ).toBeVisible();
  await expect(page.getByText(/Plan Health:/i)).toBeVisible();
  await expect(page.getByText(/Agent Debate & Before \/ After Fixes/i)).toBeVisible();

  // Capture crisp light-mode overview screenshot for README
  await page.screenshot({ path: 'docs/festflow-overview.png', fullPage: false });

  // Test Replan-on-Change ("What changed?")
  await page.getByRole('button', { name: 'Budget cut 20%' }).click();
  await expect(page.getByText(/Budget reduced by 20%/i)).toBeVisible();

  // Navigate across sidebar modules
  await page.getByRole('button', { name: /^Run Sheet/i }).click();
  await expect(page.getByRole('heading', { name: 'Day-of Run Sheet' })).toBeVisible();
  await expect(
    page.getByRole('link', { name: /Google Calendar/i }).first()
  ).toBeVisible();

  await page.getByRole('button', { name: /^Volunteers/i }).click();
  await expect(
    page.getByRole('heading', { name: 'Volunteer & Team Assignment Board' })
  ).toBeVisible();

  await page.getByRole('button', { name: /^Sponsors/i }).click();
  await expect(page.getByRole('heading', { name: 'Sponsor Tracker' })).toBeVisible();

  await page.getByRole('button', { name: /^Estimator/i }).click();
  await expect(
    page.getByRole('heading', { name: /Registration Estimator & City Benchmarks/i })
  ).toBeVisible();
  await page.selectOption('#est-city', 'bengaluru');
  await expect(
    page.getByRole('heading', {
      name: /Bengaluru \(RVCE \/ PES \/ IIIT\) — Cost Grounding/i,
    })
  ).toBeVisible();

  // Switch to Night Mode and capture dark-mode Overview screenshot
  await page.getByRole('button', { name: /Overview & Brief/i }).click();
  await page.getByRole('button', { name: /Night Mode/i }).click();
  await expect(page.locator('html')).toHaveClass(/dark/);
  await page.screenshot({ path: 'docs/festflow-dark.png', fullPage: false });
});
