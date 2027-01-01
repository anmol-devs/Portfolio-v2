import { expect, test, type Page } from "@playwright/test";
import sharp from "sharp";

const OVERLAY = "[data-home-onboarding]";

type InkLine = {
  left: number;
  right: number;
  width: number;
  top: number;
  bottom: number;
  height: number;
  centerX: number;
  centerY: number;
};

async function measureInkLines(page: Page): Promise<{ viewport: { width: number; height: number }; lines: InkLine[] }> {
  const viewport = page.viewportSize();
  if (!viewport) throw new Error("Missing viewport size");
  const clip = {
    x: 0,
    y: Math.round(viewport.height * 0.1),
    width: viewport.width,
    height: Math.round(viewport.height * 0.75),
  };
  const buffer = await page.screenshot({ clip });
  const { data, info } = await sharp(buffer).raw().toBuffer({ resolveWithObject: true });
  const isInk = (x: number, y: number) => {
    const index = (y * info.width + x) * info.channels;
    return data[index] + data[index + 1] + data[index + 2] > 90;
  };
  const activeRows: boolean[] = [];
  for (let y = 0; y < info.height; y += 1) {
    let active = false;
    for (let x = 0; x < info.width; x += 1) {
      if (isInk(x, y)) {
        active = true;
        break;
      }
    }
    activeRows.push(active);
  }
  const rowGroups: Array<{ start: number; end: number }> = [];
  let start = -1;
  for (let y = 0; y <= activeRows.length; y += 1) {
    const active = y < activeRows.length && activeRows[y];
    if (active && start < 0) start = y;
    if (!active && start >= 0) {
      rowGroups.push({ start, end: y - 1 });
      start = -1;
    }
  }
  const lines = rowGroups
    .filter((group) => group.end - group.start >= 4)
    .map((group) => {
      let minX = info.width;
      let maxX = -1;
      let minY = info.height;
      let maxY = -1;
      for (let y = group.start; y <= group.end; y += 1) {
        for (let x = 0; x < info.width; x += 1) {
          if (!isInk(x, y)) continue;
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
      return {
        left: minX,
        right: maxX,
        width: maxX - minX + 1,
        top: clip.y + minY,
        bottom: clip.y + maxY,
        height: maxY - minY + 1,
        centerX: (minX + maxX) / 2,
        centerY: clip.y + (minY + maxY) / 2,
      };
    });
  return { viewport, lines };
}

async function openOnboarding(page: Page) {
  await page.goto("/");
  const overlay = page.locator(OVERLAY);
  await expect(overlay).toBeVisible();
  await page.waitForFunction(
    (selector) => {
      const node = document.querySelector<HTMLElement>(selector);
      return node?.dataset.ready === "true";
    },
    OVERLAY,
    { timeout: 15_000 },
  );
  return overlay;
}

async function readProgress(page: Page) {
  return page.locator(OVERLAY).evaluate((node) => Number.parseFloat(node.style.getPropertyValue("--onboarding-progress")));
}

test("shows a monochrome pixel lockup with equal-width lines and flicker, then autoplays into the homepage", async ({ page }) => {
  const overlay = await openOnboarding(page);
  const dialog = page.getByRole("dialog", { name: "Welcome to Anmol’s Portfolio" });
  await expect(dialog).toHaveAttribute("aria-modal", "true");

  await page.waitForTimeout(730);

  const metrics = await page.evaluate(() => {
    const root = document.querySelector<HTMLElement>("[data-home-onboarding]")!;
    const greeting = root.querySelector<HTMLElement>(".home-onboarding-greeting")!;
    const word = root.querySelector<HTMLElement>(".home-onboarding-word")!;
    const canvas = root.querySelector<HTMLCanvasElement>(".home-onboarding-canvas")!;
    const greetingStyle = getComputedStyle(greeting);
    const wordStyle = getComputedStyle(word);
    const shell = document.querySelector<HTMLElement>("[data-public-shell]");
    return {
      greetingText: greeting.textContent?.trim(),
      wordText: word.textContent?.trim(),
      greetingFont: greetingStyle.fontFamily,
      wordFont: wordStyle.fontFamily,
      greetingColor: greetingStyle.color,
      wordColor: wordStyle.color,
      canvasWidth: canvas.width,
      canvasHeight: canvas.height,
      canvasImageRendering: getComputedStyle(canvas).imageRendering,
      shellInert: shell?.hasAttribute("inert") === true && shell.getAttribute("aria-hidden") === "true",
      htmlOverflow: document.documentElement.style.overflow,
      bodyOverflow: document.body.style.overflow,
      horizontalOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
    };
  });

  expect(metrics.greetingText).toBe("Welcome to Anmol’s");
  expect(metrics.wordText).toBe("PORTFOLIO");
  expect(metrics.greetingFont.toLowerCase()).toContain("geist pixel");
  expect(metrics.wordFont).toBe(metrics.greetingFont);
  expect(metrics.greetingColor).toBe(metrics.wordColor);
  expect(metrics.canvasWidth).toBeGreaterThan(0);
  expect(metrics.canvasHeight).toBeGreaterThan(0);
  expect(metrics.canvasImageRendering).toBe("pixelated");

  const ink = await measureInkLines(page);
  expect(ink.lines).toHaveLength(2);
  const [greetingInk, wordInk] = ink.lines;
  expect(wordInk.width).toBeGreaterThan(0);
  expect(Math.abs(greetingInk.width - wordInk.width)).toBeLessThanOrEqual(2);
  expect(Math.abs(greetingInk.left - wordInk.left)).toBeLessThanOrEqual(3);
  expect(Math.abs(greetingInk.right - wordInk.right)).toBeLessThanOrEqual(3);
  expect(Math.abs(greetingInk.centerX - ink.viewport.width / 2)).toBeLessThanOrEqual(3);
  expect(Math.abs(wordInk.centerX - ink.viewport.width / 2)).toBeLessThanOrEqual(3);
  expect(wordInk.top).toBeGreaterThan(greetingInk.bottom + 4);
  expect(wordInk.height).toBeGreaterThan(greetingInk.height);
  expect(Math.abs((greetingInk.top + wordInk.bottom) / 2 - ink.viewport.height / 2)).toBeLessThanOrEqual(3);

  expect(metrics.shellInert).toBe(true);
  expect(metrics.htmlOverflow).toBe("hidden");
  expect(metrics.bodyOverflow).toBe("hidden");
  expect(metrics.horizontalOverflow).toBe(false);

  const flicker = await overlay.evaluate(async (root) => {
    const samples: number[] = [];
    const start = performance.now();
    while (performance.now() - start < 360) {
      const flickerLayer = root.querySelector<HTMLElement>(".home-onboarding-flicker");
      const shimmerLayer = root.querySelector<HTMLElement>(".home-onboarding-shimmer");
      samples.push(
        flickerLayer && shimmerLayer
          ? Number.parseFloat(getComputedStyle(flickerLayer).opacity) *
              Number.parseFloat(getComputedStyle(shimmerLayer).opacity)
          : 1,
      );
      await new Promise((resolve) => requestAnimationFrame(resolve));
    }
    const names = (selector: string) =>
      (root.querySelector<HTMLElement>(selector)?.getAnimations() ?? []).map(
        (animation) => (animation as CSSAnimation).animationName,
      );
    return {
      minOpacity: Math.min(...samples),
      animations: [...new Set(names(".home-onboarding-flicker").concat(names(".home-onboarding-shimmer")))],
    };
  });
  expect(flicker.animations).toEqual(expect.arrayContaining(["onboarding-flicker-a", "onboarding-shimmer"]));
  expect(flicker.minOpacity).toBeLessThan(0.98);

  await expect(overlay).toHaveCount(0, { timeout: 9_000 });
  await expect(page.getByRole("heading", { level: 1, name: "Anmol Singh" })).toBeVisible();
  await expect(page.locator("[data-public-shell]")).not.toHaveAttribute("inert", "");
  await expect(page.locator("[data-public-shell]")).not.toHaveAttribute("aria-hidden", "true");
  expect(await page.evaluate(() => ({ html: document.documentElement.style.overflow, body: document.body.style.overflow }))).toEqual({ html: "", body: "" });
  await page.evaluate(() => window.scrollTo(0, 240));
  expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
});

test("scrubs the zoom with the mouse wheel, reverses, and finishes on scroll", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "Wheel scrubbing is verified on the desktop viewport.");
  const overlay = await openOnboarding(page);

  await page.mouse.wheel(0, 420);
  await expect(overlay).toHaveAttribute("data-mode", "scrub");
  await expect.poll(() => readProgress(page), { timeout: 2_000 }).toBeGreaterThan(0.25);
  const midProgress = await readProgress(page);
  const midTransform = await page.locator(".home-onboarding-camera").evaluate((node) => getComputedStyle(node).transform);
  expect(midTransform).not.toBe("none");
  expect(await page.evaluate(() => window.scrollY)).toBe(0);

  await page.mouse.wheel(0, -260);
  await expect.poll(() => readProgress(page), { timeout: 2_000 }).toBeLessThan(midProgress - 0.05);
  await expect(overlay).toHaveCount(1);

  await page.mouse.wheel(0, 1_500);
  await expect.poll(() => readProgress(page), { timeout: 4_000 }).toBeGreaterThan(0.95);
  await expect(overlay).toHaveCount(0, { timeout: 4_000 });
  await expect(page.getByRole("heading", { level: 1, name: "Anmol Singh" })).toBeVisible();
});

