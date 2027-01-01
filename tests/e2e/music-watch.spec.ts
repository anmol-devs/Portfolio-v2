import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

async function openMusicSection(page: import("@playwright/test").Page) {
  await page.goto("/?intro=0");
  await expect(page.locator("[data-watch-face] svg")).toHaveAttribute(
    "aria-label",
    /Current time in Jaipur, India: \d{2}:\d{2}:\d{2}/,
    { timeout: 15_000 },
  );
  await page.locator("[data-music-player]").evaluate((node) => node.scrollIntoView({ block: "center", behavior: "instant" }));
  await page.waitForTimeout(250);
}

async function seekMusicToFraction(page: import("@playwright/test").Page, fraction: number) {
  const slider = page.locator('#music input[type="range"]');
  const box = await slider.boundingBox();
  expect(box).not.toBeNull();
  await slider.click({ position: { x: Math.max(1, Math.min(box!.width - 1, box!.width * fraction)), y: box!.height / 2 } });
  await page.waitForTimeout(150);
}

test("renders the music and watch section after GitHub and before the footer", async ({ page }) => {
  await page.goto("/?intro=0");
  const sectionIds = await page.evaluate(() => [...document.querySelectorAll("main > section")].map((section) => section.id));
  expect(sectionIds.at(-1)).toBe("music");
  expect(sectionIds.indexOf("github")).toBeLessThan(sectionIds.indexOf("music"));

  const music = page.locator("#music");
  await expect(music.getByRole("heading", { name: "Good work needs rhythm." })).toBeVisible();
  await expect(music.getByText("Music keeps me in flow. Time reminds me of the goal.")).toBeVisible();
  await expect(page.getByRole("contentinfo")).toBeVisible();
});

test("starts paused on Aphrodite, does not prefetch audio, and plays the supplied track on demand", async ({ page }) => {
  const audioRequests: string[] = [];
  page.on("request", (request) => {
    if (/\.(mp3|m4a)(\?|$)/i.test(request.url())) audioRequests.push(request.url());
  });
  await openMusicSection(page);
  const music = page.locator("#music");

  await expect(music.getByText("Aphrodite", { exact: true })).toBeVisible();
  await expect(music.getByText("Arjan Dhillon", { exact: true })).toBeVisible();
  await expect(music.getByRole("status")).toHaveText("Paused");
  await expect(music.locator('p[aria-hidden="true"]').filter({ hasText: "Paused" })).toHaveCSS("opacity", "0.5");
  await expect(music.getByText(/\d+ tracks/)).toHaveCount(0);
  await expect(music.getByRole("button", { name: "Play", exact: true })).toBeEnabled();
  await expect(music.getByRole("slider", { name: "Seek within Aphrodite" })).toBeEnabled();
  await expect(music.locator("audio")).not.toHaveAttribute("src", /.+/);
  expect(audioRequests).toEqual([]);
  const visualizer = music.locator('canvas[data-audio-visualizer="bars"]');
  await expect(visualizer).toBeVisible();
  const idleVisualizer = await visualizer.evaluate((canvas) => (canvas as HTMLCanvasElement).toDataURL());

  const header = music.locator("[data-music-player] > div").first();
  const barsBox = await visualizer.boundingBox();
  const statusBox = await music.locator('[data-music-player] p[aria-hidden="true"]').first().boundingBox();
  const heartBox = await music.getByRole("button", { name: /^(Like|Unlike) Aphrodite$/ }).boundingBox();
  const menuBox = await music.getByRole("button", { name: "Choose language playlist" }).boundingBox();
  const headerBox = await header.boundingBox();
  const progressBox = await music.locator("[data-music-player] .music-progress").boundingBox();
  expect(barsBox).not.toBeNull();
  expect(statusBox).not.toBeNull();
  expect(heartBox).not.toBeNull();
  expect(menuBox).not.toBeNull();
  expect(headerBox).not.toBeNull();
  expect(progressBox).not.toBeNull();
  const centers = [barsBox, statusBox, heartBox, menuBox].map((box) => box!.y + box!.height / 2);
  expect(Math.max(...centers) - Math.min(...centers)).toBeLessThan(1);
  expect(Math.abs(progressBox!.x - headerBox!.x)).toBeLessThan(0.5);
  expect(Math.abs(progressBox!.x + progressBox!.width - (headerBox!.x + headerBox!.width))).toBeLessThan(0.5);

  await music.getByRole("button", { name: "Play", exact: true }).click();
  await expect(music.getByRole("button", { name: "Pause", exact: true })).toBeVisible({ timeout: 15_000 });
  await expect(music.getByRole("status")).toHaveText("Playing");
  await expect.poll(() => audioRequests.length).toBeGreaterThan(0);
  await expect.poll(
    () => visualizer.evaluate((canvas) => (canvas as HTMLCanvasElement).toDataURL()),
    { timeout: 10_000 },
  ).not.toBe(idleVisualizer);
  await music.getByRole("button", { name: "Pause", exact: true }).click();
  await expect(music.getByRole("button", { name: "Play", exact: true })).toBeVisible();
  await expect(music.getByRole("status")).toHaveText("Paused");
  await expect.poll(() => visualizer.evaluate((canvas) => (canvas as HTMLCanvasElement).toDataURL())).toBe(idleVisualizer);
});

