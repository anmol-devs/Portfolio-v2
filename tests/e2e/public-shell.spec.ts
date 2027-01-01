import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import sharp from "sharp";

test("renders the public route shell and liquid glass dock", async ({ page }) => {
  await page.goto("/?intro=0");

  await expect(page.getByRole("heading", { level: 1, name: "Anmol Singh" })).toBeVisible();
  await expect(page.getByRole("banner")).toHaveCount(0);
  await expect(
    page.getByRole("img", { name: "A dark twilight sakura tree in blossom, leaning over still water beneath a glowing moon." }),
  ).toBeVisible();
  await expect(page.getByRole("img", { name: "Black-and-white illustration of a hooded developer working at a laptop." })).toBeVisible();
  await expect(page.getByRole("heading", { name: "About", exact: true })).toBeVisible();
  await expect(page.locator("#about")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Tech Stack", exact: true })).toHaveCount(0);
  await expect(page.locator("#tech-stack")).toHaveCount(0);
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
  await expect(primaryNavigation).toHaveAttribute("data-dock", "liquid");
  await expect(primaryNavigation).toHaveAttribute("data-active-index", "0");
  await expect(primaryNavigation.locator("[data-glass-host]")).toHaveCount(1);
  expect(await primaryNavigation.locator("[data-glass-host]").evaluate((node) => getComputedStyle(node).backgroundColor)).not.toBe("rgba(0, 0, 0, 0)");
  await expect(primaryNavigation.locator("canvas")).toHaveCount(1, { timeout: 5000 });
  await expect(primaryNavigation.locator("[data-glass-highlight]")).toHaveCount(1);
});

test("uses the reduced scale for every home section heading", async ({ page }) => {
  await page.goto("/?intro=0");

  const viewportWidth = page.viewportSize()?.width ?? 1440;
  const expectedSize = viewportWidth < 640 ? "15px" : "18px";

  for (const name of ["About", "Projects", "Experience", "GitHub Activity", "Good work needs rhythm.", "Kind words"]) {
    const style = await page.getByRole("heading", { name, exact: true }).evaluate((heading) => {
      const computed = getComputedStyle(heading);
      return { fontSize: computed.fontSize, fontFamily: computed.fontFamily, fontStyle: computed.fontStyle, fontWeight: computed.fontWeight };
    });
    expect(style.fontSize, `${name} heading size`).toBe(expectedSize);
    expect(style.fontFamily.toLowerCase(), `${name} heading font`).toContain("geist");
    expect(style.fontStyle, `${name} heading style`).toBe("normal");
    expect(style.fontWeight, `${name} heading weight`).toBe("600");
  }
});

test("places Kind words after Music & Watch and before the footer", async ({ page }, testInfo) => {
  await page.goto("/?intro=0");
  const section = page.locator("#feedback");
  await expect(section).toBeVisible();
  await expect(section.getByRole("heading", { level: 2, name: "Kind words" })).toBeVisible();

  const order = await page.evaluate(() => {
    const music = document.querySelector("#music");
    const testimonials = document.querySelector("#feedback");
    const footer = document.querySelector("footer");
    if (!music || !testimonials || !footer) return null;
    return {
      musicBefore: Boolean(music.compareDocumentPosition(testimonials) & Node.DOCUMENT_POSITION_FOLLOWING),
      footerAfter: Boolean(testimonials.compareDocumentPosition(footer) & Node.DOCUMENT_POSITION_FOLLOWING),
    };
  });
  expect(order).toEqual({ musicBefore: true, footerAfter: true });

  const emptyCta = section.getByRole("button", { name: "Add Feedback" });
  const cards = section.locator("article");
  expect((await emptyCta.count()) + (await cards.count())).toBeGreaterThan(0);

  if (await emptyCta.count()) {
    const prompts = section.locator("ol");
    await expect(prompts.getByRole("listitem")).toHaveCount(4);
    await expect(section.getByText("Feedback prompts")).toHaveCount(0);
    await expect(section.getByRole("heading", { name: "A few places to start." })).toHaveCount(0);
    const promptStyle = await prompts.evaluate((list) => {
      const style = getComputedStyle(list);
      const nodes = [...list.querySelectorAll("span, p")];
      return {
        borderTopWidth: style.borderTopWidth,
        borderBottomWidth: style.borderBottomWidth,
        allGeist: nodes.length > 0 && nodes.every((node) => getComputedStyle(node).fontFamily.toLowerCase().includes("geist")),
      };
    });
    expect(promptStyle).toEqual({ borderTopWidth: "0px", borderBottomWidth: "0px", allGeist: true });
    const folder = section.getByRole("button", { name: "Open feedback folder" });
    const promptsBox = await prompts.boundingBox();
    const folderBox = await folder.boundingBox();
    const ctaBox = await emptyCta.boundingBox();
    const wallBox = await section.getByText("Wall of", { exact: true }).locator("xpath=ancestor::p[1]").boundingBox();
    const sectionHeadingBox = await section.getByRole("heading", { level: 2, name: "Kind words" }).boundingBox();
    expect(promptsBox).not.toBeNull();
    expect(folderBox).not.toBeNull();
    expect(ctaBox).not.toBeNull();
    expect(wallBox).not.toBeNull();
    expect(sectionHeadingBox).not.toBeNull();
    if (testInfo.project.name === "desktop") {
      expect(promptsBox!.x + promptsBox!.width).toBeLessThan(folderBox!.x);
    } else {
      expect(promptsBox!.y).toBeGreaterThan(sectionHeadingBox!.y + sectionHeadingBox!.height);
      expect(promptsBox!.y + promptsBox!.height).toBeLessThan(wallBox!.y);
    }
  }
});

test("keeps the feedback section inside narrow mobile viewports", async ({ page }) => {
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/?intro=0");
    const section = page.locator("#feedback");
    await section.scrollIntoViewIfNeeded();
    const box = await section.boundingBox();
    expect(box).not.toBeNull();
    expect(box!.x).toBeGreaterThanOrEqual(0);
    expect(box!.x + box!.width).toBeLessThanOrEqual(width + 1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)).toBe(false);
  }
});

test("keeps the glass dock usable with reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/?intro=0");

  const navigation = page.getByRole("navigation", { name: "Primary" });
  await expect(navigation).toBeVisible();
  await expect(navigation.getByRole("link", { name: "Home" })).toHaveAttribute("aria-current", "page");
  await expect(navigation.locator("[data-glass-highlight]")).toHaveCount(1);

  expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)).toBe(false);
});

test("aligns the desktop hero with the Projects column", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/?intro=0");

  const hireLink = page.getByRole("link", { name: /HIRE ME/ });
  await expect(hireLink).toBeVisible();
  await expect(hireLink).toHaveAttribute("href", "mailto:anmolbhambra24@gmail.com");

  const artwork = page.getByRole("img", {
    name: "A dark twilight sakura tree in blossom, leaning over still water beneath a glowing moon.",
  });
  const artworkBox = await artwork.boundingBox();
  const projectsContainerBox = await page.locator("#projects > div").boundingBox();
  const projectsPadding = await page.locator("#projects > div").evaluate((node) => {
    const style = getComputedStyle(node);
    return { left: parseFloat(style.paddingLeft), right: parseFloat(style.paddingRight) };
  });
  const projectsHeadingBox = await page.getByRole("heading", { name: "Projects", exact: true }).boundingBox();
  const portraitBox = await page.getByRole("img", { name: "Black-and-white illustration of a hooded developer working at a laptop." }).locator("..").boundingBox();
  const nameBox = await page.getByRole("heading", { level: 1, name: "Anmol Singh" }).boundingBox();
  expect(artworkBox).not.toBeNull();
  expect(projectsContainerBox).not.toBeNull();
  expect(projectsHeadingBox).not.toBeNull();
  expect(portraitBox).not.toBeNull();
  expect(nameBox).not.toBeNull();
  expect(Math.round(artworkBox!.x)).toBe(Math.round(projectsContainerBox!.x + projectsPadding.left));
  expect(Math.round(artworkBox!.width)).toBe(Math.round(projectsContainerBox!.width - projectsPadding.left - projectsPadding.right));
  expect(projectsHeadingBox!.y).toBeGreaterThan(artworkBox!.y + artworkBox!.height);
  const portraitToNameGap = nameBox!.y - (portraitBox!.y + portraitBox!.height);
  expect(portraitToNameGap).toBeGreaterThanOrEqual(14);
  expect(portraitToNameGap).toBeLessThanOrEqual(22);

  const roleBox = await page.locator("[data-border-beam]").boundingBox();
  const taglineBox = await page.getByText("I do what I am proud of!!", { exact: true }).boundingBox();
  const socialLinkBox = await page.locator("main section").first().getByRole("link", { name: "LinkedIn" }).boundingBox();
  expect(roleBox).not.toBeNull();
  expect(taglineBox).not.toBeNull();
  expect(socialLinkBox).not.toBeNull();
  expect(roleBox!.y - (nameBox!.y + nameBox!.height)).toBeGreaterThanOrEqual(6);
  expect(roleBox!.y - (nameBox!.y + nameBox!.height)).toBeLessThanOrEqual(10);
  expect(taglineBox!.y - (roleBox!.y + roleBox!.height)).toBeGreaterThanOrEqual(6);
  expect(taglineBox!.y - (roleBox!.y + roleBox!.height)).toBeLessThanOrEqual(10);
  expect(socialLinkBox!.y - (taglineBox!.y + taglineBox!.height)).toBeGreaterThanOrEqual(10);
  expect(socialLinkBox!.y - (taglineBox!.y + taglineBox!.height)).toBeLessThanOrEqual(14);
});

