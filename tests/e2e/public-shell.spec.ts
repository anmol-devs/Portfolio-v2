import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test("renders the public route shell and five-item dock", async ({ page }) => {
  await page.goto("/");

  await expect(page.getByRole("heading", { level: 1, name: "Anmol Singh" })).toBeVisible();
  await expect(page.getByRole("banner")).toHaveCount(0);
  await expect(page.getByRole("img", { name: "Anime fighter in a spotlit arena beneath the word Focus." })).toBeVisible();
  await expect(page.getByRole("img", { name: "Black-and-white illustration of a hooded developer working at a laptop." })).toBeVisible();
  await expect(page.getByRole("link", { name: "Email", exact: true })).toHaveAttribute("href", "mailto:anmolbhambra24@gmail.com");

  const primaryNavigation = page.getByRole("navigation", { name: "Primary" });
  await expect(primaryNavigation).toBeVisible();
  await expect(primaryNavigation.getByRole("link")).toHaveCount(5);
  await expect(primaryNavigation.getByRole("link", { name: "Home" })).toHaveAttribute("aria-current", "page");
  await expect(primaryNavigation.getByRole("link", { name: "Projects" })).toBeVisible();
  await expect(primaryNavigation.getByRole("link", { name: "Resume" })).toBeVisible();
  await expect(primaryNavigation.getByRole("link", { name: "Contact" })).toBeVisible();
  await expect(primaryNavigation.getByRole("link", { name: "About" })).toBeVisible();
});

test("aligns the desktop hero with the Tech Stack and Projects column", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");

  const hireLink = page.getByRole("link", { name: /HIRE ME/ });
  await expect(hireLink).toBeVisible();
  await expect(hireLink).toHaveAttribute("href", "mailto:anmolbhambra24@gmail.com");

  const artwork = page.getByRole("img", { name: "Anime fighter in a spotlit arena beneath the word Focus." });
  const artworkBox = await artwork.boundingBox();
  const techRowBox = await page.locator(".tech-stack-marquee").boundingBox();
  const socialBox = await page.locator("main section").first().getByRole("link", { name: "LinkedIn" }).locator("..").boundingBox();
  const techHeadingBox = await page.getByRole("heading", { name: "Tech Stack", exact: true }).boundingBox();
  expect(artworkBox).not.toBeNull();
  expect(techRowBox).not.toBeNull();
  expect(socialBox).not.toBeNull();
  expect(techHeadingBox).not.toBeNull();
  expect(Math.round(artworkBox!.x)).toBe(Math.round(techRowBox!.x));
  expect(Math.round(artworkBox!.width)).toBe(Math.round(techRowBox!.width));
  const gap = techHeadingBox!.y - (socialBox!.y + socialBox!.height);
  expect(gap).toBeGreaterThanOrEqual(48);
  expect(gap).toBeLessThanOrEqual(80);
});

test("keeps the mobile hero-to-tech-stack gap compact", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");

  const socialRow = page.locator("main section").first().getByRole("link", { name: "LinkedIn" }).locator("..");
  const socialBox = await socialRow.boundingBox();
  const projectsHeadingBox = await page.getByRole("heading", { name: "Tech Stack", exact: true }).boundingBox();

  expect(socialBox).not.toBeNull();
  expect(projectsHeadingBox).not.toBeNull();
  const gap = projectsHeadingBox!.y - (socialBox!.y + socialBox!.height);
  expect(gap).toBeGreaterThanOrEqual(32);
  expect(gap).toBeLessThanOrEqual(52);
});

test("runs the tech stack as a non-wrapping marquee with hover pause", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("heading", { name: "Tech Stack", exact: true }).scrollIntoViewIfNeeded();

  const marquee = page.locator(".tech-stack-marquee");
  const track = page.locator(".tech-marquee-track");
  const before = await track.evaluate((node) => ({
    transform: getComputedStyle(node).transform,
    animation: getComputedStyle(node).animation,
    wrap: getComputedStyle(node.firstElementChild as HTMLElement).flexWrap,
    overflow: getComputedStyle(node.parentElement as HTMLElement).overflowX,
    mask: getComputedStyle(node.parentElement as HTMLElement).maskImage,
  }));
  await page.waitForTimeout(700);
  const after = await track.evaluate((node) => getComputedStyle(node).transform);
  await marquee.hover();
  const paused = await track.evaluate((node) => getComputedStyle(node).animationPlayState);

  expect(before.animation).toContain("50s");
  expect(before.animation).toContain("linear");
  expect(before.wrap).toBe("nowrap");
  expect(before.overflow).toBe("hidden");
  expect(before.mask).toContain("linear-gradient");
  expect(after).not.toBe(before.transform);
  expect(paused).toBe("paused");
  expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)).toBe(false);
});

test("renders project media, tech icons, statuses and switches views", async ({ page }) => {
  await page.goto("/");

  const projects = page.locator("#projects");
  await expect(projects.getByRole("heading", { name: "Projects" })).toBeVisible();
  await expect(projects.getByRole("img", { name: "Crodonian website homepage with a dark editorial hero." })).toBeVisible();
  const crodonian = projects.locator("article").filter({ hasText: "Crodonian" });
  await expect(crodonian.getByText("Company website")).toBeVisible();
  await expect(crodonian.locator('[aria-label="React"]')).toBeVisible();
  await expect(crodonian.getByText("Live", { exact: true })).toBeVisible();

  expect(await projects.locator("[data-project-view='grid']").count()).toBe(3);
  await projects.getByRole("button", { name: "List view" }).click();
  expect(await projects.locator("[data-project-view='list']").count()).toBe(3);
  await projects.getByRole("button", { name: "Grid view" }).click();
  expect(await projects.locator("[data-project-view='grid']").count()).toBe(3);
});

test("navigates to the complete projects page", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Show all projects" }).click();

  await expect(page).toHaveURL(/\/projects$/);
  await expect(page.getByRole("heading", { level: 1, name: "Projects" })).toBeVisible();
  expect(await page.locator("[data-project-view='grid']:visible").count()).toBe(3);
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
  await expect(page.getByRole("banner")).toBeVisible();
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
  await expect(page.getByRole("textbox", { name: "Email" })).toBeVisible();
  await expect(page.getByLabel("Message")).toBeVisible();
  await expect(page.getByRole("button", { name: "Send message" })).toBeVisible();
  await expect(page.getByText(/resend|blob_read_write_token/i)).toHaveCount(0);
});