test("opens the two-language menu from the three-dot control and switches to Hindi", async ({ page }) => {
  await openMusicSection(page);
  const music = page.locator("#music");
  const trigger = music.getByRole("button", { name: "Choose language playlist" });
  await trigger.click();

  const menu = music.getByRole("menu", { name: "Language playlist" });
  await expect(menu).toBeVisible();
  await expect(menu.getByRole("menuitemradio")).toHaveCount(2);
  await expect(menu.getByRole("menuitemradio", { name: "Punjabi Songs" })).toHaveAttribute("aria-checked", "true");
  await expect(menu.getByRole("menuitemradio", { name: "Hindi Songs" })).toHaveAttribute("aria-checked", "false");
  await expect(menu.getByRole("menuitemradio", { name: "Punjabi Songs" })).toBeFocused();

  await menu.getByRole("menuitemradio", { name: "Hindi Songs" }).click();
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
  await expect(music.locator("h3")).toHaveText("Tu Chahiye");
  await expect(music.getByText("Pritam, Atif Aslam", { exact: true })).toBeVisible();
  await expect(music.getByRole("button", { name: "Play", exact: true })).toBeEnabled();
});

test("keeps the visualizer moving when Web Audio analysis is unavailable", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "AudioContext", { configurable: true, value: undefined });
    Object.defineProperty(window, "webkitAudioContext", { configurable: true, value: undefined });
  });
  await openMusicSection(page);
  const music = page.locator("#music");
  const visualizer = music.locator('canvas[data-audio-visualizer="bars"]');
  const idleVisualizer = await visualizer.evaluate((canvas) => (canvas as HTMLCanvasElement).toDataURL());

  await music.getByRole("button", { name: "Play", exact: true }).click();
  await expect(music.getByRole("button", { name: "Pause", exact: true })).toBeVisible({ timeout: 15_000 });
  await expect(visualizer).toHaveAttribute("data-visualizer-source", "fallback", { timeout: 10_000 });
  await expect.poll(
    () => visualizer.evaluate((canvas) => (canvas as HTMLCanvasElement).toDataURL()),
    { timeout: 10_000 },
  ).not.toBe(idleVisualizer);

  await music.getByRole("button", { name: "Pause", exact: true }).click();
  await expect(visualizer).toHaveAttribute("data-visualizer-source", "idle");
  await expect.poll(() => visualizer.evaluate((canvas) => (canvas as HTMLCanvasElement).toDataURL())).toBe(idleVisualizer);
});

test("automatically starts the next track when the current track ends", async ({ page }) => {
  test.slow();
  await openMusicSection(page);
  const music = page.locator("#music");
  await music.getByRole("button", { name: "Play", exact: true }).click();
  await expect(music.getByRole("button", { name: "Pause", exact: true })).toBeVisible({ timeout: 15_000 });
  await expect(music.locator("h3")).toHaveText("Aphrodite");
  await expect.poll(
    () => music.locator("audio").evaluate((audio) => {
      const element = audio as HTMLAudioElement;
      return Number.isFinite(element.duration) && element.duration > 0 && element.readyState >= 1;
    }),
    { timeout: 15_000 },
  ).toBe(true);
  await expect.poll(
    () => music.locator("audio").evaluate((audio) => (audio as HTMLAudioElement).currentTime > 0),
    { timeout: 15_000 },
  ).toBe(true);

  await music.locator("audio").evaluate((audio) => {
    const element = audio as HTMLAudioElement;
    if (Number.isFinite(element.duration)) element.currentTime = Math.max(0, element.duration - 0.2);
  });
  await expect(music.locator("h3")).toHaveText("Sohniye", { timeout: 10_000 });
  await expect(music.getByRole("button", { name: "Pause", exact: true })).toBeVisible();
  await expect(music.getByRole("status")).toHaveText("Playing");
});