test("runs the reference border beam around the primary role", async ({ page }) => {
  await page.goto("/?intro=0");

  const role = page.getByText("Full Stack Developer", { exact: true }).first();
  await expect(role).toBeVisible();
  const beam = role.locator("xpath=ancestor::*[@data-border-beam][1]");
  await expect(beam).toBeVisible();

  const ring = beam.locator(".border-beam-ring");
  const styles = await ring.evaluate((node) => {
    const style = getComputedStyle(node);
    const beamStyle = getComputedStyle(node, "::before");
    return {
      animationName: beamStyle.animationName,
      duration: beamStyle.animationDuration,
      timing: beamStyle.animationTimingFunction,
      background: beamStyle.backgroundImage,
      maskComposite: style.maskComposite,
    };
  });
  expect(styles.animationName).toBe("border-beam-rotate");
  expect(styles.duration).toBe("5s");
  expect(styles.timing).toBe("linear");
  expect(styles.background).toContain("conic-gradient");
  expect(styles.maskComposite).toContain("exclude");
});

test("keeps About directly below the hero on mobile", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/?intro=0");
  await page
    .locator('section[aria-labelledby="intro-title"] .hero-rise')
    .last()
    .evaluate((node) => Promise.all(node.getAnimations().map((animation) => animation.finished)));

  const socialRow = page.locator("main section").first().getByRole("link", { name: "LinkedIn" }).locator("..");
  const socialBox = await socialRow.boundingBox();
  const aboutHeadingBox = await page.getByRole("heading", { name: "About", exact: true }).boundingBox();

  expect(socialBox).not.toBeNull();
  expect(aboutHeadingBox).not.toBeNull();
  const gap = aboutHeadingBox!.y - (socialBox!.y + socialBox!.height);
  expect(gap).toBeGreaterThanOrEqual(32);
  expect(gap).toBeLessThanOrEqual(52);
});

test("keeps the mobile hero in the desktop-like overlapping layout", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/?intro=0");
  await page
    .locator('section[aria-labelledby="intro-title"] .hero-rise')
    .last()
    .evaluate((node) => Promise.all(node.getAnimations().map((animation) => animation.finished)));

  const hero = page.locator('section[aria-labelledby="intro-title"]');
  const artworkBox = await hero.locator("[data-sakura-hero]").boundingBox();
  const portraitBox = await hero.locator('img[sizes="320px"]').locator("..").boundingBox();
  const triggerBox = await hero.getByRole("button", { name: "Open to work availability" }).boundingBox();
  const nameBox = await hero.getByRole("heading", { level: 1, name: "Anmol Singh" }).boundingBox();

  expect(artworkBox).not.toBeNull();
  expect(portraitBox).not.toBeNull();
  expect(triggerBox).not.toBeNull();
  expect(nameBox).not.toBeNull();

  expect(Math.abs(artworkBox!.width / artworkBox!.height - 1000 / 442)).toBeLessThan(0.03);
  expect(portraitBox!.x).toBeGreaterThanOrEqual(artworkBox!.x);
  expect(portraitBox!.x).toBeLessThan(artworkBox!.x + 32);
  expect(portraitBox!.y).toBeLessThan(artworkBox!.y + artworkBox!.height);
  expect(portraitBox!.y + portraitBox!.height).toBeGreaterThan(artworkBox!.y + artworkBox!.height);
  expect(Math.abs(triggerBox!.x + triggerBox!.width - (artworkBox!.x + artworkBox!.width))).toBeLessThanOrEqual(1);
  expect(triggerBox!.y).toBeGreaterThan(artworkBox!.y + artworkBox!.height);
  expect(Math.abs(nameBox!.x - artworkBox!.x)).toBeLessThanOrEqual(1);
  expect(await hero.getByRole("heading", { level: 1, name: "Anmol Singh" }).evaluate((node) => getComputedStyle(node).textAlign)).toBe("left");
  expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)).toBe(false);
});

test("shows the mobile availability dot dropdown only on mobile", async ({ page }, testInfo) => {
  await page.goto("/?intro=0");
  const hero = page.locator('section[aria-labelledby="intro-title"]');
  const desktopPill = hero.getByText("Open to work", { exact: true });
  const trigger = hero.getByRole("button", { name: "Open to work availability" });
  const menu = hero.locator("[data-mobile-availability-menu]");

  if (testInfo.project.name === "desktop") {
    await expect(desktopPill).toBeVisible();
    await expect(trigger).toBeHidden();
    await expect(menu).toHaveCount(0);
    return;
  }

  await expect(desktopPill).toBeHidden();
  await expect(trigger).toBeVisible();
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
  await expect(menu).toHaveCount(0);
  expect(
    await trigger.locator(".mobile-availability-dot").evaluate((node) => getComputedStyle(node).animationName),
  ).toContain("availability-blink");

  await trigger.click();
  await expect(trigger).toHaveAttribute("aria-expanded", "true");
  await expect(menu).toBeVisible();
  await expect(menu).toContainText("Open to work");
  await page.keyboard.press("Escape");
  await expect(menu).toHaveCount(0);
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
  await expect(trigger).toBeFocused();

  await trigger.click();
  await expect(menu).toBeVisible();
  await page.mouse.click(8, 8);
  await expect(menu).toHaveCount(0);
});

test("highlights the opening phrase and a supporting detail in About and Projects", async ({ page }) => {
  await page.goto("/?intro=0");
  const projects = page.locator("#projects");
  await projects.getByRole("button", { name: "Show project details" }).click();
  await expect(projects.getByRole("button", { name: "Hide project details" })).toHaveAttribute("aria-expanded", "true");
  await page.waitForTimeout(750);

  for (const sectionId of ["about", "projects"]) {
    const paragraphs = page.locator(`#${sectionId} p`);
    await expect(paragraphs).toHaveCount(2);
    for (let index = 0; index < 2; index += 1) {
      const paragraph = paragraphs.nth(index);
      const firstSpan = paragraph.locator("span").first();
      await expect(firstSpan).toHaveClass(/prose-emphasis/);
      await expect(paragraph.locator("span.underline")).not.toHaveCount(0);
      const [paragraphText, spanText] = await Promise.all([paragraph.innerText(), firstSpan.innerText()]);
      expect(paragraphText.trim().startsWith(spanText.trim())).toBe(true);
      expect(spanText.trim().split(/\s+/).length).toBeGreaterThanOrEqual(5);
      expect(spanText.trim().endsWith(".")).toBe(true);
    }
  }
});

test("expands the centered project folder into the written details layout", async ({ page }, testInfo) => {
  test.slow();
  await page.goto("/?intro=0");
  const projects = page.locator("#projects");
  const toggle = projects.locator('button[aria-controls="projects-details"]');
  const composition = projects.locator(".project-composition");
  const folder = projects.locator("[data-home-projects-folder]");
  const details = projects.locator("#projects-details");

  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(toggle).toHaveAccessibleName("Show project details");
  await expect(details).toHaveAttribute("aria-hidden", "true");
  await expect(details).toHaveAttribute("inert", "");
  await projects.scrollIntoViewIfNeeded();

  const headingBox = await projects.getByRole("heading", { name: "Projects", exact: true }).boundingBox();
  const toggleBox = await toggle.boundingBox();
  expect(headingBox).not.toBeNull();
  expect(toggleBox).not.toBeNull();
  expect(toggleBox!.width).toBe(32);
  expect(toggleBox!.height).toBe(32);
  expect(toggleBox!.x - (headingBox!.x + headingBox!.width)).toBeGreaterThanOrEqual(6);
  expect(toggleBox!.x - (headingBox!.x + headingBox!.width)).toBeLessThanOrEqual(10);

  const closedComposition = await composition.boundingBox();
  const closedFolder = await folder.boundingBox();
  expect(closedComposition).not.toBeNull();
  expect(closedFolder).not.toBeNull();
  expect(Math.abs((closedFolder!.x + closedFolder!.width / 2) - (closedComposition!.x + closedComposition!.width / 2))).toBeLessThanOrEqual(1);

  if (testInfo.project.name === "desktop") {
    await page.evaluate(() => {
      const testWindow = window as Window & {
        __projectFolderNode?: Element | null;
        __projectDropdownSamples?: Array<{ t: number; x: number; height: number }>;
        __projectDropdownStart?: number;
      };
      testWindow.__projectFolderNode = document.querySelector("[data-home-projects-folder]");
      testWindow.__projectDropdownSamples = [];
      testWindow.__projectDropdownStart = performance.now();
      const sample = () => {
        const currentFolder = document.querySelector("[data-home-projects-folder]")?.getBoundingClientRect();
        const currentComposition = document.querySelector(".project-composition")?.getBoundingClientRect();
        if (currentFolder && currentComposition) {
          testWindow.__projectDropdownSamples?.push({
            t: performance.now() - (testWindow.__projectDropdownStart ?? 0),
            x: currentFolder.x,
            height: currentComposition.height,
          });
        }
        if (performance.now() - (testWindow.__projectDropdownStart ?? 0) < 950) requestAnimationFrame(sample);
      };
      requestAnimationFrame(sample);
    });
  }

  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await expect(toggle).toHaveAccessibleName("Hide project details");
  await expect(details).toHaveAttribute("aria-hidden", "false");
  await expect(details).not.toHaveAttribute("inert");
  await page.waitForTimeout(750);

  const openComposition = await composition.boundingBox();
  const openFolder = await folder.boundingBox();
  const intro = await projects.locator("[data-project-intro]").boundingBox();
  const outro = await projects.locator("[data-project-outro]").boundingBox();
  expect(openComposition).not.toBeNull();
  expect(openFolder).not.toBeNull();
  expect(intro).not.toBeNull();
  expect(outro).not.toBeNull();
  expect(openComposition!.height).toBeGreaterThan(closedComposition!.height);

  if (testInfo.project.name === "desktop") {
    expect(Math.abs((openFolder!.x + openFolder!.width) - (openComposition!.x + openComposition!.width))).toBeLessThanOrEqual(1);
    expect(intro!.x).toBeLessThan(openFolder!.x);
    expect(outro!.x).toBeLessThan(openFolder!.x);
    const motion = await page.evaluate(() => {
      const testWindow = window as Window & {
        __projectFolderNode?: Element | null;
        __projectDropdownSamples?: Array<{ t: number; x: number; height: number }>;
      };
      const samples = testWindow.__projectDropdownSamples ?? [];
      const sameFolderNode = testWindow.__projectFolderNode === document.querySelector("[data-home-projects-folder]");
      let maxXStep = 0;
      let maxHeightStep = 0;
      for (let index = 1; index < samples.length; index += 1) {
        maxXStep = Math.max(maxXStep, Math.abs(samples[index].x - samples[index - 1].x));
        maxHeightStep = Math.max(maxHeightStep, Math.abs(samples[index].height - samples[index - 1].height));
      }
      return { sameFolderNode, maxXStep, maxHeightStep, finalX: samples.at(-1)?.x };
    });
    expect(motion.sameFolderNode).toBe(true);
    expect(motion.maxXStep).toBeLessThan(100);
    expect(motion.maxHeightStep).toBeLessThan(80);
  } else {
    expect(Math.abs((openFolder!.x + openFolder!.width / 2) - (openComposition!.x + openComposition!.width / 2))).toBeLessThanOrEqual(1);
    expect(intro!.y).toBeLessThan(openFolder!.y);
    expect(outro!.y).toBeGreaterThan(openFolder!.y + openFolder!.height - 1);
  }

  await toggle.focus();
  await page.keyboard.press("Enter");
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(details).toHaveAttribute("aria-hidden", "true");
  await page.waitForTimeout(750);
  const reclosedFolder = await folder.boundingBox();
  expect(reclosedFolder).not.toBeNull();
  expect(Math.abs(reclosedFolder!.x - closedFolder!.x)).toBeLessThanOrEqual(1);

  await page.keyboard.press("Space");
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
});

