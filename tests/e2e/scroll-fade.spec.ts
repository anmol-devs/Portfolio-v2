import { expect, test, type Page } from "@playwright/test";

const overlay = (page: Page) => page.locator("[data-scroll-fade-edge]");

async function fadeState(page: Page) {
  return overlay(page).evaluate((element) => {
    const style = getComputedStyle(element);
    return {
      active: element.dataset.active === "true",
      amount: Number(element.style.getPropertyValue("--scroll-fade-bottom") || 0),
      height: element.getBoundingClientRect().height,
      backdropFilter: style.backdropFilter,
      maskImage: style.maskImage,
      pointerEvents: style.pointerEvents,
      visibility: style.visibility,
    };
  });
}

test("anchors the bottom fade to the dock without covering it", async ({ page }) => {
  await page.goto("/");
  await expect(overlay(page)).toHaveAttribute("data-active", "true");
  const dockBox = await page.getByRole("navigation", { name: "Primary" }).boundingBox();
  const fadeBox = await overlay(page).boundingBox();
  const viewport = page.viewportSize();
  expect(dockBox).not.toBeNull();
  expect(fadeBox).not.toBeNull();
  expect(viewport).not.toBeNull();
  expect(Math.abs(fadeBox!.y + fadeBox!.height - dockBox!.y)).toBeLessThanOrEqual(1);
  expect(fadeBox!.y).toBeGreaterThanOrEqual(0);
  expect(fadeBox!.height).toBeGreaterThan(0);

  const state = await fadeState(page);
  expect(state.backdropFilter).toContain("blur(2px)");
  expect(state.maskImage).toContain("linear-gradient");
  expect(state.pointerEvents).toBe("none");
  expect(await overlay(page).getAttribute("aria-hidden")).toBe("true");
  expect(await overlay(page).evaluate((element) => getComputedStyle(element).zIndex)).toBe("40");
  expect(dockBox!.y - (fadeBox!.y + fadeBox!.height)).toBeLessThanOrEqual(1);
});

test("follows the final fade ramp and clears at the page bottom", async ({ page }) => {
  await page.goto("/", { waitUntil: "networkidle" });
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
      const expected = remaining <= 1 ? 0 : Math.min(1, Math.max(0, (remaining - 1) / (band / 2)));
      return Math.abs(actual - expected);
    })).toBeLessThan(0.06);
  };

  await scrollToFraction(0.75);
  await assertFollowsScroll();
  await scrollToFraction(0.5);
  await assertFollowsScroll();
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
  await page.goto("/", { waitUntil: "networkidle" });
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
          const expected = remaining <= 1 ? 0 : Math.min(1, Math.max(0, (remaining - 1) / (liveBand / 2)));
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
  await page.goto("/");
  await page.evaluate(() => {
    document.documentElement.style.overflowAnchor = "none";
    document.body.style.overflowAnchor = "none";
    window.scrollTo(0, document.documentElement.scrollHeight);
  });
  await expect.poll(async () => (await fadeState(page)).active).toBe(false);
  await page.evaluate(() => document.querySelector<HTMLButtonElement>('button[aria-controls="projects-details"]')?.click());
  await expect.poll(async () => (await fadeState(page)).active, { timeout: 4000 }).toBe(true);
  await expect.poll(async () => (await fadeState(page)).amount, { timeout: 4000 }).toBe(1);
});

test("keeps scroll tracking immediate and removes blur under reduced preferences", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "Preference coverage runs once on desktop.");
  await page.emulateMedia({ reducedMotion: "reduce" });
  const client = await page.context().newCDPSession(page);
  await client.send("Emulation.setEmulatedMedia", {
    features: [{ name: "prefers-reduced-transparency", value: "reduce" }],
  });
  await page.goto("/");
  const state = await fadeState(page);
  expect(state.backdropFilter).toBe("none");
  expect(state.maskImage).toContain("linear-gradient");
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await expect.poll(async () => (await fadeState(page)).amount).toBe(0);
  expect(await overlay(page).evaluate((element) => element.style.transition)).toBe("none");
});

test("mounts the shared fade on public routes", async ({ page }) => {
  test.slow();
  for (const path of ["/", "/projects", "/projects/crodonian", "/about", "/contact", "/resume", "/privacy"]) {
    await page.goto(path);
    await expect(overlay(page), `fade overlay on ${path}`).toHaveCount(1);
  }
});