test("supports keyboard and outside-click dismissal for the language menu", async ({ page }) => {
  await openMusicSection(page);
  const music = page.locator("#music");
  const trigger = music.getByRole("button", { name: "Choose language playlist" });

  await trigger.click();
  await expect(trigger).toHaveAttribute("aria-expanded", "true");
  await page.keyboard.press("Escape");
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
  await expect(trigger).toBeFocused();

  await trigger.click();
  const menu = music.getByRole("menu", { name: "Language playlist" });
  await expect(menu.getByRole("menuitemradio", { name: "Punjabi Songs" })).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(menu.getByRole("menuitemradio", { name: "Hindi Songs" })).toBeFocused();
  await page.keyboard.press("ArrowUp");
  await expect(menu.getByRole("menuitemradio", { name: "Punjabi Songs" })).toBeFocused();

  await music.getByRole("heading", { name: "Good work needs rhythm." }).click();
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
});

test("moves between tracks and exposes the remaining queue for the active language", async ({ page }) => {
  await openMusicSection(page);
  const music = page.locator("#music");

  await music.getByRole("button", { name: "Next track" }).click();
  await expect(music.locator("h3")).toHaveText("Sohniye");
  await music.getByRole("button", { name: "Previous track" }).click();
  await expect(music.locator("h3")).toHaveText("Aphrodite");

  const queueButton = music.getByRole("button", { name: /^Queue/ });
  await expect(queueButton).toHaveAttribute("aria-expanded", "false");
  await queueButton.click();
  await expect(queueButton).toHaveAttribute("aria-expanded", "true");
  const queue = music.getByRole("list", { name: "Up next" });
  await expect(queue.getByRole("listitem")).toHaveCount(3);
  await expect(queue.getByText("Sohniye", { exact: true })).toBeVisible();
  await expect(queue.getByText("Together", { exact: true })).toBeVisible();
  await expect(queue.getByText("Todi Na", { exact: true })).toBeVisible();
  await expect(queue.getByText("Botlan", { exact: true })).toHaveCount(0);
  await expect(queue.locator("button").first()).toBeEnabled();

  const queuePage = music.locator("[data-queue-page]");
  await expect(queuePage).toHaveText("1");
  await music.getByRole("button", { name: "Next three songs" }).click();
  await expect(queue.getByRole("listitem")).toHaveCount(3);
  await expect(queuePage).toHaveText("2");
  await expect(queue.getByText("Botlan", { exact: true })).toBeVisible();
  await expect(queue.getByText("Ji Madam", { exact: true })).toBeVisible();
  await expect(queue.getByText("Tasalli", { exact: true })).toBeVisible();
  await music.getByRole("button", { name: "Next three songs" }).click();
  await expect(queue.getByRole("listitem")).toHaveCount(1);
  await expect(queuePage).toHaveText("3");
  await expect(queue.getByText("Hijra De Saal x Fallin Apart", { exact: true })).toBeVisible();
  await expect(music.getByRole("button", { name: "Next three songs" })).toBeDisabled();
  await music.getByRole("button", { name: "Previous three songs" }).click();
  await expect(queue.getByRole("listitem")).toHaveCount(3);

  await music.getByRole("button", { name: "Choose language playlist" }).click();
  await music.getByRole("menuitemradio", { name: "Hindi Songs" }).click();
  await expect(queueButton).toHaveAttribute("aria-expanded", "true");
  await expect(queue.getByRole("listitem")).toHaveCount(3);
  await expect(queuePage).toHaveText("1");
  await expect(queue.getByText("Mat Aazma Re", { exact: true })).toBeVisible();
  await expect(queue.getByText("Saiyaara", { exact: true })).toHaveCount(0);
});