test("renders the three-project glass folder and opens its files", async ({ page }, testInfo) => {
  await page.goto("/?intro=0");

  const projects = page.locator("#projects");
  await expect(projects.getByRole("heading", { name: "Projects" })).toBeVisible();
  const folder = projects.getByRole("button", { name: /Selected work, 3 projects/ });
  await expect(folder).toBeVisible();
  await expect(projects.locator(".gf-meta")).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Show all projects" })).toHaveCount(0);
  await expect(projects.locator(".gf-sheet")).toHaveCount(3);
  await expect(projects.getByRole("button", { name: "List view" })).toHaveCount(0);
  await expect(projects.getByRole("button", { name: "Grid view" })).toHaveCount(0);
  await folder.scrollIntoViewIfNeeded();
  await expect(projects.locator("[data-home-projects-folder] .gf-root")).toHaveAttribute("data-entered", "true");
  await projects.getByRole("button", { name: "Show project details" }).click();
  await expect(projects.getByRole("button", { name: "Hide project details" })).toHaveAttribute("aria-expanded", "true");
  await page.waitForTimeout(750);

  const folderBox = await folder.boundingBox();
  const folderRootBox = await projects.locator("[data-home-projects-folder] .gf-root").boundingBox();
  expect(folderBox).not.toBeNull();
  expect(folderRootBox).not.toBeNull();
  expect(folderBox!.width).toBeGreaterThanOrEqual(215);
  expect(folderBox!.width).toBeLessThanOrEqual(217);
  if (testInfo.project.name === "desktop") {
    const introBox = await projects.locator("[data-project-intro]").boundingBox();
    const outroBox = await projects.locator("[data-project-outro]").boundingBox();
    expect(introBox).not.toBeNull();
    expect(outroBox).not.toBeNull();
    expect(folderBox!.x).toBeGreaterThan(introBox!.x + introBox!.width - 1);
    expect(folderBox!.x).toBeGreaterThan(outroBox!.x + outroBox!.width - 1);
    expect(Math.abs(outroBox!.x - introBox!.x)).toBeLessThanOrEqual(1);
    const paragraphGap = outroBox!.y - (introBox!.y + introBox!.height);
    expect(paragraphGap).toBeGreaterThanOrEqual(10);
    expect(paragraphGap).toBeLessThanOrEqual(14);
    await expect.poll(async () => {
      const intro = await projects.locator("[data-project-intro]").boundingBox();
      const back = await projects.locator("[data-home-projects-folder] .gf-back").boundingBox();
      return intro && back ? Math.abs(intro.y - back.y) : Number.POSITIVE_INFINITY;
    }, { timeout: 3000 }).toBeLessThanOrEqual(2);
  } else {
    const outroBox = await projects.locator("[data-project-outro]").boundingBox();
    expect(outroBox).not.toBeNull();
    expect(outroBox!.y).toBeGreaterThanOrEqual(folderRootBox!.y + folderRootBox!.height - 1);
  }

  const frontSheet = projects.locator(".gf-sheet").last();
  const beforeHover = await frontSheet.evaluate((element) => getComputedStyle(element).transform);
  if (testInfo.project.name === "desktop") {
    await folder.hover();
    await expect.poll(
      () => frontSheet.evaluate((element) => getComputedStyle(element).transform),
      { timeout: 2000 },
    ).not.toBe(beforeHover);
  }

  await folder.click();
  await page.waitForTimeout(850);
  await expect(projects.getByRole("button", { name: /Close Selected work, 3 projects/ })).toHaveAttribute("aria-expanded", "true");
  expect(await projects.locator("[data-home-projects-folder] > div").first().evaluate((node) => getComputedStyle(node).overflowX)).toBe("visible");
  expect(await projects.locator(".gf-sheet-art").first().evaluate((node) => getComputedStyle(node).objectPosition)).toBe("0% 50%");
  await expect(projects.locator(".gf-sheet-head")).toHaveCount(0);
  await expect(projects.locator('[vt-name="project-crodonian"]')).toHaveCount(1);
  if (testInfo.project.name === "desktop") {
    const topSheet = projects.locator(".gf-sheet").last();
    const openTransform = await topSheet.evaluate((element) => getComputedStyle(element).transform);
    await topSheet.hover();
    await page.waitForTimeout(300);
    const hoverTransform = await topSheet.evaluate((element) => getComputedStyle(element).transform);
    expect(hoverTransform).not.toBe(openTransform);
  }

  await page.keyboard.press("Escape");
  await expect(projects.getByRole("button", { name: /Open Selected work, 3 projects/ })).toHaveAttribute("aria-expanded", "false");
});

test("switches project details without motion when reduced motion is enabled", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "Reduced-motion geometry is verified on desktop.");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/?intro=0");
  const projects = page.locator("#projects");
  const toggle = projects.locator('button[aria-controls="projects-details"]');
  const composition = projects.locator(".project-composition");
  const folder = projects.locator("[data-home-projects-folder]");
  const compositionBox = await composition.boundingBox();
  expect(compositionBox).not.toBeNull();

  await toggle.click();
  await expect.poll(async () => {
    const box = await folder.boundingBox();
    return box ? Math.abs((box.x + box.width) - (compositionBox!.x + compositionBox!.width)) : Number.POSITIVE_INFINITY;
  }, { timeout: 2000 }).toBeLessThanOrEqual(1);
  await expect(projects.locator(".project-copy-inner").first()).toHaveCSS("opacity", "1");
  await expect(projects.locator(".project-copy-inner").first()).toHaveCSS("filter", "none");
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
});

test("opens a project case study from the homepage folder", async ({ page }) => {
  await page.addInitScript(() => {
    const original = document.startViewTransition?.bind(document);
    if (!original) return;
    document.startViewTransition = (callback) => {
      localStorage.setItem("project-view-transition", "started");
      return original(callback);
    };
  });
  await page.goto("/?intro=0");
  const projects = page.locator("#projects");
  await projects.scrollIntoViewIfNeeded();
  await projects.getByRole("button", { name: /Selected work/ }).click();
  await page.waitForTimeout(850);
  await projects.locator('.gf-sheet[href="/projects/intervor"]').click();

  await expect(page).toHaveURL(/\/projects\/intervor$/);
  await expect.poll(() => page.evaluate(() => localStorage.getItem("project-view-transition"))).toBe("started");
  await expect(page.locator("[data-project-detail] h1")).toContainText("Intervor AI. Voice, code, feedback");
  await expect(page.locator("[data-project-detail] figure")).toHaveCount(2);
});

