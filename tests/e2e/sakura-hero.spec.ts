import { expect, test } from "@playwright/test";

const HERO_NAME = "A dark twilight sakura tree in blossom, leaning over still water beneath a glowing moon.";

async function canvasSnapshot(page: import("@playwright/test").Page) {
  return page.locator("[data-sakura-canvas]").evaluate((canvas) => {
    const element = canvas as HTMLCanvasElement;
    const context = element.getContext("2d");
    if (!context) return "";
    const data = context.getImageData(0, 0, element.width, element.height).data;
    let checksum = 0;
    for (let index = 0; index < data.length; index += 4096) {
      checksum = (checksum * 31 + data[index] + data[index + 1] * 3 + data[index + 2] * 7) % 2147483647;
    }
    return `${element.width}x${element.height}:${checksum}`;
  });
}

test("renders the live sakura canvas and pauses and resumes on request", async ({ page }) => {
  await page.goto("/?intro=0");
  const hero = page.getByRole("img", { name: HERO_NAME });
  await expect(hero).toBeVisible();
  await expect(hero).toHaveAttribute("data-sakura-state", "playing", { timeout: 10000 });

  const first = await canvasSnapshot(page);
  expect(first.startsWith("1600x707:")).toBe(true);
  await page.waitForTimeout(450);
  const second = await canvasSnapshot(page);
  expect(second).not.toBe(first);

  const pause = page.getByRole("button", { name: "Pause hero animation" });
  await expect(pause).toBeVisible();
  await pause.click();
  await expect(hero).toHaveAttribute("data-sakura-state", "paused");
  const play = page.getByRole("button", { name: "Play hero animation" });
  await expect(play).toBeVisible();

  await page.waitForTimeout(120);
  const pausedFrame = await canvasSnapshot(page);
  await page.waitForTimeout(450);
  expect(await canvasSnapshot(page)).toBe(pausedFrame);

  await play.click();
  await expect(hero).toHaveAttribute("data-sakura-state", "playing");
  await page.waitForTimeout(450);
  expect(await canvasSnapshot(page)).not.toBe(pausedFrame);
});

test("keeps the sakura hero static and hides the toggle under reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/?intro=0");
  const hero = page.getByRole("img", { name: HERO_NAME });
  await expect(hero).toHaveAttribute("data-sakura-state", "static", { timeout: 10000 });

  const first = await canvasSnapshot(page);
  expect(first.startsWith("1600x707:")).toBe(true);
  await page.waitForTimeout(500);
  expect(await canvasSnapshot(page)).toBe(first);
  await expect(page.getByRole("button", { name: /hero animation/ })).toBeHidden();
});
