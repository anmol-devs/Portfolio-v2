import { expect, test, type Page } from "@playwright/test";

const overlay = (page: Page) => page.locator("[data-scroll-fade-edge]");

async function fadeState(page: Page) {
  return overlay(page).evaluate((element) => {
    const style = getComputedStyle(element);
    const blur = element.querySelector<HTMLElement>("[data-scroll-fade-blur]");
    const tint = element.querySelector<HTMLElement>("[data-scroll-fade-tint]");
    const blurStyle = blur ? getComputedStyle(blur) : null;
    const tintStyle = tint ? getComputedStyle(tint) : null;
    const blurBox = blur?.getBoundingClientRect();
    return {
      active: element.dataset.active === "true",
      amount: Number(element.style.getPropertyValue("--scroll-fade-bottom") || 0),
      height: element.getBoundingClientRect().height,
      backdropFilter: style.backdropFilter,
      overflow: style.overflow,
      maskImage: blurStyle?.maskImage ?? "",
      blurBackdropFilter: blurStyle?.backdropFilter ?? "",
      blurOpacity: Number(blurStyle?.opacity ?? 0),
      blurTop: blurBox?.top ?? null,
      blurBottom: blurBox?.bottom ?? null,
      blurPointerEvents: blurStyle?.pointerEvents,
      tintOpacity: Number(tintStyle?.opacity ?? 0),
      pointerEvents: style.pointerEvents,
      visibility: style.visibility,
    };
  });
}

test("fills the region from the viewport bottom to the dock top", async ({ page }) => {
  await page.goto("/?intro=0");
  await expect(overlay(page)).toHaveAttribute("data-active", "true");
  const dockBox = await page.getByRole("navigation", { name: "Primary" }).boundingBox();
  const fadeBox = await overlay(page).boundingBox();
  const viewport = page.viewportSize();
  expect(dockBox).not.toBeNull();
  expect(fadeBox).not.toBeNull();
  expect(viewport).not.toBeNull();
  expect(Math.abs(fadeBox!.y - dockBox!.y)).toBeLessThanOrEqual(1);
  expect(Math.abs(fadeBox!.y + fadeBox!.height - viewport!.height)).toBeLessThanOrEqual(1);

  const state = await fadeState(page);
  expect(state.backdropFilter).toBe("none");
  expect(state.overflow).toBe("hidden");
  expect(state.blurBackdropFilter).toContain("blur(4px)");
  expect(state.maskImage).toContain("linear-gradient");
  expect(state.blurPointerEvents).toBe("none");
  expect(Math.abs((state.blurTop ?? 0) - dockBox!.y)).toBeLessThanOrEqual(1);
  expect(Math.abs((state.blurBottom ?? 0) - viewport!.height)).toBeLessThanOrEqual(1);
  expect(state.pointerEvents).toBe("none");
  expect(await overlay(page).getAttribute("aria-hidden")).toBe("true");
  expect(await overlay(page).evaluate((element) => getComputedStyle(element).zIndex)).toBe("40");
});