test("opens a project case study from the interactive projects index", async ({ page }, testInfo) => {
  test.slow();
  await page.goto("/projects");
  const index = page.locator("[data-project-index]");
  const rows = index.locator("[data-project-row]");
  await expect(rows).toHaveCount(3);
  await expect(page.getByRole("banner")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Grid view" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "List view" })).toHaveCount(0);

  const crodonian = page.locator('a[href="/projects/crodonian"]').first();
  if (testInfo.project.name === "desktop") {
    await crodonian.hover();
    await expect(index).toHaveAttribute("data-active-project", "crodonian");
    await expect(page.locator('[data-project-cover="crodonian"]')).toHaveAttribute("vt-name", "project-crodonian");
    await expect(page.locator('[data-project-cover="crodonian"]')).toHaveCSS("opacity", "1");
    await expect(page.locator('a[href="/projects/staywise"]')).toHaveCSS("opacity", "0.35");
  } else {
    await expect(page.locator("[data-project-hover-card]")).toBeHidden();
  }

  await crodonian.click();

  await expect(page).toHaveURL(/\/projects\/crodonian$/, { timeout: 15_000 });
  await expect(page.getByText("PORTFOLIO / 2026")).toHaveCount(0);
  await expect(page.getByRole("heading", { level: 1, name: /Crodonian\. Products built for scale/ })).toBeVisible();
  await expect(page.getByRole("link", { name: "crodonian.com" })).toHaveAttribute("href", "https://crodonian.com");
  await expect(page.locator('[vt-name="project-crodonian"]')).not.toContainText("Products built for scale");
  await expect(page.locator("[data-detail-paragraphs] p")).toHaveCount(3);
  await expect(page.locator("[data-detail-tools]")).toHaveText("React · Node.js · MongoDB");
  await expect(page.locator("figure figcaption")).toHaveCount(2);
  await expect(page.locator("figure figcaption").first()).toContainText("Service system");
  await expect(page.locator("figure figcaption").nth(1)).toContainText("Project intake");
  const gallerySources = await page.locator("figure img").evaluateAll((images) => images.map((image) => image.getAttribute("src")));
  expect(new Set(gallerySources).size).toBe(2);
  const galleryAlts = await page.locator("figure img").evaluateAll((images) => images.map((image) => image.getAttribute("alt")));
  expect(galleryAlts).toEqual([
    "Crodonian services product design showing six connected capabilities in a browser window.",
    "Crodonian project-intake product design showing direct engineering review steps in a browser window.",
  ]);
  await expect(page.locator("[data-project-detail]").getByRole("link", { name: /GitHub/i })).toHaveCount(0);
  await expect(page.locator('[vt-name="project-crodonian"]')).toHaveCount(1);
  await expect(page.getByRole("navigation", { name: "Next project" }).getByRole("link")).toHaveAttribute("href", "/projects/staywise");
});

test("moves and crossfades the shared project cover", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "Pointer-following behavior is verified on the desktop viewport.");
  await page.goto("/projects");
  const index = page.locator("[data-project-index]");
  const card = page.locator("[data-project-hover-card]");
  const crodonian = page.locator('a[href="/projects/crodonian"]').first();
  const staywise = page.locator('a[href="/projects/staywise"]').first();
  const crodonianLabel = crodonian.locator("[data-project-label]");
  const crodonianBox = await crodonian.boundingBox();
  const staywiseBox = await staywise.boundingBox();
  expect(crodonianBox).not.toBeNull();
  expect(staywiseBox).not.toBeNull();

  await page.mouse.move(crodonianBox!.x + crodonianBox!.width * 0.35, crodonianBox!.y + crodonianBox!.height / 2);
  await expect(index).toHaveAttribute("data-active-project", "crodonian");
  await expect(page.locator('[data-project-cover="crodonian"]')).toHaveCSS("opacity", "1");
  await expect.poll(async () => crodonianLabel.evaluate((node) => {
    const matrix = new DOMMatrixReadOnly(getComputedStyle(node).transform);
    return matrix.e;
  })).toBeGreaterThan(5);
  const initialCardTransform = await card.evaluate((node) => getComputedStyle(node).transform);

  await page.mouse.move(crodonianBox!.x + crodonianBox!.width * 0.82, crodonianBox!.y + crodonianBox!.height / 2, { steps: 12 });
  await expect.poll(() => card.evaluate((node) => getComputedStyle(node).transform)).not.toBe(initialCardTransform);

  await page.mouse.move(staywiseBox!.x + staywiseBox!.width * 0.55, staywiseBox!.y + staywiseBox!.height / 2, { steps: 8 });
  await expect(index).toHaveAttribute("data-active-project", "staywise");
  await expect(page.locator('[data-project-cover="staywise"]')).toHaveCSS("opacity", "1");
  await expect(page.locator('[data-project-cover="crodonian"]')).toHaveCSS("opacity", "0");

  await page.mouse.move(1300, 120, { steps: 6 });
  await expect(index).toHaveAttribute("data-active-project", "none");
  await expect(page.locator('[data-project-cover="staywise"]')).toHaveCSS("opacity", "0");
  await expect(crodonian).toHaveCSS("opacity", "1");
  await expect(staywise).toHaveCSS("opacity", "1");
});

test("keeps the project cover still for reduced motion", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "Hover motion is verified on the desktop viewport.");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/projects");
  const crodonian = page.locator('a[href="/projects/crodonian"]').first();
  const card = page.locator("[data-project-hover-card]");
  const box = await crodonian.boundingBox();
  expect(box).not.toBeNull();

  await page.mouse.move(box!.x + box!.width * 0.4, box!.y + box!.height / 2);
  await page.mouse.move(box!.x + box!.width * 0.8, box!.y + box!.height / 2, { steps: 12 });
  await expect(page.locator('[data-project-cover="crodonian"]')).toHaveCSS("opacity", "1");
  await expect(crodonian.locator("[data-project-label]")).toHaveCSS("transform", "none");
  await expect.poll(async () => card.evaluate((node) => {
    const matrix = new DOMMatrixReadOnly(getComputedStyle(node).transform);
    return `${Math.abs(matrix.b).toFixed(3)}:${Math.abs(matrix.c).toFixed(3)}`;
  })).toBe("0.000:0.000");
});

test("reveals the project cover from keyboard focus", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "Keyboard hover preview is verified on desktop.");
  await page.goto("/projects");
  for (let attempt = 0; attempt < 16; attempt += 1) {
    await page.keyboard.press("Tab");
    const href = await page.evaluate(() => document.activeElement?.getAttribute("href"));
    if (href === "/projects/crodonian") break;
  }
  await expect(page.locator('a[href="/projects/crodonian"]').first()).toBeFocused();
  await expect(page.locator("[data-project-index]")).toHaveAttribute("data-active-project", "crodonian");
  await expect(page.locator('[data-project-cover="crodonian"]')).toHaveCSS("opacity", "1");
});

test("keeps touch navigation image-free", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "mobile", "Touch behavior is verified on the mobile project.");
  test.slow();
  const coverRequests: string[] = [];
  page.on("request", (request) => {
    if (request.resourceType() === "image" && request.url().includes("crodonian-studio-cover")) coverRequests.push(request.url());
  });
  await page.goto("/projects");
  await page.waitForTimeout(600);
  const crodonian = page.locator('a[href="/projects/crodonian"]').first();
  const box = await crodonian.boundingBox();
  expect(box).not.toBeNull();
  await expect(page.locator("[data-project-index]")).toHaveAttribute("data-active-project", "none");
  await expect(page.locator("[data-project-hover-card]")).toBeHidden();
  expect(coverRequests).toEqual([]);
  await page.touchscreen.tap(box!.x + box!.width / 2, box!.y + box!.height / 2);
  await expect(page).toHaveURL(/\/projects\/crodonian$/, { timeout: 15_000 });
});

test("keeps the interactive projects index inside the viewport", async ({ page }, testInfo) => {
  test.slow();
  for (const width of [1440, 1024, 820, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/projects");
    await expect(page.locator("[data-project-row]")).toHaveCount(3);
    expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)).toBe(false);
    if (testInfo.project.name === "desktop" && width >= 768) {
      const row = page.locator("[data-project-row]").first();
      const box = await row.boundingBox();
      expect(box).not.toBeNull();
      await page.mouse.move(box!.x + 2, box!.y + box!.height / 2);
      await expect(page.locator("[data-project-index]")).toHaveAttribute("data-active-project", "crodonian");
      const cardBox = await page.locator("[data-project-hover-card]").boundingBox();
      expect(cardBox).not.toBeNull();
      expect(cardBox!.x).toBeGreaterThanOrEqual(-1);
      expect(cardBox!.x + cardBox!.width).toBeLessThanOrEqual(width + 1);
      expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)).toBe(false);
    }
  }
});

test("navigates between adjacent project case studies", async ({ page }) => {
  await page.goto("/projects/crodonian");
  const moreProjects = page.getByRole("navigation", { name: "Next project" });
  const next = moreProjects.getByRole("link");
  await expect(next).toHaveAttribute("href", "/projects/staywise");
  await next.click();

  await expect(page).toHaveURL(/\/projects\/staywise$/);
  await expect(page.getByRole("heading", { level: 1, name: /StayWise\.ai\. Hotel booking with AI/ })).toBeVisible();
  await expect(page.locator("[data-detail-tools]:visible")).toHaveText("React · Node.js · MongoDB · Redis · Tailwind CSS");
});