test("lets a touch drag scrub and reverse the intro on mobile", async ({ page, context }, testInfo) => {
  test.skip(testInfo.project.name !== "mobile", "Touch scrubbing is verified on the mobile viewport.");
  const overlay = await openOnboarding(page);
  const cdp = await context.newCDPSession(page);
  const sendTouch = async (type: "touchStart" | "touchMove" | "touchEnd", y: number) => {
    await cdp.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: type === "touchEnd" ? [] : [{ x: 195, y, id: 1, radiusX: 4, radiusY: 4, force: 1 }],
    });
  };

  await sendTouch("touchStart", 680);
  for (let step = 1; step <= 12; step += 1) {
    await sendTouch("touchMove", 680 - (360 * step) / 12);
    await page.waitForTimeout(16);
  }
  await expect(overlay).toHaveAttribute("data-mode", "scrub");
  await expect.poll(() => readProgress(page), { timeout: 2_000 }).toBeGreaterThan(0.55);
  const upProgress = await readProgress(page);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  await sendTouch("touchEnd", 0);
  await page.waitForTimeout(80);

  await sendTouch("touchStart", 300);
  for (let step = 1; step <= 10; step += 1) {
    await sendTouch("touchMove", 300 + (120 * step) / 10);
    await page.waitForTimeout(16);
  }
  await sendTouch("touchEnd", 0);
  await expect.poll(() => readProgress(page), { timeout: 2_000 }).toBeLessThan(upProgress - 0.05);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);

  await sendTouch("touchStart", 720);
  for (let step = 1; step <= 12; step += 1) {
    await sendTouch("touchMove", 720 - (600 * step) / 12);
    await page.waitForTimeout(16);
  }
  await sendTouch("touchEnd", 0);
  await expect(overlay).toHaveCount(0, { timeout: 4_000 });
  await expect(page.getByRole("heading", { level: 1, name: "Anmol Singh" })).toBeVisible();
});

