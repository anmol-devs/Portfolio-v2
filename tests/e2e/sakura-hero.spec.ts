import { expect, test } from "@playwright/test";

const HERO_NAME = "A dark twilight sakura tree in blossom, leaning over still water beneath a glowing moon.";

async function canvasSnapshot(page: import("@playwright/test").Page) {
  return page.locator("[data-sakura-canvas]").evaluate((canvas) => {
    const element = canvas as HTMLCanvasElement;
    const context = element.getContext("2d");
    if (!context) return "";
    const data = context.getImageData(0, 0, element.width, element.height).data;
    const stride = Math.max(4, Math.floor(data.length / 2048 / 4) * 4);
    let checksum = 0;
    for (let index = 0; index < data.length; index += stride) {
      checksum = (checksum * 31 + data[index] * 3 + data[index + 1] * 5 + data[index + 2] * 7) >>> 0;
    }
    return `${element.width}x${element.height}:${checksum}`;
  });
}

function expectPixelatedAspect(snapshot: string) {
  const [dimensions] = snapshot.split(":");
  const [width, height] = dimensions.split("x").map(Number);
  expect(width).toBeGreaterThan(80);
  expect(width).toBeLessThan(900);
  expect(Math.abs(width / height - 1600 / 707)).toBeLessThan(0.06);
}

test("renders the live sakura canvas and animates without controls", async ({ page }) => {
  await page.goto("/?intro=0");
  const hero = page.getByRole("img", { name: HERO_NAME });
  await expect(hero).toBeVisible();
  await expect(hero).toHaveAttribute("data-sakura-state", "playing", { timeout: 10000 });
  await expect(page.locator("[data-sakura-hero] button")).toHaveCount(0);
  await expect(page.getByRole("button", { name: /hero animation/ })).toHaveCount(0);

  const first = await canvasSnapshot(page);
  expectPixelatedAspect(first);
  await expect(
    page.locator("[data-sakura-canvas]").evaluate((canvas) => getComputedStyle(canvas).imageRendering),
  ).resolves.toBe("pixelated");
  await page.waitForTimeout(450);
  const second = await canvasSnapshot(page);
  expect(second).not.toBe(first);
});

test("keeps the sakura hero static under reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/?intro=0");
  const hero = page.getByRole("img", { name: HERO_NAME });
  await expect(hero).toHaveAttribute("data-sakura-state", "static", { timeout: 10000 });

  const first = await canvasSnapshot(page);
  expectPixelatedAspect(first);
  await page.waitForTimeout(500);
  expect(await canvasSnapshot(page)).toBe(first);
  await expect(page.getByRole("button", { name: /hero animation/ })).toHaveCount(0);
});