test("places the project hero image above its content only on mobile", async ({ page }, testInfo) => {
  await page.goto("/projects/crodonian");
  const header = page.locator("[data-project-detail] header");
  await expect(header).toBeVisible();
  const layout = await header.evaluate((element) => {
    const content = element.firstElementChild;
    const image = element.lastElementChild;
    if (!content || !image) return null;
    const contentBox = content.getBoundingClientRect();
    const imageBox = image.getBoundingClientRect();
    const galleryBox = document.querySelector('[data-project-detail] section[aria-label$="interface views"] figure > div')?.getBoundingClientRect() ?? null;
    return {
      content: { top: contentBox.top, bottom: contentBox.bottom, left: contentBox.left, right: contentBox.right },
      image: { top: imageBox.top, bottom: imageBox.bottom, left: imageBox.left, right: imageBox.right, width: imageBox.width, height: imageBox.height },
      gallery: galleryBox ? { left: galleryBox.left, width: galleryBox.width, height: galleryBox.height } : null,
    };
  });
  expect(layout).not.toBeNull();

  if (testInfo.project.name === "mobile") {
    expect(layout!.image.bottom).toBeLessThanOrEqual(layout!.content.top + 1);
    expect(layout!.image.top).toBeLessThan(layout!.content.top);
    expect(layout!.gallery).not.toBeNull();
    expect(layout!.image.width).toBeCloseTo(342, 0);
    expect(layout!.image.height).toBeCloseTo(256.5, 0);
    expect(layout!.image.left).toBeCloseTo(layout!.gallery!.left, 0);
    expect(layout!.image.width).toBeCloseTo(layout!.gallery!.width, 0);
    expect(layout!.image.height).toBeCloseTo(layout!.gallery!.height, 0);
  } else {
    expect(layout!.content.right).toBeLessThanOrEqual(layout!.image.left + 1);
    expect(layout!.content.top).toBeLessThan(layout!.image.bottom);
    expect(layout!.image.width).toBeCloseTo(320, 0);
    expect(layout!.image.height).toBeCloseTo(200, 0);
  }
});

test("matches the reference mobile gallery frame inset and spacing without changing desktop", async ({ page }, testInfo) => {
  await page.goto("/projects/crodonian");
  const section = page.locator('[data-project-detail] section[aria-label$="interface views"]');
  const figures = section.locator("figure");
  await expect(figures).toHaveCount(2);
  const metrics = await section.evaluate((element) => {
    const style = getComputedStyle(element);
    const items = [...element.querySelectorAll("figure")];
    const frames = items.map((item) => item.firstElementChild?.getBoundingClientRect() ?? null);
    const caption = items[0]?.querySelector("figcaption");
    const container = element.parentElement;
    return {
      paddingLeft: style.paddingLeft,
      paddingRight: style.paddingRight,
      rowGap: style.rowGap,
      captionMarginTop: caption ? getComputedStyle(caption).marginTop : null,
      containerPaddingLeft: container ? getComputedStyle(container).paddingLeft : null,
      first: frames[0] ? { top: frames[0].top, bottom: frames[0].bottom, left: frames[0].left, right: frames[0].right, width: frames[0].width, height: frames[0].height } : null,
      second: frames[1] ? { top: frames[1].top, bottom: frames[1].bottom, left: frames[1].left, right: frames[1].right, width: frames[1].width, height: frames[1].height } : null,
      overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
    };
  });

  expect(metrics.first).not.toBeNull();
  expect(metrics.second).not.toBeNull();
  expect(metrics.overflow).toBe(false);

  if (testInfo.project.name === "mobile") {
    expect(metrics.paddingLeft).toBe("8px");
    expect(metrics.paddingRight).toBe("8px");
    expect(metrics.rowGap).toBe("24px");
    expect(metrics.captionMarginTop).toBe("8px");
    expect(parseFloat(metrics.containerPaddingLeft ?? "0") + parseFloat(metrics.paddingLeft)).toBe(24);
    expect(metrics.first!.width).toBeCloseTo(342, 0);
    expect(metrics.first!.height).toBeCloseTo(256.5, 0);
    expect(metrics.first!.bottom).toBeLessThan(metrics.second!.top);
  } else {
    expect(metrics.paddingLeft).toBe("0px");
    expect(metrics.paddingRight).toBe("0px");
    expect(metrics.rowGap).toBe("32px");
    expect(metrics.captionMarginTop).toBe("12px");
    expect(metrics.first!.top).toBeCloseTo(metrics.second!.top, 0);
    expect(metrics.first!.right).toBeLessThanOrEqual(metrics.second!.left + 1);
  }
});

test("keeps the mobile glass folder inside the viewport", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "mobile", "Mobile-only file row behavior.");
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/?intro=0");
    const projects = page.locator("#projects");
    await projects.scrollIntoViewIfNeeded();
    await projects.getByRole("button", { name: /Selected work/ }).click();
    await page.waitForTimeout(850);

    await expect(projects.locator(".gf-sheet").first()).toBeVisible();
    await expect(projects.getByRole("button", { name: /Close Selected work/ })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth), `horizontal overflow at ${width}px`).toBe(false);
  }
});

test("expands experience details in the timeline", async ({ page }) => {
  test.slow();
  await page.goto("/?intro=0");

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
  await page.goto("/?intro=0");

  const github = page.locator("#github");
  await github.scrollIntoViewIfNeeded();
  await expect(github.getByRole("heading", { name: "GitHub Activity" })).toBeVisible();
  await expect(github.getByRole("link", { name: "View Profile" })).toHaveAttribute(
    "href",
    "https://github.com/anmol-devs",
  );
  await expect(github.getByText("anmol-devs's proof of progress")).toBeVisible();

  const chartBackground = await github.locator("section").first().evaluate((element) => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 1;
    const context = canvas.getContext("2d");
    if (!context) return null;
    const toRgb = (color: string) => {
      context.clearRect(0, 0, 1, 1);
      context.fillStyle = color;
      context.fillRect(0, 0, 1, 1);
      return [...context.getImageData(0, 0, 1, 1).data];
    };
    const probe = document.createElement("span");
    probe.style.color = "var(--surface-raised)";
    document.body.appendChild(probe);
    const raised = getComputedStyle(probe).color;
    probe.remove();
    return { actual: toRgb(getComputedStyle(element).backgroundColor), raised: toRgb(raised) };
  });
  expect(chartBackground).not.toBeNull();
  expect(chartBackground!.actual).toEqual(chartBackground!.raised);

  const canvas = github.locator("canvas[role='img']");
  await expect(canvas).toBeVisible();
  await expect(canvas).toHaveAttribute("aria-label", /3D skyline/);
  const innerBackground = await canvas.evaluate((element) => {
    const canvasElement = element as HTMLCanvasElement;
    const context = canvasElement.getContext("2d");
    return {
      canvas: getComputedStyle(canvasElement).backgroundColor,
      stage: getComputedStyle(canvasElement.parentElement!).backgroundColor,
      corner: context ? [...context.getImageData(2, 2, 1, 1).data] : [],
    };
  });
  expect(innerBackground.canvas).toBe("rgb(18, 18, 16)");
  expect(innerBackground.stage).toBe("rgb(18, 18, 16)");
  expect(innerBackground.corner).toEqual([18, 18, 16, 255]);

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

test("auto-3D plays once and manual 2D survives scrolling", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/?intro=0");

  const github = page.locator("#github");
  await github.scrollIntoViewIfNeeded();
  const skylineButton = github.getByRole("button", { name: "3D skyline" });
  const flatButton = github.getByRole("button", { name: "Flat heat map" });

  await expect(skylineButton).toHaveAttribute("aria-pressed", "true");
  await flatButton.click();
  await expect(flatButton).toHaveAttribute("aria-pressed", "true");

  await page.locator("#music").scrollIntoViewIfNeeded();
  await page.waitForTimeout(400);
  await github.scrollIntoViewIfNeeded();
  await page.waitForTimeout(800);

  await expect(flatButton).toHaveAttribute("aria-pressed", "true");
  await expect(skylineButton).toHaveAttribute("aria-pressed", "false");

  await skylineButton.click();
  await expect(skylineButton).toHaveAttribute("aria-pressed", "true");
});

test("styles the Music intro and tightens the GitHub-to-Music gap", async ({ page }) => {
  await page.goto("/?intro=0");

  const music = page.locator("#music");
  const intro = music.locator("p").first();
  await expect(intro.locator("span.prose-emphasis").first()).toHaveText("Music keeps me in flow.");
  await expect(intro.locator("span.underline.decoration-dashed")).toHaveText("goal");

  const viewportWidth = page.viewportSize()?.width ?? 1440;
  const musicPaddingTop = await music.evaluate((node) => parseFloat(getComputedStyle(node).paddingTop));
  const githubPaddingBottom = await page.locator("#github").evaluate((node) => parseFloat(getComputedStyle(node).paddingBottom));
  expect(musicPaddingTop).toBe(viewportWidth < 640 ? 24 : 32);
  expect(githubPaddingBottom).toBe(viewportWidth < 640 ? 48 : 64);
});

test("moves focus to the skip link first and removes the standalone About route", async ({ page }) => {
  await page.goto("/?intro=0");

  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Skip to content" })).toBeFocused();

  await expect(page.getByRole("contentinfo").getByRole("link", { name: "About", exact: true })).toHaveCount(0);
  const about = page.locator("#about");
  await expect(about.getByRole("heading", { level: 2, name: "About" })).toBeVisible();
  await expect(about.locator("p")).toHaveCount(2);

  const response = await page.goto("/about");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1, name: "This page is elsewhere." })).toBeVisible();
});

