import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test("renders the public route shell and four-item liquid dock", async ({ page }) => {
  await page.goto("/");

  await expect(page.getByRole("heading", { level: 1, name: "Anmol Singh" })).toBeVisible();
  await expect(page.getByRole("banner")).toHaveCount(0);
  await expect(page.getByRole("img", { name: "Anime fighter in a spotlit arena beneath the word Focus." })).toBeVisible();
  await expect(page.getByRole("img", { name: "Black-and-white illustration of a hooded developer working at a laptop." })).toBeVisible();
  await expect(page.getByRole("link", { name: "Email", exact: true })).toHaveAttribute("href", "mailto:anmolbhambra24@gmail.com");

  const primaryNavigation = page.getByRole("navigation", { name: "Primary" });
  await expect(primaryNavigation).toBeVisible();
  await expect(primaryNavigation.getByRole("link")).toHaveCount(4);
  await expect(primaryNavigation.getByRole("link", { name: "Home" })).toHaveAttribute("aria-current", "page");
  await expect(primaryNavigation.getByRole("link", { name: "Projects" })).toBeVisible();
  await expect(primaryNavigation.getByRole("link", { name: "Resume" })).toBeVisible();
  await expect(primaryNavigation.getByRole("link", { name: "Contact" })).toBeVisible();
  await expect(primaryNavigation.getByRole("link", { name: "About" })).toHaveCount(0);
  await expect(primaryNavigation.getByRole("button", { name: "Switch to light theme" })).toHaveAttribute("aria-disabled", "true");
  await expect(primaryNavigation.locator(".liquid-glass")).toBeVisible();
  await expect(primaryNavigation.locator("canvas.liquid-water")).toBeVisible();
  await expect(primaryNavigation).toHaveAttribute("data-tone", "dark");
  await expect(primaryNavigation).toHaveAttribute("data-gl", "on");
  const glassStyle = await primaryNavigation.locator(".liquid-glass").evaluate((node) => {
    const style = getComputedStyle(node);
    return { background: style.backgroundColor, backdrop: style.backdropFilter };
  });
  expect(glassStyle.background).toBe("rgba(8, 13, 24, 0.52)");
  expect(glassStyle.backdrop).toBe("none");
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
  const portraitBox = await page.getByRole("img", { name: "Black-and-white illustration of a hooded developer working at a laptop." }).locator("..").boundingBox();
  const nameBox = await page.getByRole("heading", { level: 1, name: "Anmol Singh" }).boundingBox();
  expect(artworkBox).not.toBeNull();
  expect(techRowBox).not.toBeNull();
  expect(socialBox).not.toBeNull();
  expect(techHeadingBox).not.toBeNull();
  expect(portraitBox).not.toBeNull();
  expect(nameBox).not.toBeNull();
  expect(Math.round(artworkBox!.x)).toBe(Math.round(techRowBox!.x));
  expect(Math.round(artworkBox!.width)).toBe(Math.round(techRowBox!.width));
  const gap = techHeadingBox!.y - (socialBox!.y + socialBox!.height);
  expect(gap).toBeGreaterThanOrEqual(24);
  expect(gap).toBeLessThanOrEqual(44);
  const portraitToNameGap = nameBox!.y - (portraitBox!.y + portraitBox!.height);
  expect(portraitToNameGap).toBeGreaterThanOrEqual(40);
  expect(portraitToNameGap).toBeLessThanOrEqual(64);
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

test("expands experience details in the timeline", async ({ page }) => {
  test.slow();
  await page.goto("/");

  const experience = page.locator("#experience");
  await expect(experience.getByRole("heading", { name: "Experience" })).toBeVisible();
  await expect(experience.getByRole("heading", { level: 3, name: "Full Stack Developer Intern" }).first()).toBeVisible();
  await expect(experience.getByText("Xebia", { exact: true })).toBeVisible();
  await expect(experience.getByText("Jul 2026 – Aug 2026")).toBeVisible();

  const toggle = experience.getByRole("button", { name: "Toggle Full Stack Developer Intern at Xebia details" });
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await expect(experience.getByText("What I did").first()).toBeVisible();
  await expect(experience.getByText("Built Redis-backed REST APIs to reduce database load and response time.")).toBeVisible();
  await expect(experience.getByLabel("React").first()).toBeVisible();
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
});

test("renders live blue GitHub activity with flat and skyline views", async ({ page }) => {
  test.slow();
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto("/");

  const github = page.locator("#github");
  await github.scrollIntoViewIfNeeded();
  await expect(github.getByRole("heading", { name: "GitHub Activity" })).toBeVisible();
  await expect(github.getByRole("link", { name: "View Profile" })).toHaveAttribute(
    "href",
    "https://github.com/anmol-devs",
  );
  await expect(github.getByText("anmol-devs's proof of progress")).toBeVisible();

  const canvas = github.locator("canvas[role='img']");
  await expect(canvas).toBeVisible();
  await expect(canvas).toHaveAttribute("aria-label", /3D skyline/);

  const skylineButton = github.getByRole("button", { name: "3D skyline" });
  const flatButton = github.getByRole("button", { name: "Flat heat map" });
  await expect(skylineButton).toHaveAttribute("aria-pressed", "true");
  await flatButton.click();
  await expect(flatButton).toHaveAttribute("aria-pressed", "true");
  await expect(canvas).toHaveAttribute("aria-label", /heat map/);

  const swatches = github.locator('button[aria-label^="Highlight"]');
  const colors = await swatches.evaluateAll((nodes) => nodes.map((node) => getComputedStyle(node).backgroundColor));
  const blue = colors.some((color) => {
    const channels = color.match(/\d+/g)?.map(Number);
    return Boolean(channels && channels[2] > channels[0] && channels[2] > channels[1]);
  });
  expect(blue).toBe(true);
});

test("moves focus to the skip link first and keeps About outside the dock", async ({ page }) => {
  await page.goto("/");

  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Skip to content" })).toBeFocused();

  await page.getByRole("contentinfo").getByRole("link", { name: "About", exact: true }).click();
  await expect(page).toHaveURL(/\/about$/);
  await expect(page.getByRole("heading", { level: 1, name: "Full-stack work, without the noise." })).toBeVisible();
  const dock = page.getByRole("navigation", { name: "Primary" });
  await expect(dock.getByRole("link", { name: "About" })).toHaveCount(0);
  await expect(dock.locator("[aria-current]")).toHaveCount(0);
  await expect(page.getByRole("banner")).toBeVisible();
});

test("moves the liquid glass and animates the selected dock icon", async ({ page }) => {
  await page.goto("/");
  const navigation = page.getByRole("navigation", { name: "Primary" });
  await expect(navigation.locator(".liquid-glass")).toBeVisible();
  await expect(navigation.locator("canvas.liquid-water")).toBeVisible();
  await expect(navigation).toHaveAttribute("data-gl", "on");

  const projects = navigation.getByRole("link", { name: "Projects" });
  await projects.click();
  await expect(page).toHaveURL(/\/projects$/);
  await expect(projects).toHaveAttribute("aria-current", "page");

  const iconAnimation = await projects.locator(".liquid-icon svg").evaluate((node) => getComputedStyle(node).animationName);
  expect(iconAnimation).toContain("liquid-spin");

  const backdrop = await navigation.locator(".liquid-glass").evaluate((node) => getComputedStyle(node).backdropFilter);
  expect(backdrop).toBe("none");
});

test("keeps the Contact dock state stable after hash navigation", async ({ page }) => {
  await page.goto("/");
  const navigation = page.getByRole("navigation", { name: "Primary" });
  const contact = navigation.getByRole("link", { name: "Contact" });

  await contact.click();
  await expect(page).toHaveURL(/\/#contact$/);
  await expect(contact).toHaveAttribute("aria-current", "location");

  await page.waitForTimeout(900);
  await expect(contact).toHaveAttribute("aria-current", "location");
  await expect(navigation.locator("[aria-current]")).toHaveCount(1);
  const contactAnimation = await contact.locator(".liquid-icon svg").evaluate((node) => getComputedStyle(node).animationName);
  expect(contactAnimation).toContain("liquid-pop");

  await page.goto("/projects");
  await navigation.getByRole("link", { name: "Contact" }).click();
  await expect(page).toHaveURL(/\/#contact$/);
  await page.waitForTimeout(900);
  await expect(navigation.getByRole("link", { name: "Contact" })).toHaveAttribute("aria-current", "location");
  await expect(navigation.getByRole("link", { name: "Home" })).not.toHaveAttribute("aria-current");
});

test("renders the resume page with an inline PDF and download actions", async ({ page }) => {
  await page.goto("/resume");

  await expect(page.getByRole("heading", { level: 1, name: "Resume" })).toBeVisible();
  await expect(page.getByText("View and download my professional resume.")).toBeVisible();

  const frame = page.locator('iframe[title="Anmol Singh resume PDF"]');
  await expect(frame).toBeVisible();
  await expect(frame).toHaveAttribute("src", "/resume/file#view=FitH");

  const open = page.getByRole("link", { name: "Open PDF" });
  await expect(open).toHaveAttribute("href", "/resume/file");
  await expect(open).toHaveAttribute("target", "_blank");

  const download = page.getByRole("link", { name: "Download", exact: true });
  await expect(download).toHaveAttribute("href", "/resume/download");

  const inlineResponse = await page.request.get("/resume/file");
  expect(inlineResponse.status()).toBe(200);
  expect(inlineResponse.headers()["content-type"]).toContain("application/pdf");
  expect(inlineResponse.headers()["content-disposition"]).toContain("inline");
  expect(inlineResponse.headers()["x-frame-options"]).toBe("SAMEORIGIN");

  const downloadResponse = await page.request.get("/resume/download");
  expect(downloadResponse.status()).toBe(200);
  expect(downloadResponse.headers()["content-disposition"]).toContain("attachment");

  const navigation = page.getByRole("navigation", { name: "Primary" });
  await expect(navigation.getByRole("link", { name: "Resume" })).toHaveAttribute("aria-current", "page");
});

test("moves only the constrained hover lines across the dock", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name === "mobile", "Pointer hover is desktop-only");
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");

  const navigation = page.getByRole("navigation", { name: "Primary" });
  const lines = navigation.locator(".liquid-cursor-lines");
  const box = await navigation.boundingBox();
  expect(box).not.toBeNull();

  await expect(lines).toHaveAttribute("data-visible", "false");
  await page.mouse.move(box!.x + box!.width * 0.35, box!.y + box!.height / 2);
  await expect(lines).toHaveAttribute("data-visible", "true");
  const firstTransform = await lines.evaluate((node) => getComputedStyle(node).transform);

  await page.mouse.move(box!.x + box!.width * 0.68, box!.y + box!.height / 2);
  const secondTransform = await lines.evaluate((node) => getComputedStyle(node).transform);
  expect(secondTransform).not.toBe(firstTransform);

  await page.mouse.move(20, 200);
  await expect(lines).toHaveAttribute("data-visible", "false");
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