test("persists the heart without a circular background and applies shuffle and repeat states", async ({ page }) => {
  await openMusicSection(page);
  const music = page.locator("#music");
  const heart = music.getByRole("button", { name: "Like Aphrodite" });
  const heartColorBefore = await heart.locator("svg").evaluate((node) => getComputedStyle(node).color);

  const heartStyle = await heart.evaluate((node) => {
    const style = getComputedStyle(node);
    return { background: style.backgroundColor, borderRadius: style.borderRadius };
  });
  expect(heartStyle.background).toBe("rgba(0, 0, 0, 0)");

  await heart.click();
  const unlike = music.getByRole("button", { name: "Unlike Aphrodite" });
  await expect(unlike).toHaveAttribute("aria-pressed", "true");
  const likedHeartStyle = await unlike.locator("svg").evaluate((node) => ({ color: getComputedStyle(node).color, fill: getComputedStyle(node).fill }));
  expect(likedHeartStyle.color).not.toBe(heartColorBefore);
  expect(likedHeartStyle.fill).toBe(likedHeartStyle.color);
  const stored = await page.evaluate(() => localStorage.getItem("portfolio:liked-music-tracks"));
  expect(JSON.parse(stored ?? "[]")).toHaveLength(1);

  await page.reload();
  await expect(page.locator("[data-watch-face] svg")).toHaveAttribute("aria-label", /Current time in Jaipur, India: \d{2}:\d{2}:\d{2}/);
  await expect(music.getByRole("button", { name: "Unlike Aphrodite" })).toHaveAttribute("aria-pressed", "true");
  await music.getByRole("button", { name: "Unlike Aphrodite" }).click();
  await expect(music.getByRole("button", { name: "Like Aphrodite" })).toHaveAttribute("aria-pressed", "false");

  const shuffle = music.getByRole("button", { name: "Shuffle off" });
  await expect(shuffle).toHaveAttribute("aria-pressed", "false");
  await shuffle.click();
  const shuffleOn = music.getByRole("button", { name: "Shuffle on" });
  await expect(shuffleOn).toHaveAttribute("aria-pressed", "true");
  await expect(shuffleOn).toHaveAttribute("style", /var\(--success\)/);
  expect(await shuffleOn.getAttribute("style")).not.toContain("background-color");

  const repeatOff = music.getByRole("button", { name: /^Repeat off/ });
  await expect(repeatOff).toHaveAttribute("aria-pressed", "false");
  await repeatOff.click();
  const repeatAll = music.getByRole("button", { name: /^Repeat all/ });
  await expect(repeatAll).toHaveAttribute("aria-pressed", "true");
  await expect(repeatAll).toHaveAttribute("style", /var\(--success\)/);
  expect(await repeatAll.getAttribute("style")).not.toContain("background-color");
  await music.getByRole("button", { name: /^Repeat all/ }).click();
  await expect(music.getByRole("button", { name: /^Repeat one/ })).toHaveAttribute("aria-pressed", "true");
  await music.getByRole("button", { name: /^Repeat one/ }).click();
  await expect(music.getByRole("button", { name: /^Repeat off/ })).toHaveAttribute("aria-pressed", "false");
});

test("shows live Asia/Kolkata time with a cobalt second hand and updates every second", async ({ page }) => {
  await page.goto("/?intro=0");
  await expect(page.locator("[data-watch-face] svg")).toHaveAttribute("aria-label", /Current time in Jaipur, India: \d{2}:\d{2}:\d{2}/);
  const music = page.locator("#music");
  await music.scrollIntoViewIfNeeded();
  const watch = music.getByRole("img", { name: /Current time in Jaipur, India/ });
  await expect(watch).toBeVisible();
  await expect(music.getByText("Asia/Kolkata", { exact: true })).toHaveCount(0);
  await expect(music.getByText("Jaipur, India", { exact: true })).toHaveCount(0);

  const first = await watch.getAttribute("aria-label");
  const secondHand = watch.locator('line[stroke="var(--focus-highlight)"]');
  const firstTransform = await secondHand.getAttribute("transform");
  await expect.poll(() => secondHand.getAttribute("transform"), { timeout: 3000 }).not.toBe(firstTransform);
  await page.waitForTimeout(1500);
  const second = await watch.getAttribute("aria-label");
  expect(second).not.toBe(first);
  expect(second).toMatch(/Current time in Jaipur, India: \d{2}:\d{2}:\d{2}/);

  const secondHandStroke = await secondHand.evaluate((node) => getComputedStyle(node).stroke);
  const colorNumbers = secondHandStroke.match(/-?\d+(?:\.\d+)?/g)?.map(Number) ?? [];
  if (secondHandStroke.startsWith("lab(")) {
    expect(colorNumbers[2]).toBeLessThan(-20);
  } else if (secondHandStroke.startsWith("rgb")) {
    expect(colorNumbers[2]).toBeGreaterThan(colorNumbers[0] + 20);
  } else {
    throw new Error(`Unexpected color serialization: ${secondHandStroke}`);
  }
});

