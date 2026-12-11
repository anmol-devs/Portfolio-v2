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
  await expect(primaryNavigation).toHaveAttribute("data-tone", "dark");
  await expect(primaryNavigation).toHaveAttribute("data-gl", "on");
  await expect(primaryNavigation.locator("canvas.liquid-water")).toBeVisible();
  const glassStyle = await primaryNavigation.locator(".liquid-glass").evaluate((node) => {
    const style = getComputedStyle(node);
    return { background: style.backgroundColor, backdrop: style.backdropFilter };
  });
  expect(glassStyle.background).toBe("rgba(42, 44, 48, 0.36)");
  expect(glassStyle.backdrop).toContain("blur(18px)");
  expect(glassStyle.backdrop).toContain("saturate(1.4)");
  expect(glassStyle.backdrop).toContain("brightness(0.8)");
});

test("uses the reference scale for every home section heading", async ({ page }) => {
  await page.goto("/");

  const viewportWidth = page.viewportSize()?.width ?? 1440;
  const expectedSize = viewportWidth < 640 ? "30px" : "36px";

  for (const name of ["Tech Stack", "Projects", "Experience", "GitHub Activity"]) {
    const fontSize = await page.getByRole("heading", { name, exact: true }).evaluate((heading) => getComputedStyle(heading).fontSize);
    expect(fontSize, `${name} heading size`).toBe(expectedSize);
  }
});

test("uses an opaque fallback when reduced transparency is requested", async ({ page }) => {
  const client = await page.context().newCDPSession(page);
  await client.send("Emulation.setEmulatedMedia", {
    features: [{ name: "prefers-reduced-transparency", value: "reduce" }],
  });
  await page.goto("/");

  const glassStyle = await page.getByRole("navigation", { name: "Primary" }).locator(".liquid-glass").evaluate((node) => {
    const style = getComputedStyle(node);
    return { background: style.backgroundColor, backdrop: style.backdropFilter };
  });

  expect(glassStyle.background).toBe("rgba(8, 12, 18, 0.76)");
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
  await page.goto("/");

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

test("renders the three-project glass folder and opens its files", async ({ page }, testInfo) => {
  await page.goto("/");

  const projects = page.locator("#projects");
  await expect(projects.getByRole("heading", { name: "Projects" })).toBeVisible();
  const folder = projects.getByRole("button", { name: /Selected work, 3 projects/ });
  await expect(folder).toBeVisible();
  await expect(projects.locator(".gf-sheet")).toHaveCount(3);
  await expect(projects.getByRole("button", { name: "List view" })).toHaveCount(0);
  await expect(projects.getByRole("button", { name: "Grid view" })).toHaveCount(0);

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

test("navigates to the complete projects page", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Show all projects" }).click();

  await expect(page).toHaveURL(/\/projects$/);
  await expect(page.getByRole("heading", { level: 1, name: "Projects" })).toBeVisible();
  expect(await page.locator("[data-project-view='grid']:visible").count()).toBe(3);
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
  await page.goto("/");
  const projects = page.locator("#projects");
  await projects.scrollIntoViewIfNeeded();
  await projects.getByRole("button", { name: /Selected work/ }).click();
  await page.waitForTimeout(850);
  await projects.locator('.gf-sheet[href="/projects/intervor"]').click();

  await expect(page).toHaveURL(/\/projects\/intervor$/);
  await expect.poll(() => page.evaluate(() => localStorage.getItem("project-view-transition"))).toBe("started");
  await expect(page.locator("[data-project-detail] h1")).toContainText("Intervor AI. Voice, code, feedback");
  await expect(page.locator("figure")).toHaveCount(2);
});

test("opens a project case study from the complete projects page", async ({ page }) => {
  await page.goto("/projects");
  await expect(page.locator('a[href="/projects/crodonian"]')).toHaveAttribute("href", "/projects/crodonian");
  await page.goto("/projects/crodonian");

  await expect(page).toHaveURL(/\/projects\/crodonian$/);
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

test("keeps the mobile glass folder inside the viewport", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "mobile", "Mobile-only file row behavior.");
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/");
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

  await expect(page.getByRole("contentinfo").getByRole("link", { name: "About", exact: true })).toHaveCount(0);
  await page.goto("/about");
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
  expect(backdrop).toContain("blur(18px)");
});

test("forms the lens during a tab tap and settles to a flat selection", async ({ page }) => {
  await page.goto("/");
  const navigation = page.getByRole("navigation", { name: "Primary" });
  const projects = navigation.getByRole("link", { name: "Projects" });
  await expect(navigation).toHaveAttribute("data-lens", "rest");

  const box = await projects.boundingBox();
  expect(box).not.toBeNull();
  await page.mouse.click(box!.x + box!.width / 2, box!.y + box!.height / 2);

  await expect(navigation).toHaveAttribute("data-lens", /moving|held/);
  await expect(page).toHaveURL(/\/projects$/);
  await expect(navigation).toHaveAttribute("data-lens", "rest", { timeout: 2500 });
});

test("drags the liquid selection across tabs and commits it", async ({ page }, testInfo) => {
  await page.goto("/");
  const navigation = page.getByRole("navigation", { name: "Primary" });
  const home = navigation.getByRole("link", { name: "Home" });
  const projects = navigation.getByRole("link", { name: "Projects" });
  const homeBox = await home.boundingBox();
  const projectBox = await projects.boundingBox();
  expect(homeBox).not.toBeNull();
  expect(projectBox).not.toBeNull();

  const startX = homeBox!.x + homeBox!.width / 2;
  const startY = homeBox!.y + homeBox!.height / 2;
  const endX = projectBox!.x + projectBox!.width / 2;

  if (testInfo.project.name === "mobile") {
    const client = await page.context().newCDPSession(page);
    await client.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: startX, y: startY, id: 1 }] });
    await page.waitForTimeout(220);
    for (let index = 1; index <= 8; index += 1) {
      await client.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: startX + ((endX - startX) * index) / 8, y: startY, id: 1 }] });
      await page.waitForTimeout(30);
    }
    await page.waitForTimeout(150);
    await expect(navigation).toHaveAttribute("data-dragging", "true");
    await expect(projects).toHaveAttribute("data-preview", "true");
    await client.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  } else {
    await page.mouse.move(startX, startY);
    await page.mouse.down();
    await page.waitForTimeout(220);
    for (let index = 1; index <= 8; index += 1) {
      await page.mouse.move(startX + ((endX - startX) * index) / 8, startY);
      await page.waitForTimeout(30);
    }
    await page.waitForTimeout(150);
    await expect(navigation).toHaveAttribute("data-dragging", "true");
    await expect(projects).toHaveAttribute("data-preview", "true");
    await page.mouse.up();
  }

  const lensBox = await navigation.locator(".liquid-refraction").boundingBox();
  const previewBox = await projects.boundingBox();
  expect(lensBox).not.toBeNull();
  expect(previewBox).not.toBeNull();
  const lensRatio = lensBox!.width / previewBox!.width;
  if (testInfo.project.name === "mobile") {
    expect(lensRatio).toBeGreaterThan(1.15);
  } else {
    expect(lensRatio).toBeLessThan(1.4);
  }

  await expect(page).toHaveURL(/\/projects$/);
  await expect(navigation).toHaveAttribute("data-pressed", "false");
  await expect(navigation).toHaveAttribute("data-dragging", "false");
});