test("moves the active glass lens state and keeps one current item", async ({ page }) => {
  test.slow();
  await page.goto("/?intro=0");
  const navigation = page.getByRole("navigation", { name: "Primary" });
  const host = navigation.locator("[data-glass-host]");
  const projects = navigation.getByRole("link", { name: "Projects" });
  await expect(navigation).toHaveAttribute("data-active-index", "0");
  await expect(host).toHaveAttribute("data-glass-lens-ready", "", { timeout: 20_000 });

  await projects.click();
  await expect(page).toHaveURL(/\/projects$/, { timeout: 15_000 });
  await expect(projects).toHaveAttribute("aria-current", "page");
  await expect(navigation.locator("[aria-current]")).toHaveCount(1);
  await expect(navigation).toHaveAttribute("data-active-index", "1");
  await expect(projects.locator("[data-glass-highlight]")).toHaveCount(1);
});

test("drags the glass lens to select a dock item", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "Pointer drag is verified on the desktop viewport.");
  await page.goto("/?intro=0");
  const navigation = page.getByRole("navigation", { name: "Primary" });
  const host = navigation.locator("[data-glass-host]");
  const home = navigation.getByRole("link", { name: "Home" });
  const projects = navigation.getByRole("link", { name: "Projects" });
  await expect(navigation.locator("canvas")).toHaveCount(1, { timeout: 20_000 });
  await expect(host).toHaveAttribute("data-glass-lens-ready", "", { timeout: 20_000 });
  await expect(host).toHaveCSS("background-color", "rgb(37, 38, 39)");
  const homeBox = await home.boundingBox();
  const projectsBox = await projects.boundingBox();
  expect(homeBox).not.toBeNull();
  expect(projectsBox).not.toBeNull();

  await page.mouse.move(homeBox!.x + homeBox!.width / 2, homeBox!.y + homeBox!.height / 2);
  await page.mouse.down();
  await page.mouse.move(projectsBox!.x + projectsBox!.width / 2, projectsBox!.y + projectsBox!.height / 2, { steps: 12 });
  expect(await host.evaluate((element) => getComputedStyle(element).transform)).toBe("none");
  await page.mouse.up();

  await expect(page).toHaveURL(/\/projects$/);
  await expect(navigation.getByRole("link", { name: "Projects" })).toHaveAttribute("aria-current", "page");
});

test("drags the glass lens with touch on mobile", async ({ page, context }, testInfo) => {
  test.skip(testInfo.project.name !== "mobile", "Touch drag is verified on the mobile viewport.");
  await page.goto("/?intro=0");
  const navigation = page.getByRole("navigation", { name: "Primary" });
  const host = navigation.locator("[data-glass-host]");
  const home = navigation.getByRole("link", { name: "Home" });
  const projects = navigation.getByRole("link", { name: "Projects" });
  await expect(navigation.locator("canvas")).toHaveCount(1, { timeout: 20_000 });
  await expect(host).toHaveAttribute("data-glass-lens-ready", "", { timeout: 20_000 });
  await expect(host).toHaveCSS("background-color", "rgb(37, 38, 39)");
  await expect(host).toHaveCSS("touch-action", "none");
  expect(
    await host.evaluate((element) => {
      const event = new MouseEvent("contextmenu", { bubbles: true, cancelable: true });
      element.dispatchEvent(event);
      return event.defaultPrevented;
    }),
  ).toBe(true);

  const homeBox = await home.boundingBox();
  const projectsBox = await projects.boundingBox();
  expect(homeBox).not.toBeNull();
  expect(projectsBox).not.toBeNull();
  const startX = homeBox!.x + homeBox!.width / 2;
  const startY = homeBox!.y + homeBox!.height / 2;
  const endX = projectsBox!.x + projectsBox!.width / 2;
  const endY = projectsBox!.y + projectsBox!.height / 2;
  const cdp = await context.newCDPSession(page);
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ x: startX, y: startY, id: 1, radiusX: 4, radiusY: 4, force: 1 }],
  });
  await expect(host).toHaveAttribute("data-glass-moving", /.*/, { timeout: 3000 });
  for (let step = 1; step <= 12; step += 1) {
    const progress = step / 12;
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [
        {
          x: startX + (endX - startX) * progress,
          y: startY + (endY - startY) * progress,
          id: 1,
          radiusX: 4,
          radiusY: 4,
          force: 1,
        },
      ],
    });
    await page.waitForTimeout(16);
  }
  await expect
    .poll(async () => host.evaluate((element) => new DOMMatrixReadOnly(getComputedStyle(element).transform).a))
    .toBeGreaterThan(1.02);
  const zoomedBox = await host.boundingBox();
  const viewport = page.viewportSize();
  expect(zoomedBox).not.toBeNull();
  expect(viewport).not.toBeNull();
  expect(zoomedBox!.x).toBeGreaterThanOrEqual(0);
  expect(zoomedBox!.x + zoomedBox!.width).toBeLessThanOrEqual(viewport!.width + 0.5);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });

  await expect(page).toHaveURL(/\/projects$/, { timeout: 15_000 });
  await expect(projects).toHaveAttribute("aria-current", "page");
  await expect(navigation.locator("[aria-current]")).toHaveCount(1);
  await expect(navigation).toHaveAttribute("data-active-index", "1");
  await expect(host).toHaveCSS("transform", "none", { timeout: 3000 });
});

test("shrinks the dock while scrolling down and restores it on scroll up only on mobile", async ({ page }, testInfo) => {
  await page.goto("/?intro=0");
  const navigation = page.getByRole("navigation", { name: "Primary" });
  await expect(navigation).toBeVisible();
  await page.waitForTimeout(500);
  const measure = () => navigation.evaluate((element) => {
    const style = getComputedStyle(element);
    const matrix = style.transform === "none" ? null : new DOMMatrixReadOnly(style.transform);
    const rect = element.getBoundingClientRect();
    const fade = document.querySelector<HTMLElement>("[data-scroll-fade-edge]")?.getBoundingClientRect() ?? null;
    return {
      compact: element.dataset.compact,
      scaleX: matrix ? Math.hypot(matrix.a, matrix.b) : 1,
      scaleY: matrix ? Math.hypot(matrix.c, matrix.d) : 1,
      width: rect.width,
      height: rect.height,
      top: rect.top,
      bottom: rect.bottom,
      centerX: rect.left + rect.width / 2,
      fadeTop: fade?.top ?? null,
      overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
    };
  });

  const before = await measure();
  await page.evaluate(() => window.scrollTo({ top: 600, behavior: "instant" }));
  await page.waitForTimeout(450);
  const down = await measure();
  await page.evaluate(() => window.scrollBy({ top: -120, behavior: "instant" }));
  await page.waitForTimeout(450);
  const up = await measure();

  if (testInfo.project.name === "mobile") {
    expect(down.compact).toBe("true");
    expect(down.scaleX).toBeCloseTo(0.9, 2);
    expect(down.scaleY).toBeCloseTo(0.9, 2);
    expect(down.width / before.width).toBeCloseTo(0.9, 2);
    expect(down.height / before.height).toBeCloseTo(0.9, 2);
    expect(down.width / down.height).toBeCloseTo(before.width / before.height, 2);
    expect(Math.abs(down.bottom - before.bottom)).toBeLessThanOrEqual(1);
    expect(Math.abs(down.centerX - before.centerX)).toBeLessThanOrEqual(1);
    expect(down.fadeTop).not.toBeNull();
    expect(Math.abs((down.fadeTop ?? 0) - down.top)).toBeLessThanOrEqual(1);
    expect(down.overflow).toBe(false);

    expect(up.compact).toBe("false");
    expect(up.scaleX).toBeCloseTo(1, 2);
    expect(up.width).toBeCloseTo(before.width, 0);
    expect(up.height).toBeCloseTo(before.height, 0);
    expect(Math.abs((up.fadeTop ?? 0) - up.top)).toBeLessThanOrEqual(1);
  } else {
    expect(down.compact).toBe("false");
    expect(down.scaleX).toBeCloseTo(1, 2);
    expect(down.width).toBeCloseTo(before.width, 0);
    expect(down.height).toBeCloseTo(before.height, 0);
    expect(up.compact).toBe("false");
    expect(up.width).toBeCloseTo(before.width, 0);
  }
});

test("opens the reference glass lens on press", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "Pointer press is verified on the desktop viewport.");
  await page.goto("/?intro=0");
  const navigation = page.getByRole("navigation", { name: "Primary" });
  const host = navigation.locator("[data-glass-host]");
  const home = navigation.getByRole("link", { name: "Home" });
  await expect(navigation.locator("canvas")).toHaveCount(1, { timeout: 20_000 });
  await expect(host).toHaveAttribute("data-glass-lens-ready", "", { timeout: 20_000 });
  const box = await home.boundingBox();
  expect(box).not.toBeNull();

  await page.mouse.move(box!.x + box!.width / 2, box!.y + box!.height / 2);
  await page.mouse.down();
  await expect(host).toHaveAttribute("data-glass-moving", /.*/, { timeout: 3000 });
  await page.mouse.up();
});