test("loads lyrics only on demand and keeps the preview in sync with the audio time", async ({ page }) => {
  test.slow();
  await openMusicSection(page);
  const music = page.locator("#music");
  const lyricRequests: string[] = [];
  page.on("request", (request) => {
    if (request.url().includes("/api/music/") && request.url().endsWith("/lyrics")) lyricRequests.push(request.url());
  });
  await music.getByRole("button", { name: "Play", exact: true }).click();
  await expect(music.getByRole("button", { name: "Pause", exact: true })).toBeVisible({ timeout: 15_000 });
  expect(lyricRequests).toEqual([]);

  const showLyrics = music.getByRole("button", { name: "Show lyrics" });
  await expect(showLyrics).toBeVisible();
  const responsePromise = page.waitForResponse((response) => response.url().endsWith("/lyrics") && response.status() === 200);
  await showLyrics.click();
  await responsePromise;

  const panel = page.locator("#music-lyrics-panel");
  await expect(panel).toBeVisible();
  await expect(showLyrics).toHaveCount(0);
  await expect(panel.locator("[data-music-lyric-current]")).toBeVisible();
  await seekMusicToFraction(page, 12 / 148.506);
  await expect(panel.locator("p").first()).toHaveText("ਹੋ ਘੜੀ ਮੁੜੀ ਘੜੀ ਮੁੜੀ");
  await expect(panel.locator("p").nth(1)).toHaveText("ਇੱਕ ਕੁੜੀ ਇੱਕ ਕੁੜੀ ਦਿਲ ਠੱਗਦੀ");
  expect(lyricRequests).toHaveLength(1);

  await music.getByRole("button", { name: "Hide lyrics" }).click();
  const lyricsRegion = page.locator("[data-music-lyrics-state]");
  await expect(lyricsRegion).toHaveAttribute("data-music-lyrics-state", "closed");
  await expect(lyricsRegion).toHaveAttribute("aria-hidden", "true");
  await expect(music.getByRole("button", { name: "Show lyrics" })).toBeVisible();
  await expect(music.getByRole("button", { name: "Show lyrics" })).toBeFocused();
  await music.getByRole("button", { name: "Show lyrics" }).click();
  await expect(lyricsRegion).toHaveAttribute("data-music-lyrics-state", "open");
  await expect(panel).toBeVisible();
  expect(lyricRequests).toHaveLength(1);

  await seekMusicToFraction(page, 31 / 148.506);
  await expect(panel.locator("p").first()).toHaveText("ਸਿਆਲਾਂ ਦੀ ਸਲੇਟੀ ਆਂਗੂ ਸਾਨੂੰ ਫੱਬਦੀ");
  await expect(panel.locator("p").nth(1)).toHaveText("ਬਾਹਲੀ ਸੋਹਣੀ ਲੱਗਦੀ");

  await music.getByRole("button", { name: "Next track" }).click();
  await expect(music.locator("h3")).toHaveText("Sohniye");
  await expect(lyricsRegion).toHaveAttribute("data-music-lyrics-state", "closed");
  await music.getByRole("button", { name: "Previous track" }).click();
  await expect(music.locator("h3")).toHaveText("Aphrodite");
  await music.getByRole("button", { name: "Show lyrics" }).click();
  await expect(panel).toBeVisible();
  await expect(panel.locator("p").first()).toHaveText("ਹੋ ਘੜੀ ਮੁੜੀ ਘੜੀ ਮੁੜੀ");
  expect(lyricRequests).toHaveLength(1);
});

