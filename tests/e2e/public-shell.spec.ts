import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test("renders the public route shell and five-item dock", async ({ page }) => {
  await page.goto("/");

  await expect(page.getByRole("heading", { level: 1, name: "Anmol Singh" })).toBeVisible();

  const primaryNavigation = page.getByRole("navigation", { name: "Primary" });
  await expect(primaryNavigation).toBeVisible();
  await expect(primaryNavigation.getByRole("link")).toHaveCount(5);
  await expect(primaryNavigation.getByRole("link", { name: "Home" })).toHaveAttribute("aria-current", "page");
  await expect(primaryNavigation.getByRole("link", { name: "Projects" })).toBeVisible();
  await expect(primaryNavigation.getByRole("link", { name: "Resume" })).toBeVisible();
  await expect(primaryNavigation.getByRole("link", { name: "Contact" })).toBeVisible();
  await expect(primaryNavigation.getByRole("link", { name: "About" })).toBeVisible();
});

test("moves focus to the skip link first and navigates to About", async ({ page }) => {
  await page.goto("/");

  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Skip to content" })).toBeFocused();

  await page.getByRole("navigation", { name: "Primary" }).getByRole("link", { name: "About" }).click();
  await expect(page).toHaveURL(/\/about$/);
  await expect(page.getByRole("heading", { level: 1, name: "Full-stack work, without the noise." })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Primary" }).getByRole("link", { name: "About" })).toHaveAttribute(
    "aria-current",
    "page",
  );
});

test("has no serious or critical automated accessibility violations", async ({ page }) => {
  await page.goto("/");

  const results = await new AxeBuilder({ page }).analyze();
  const blockingViolations = results.violations.filter(
    (violation) => violation.impact === "serious" || violation.impact === "critical",
  );

  expect(blockingViolations).toEqual([]);
});

test("keeps the shell inside the viewport across core breakpoints", async ({ page }) => {
  const widths = [1440, 1024, 820, 768, 390, 320];

  for (const width of widths) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");

    const hasHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(hasHorizontalOverflow, `horizontal overflow at ${width}px`).toBe(false);

    const dock = page.getByRole("navigation", { name: "Primary" });
    await expect(dock).toBeVisible();

    const box = await dock.boundingBox();
    expect(box).not.toBeNull();
    expect(box!.x).toBeGreaterThanOrEqual(0);
    expect(box!.x + box!.width).toBeLessThanOrEqual(width + 1);
  }
});

test("reports service health", async ({ request }) => {
  const response = await request.get("/api/health");

  expect(response.ok()).toBe(true);
  expect(await response.json()).toMatchObject({
    status: "ok",
    service: "portfolio-v2",
  });
});

test("renders the public contact form without exposing delivery configuration", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Send a message" })).toBeVisible();
  await expect(page.getByLabel("Name")).toBeVisible();
  await expect(page.getByLabel("Email")).toBeVisible();
  await expect(page.getByLabel("Message")).toBeVisible();
  await expect(page.getByRole("button", { name: "Send message" })).toBeVisible();
  await expect(page.getByText(/resend|blob_read_write_token/i)).toHaveCount(0);
});