test("keeps the Contact dock state stable on the contact route", async ({ page }) => {
  await page.goto("/?intro=0");
  const navigation = page.getByRole("navigation", { name: "Primary" });
  const contact = navigation.getByRole("link", { name: "Contact" });

  await contact.click();
  await expect(page).toHaveURL(/\/contact$/);
  await expect(contact).toHaveAttribute("aria-current", "page");

  await page.waitForTimeout(900);
  await expect(contact).toHaveAttribute("aria-current", "page");
  await expect(navigation.locator("[aria-current]")).toHaveCount(1);

  await page.goto("/projects");
  await navigation.getByRole("link", { name: "Contact" }).click();
  await expect(page).toHaveURL(/\/contact$/);
  await page.waitForTimeout(900);
  await expect(navigation.getByRole("link", { name: "Contact" })).toHaveAttribute("aria-current", "page");
  await expect(navigation.getByRole("link", { name: "Home" })).not.toHaveAttribute("aria-current");
});

test("renders the resume page with an inline PDF and download actions", async ({ page }) => {
  const resumeFileRequests: string[] = [];
  page.on("request", (request) => {
    if (new URL(request.url()).pathname === "/resume/file") resumeFileRequests.push(request.url());
  });
  await page.goto("/resume");
  await expect(page.locator('link[rel="preload"][href="/resume/file"]')).toHaveAttribute("as", "fetch");

  await expect(page.getByRole("banner")).toHaveCount(0);
  await expect(page.getByRole("link", { name: "AS — Anmol Singh home" })).toHaveCount(0);
  await expect(page.getByText("Portfolio / 2026", { exact: true })).toHaveCount(0);
  await expect(page.locator('section[aria-labelledby="resume-heading"] p', { hasText: /^Resume$/ })).toHaveCount(0);

  const heading = page.getByRole("heading", { level: 1, name: "Resume" });
  await expect(heading).toBeVisible();
  const headingDetails = await heading.evaluate((element) => {
    const section = element.closest("section");
    return {
      fontFamily: getComputedStyle(element).fontFamily.toLowerCase(),
      topPadding: section ? Number.parseFloat(getComputedStyle(section).paddingTop) : 0,
    };
  });
  expect(headingDetails.fontFamily).toContain("geist");
  expect(headingDetails.topPadding).toBeGreaterThanOrEqual(64);
  await expect(page.getByText("View and download my professional resume.")).toBeVisible();

  const pages = page.locator("[data-resume-pdf-page]");
  await expect.poll(async () => pages.count(), { timeout: 20_000 }).toBeGreaterThan(0);
  const firstPage = pages.first();
  await expect(firstPage).toBeVisible();
  await expect.poll(async () => firstPage.evaluate((canvas) => (canvas as HTMLCanvasElement).toDataURL().length), { timeout: 20_000 }).toBeGreaterThan(2000);
  expect(resumeFileRequests).toHaveLength(1);

  const zoomValue = page.locator("[data-resume-pdf-zoom]");
  await expect(zoomValue).toHaveText("100%");
  const initialPage = await firstPage.evaluate((canvas) => {
    const element = canvas as HTMLCanvasElement;
    const rect = element.getBoundingClientRect();
    return {
      cssWidth: rect.width,
      cssHeight: rect.height,
      pixelWidth: element.width,
      pixelHeight: element.height,
    };
  });
  const scrollboxWidth = await page.locator("[data-resume-pdf-viewport] > div").evaluate((element) => element.clientWidth);
  expect(initialPage.pixelWidth).toBeGreaterThanOrEqual(Math.floor(initialPage.cssWidth));
  expect(initialPage.pixelHeight).toBeGreaterThanOrEqual(Math.floor(initialPage.cssHeight));
  expect(Math.abs(initialPage.cssWidth - scrollboxWidth)).toBeLessThanOrEqual(1);
  const viewportBox = await page.locator("[data-resume-pdf-viewport]").boundingBox();
  expect(viewportBox).not.toBeNull();
  expect(viewportBox!.height).toBeGreaterThanOrEqual(initialPage.cssHeight + 15);

  const zoomIn = page.getByRole("button", { name: "Zoom in" });
  const zoomOut = page.getByRole("button", { name: "Zoom out" });
  const fitWidth = page.getByRole("button", { name: /Fit width/ });
  await zoomIn.click();
  await expect(zoomValue).toHaveText("110%");
  await expect.poll(async () => (await firstPage.boundingBox())?.width ?? 0).toBeGreaterThan(initialPage.cssWidth + 4);
  await zoomOut.click();
  await expect(zoomValue).toHaveText("100%");
  await zoomIn.click();
  await fitWidth.click();
  await expect(zoomValue).toHaveText("100%");

  const open = page.getByRole("link", { name: "Open PDF" });
  await expect(open).toHaveAttribute("href", "/resume/file");
  await expect(open).toHaveAttribute("target", "_blank");

  const download = page.getByRole("link", { name: "Download", exact: true });
  await expect(download).toHaveAttribute("href", "/resume/download");
  const viewerDownload = page.getByRole("link", { name: "Download PDF" });
  await expect(viewerDownload).toHaveAttribute("href", "/resume/download");

  const inlineResponse = await page.request.get("/resume/file");
  expect(inlineResponse.status()).toBe(200);
  expect(inlineResponse.headers()["content-type"]).toContain("application/pdf");
  expect(inlineResponse.headers()["content-disposition"]).toContain("inline");
  expect(inlineResponse.headers()["x-frame-options"]).toBe("SAMEORIGIN");

  const downloadResponse = await page.request.get("/resume/download");
  expect(downloadResponse.status()).toBe(200);
  expect(downloadResponse.headers()["content-disposition"]).toContain("attachment");

  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  const viewerAxe = await new AxeBuilder({ page }).include("[data-resume-pdf-viewer]").analyze();
  expect(viewerAxe.violations.filter((violation) => violation.impact === "serious" || violation.impact === "critical")).toEqual([]);

  const navigation = page.getByRole("navigation", { name: "Primary" });
  await expect(navigation.getByRole("link", { name: "Resume" })).toHaveAttribute("aria-current", "page");
});

test("does not render decorative hover lines above or below the dock", async ({ page }) => {
  await page.goto("/?intro=0");

  const navigation = page.getByRole("navigation", { name: "Primary" });
  const box = await navigation.boundingBox();
  expect(box).not.toBeNull();

  await expect(navigation.locator(".liquid-cursor-lines")).toHaveCount(0);
  await page.mouse.move(box!.x + box!.width * 0.35, box!.y + box!.height / 2);
  await expect(navigation.locator(".liquid-cursor-lines")).toHaveCount(0);
});

test("has no serious or critical automated accessibility violations", async ({ page }) => {
  await page.goto("/?intro=0");

  const results = await new AxeBuilder({ page }).analyze();
  const blockingViolations = results.violations.filter(
    (violation) => violation.impact === "serious" || violation.impact === "critical",
  );

  expect(blockingViolations).toEqual([]);

  const projects = page.locator("#projects");
  await projects.scrollIntoViewIfNeeded();
  await projects.getByRole("button", { name: /Selected work/ }).click();
  await page.waitForTimeout(900);
  const openResults = await new AxeBuilder({ page }).analyze();
  expect(openResults.violations.filter((violation) => violation.impact === "serious" || violation.impact === "critical")).toEqual([]);
});