test("keeps the progressive blur inside the dock band at the top and in GitHub activity", async ({ page }) => {
  await page.goto("/?intro=0", { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  const assertBand = async () => {
    const dockBox = await page.getByRole("navigation", { name: "Primary" }).boundingBox();
    const viewport = page.viewportSize();
    const state = await fadeState(page);
    expect(dockBox).not.toBeNull();
    expect(viewport).not.toBeNull();
    expect(state.blurBackdropFilter).toContain("blur(4px)");
    expect(state.blurOpacity).toBeCloseTo(state.amount, 2);
    expect(state.tintOpacity).toBeCloseTo(state.amount, 2);
    expect(Math.abs((state.blurTop ?? 0) - dockBox!.y)).toBeLessThanOrEqual(1);
    expect(Math.abs((state.blurBottom ?? 0) - viewport!.height)).toBeLessThanOrEqual(1);
    expect(state.overflow).toBe("hidden");
  };

  await assertBand();

  const scrollToGithub = async () => {
    await page.evaluate(() => {
      const github = document.querySelector("#github");
      if (!github) return;
      window.scrollTo(0, github.getBoundingClientRect().top + window.scrollY - 520);
    });
    await page.waitForTimeout(350);
  };
  await scrollToGithub();
  await assertBand();
  await page.evaluate(() => window.scrollBy(0, -320));
  await page.waitForTimeout(350);
  await assertBand();
  await page.evaluate(() => window.scrollBy(0, 320));
  await page.waitForTimeout(350);
  await assertBand();
  expect(await page.evaluate(() => [...document.querySelectorAll<HTMLElement>("main *, footer *")].some((element) => element.style.scale))).toBe(false);
});

test("follows the final fade ramp and clears at the page bottom", async ({ page }) => {
  await page.goto("/?intro=0", { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  const scrollToFraction = (fraction: number) => overlay(page).evaluate((element, remainingFraction) => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const band = element.getBoundingClientRect().height;
    window.scrollTo(0, max - (band / 2) * remainingFraction);
  }, fraction);
  const assertFollowsScroll = async () => {
    await expect.poll(async () => overlay(page).evaluate((element) => {
      const actual = Number(element.style.getPropertyValue("--scroll-fade-bottom") || 0);
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const band = element.getBoundingClientRect().height;
      const remaining = max - Math.min(max, Math.max(0, window.scrollY));
      const expected = Math.min(1, Math.max(0, remaining / (band / 2)));
      return Math.abs(actual - expected);
    })).toBeLessThan(0.06);
  };

  await scrollToFraction(0.75);
  await assertFollowsScroll();
  await scrollToFraction(0.5);
  await assertFollowsScroll();
  const midFade = await fadeState(page);
  expect(midFade.blurOpacity).toBeCloseTo(midFade.amount, 2);
  expect(midFade.tintOpacity).toBeCloseTo(midFade.amount, 2);
  await scrollToFraction(0.25);
  await assertFollowsScroll();
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await expect.poll(async () => (await fadeState(page)).amount).toBe(0);
  expect((await fadeState(page)).active).toBe(false);
  expect((await fadeState(page)).visibility).toBe("hidden");

  await page.evaluate(() => window.scrollTo(0, (document.documentElement.scrollHeight - window.innerHeight) / 2));
  await expect.poll(async () => (await fadeState(page)).amount).toBe(1);
  expect((await fadeState(page)).active).toBe(true);
});

test("updates on the next animation frame while scrolling", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "Frame-level scroll verification runs once on desktop.");
  await page.goto("/?intro=0", { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  const values = await overlay(page).evaluate((element) =>
    new Promise<number[]>((resolve) => {
      const fractions = [0.75, 0.5, 0.25];
      const differences: number[] = [];
      const read = () => Number(element.style.getPropertyValue("--scroll-fade-bottom") || 0);
      let index = 0;
      const step = () => {
        if (index >= fractions.length) {
          resolve(differences);
          return;
        }
        const max = document.documentElement.scrollHeight - window.innerHeight;
        const band = element.getBoundingClientRect().height;
        window.scrollTo(0, max - (band / 2) * fractions[index]);
        requestAnimationFrame(() => {
          const liveMax = document.documentElement.scrollHeight - window.innerHeight;
          const liveBand = element.getBoundingClientRect().height;
          const remaining = liveMax - Math.min(liveMax, Math.max(0, window.scrollY));
          const expected = Math.min(1, Math.max(0, remaining / (liveBand / 2)));
          differences.push(Math.abs(read() - expected));
          index += 1;
          step();
        });
      };
      requestAnimationFrame(step);
    }),
  );
  expect(values.every((difference) => difference < 0.06)).toBe(true);
});

test("hides the fade when a page does not scroll", async ({ page }) => {
  const width = page.viewportSize()?.width ?? 1440;
  await page.setViewportSize({ width, height: 5000 });
  await page.goto("/privacy");
  await expect(overlay(page)).toHaveCount(1);
  await expect(overlay(page)).not.toHaveAttribute("data-active", "true");
  expect((await fadeState(page)).amount).toBe(0);
  expect((await fadeState(page)).visibility).toBe("hidden");
});

test("reacts when expandable content changes the scroll range", async ({ page }) => {
  test.slow();
  await page.goto("/?intro=0");
  await page.addStyleTag({ content: "html, body { overflow-anchor: none; }" });
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await expect.poll(async () => (await fadeState(page)).active).toBe(false);
  await page.evaluate(() => document.querySelector<HTMLButtonElement>('button[aria-controls="projects-details"]')?.click());
  await expect.poll(async () => (await fadeState(page)).active, { timeout: 4000 }).toBe(true);
  await expect.poll(async () => (await fadeState(page)).amount, { timeout: 4000 }).toBe(1);
});

test("keeps the band blur without shrinking under reduced motion", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "Reduced-motion coverage runs once on desktop.");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/?intro=0", { waitUntil: "networkidle" });
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const band = document.querySelector("[data-scroll-fade-edge]")?.getBoundingClientRect().height ?? 0;
    window.scrollTo(0, max - (band / 2) * 0.5);
  });
  await expect.poll(async () => (await fadeState(page)).amount).toBeCloseTo(0.5, 1);
  const state = await fadeState(page);
  expect(state.blurBackdropFilter).toContain("blur(4px)");
  expect(state.blurOpacity).toBeCloseTo(state.amount, 2);
  expect(await page.evaluate(() => [...document.querySelectorAll<HTMLElement>("main *, footer *")].some((element) => element.style.scale))).toBe(false);
  expect(await overlay(page).evaluate((element) => getComputedStyle(element).transitionDuration)).toBe("0s");
});

test("mounts the shared fade on public routes", async ({ page }) => {
  test.slow();
  for (const path of ["/?intro=0", "/projects", "/projects/crodonian", "/contact", "/resume", "/privacy"]) {
    await page.goto(path);
    await expect(overlay(page), `fade overlay on ${path}`).toHaveCount(1);
  }
});