test("keeps desktop dimensions fixed and mobile width stable while lyrics expand vertically", async ({ page }, testInfo) => {
  test.slow();
  await openMusicSection(page);
  const music = page.locator("#music");
  const player = page.locator("[data-music-player]");
  const playerBefore = await player.boundingBox();
  const coverBefore = await music.locator("[data-music-cover]").boundingBox();
  const titleBefore = await music.locator("[data-music-player] h3").boundingBox();
  const artistBefore = await music.locator("[data-music-player] h3 + p").boundingBox();
  const showLyrics = music.getByRole("button", { name: "Show lyrics" });
  await expect(showLyrics.locator(".metallic-button")).toBeVisible();
  await showLyrics.click();
  await expect(page.locator("[data-music-lyrics-state]")).toHaveAttribute("data-music-lyrics-state", "open");
  const panel = page.locator("#music-lyrics-panel");
  await expect(panel).toBeVisible();
  await expect(panel.locator("[data-music-lyric-current]")).toBeVisible({ timeout: 30_000 });
  await expect(showLyrics).toHaveCount(0);

  const playerAfter = await player.boundingBox();
  const coverAfter = await music.locator("[data-music-cover]").boundingBox();
  const panelBox = await panel.boundingBox();
  const titleBox = await music.locator("[data-music-player] h3").boundingBox();
  const artistBox = await music.locator("[data-music-player] h3 + p").boundingBox();
  const progressBox = await music.locator("[data-music-player] .music-progress").boundingBox();
  expect(playerBefore).not.toBeNull();
  expect(playerAfter).not.toBeNull();
  expect(coverBefore).not.toBeNull();
  expect(coverAfter).not.toBeNull();
  expect(titleBefore).not.toBeNull();
  expect(artistBefore).not.toBeNull();
  expect(panelBox).not.toBeNull();
  expect(titleBox).not.toBeNull();
  expect(artistBox).not.toBeNull();
  expect(progressBox).not.toBeNull();
  expect(Math.abs(playerAfter!.width - playerBefore!.width)).toBeLessThan(0.5);
  expect(panelBox!.x + panelBox!.width).toBeLessThanOrEqual(playerAfter!.x + playerAfter!.width);
  expect(panelBox!.y + panelBox!.height).toBeLessThanOrEqual(playerAfter!.y + playerAfter!.height);

  if (testInfo.project.name === "desktop") {
    expect(Math.abs(playerAfter!.height - playerBefore!.height)).toBeLessThan(0.5);
    expect(playerAfter!.width).toBeGreaterThanOrEqual(430);
    expect(Math.abs((coverAfter!.y - playerAfter!.y) - (coverBefore!.y - playerBefore!.y))).toBeLessThan(1);
    expect(Math.abs((titleBox!.y - playerAfter!.y) - (titleBefore!.y - playerBefore!.y))).toBeLessThan(1);
    expect(Math.abs((artistBox!.y - playerAfter!.y) - (artistBefore!.y - playerBefore!.y))).toBeLessThan(1);
    expect(panelBox!.x).toBeGreaterThan(titleBox!.x + 40);
    const lyricAlignment = await music.evaluate(() => {
      const rangeRect = (selector: string) => {
        const element = document.querySelector(selector);
        if (!element) return null;
        const range = document.createRange();
        range.selectNodeContents(element);
        return range.getBoundingClientRect();
      };
      const titleRect = rangeRect("[data-music-player] h3");
      const artistRect = rangeRect("[data-music-player] h3 + p");
      const currentRect = rangeRect("[data-music-lyric-current]");
      const nextRect = rangeRect("[data-music-lyric-next]");
      if (!titleRect || !artistRect || !currentRect || !nextRect) return null;
      return {
        textCenter: (titleRect.top + artistRect.bottom) / 2,
        lyricCenter: (currentRect.top + nextRect.bottom) / 2,
      };
    });
    expect(lyricAlignment).not.toBeNull();
    expect(Math.abs(lyricAlignment!.lyricCenter - lyricAlignment!.textCenter)).toBeLessThan(2);
  } else {
    expect(playerAfter!.width).toBeGreaterThanOrEqual(305);
    expect(playerAfter!.width).toBeLessThanOrEqual(314);
    expect(playerAfter!.height).toBeGreaterThan(playerBefore!.height + 4);
    expect(titleBox!.y - playerAfter!.y).toBeLessThan(titleBefore!.y - playerBefore!.y - 8);
    expect(panelBox!.y).toBeGreaterThan(artistBox!.y + artistBox!.height - 1);
    expect(progressBox!.y - (panelBox!.y + panelBox!.height)).toBeLessThanOrEqual(16);
  }

  const lyricStyles = await panel.evaluate((node) => {
    const current = node.querySelector<HTMLElement>("[data-music-lyric-current]");
    const next = node.querySelector<HTMLElement>("[data-music-lyric-next]");
    return {
      currentFilter: current ? getComputedStyle(current).filter : null,
      nextFilter: next ? getComputedStyle(next).filter : null,
      currentClipped: current ? current.scrollHeight > current.clientHeight + 2 : false,
      nextClipped: next ? next.scrollHeight > next.clientHeight + 2 : false,
    };
  });
  expect(lyricStyles.currentFilter).toBe("none");
  expect(lyricStyles.nextFilter).toContain("blur");
  expect(lyricStyles.currentClipped).toBe(false);
  expect(lyricStyles.nextClipped).toBe(false);
  expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)).toBe(false);
});