test("keeps the shell inside the viewport across core breakpoints", async ({ page }) => {
  test.slow();
  const widths = [1440, 1024, 820, 769, 768, 767, 640, 639, 521, 520, 390, 320];

  for (const width of widths) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/?intro=0");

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

test("renders the new shared footer after GitHub activity", async ({ page }) => {
  test.slow();
  await page.goto("/?intro=0");

  await expect(page.locator("section#contact")).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Let's work together" })).toHaveCount(0);
  await expect(page.locator("section#github")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Send a message" })).toHaveCount(0);

  const footer = page.getByRole("contentinfo");
  await expect(footer).not.toHaveAttribute("id", "contact");
  await expect(footer).toContainText("Open to work, internship or freelance.");
  await expect(footer.getByRole("img", { name: "Anmol signature" })).toBeVisible();
  await expect(footer.getByRole("link", { name: "anmolbhambra24@gmail.com" })).toHaveAttribute(
    "href",
    "mailto:anmolbhambra24@gmail.com",
  );
  await expect(footer.getByRole("link", { name: "Book a 15-minute call" })).toHaveAttribute("href", "/contact");
  await expect(footer.getByText("Made with passion and love")).toBeVisible();
  await expect(footer.getByRole("link")).toHaveCount(2);
  await footer.scrollIntoViewIfNeeded();
  const signature = footer.getByRole("img", { name: "Anmol signature" });
  await expect(signature).toHaveAttribute("data-visible", "true");
  await expect.poll(() => signature.getAttribute("data-signature-state"), { timeout: 12_000 }).toBe("complete");
  const glyph = signature.locator("[data-signature-glyph]");
  const glyphOutline = glyph.locator("[data-signature-outline]");
  await expect(glyph).toHaveAttribute("data-mask-state", "open");
  await expect(glyph).toHaveAttribute("mask", /url\(#/);
  await expect(glyphOutline).toHaveCount(1);
  const glyphBox = await glyphOutline.boundingBox();
  expect(glyphBox).not.toBeNull();
  expect(glyphBox!.width).toBeGreaterThan(250);
  expect(glyphBox!.height).toBeGreaterThan(60);
  const inkStyles = await glyphOutline.evaluate((node) => {
    const style = getComputedStyle(node);
    return { fill: style.fill, path: node.getAttribute("d") ?? "" };
  });
  expect(inkStyles.fill).toBe("rgb(228, 232, 242)");
  expect(inkStyles.path.length).toBeGreaterThan(1000);
  const pens = signature.locator("[data-signature-pen]");
  await expect(pens).toHaveCount(10);
  await expect.poll(() => pens.evaluateAll((nodes) => nodes.every((node) => node.getAttribute("stroke-dashoffset") === "0" && node.getAttribute("opacity") === "1"))).toBe(true);
  await expect.poll(() => pens.evaluateAll((nodes) => nodes.every((node) => node.getAttribute("stroke-linecap") === "round"))).toBe(true);
  await expect(signature.locator('[data-signature-pen="l-up"]')).toHaveAttribute("d", /^M .*C /);
  await expect(signature.locator('[data-signature-pen="l-down"]')).toHaveAttribute("d", /^M .*C /);
  const brushCaps = signature.locator("[data-signature-brush-cap]");
  await expect(brushCaps).toHaveCount(4);
  await expect.poll(() => brushCaps.evaluateAll((nodes) => nodes.every((node) => node.getAttribute("opacity") === "1"))).toBe(true);
  await expect.poll(() => signature.getAttribute("data-signature-state"), { timeout: 8000 }).not.toBe("complete");
  // Capture during A-up after crossing the arch and bar zones and confirm zero premature lateral nubs.
  let aUpBuffer!: Buffer;
  await expect(async () => {
    await page.waitForFunction(() => {
      const aUp = document.querySelector('[data-signature-pen="A-up"]');
      const aArch = document.querySelector('[data-signature-pen="A-arch"]');
      const aBar = document.querySelector('[data-signature-pen="A-bar"]');
      if (!aUp || !aArch || !aBar) return false;
      const progress = 1 - Number(aUp.getAttribute("stroke-dashoffset") ?? "1");
      return (
        aUp.getAttribute("opacity") === "1" &&
        progress >= 0.50 &&
        progress <= 0.85 &&
        aArch.getAttribute("opacity") === "0" &&
        aBar.getAttribute("opacity") === "0"
      );
    }, null, { timeout: 10_000 });
    aUpBuffer = await signature.screenshot();
    expect(await signature.locator('[data-signature-pen="A-arch"]').getAttribute("opacity")).toBe("0");
    expect(await signature.locator('[data-signature-pen="A-bar"]').getAttribute("opacity")).toBe("0");
  }).toPass({ timeout: 25_000 });
  const { data: aData, info: aInfo } = await sharp(aUpBuffer).raw().toBuffer({ resolveWithObject: true });
  const aScaleX = aInfo.width / 1800;
  const aScaleY = aInfo.height / 766;
  let prematureANubs = 0;
  const checkABox = (x0: number, x1: number, y0: number, y1: number) => {
    for (let y = Math.round(y0 * aScaleY); y <= Math.round(y1 * aScaleY); y += 1) {
      for (let x = Math.round(x0 * aScaleX); x <= Math.round(x1 * aScaleX); x += 1) {
        const index = (y * aInfo.width + x) * aInfo.channels;
        if (aData[index] > 40 || aData[index + 1] > 40 || aData[index + 2] > 40) {
          prematureANubs += 1;
        }
      }
    }
  };
  checkABox(405, 438, 483, 492);
  checkABox(470, 496, 398, 409);
  expect(prematureANubs).toBe(0);

  // Capture during the l ascender before l-down starts and confirm zero premature descending-stem pixels.
  let lAscenderBuffer!: Buffer;
  await expect(async () => {
    await page.waitForFunction(() => {
      const lUp = document.querySelector('[data-signature-pen="l-up"]');
      const lDown = document.querySelector('[data-signature-pen="l-down"]');
      if (!lUp || !lDown) return false;
      const progress = 1 - Number(lUp.getAttribute("stroke-dashoffset") ?? "1");
      return lUp.getAttribute("opacity") === "1" && progress >= 0.02 && progress <= 0.25 && lDown.getAttribute("opacity") === "0";
    }, null, { timeout: 10_000 });
    lAscenderBuffer = await signature.screenshot();
    expect(await signature.locator('[data-signature-pen="l-down"]').getAttribute("opacity")).toBe("0");
  }).toPass({ timeout: 25_000 });
  const { data, info } = await sharp(lAscenderBuffer).raw().toBuffer({ resolveWithObject: true });
  const scaleX = info.width / 1800;
  const scaleY = info.height / 766;
  let prematureStemPixels = 0;
  for (let y = Math.round(425 * scaleY); y <= Math.round(450 * scaleY); y += 1) {
    for (let x = Math.round(1396 * scaleX); x <= Math.round(1406 * scaleX); x += 1) {
      const index = (y * info.width + x) * info.channels;
      if (data[index] > 40 || data[index + 1] > 40 || data[index + 2] > 40) {
        prematureStemPixels += 1;
      }
    }
  }
  expect(prematureStemPixels).toBe(0);
  await expect.poll(() => signature.getAttribute("data-signature-state"), { timeout: 12_000 }).toBe("complete");
  await expect(glyph).toHaveAttribute("data-mask-state", "open");
});

test("shows the finished signature immediately for reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/?intro=0");
  const footer = page.getByRole("contentinfo");
  await footer.scrollIntoViewIfNeeded();
  const signature = footer.getByRole("img", { name: "Anmol signature" });
  await expect(signature).toHaveAttribute("data-signature-state", "complete");
  await expect(signature.locator("[data-signature-glyph]")).toHaveAttribute("data-mask-state", "open");
  await page.waitForTimeout(2800);
  await expect(signature).toHaveAttribute("data-signature-state", "complete");
});

test("renders the shared footer across public pages", async ({ page }) => {
  test.slow();
  for (const path of ["/?intro=0", "/projects", "/resume", "/contact", "/privacy"]) {
    await page.goto(path);
    const footer = page.getByRole("contentinfo");
    await expect(footer, `footer on ${path}`).toContainText("Open to work, internship or freelance.");
    await expect(footer.getByRole("link", { name: "Book a 15-minute call" })).toHaveAttribute("href", "/contact");
  }
});

test("keeps the footer in the homepage column and clear of the dock", async ({ page }, testInfo) => {
  test.slow();
  const widths = testInfo.project.name === "desktop" ? [1440, 1024, 768] : [390, 320];

  for (const width of widths) {
    const height = width <= 430 ? 844 : 900;
    await page.setViewportSize({ width, height });
    await page.goto("/?intro=0");
    await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" }));
    await page.waitForTimeout(250);

    const footer = page.getByRole("contentinfo");
    const content = footer.locator("[data-site-footer-content]");
    const contentBox = await content.boundingBox();
    const signature = footer.getByRole("img", { name: "Anmol signature" });
    const signatureBox = await signature.boundingBox();
    const lineBox = await footer.locator("p").first().boundingBox();
    const emailBox = await footer.getByRole("link", { name: "anmolbhambra24@gmail.com" }).boundingBox();
    const bookingBox = await footer.getByRole("link", { name: "Book a 15-minute call" }).boundingBox();
    const madeBox = await footer.getByText("Made with passion and love").boundingBox();
    const dockBox = await page.getByRole("navigation", { name: "Primary" }).boundingBox();

    expect(contentBox, `content at ${width}px`).not.toBeNull();
    expect(signatureBox, `signature at ${width}px`).not.toBeNull();
    expect(lineBox, `availability line at ${width}px`).not.toBeNull();
    expect(emailBox, `email at ${width}px`).not.toBeNull();
    expect(bookingBox, `booking at ${width}px`).not.toBeNull();
    expect(madeBox, `closing note at ${width}px`).not.toBeNull();
    expect(dockBox, `dock at ${width}px`).not.toBeNull();

    expect(contentBox!.width).toBeLessThanOrEqual(800.5);
    expect(Math.abs((lineBox!.x + lineBox!.width / 2) - (contentBox!.x + contentBox!.width / 2))).toBeLessThan(1);
    expect(signatureBox!.y + signatureBox!.height).toBeLessThanOrEqual(lineBox!.y + 4);
    if (testInfo.project.name === "desktop") {
      const rowCenters = [emailBox, bookingBox, madeBox].map((box) => box!.y + box!.height / 2);
      expect(Math.max(...rowCenters) - Math.min(...rowCenters)).toBeLessThan(1);
      expect(emailBox!.height).toBeCloseTo(44, 0);
      expect(bookingBox!.height).toBeCloseTo(44, 0);
      expect(bookingBox!.x - (emailBox!.x + emailBox!.width)).toBeGreaterThanOrEqual(16);
      expect(madeBox!.x - (bookingBox!.x + bookingBox!.width)).toBeGreaterThanOrEqual(16);
    } else {
      expect(bookingBox!.y).toBeGreaterThan(emailBox!.y);
      expect(madeBox!.y).toBeGreaterThan(bookingBox!.y);
      expect(emailBox!.height).toBeCloseTo(32, 0);
      expect(bookingBox!.height).toBeCloseTo(32, 0);
      expect(bookingBox!.y - (emailBox!.y + emailBox!.height)).toBeCloseTo(2, 0);
      expect(emailBox!.y - (lineBox!.y + lineBox!.height)).toBeCloseTo(26, 0);
      expect(madeBox!.y - (bookingBox!.y + bookingBox!.height)).toBeCloseTo(16, 0);
    }
    expect(Math.max(madeBox!.y + madeBox!.height, emailBox!.y + emailBox!.height)).toBeLessThanOrEqual(dockBox!.y - 10);
    expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)).toBe(false);
  }
});
