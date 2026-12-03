import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("renders the contact page and switches morphing tabs", async ({ page }) => {
  await page.goto("/contact");

  await expect(page.getByRole("banner")).toHaveCount(0);
  await expect(page.getByRole("heading", { level: 1, name: "Contact" })).toHaveCount(1);
  await expect(page.getByText("Let's talk.")).toHaveCount(0);
  const tablist = page.getByRole("tablist", { name: "Contact options" });
  const tabs = tablist.getByRole("tab");

  await expect(tabs).toHaveCount(3);
  await expect(tablist.getByRole("tab", { name: "Email" })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("tabpanel")).toContainText("anmolbhambra24@gmail.com");

  await tablist.getByRole("tab", { name: "Social" }).click();
  await expect(tablist.getByRole("tab", { name: "Social" })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("tabpanel")).toContainText("LinkedIn");

  await tablist.getByRole("tab", { name: "Status" }).click();
  await expect(tablist.getByRole("tab", { name: "Status" })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("tabpanel")).toContainText("Availability");
});

test("supports arrow-key tab navigation", async ({ page }) => {
  await page.goto("/contact");

  const tablist = page.getByRole("tablist", { name: "Contact options" });
  await tablist.getByRole("tab", { name: "Email" }).focus();
  await page.keyboard.press("ArrowRight");

  await expect(tablist.getByRole("tab", { name: "Social" })).toHaveAttribute("aria-selected", "true");
  await expect(tablist.getByRole("tab", { name: "Social" })).toBeFocused();
});

test("reorders contact tabs with a pointer drag", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name === "mobile", "Pointer reorder is verified on desktop.");
  await page.goto("/contact");

  const tablist = page.getByRole("tablist", { name: "Contact options" });
  const email = tablist.getByRole("tab", { name: "Email" });
  const status = tablist.getByRole("tab", { name: "Status" });
  const emailBox = await email.boundingBox();
  const statusBox = await status.boundingBox();
  expect(emailBox).not.toBeNull();
  expect(statusBox).not.toBeNull();

  await page.mouse.move(emailBox!.x + emailBox!.width / 2, emailBox!.y + emailBox!.height / 2);
  await page.mouse.down();
  await page.mouse.move(statusBox!.x + statusBox!.width / 2, statusBox!.y + statusBox!.height / 2, {
    steps: 12,
  });
  await page.mouse.up();
  await page.waitForTimeout(800);

  const labels = await tablist.getByRole("tab").allTextContents();
  expect(labels).toEqual(["Social", "Status", "Email"]);
});

test("keeps the contact page responsive and accessible", async ({ page }) => {
  for (const width of [1440, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/contact");

    const hasHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(hasHorizontalOverflow, `horizontal overflow at ${width}px`).toBe(false);

    const tablist = page.getByRole("tablist", { name: "Contact options" });
    await expect(tablist).toBeVisible();
    const box = await tablist.boundingBox();
    expect(box).not.toBeNull();
    expect(box!.x).toBeGreaterThanOrEqual(0);
    expect(box!.x + box!.width).toBeLessThanOrEqual(width + 1);
  }

  const results = await new AxeBuilder({ page }).analyze();
  const blockingViolations = results.violations.filter(
    (violation) => violation.impact === "serious" || violation.impact === "critical",
  );
  expect(blockingViolations).toEqual([]);
});