test("hides the lyrics control on tracks without timed LRC data", async ({ page }) => {
  await openMusicSection(page);
  const music = page.locator("#music");
  await music.getByRole("button", { name: /^Queue/ }).click();
  const queue = music.getByRole("list", { name: "Up next" });
  await music.getByRole("button", { name: "Next three songs" }).click();
  await music.getByRole("button", { name: "Next three songs" }).click();
  await queue.getByRole("button", { name: /Hijra De Saal x Fallin Apart/ }).click();
  const title = music.locator("h3");
  await expect(title).toHaveText("Hijra De Saal x Fallin Apart");
  const titleLayout = await title.evaluate((node) => ({
    textOverflow: getComputedStyle(node).textOverflow,
    scrollWidth: node.scrollWidth,
    clientWidth: node.clientWidth,
  }));
  expect(titleLayout.textOverflow).not.toBe("ellipsis");
  expect(titleLayout.scrollWidth).toBeLessThanOrEqual(titleLayout.clientWidth + 1);
  await expect(music.getByRole("button", { name: "Show lyrics" })).toHaveCount(0);
});

test("keeps the player left and watch right on desktop, and a no-overflow stack on mobile", async ({ page }, testInfo) => {
  test.slow();
  await page.setViewportSize({ width: 1440, height: 1000 });
  await openMusicSection(page);
  const player = page.locator("[data-music-player]");
  const watch = page.locator("[data-watch-face]");
  const playerBox = await player.boundingBox();
  const watchBox = await watch.boundingBox();
  expect(playerBox).not.toBeNull();
  expect(watchBox).not.toBeNull();
  expect(playerBox!.x + playerBox!.width).toBeLessThan(watchBox!.x);

  for (const width of [1024, 820, 768, 640, 390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/?intro=0");
    await expect(page.locator("[data-watch-face] svg")).toHaveAttribute("aria-label", /Current time in Jaipur, India: \d{2}:\d{2}:\d{2}/, { timeout: 15_000 });
    await page.waitForTimeout(200);
    const mobilePlayerBox = await player.boundingBox();
    const mobileWatchFigure = page.locator("#music figure");
    const mobileWatchBox = await mobileWatchFigure.boundingBox();
    expect(mobilePlayerBox).not.toBeNull();
    expect(mobileWatchBox).not.toBeNull();
    if (width >= 1024) {
      expect(mobilePlayerBox!.x + mobilePlayerBox!.width).toBeLessThan(mobileWatchBox!.x);
    } else {
      expect(mobileWatchBox!.y).toBeGreaterThan(mobilePlayerBox!.y + mobilePlayerBox!.height);
    }
    if (width === 390) expect(mobilePlayerBox!.width).toBeGreaterThanOrEqual(305);
    if (width === 390) expect(mobilePlayerBox!.width).toBeLessThanOrEqual(314);
    if (width === 320) expect(mobilePlayerBox!.width).toBeGreaterThanOrEqual(240);
    if (width === 320) expect(mobilePlayerBox!.width).toBeLessThanOrEqual(263);
    expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)).toBe(false);
  }

  expect(testInfo.project.name).toMatch(/desktop|mobile/);
});

test("has no serious or critical accessibility violations in the music section", async ({ page }) => {
  await openMusicSection(page);
  const music = page.locator("#music");
  await music.getByRole("button", { name: "Choose language playlist" }).click();
  const menuResults = await new AxeBuilder({ page }).include("#music").analyze();
  expect(menuResults.violations.filter((violation) => violation.impact === "serious" || violation.impact === "critical")).toEqual([]);
  await page.keyboard.press("Escape");

  await music.getByRole("button", { name: /^Queue/ }).click();
  await page.waitForTimeout(500);
  const queueResults = await new AxeBuilder({ page }).include("#music").analyze();
  expect(queueResults.violations.filter((violation) => violation.impact === "serious" || violation.impact === "critical")).toEqual([]);
});