test("keeps the pixel lockup centered and inside a 320px mobile viewport", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "mobile", "Narrow mobile layout is verified on the mobile viewport.");
  await page.setViewportSize({ width: 320, height: 740 });
  const overlay = await openOnboarding(page);
  await page.waitForTimeout(730);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
  expect(overflow).toBe(false);
  const ink = await measureInkLines(page);
  expect(ink.lines).toHaveLength(2);
  const [greetingInk, wordInk] = ink.lines;
  expect(greetingInk.left).toBeGreaterThanOrEqual(0);
  expect(wordInk.right).toBeLessThanOrEqual(ink.viewport.width - 1);
  expect(Math.abs(greetingInk.width - wordInk.width)).toBeLessThanOrEqual(2);
  expect(Math.abs(greetingInk.left - wordInk.left)).toBeLessThanOrEqual(3);
  expect(Math.abs(greetingInk.right - wordInk.right)).toBeLessThanOrEqual(3);
  expect(Math.abs(greetingInk.centerX - ink.viewport.width / 2)).toBeLessThanOrEqual(3);
  expect(Math.abs(wordInk.centerX - ink.viewport.width / 2)).toBeLessThanOrEqual(3);
  expect(wordInk.top).toBeGreaterThan(greetingInk.bottom + 4);
  expect(Math.abs((greetingInk.top + wordInk.bottom) / 2 - ink.viewport.height / 2)).toBeLessThanOrEqual(3);

  await page.keyboard.press("Escape");
  await expect(overlay).toHaveCount(0);
});

test("skips with Escape, returns focus to the page, and appears again on the next homepage visit", async ({ page }) => {
  const overlay = await openOnboarding(page);
  await page.keyboard.press("Escape");
  await expect(overlay).toHaveCount(0);
  await expect(page.locator("#main-content")).toBeFocused();
  await expect(page.locator("[data-public-shell]")).not.toHaveAttribute("inert", "");
  await expect(page.locator("[data-public-shell]")).not.toHaveAttribute("aria-hidden", "true");

  const navigation = page.getByRole("navigation", { name: "Primary" });
  await navigation.getByRole("link", { name: "Projects" }).click();
  await expect(page).toHaveURL(/\/projects$/);
  await navigation.getByRole("link", { name: "Home" }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.locator(OVERLAY)).toBeVisible();
  await page.waitForFunction(
    (selector) => document.querySelector<HTMLElement>(selector)?.dataset.ready === "true",
    OVERLAY,
    { timeout: 15_000 },
  );
  await page.keyboard.press("Enter");
  await expect(page.locator(OVERLAY)).toHaveCount(0);
});

test("supports the explicit intro=0 bypass for tooling and tests", async ({ page }) => {
  await page.goto("/?intro=0");
  await expect(page.getByRole("heading", { level: 1, name: "Anmol Singh" })).toBeVisible();
  await expect(page.locator(OVERLAY)).toHaveCount(0);
});