test("keeps the Contact dock state stable on the contact route", async ({ page }) => {
  await page.goto("/");
  const navigation = page.getByRole("navigation", { name: "Primary" });
  const contact = navigation.getByRole("link", { name: "Contact" });

  await contact.click();
  await expect(page).toHaveURL(/\/contact$/);
  await expect(contact).toHaveAttribute("aria-current", "page");

  await page.waitForTimeout(900);
  await expect(contact).toHaveAttribute("aria-current", "page");
  await expect(navigation.locator("[aria-current]")).toHaveCount(1);
  const contactAnimation = await contact.locator(".liquid-icon svg").evaluate((node) => getComputedStyle(node).animationName);
  expect(contactAnimation).toContain("liquid-pop");

  await page.goto("/projects");
  await navigation.getByRole("link", { name: "Contact" }).click();
  await expect(page).toHaveURL(/\/contact$/);
  await page.waitForTimeout(900);
  await expect(navigation.getByRole("link", { name: "Contact" })).toHaveAttribute("aria-current", "page");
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

test("does not render decorative hover lines above or below the dock", async ({ page }) => {
  await page.goto("/");

  const navigation = page.getByRole("navigation", { name: "Primary" });
  const box = await navigation.boundingBox();
  expect(box).not.toBeNull();

  await expect(navigation.locator(".liquid-cursor-lines")).toHaveCount(0);
  await page.mouse.move(box!.x + box!.width * 0.35, box!.y + box!.height / 2);
  await expect(navigation.locator(".liquid-cursor-lines")).toHaveCount(0);
});

test("has no serious or critical automated accessibility violations", async ({ page }) => {
  await page.goto("/");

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
  const widths = [1440, 1024, 820, 769, 768, 767, 640, 639, 521, 520, 390, 320];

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

test("renders the new shared footer after GitHub activity", async ({ page }) => {
  test.slow();
  await page.goto("/");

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
  await expect(pens).toHaveCount(2);
  await expect.poll(() => pens.evaluateAll((nodes) => nodes.every((node) => node.getAttribute("stroke-dashoffset") === "0" && node.getAttribute("opacity") === "1"))).toBe(true);
  await expect.poll(() => pens.evaluateAll((nodes) => nodes.every((node) => node.getAttribute("stroke-linecap") === "round"))).toBe(true);
  await expect(signature.locator("[data-signature-pen-l]")).toHaveAttribute("d", /^M .*C /);
  const brushCaps = signature.locator("[data-signature-brush-cap]");
  await expect(brushCaps).toHaveCount(5);
  await expect.poll(() => brushCaps.evaluateAll((nodes) => nodes.every((node) => node.getAttribute("opacity") === "1"))).toBe(true);
  await expect.poll(() => signature.getAttribute("data-signature-state"), { timeout: 8000 }).not.toBe("complete");
  await expect.poll(() => signature.getAttribute("data-signature-state"), { timeout: 12_000 }).toBe("complete");
  await expect(glyph).toHaveAttribute("data-mask-state", "open");
});

test("shows the finished signature immediately for reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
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
  for (const path of ["/", "/projects", "/about", "/resume", "/contact", "/privacy"]) {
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
    await page.goto("/");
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
      expect(bookingBox!.x - (emailBox!.x + emailBox!.width)).toBeGreaterThanOrEqual(16);
      expect(madeBox!.x - (bookingBox!.x + bookingBox!.width)).toBeGreaterThanOrEqual(16);
    }
    expect(Math.max(madeBox!.y + madeBox!.height, emailBox!.y + emailBox!.height)).toBeLessThanOrEqual(dockBox!.y - 10);
    expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)).toBe(false);
  }
});
