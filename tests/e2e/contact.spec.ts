import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("renders the contact page and switches between the two contact tabs", async ({ page }) => {
  await page.goto("/contact");

  await expect(page.getByRole("banner")).toHaveCount(0);
  await expect(page.getByText("Let's talk.")).toHaveCount(0);

  const masthead = page.locator("[data-contact-masthead]");
  await expect(masthead.getByRole("heading", { level: 1, name: "Anmol Singh" })).toBeVisible();
  await expect(masthead.getByText("Full Stack Developer", { exact: true })).toBeVisible();
  await expect(masthead.getByText("Status", { exact: true })).toBeVisible();
  await expect(masthead.getByText(/open to work/i)).toBeVisible();
  await expect(masthead.getByText("Jaipur, India", { exact: true })).toBeVisible();
  await expect(masthead.getByText(/within 24 hours/i)).toBeVisible();
  await expect(masthead.getByText("Local time", { exact: true })).toBeVisible();
  await expect(masthead.locator("[data-contact-time]")).toHaveText(/^\d{1,2}:\d{2}:\d{2}\s(?:AM|PM)$/);

  const tablist = page.getByRole("tablist", { name: "Contact options" });
  const panel = page.getByRole("tabpanel");

  await expect(tablist.getByRole("tab")).toHaveCount(2);
  await expect(tablist.getByRole("tab", { name: "Book a call" })).toHaveAttribute("aria-selected", "true");
  await expect(panel).toContainText("Intro call, 30 min");

  await tablist.getByRole("tab", { name: "Direct contact" }).click();
  await expect(tablist.getByRole("tab", { name: "Direct contact" })).toHaveAttribute("aria-selected", "true");
  await expect(panel).toContainText("Get in touch");
  await expect(panel.getByLabel("Your name")).toBeVisible();
  await expect(panel.getByLabel("Email address")).toBeVisible();
  await expect(panel.getByLabel("Message")).toBeVisible();
});

test("updates local time with seconds without API requests", async ({ page }) => {
  const apiRequests: string[] = [];
  page.on("request", (request) => {
    const pathname = new URL(request.url()).pathname;
    if (pathname.startsWith("/api/")) apiRequests.push(pathname);
  });

  await page.goto("/contact");
  const clock = page.locator("[data-contact-time]");
  await expect(clock).toHaveText(/^\d{1,2}:\d{2}:\d{2}\s(?:AM|PM)$/, { timeout: 15_000 });

  const firstTime = await clock.textContent();
  await expect.poll(async () => await clock.textContent(), { timeout: 10_000 }).not.toBe(firstTime);
  expect(apiRequests).toEqual([]);
});

test("reserves clear breathing room above the contact masthead", async ({ page }) => {
  await page.goto("/contact");

  const paddingTop = await page
    .locator('section[aria-labelledby="contact-heading"]')
    .evaluate((element) => getComputedStyle(element).paddingTop);

  expect(paddingTop).toBe("104px");
});

test("gives the contact main surface soft contrast while keeping the page background seamless", async ({ page }) => {
  await page.goto("/contact");
  await expect(page.locator('[role="tabpanel"] .contact-tabs-inner')).toBeVisible();
  await expect(page.locator('svg[class*="h-[108px]"]')).toBeVisible();

  const colors = await page.evaluate(() => {
    const tablist = document.querySelector('[role="tablist"]');
    const shell = tablist?.closest(".relative.isolate");
    const panel = document.querySelector('[role="tabpanel"]');
    const inner = panel?.querySelector(".contact-tabs-inner");
    const activeTab = shell?.querySelector('svg[class*="h-[108px]"]');
    if (!shell || !panel || !inner || !activeTab) return null;
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 1;
    const context = canvas.getContext("2d");
    if (!context) return null;
    const toRgb = (color: string) => {
      context.clearRect(0, 0, 1, 1);
      context.fillStyle = color;
      context.fillRect(0, 0, 1, 1);
      return [...context.getImageData(0, 0, 1, 1).data.slice(0, 3)];
    };
    return {
      body: toRgb(getComputedStyle(document.body).backgroundColor),
      shell: toRgb(getComputedStyle(shell).backgroundColor),
      panel: toRgb(getComputedStyle(panel).backgroundColor),
      inner: toRgb(getComputedStyle(inner).backgroundColor),
      activeTab: toRgb(getComputedStyle(activeTab).color),
    };
  });

  expect(colors).not.toBeNull();
  expect(colors!.shell).toEqual(colors!.body);
  const panelLift = colors!.panel[0] - colors!.body[0];
  expect(panelLift).toBeGreaterThanOrEqual(4);
  expect(panelLift).toBeLessThanOrEqual(10);
  expect(colors!.activeTab).toEqual(colors!.panel);
  expect(colors!.inner).not.toEqual(colors!.panel);
  const innerLift = colors!.inner[0] - colors!.panel[0];
  expect(innerLift).toBeGreaterThanOrEqual(8);
  expect(innerLift).toBeLessThanOrEqual(16);

  await page.getByRole("tab", { name: "Direct contact" }).click();
  await expect(page.getByRole("tabpanel").getByRole("heading", { name: "Get in touch" })).toBeVisible();
  await expect(page.getByRole("tabpanel").locator("form.contact-tabs-inner")).toBeVisible();
});

test("shows the homepage hero portrait in the booking panel instead of initials", async ({ page }) => {
  await page.goto("/?intro=0");
  const heroPortrait = page.locator('section[aria-labelledby="intro-title"] img[sizes="320px"]');
  await expect(heroPortrait).toBeVisible();
  await expect.poll(() => heroPortrait.evaluate((image) => {
    const imageElement = image as HTMLImageElement;
    return imageElement.complete && imageElement.naturalWidth > 0;
  })).toBe(true);
  const heroPortraitUrl = await heroPortrait.evaluate((image) => {
    const imageElement = image as HTMLImageElement;
    return new URL(imageElement.currentSrc || imageElement.src).searchParams.get("url");
  });

  await page.goto("/contact");
  const avatar = page.getByRole("tabpanel").locator("img").first();
  await avatar.scrollIntoViewIfNeeded();
  await expect(avatar).toBeVisible();
  await expect.poll(() => avatar.evaluate((image) => {
    const imageElement = image as HTMLImageElement;
    return imageElement.complete && imageElement.naturalWidth > 0;
  })).toBe(true);
  const contactPortraitUrl = await avatar.evaluate((image) => {
    const imageElement = image as HTMLImageElement;
    return new URL(imageElement.currentSrc || imageElement.src).searchParams.get("url");
  });

  expect(contactPortraitUrl).toBe(heroPortraitUrl);
  await expect(page.getByRole("tabpanel").getByText("AS", { exact: true })).toHaveCount(0);
});

test("uses pointer cursors for every enabled contact action", async ({ page }, testInfo) => {
  await page.goto("/contact");

  const tablist = page.getByRole("tablist", { name: "Contact options" });
  const panel = page.getByRole("tabpanel");
  await expect(tablist.getByRole("tab")).toHaveCount(2);
  if (testInfo.project.name === "mobile") {
    await expect(panel.getByRole("button", { name: "Choose timing" })).toBeVisible();
  } else {
    await expect(panel.getByRole("button", { name: "9:00 AM", exact: true })).toBeVisible();
  }

  const assertPointerCursors = async (scope: typeof tablist | typeof panel) => {
    await expect.poll(async () => {
      const cursors = await scope.evaluate((root) =>
        Array.from(root.querySelectorAll<HTMLElement>("button, [role='button'], a[href]"))
          .filter((element) => !(element as HTMLButtonElement).disabled && element.getAttribute("aria-disabled") !== "true")
          .map((element) => window.getComputedStyle(element).cursor),
      );
      return cursors.length > 0 && cursors.every((cursor) => cursor === "pointer");
    }, { timeout: 10_000 }).toBe(true);
  };

  await assertPointerCursors(tablist);
  await assertPointerCursors(panel);

  await tablist.getByRole("tab", { name: "Direct contact" }).click();
  await expect(panel.getByRole("heading", { name: "Get in touch" })).toBeVisible();
  await assertPointerCursors(panel);
});

test("uses one crisp outline on every contact field", async ({ page }, testInfo) => {
  await page.goto("/contact");

  const tablist = page.getByRole("tablist", { name: "Contact options" });
  const panel = page.getByRole("tabpanel");
  const expectSingleOutline = async (field: ReturnType<typeof panel.getByLabel>) => {
    await field.click();
    const style = await field.evaluate((element) => {
      const computed = getComputedStyle(element);
      const focusProbe = document.createElement("span");
      focusProbe.style.color = "color-mix(in oklab, var(--focus-ring) 60%, transparent)";
      document.body.appendChild(focusProbe);
      const expectedOutlineColor = getComputedStyle(focusProbe).color;
      focusProbe.remove();
      return {
        focusVisible: element.matches(":focus-visible"),
        outlineColor: computed.outlineColor,
        expectedOutlineColor,
        outlineOffset: computed.outlineOffset,
        outlineStyle: computed.outlineStyle,
        outlineWidth: computed.outlineWidth,
        boxShadow: computed.boxShadow,
      };
    });

    expect(style.focusVisible).toBe(true);
    expect(style.outlineStyle).toBe("solid");
    expect(style.outlineWidth).toBe("2px");
    expect(style.outlineOffset).toBe("-1px");
    expect(style.outlineColor).toBe(style.expectedOutlineColor);
    expect(style.boxShadow).toBe("none");
  };

  await tablist.getByRole("tab", { name: "Direct contact" }).click();
  await expect(panel.getByRole("heading", { name: "Get in touch" })).toBeVisible();
  await expectSingleOutline(panel.getByLabel("Your name"));
  await expectSingleOutline(panel.getByLabel("Email address"));
  await expectSingleOutline(panel.getByLabel("Message"));

  await tablist.getByRole("tab", { name: "Book a call" }).click();
  if (testInfo.project.name === "mobile") {
    await panel.getByRole("button", { name: "Choose timing" }).click();
    await panel.getByRole("menuitemradio", { name: "9:30 AM", exact: true }).click();
  } else {
    await panel.getByRole("button", { name: "9:30 AM", exact: true }).click();
  }
  await panel.getByRole("button", { name: "Next", exact: true }).click();
  await expectSingleOutline(panel.getByLabel("Your name"));
  await expectSingleOutline(panel.getByLabel("Email", { exact: true }));
});

test("uses one calm focus outline without duplicate rings on dock, tabs, and contact links", async ({ page }) => {
  await page.goto("/contact");
  const expectedFocusColor = async () => {
    return page.evaluate(() => {
      const probe = document.createElement("span");
      probe.style.color = "color-mix(in oklab, var(--focus-ring) 60%, transparent)";
      document.body.appendChild(probe);
      const color = getComputedStyle(probe).color;
      probe.remove();
      return color;
    });
  };
  const expectedColor = await expectedFocusColor();
  const expectSingleOutline = async (locator: ReturnType<typeof page.locator>) => {
    await page.keyboard.press("Tab");
    await locator.evaluate((element) => (element as HTMLElement).focus());
    await expect(locator).toBeFocused();
    await expect.poll(() => locator.evaluate((element) => element.matches(":focus-visible"))).toBe(true);
    await expect.poll(() => locator.evaluate((element) => getComputedStyle(element).outlineColor)).toBe(expectedColor);
    const style = await locator.evaluate((element) => {
      const computed = getComputedStyle(element);
      return {
        focusVisible: element.matches(":focus-visible"),
        outlineColor: computed.outlineColor,
        outlineStyle: computed.outlineStyle,
        outlineWidth: computed.outlineWidth,
        boxShadow: computed.boxShadow,
      };
    });
    expect(style.focusVisible).toBe(true);
    expect(style.outlineStyle).toBe("solid");
    expect(style.outlineWidth).toBe("2px");
    expect(style.outlineColor).toBe(expectedColor);
    expect(style.boxShadow).toBe("none");
  };

  const dock = page.getByRole("navigation", { name: "Primary" });
  await expectSingleOutline(dock.getByRole("link", { name: "Home" }));

  const tablist = page.getByRole("tablist", { name: "Contact options" });
  const panel = page.getByRole("tabpanel");
  await expectSingleOutline(tablist.getByRole("tab", { name: "Book a call" }));

  await tablist.getByRole("tab", { name: "Direct contact" }).click();
  const directHeading = panel.getByRole("heading", { name: "Get in touch" });
  await expect(directHeading).toBeVisible();
  await expectSingleOutline(directHeading.locator("xpath=..").locator('a[href^="mailto:"]').first());
});

test("completes the book-a-call flow from calendar to confirmation", async ({ page }, testInfo) => {
  let submittedPayload: Record<string, unknown> | undefined;
  await page.route("**/api/contact", async (route) => {
    submittedPayload = route.request().postDataJSON() as Record<string, unknown>;
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ status: "received" }),
    });
  });
  await page.goto("/contact");

  const panel = page.getByRole("tabpanel");
  await expect(panel.getByRole("button", { name: "Next month" })).toBeVisible();

  if (testInfo.project.name === "mobile") {
    await panel.getByRole("button", { name: "Choose timing" }).click();
    await panel.getByRole("menuitemradio", { name: "9:30 AM", exact: true }).click();
  } else {
    await panel.getByRole("button", { name: "9:30 AM", exact: true }).click();
  }
  const next = panel.getByRole("button", { name: "Next", exact: true });
  await expect(next).toBeEnabled();
  await next.click();

  await expect(panel.getByRole("button", { name: "Change time" })).toBeVisible();
  await expect(panel).toContainText("Intro call with");
  await expect(panel).toContainText("9:30 AM");

  await panel.getByLabel("Your name").fill("Anmol Singh");
  await panel.getByLabel("Email", { exact: true }).fill("anmolbhambra24@gmail.com");
  await panel.getByRole("button", { name: "Confirm booking" }).click();

  await expect(panel.getByRole("heading", { name: /You're booked/ })).toBeVisible();
  expect(submittedPayload).toMatchObject({
    type: "book_call",
    name: "Anmol Singh",
    email: "anmolbhambra24@gmail.com",
    preferredTime: "9:30 AM",
  });
  expect(submittedPayload?.preferredDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  expect(submittedPayload?.submissionId).toMatch(/^[0-9a-f-]{36}$/i);
  await panel.getByRole("button", { name: "Book another time" }).click();
  if (testInfo.project.name === "mobile") {
    await expect(panel.getByRole("button", { name: "Choose timing" })).toBeVisible();
  } else {
    await expect(panel.getByRole("button", { name: "9:00 AM", exact: true })).toBeVisible();
  }
  await expect(panel.getByRole("button", { name: "Next", exact: true })).toBeDisabled();
});

test("uses a mobile timing dropdown without changing desktop timing controls", async ({ page }, testInfo) => {
  await page.goto("/contact");
  const panel = page.getByRole("tabpanel");
  await expect(panel.getByRole("button", { name: "Next month" })).toBeVisible();

  if (testInfo.project.name === "mobile") {
    const trigger = panel.getByRole("button", { name: "Choose timing" });
    await expect(trigger).toBeVisible();
    await expect(panel.getByRole("button", { name: "9:30 AM", exact: true })).toHaveCount(0);
    const card = panel.locator(".contact-tabs-inner");
    const heightBefore = await card.evaluate((element) => Math.round(element.getBoundingClientRect().height));

    await trigger.click();
    const menu = panel.getByRole("menu", { name: "Choose timing" });
    await expect(menu).toBeVisible();
    await expect(menu.getByRole("menuitemradio")).toHaveCount(6);
    const heightOpen = await card.evaluate((element) => Math.round(element.getBoundingClientRect().height));
    expect(Math.abs(heightOpen - heightBefore)).toBeLessThanOrEqual(1);

    await menu.getByRole("menuitemradio", { name: "9:30 AM", exact: true }).click();
    await expect(menu).toBeHidden();
    await expect(trigger).toHaveAccessibleName(/9:30 AM/);
    await expect(panel.getByRole("button", { name: "Next", exact: true })).toBeEnabled();
  } else {
    await expect(panel.getByRole("button", { name: "Choose timing" })).toHaveCount(0);
    await expect(panel.getByRole("button", { name: "9:30 AM", exact: true })).toBeVisible();
    await expect(panel.getByRole("menu")).toHaveCount(0);
  }
});

test("limits bookable dates to a rolling 40-day window", async ({ page }) => {
  await page.goto("/contact");

  const panel = page.getByRole("tabpanel");
  const previousMonth = panel.getByRole("button", { name: "Previous month" });
  const nextMonth = panel.getByRole("button", { name: "Next month" });

  const expectedBookableDays = await page.evaluate(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    let count = 0;
    for (let offset = 1; offset <= 39; offset += 1) {
      const day = new Date(today);
      day.setDate(today.getDate() + offset);
      if (day.getDay() !== 0 && day.getDay() !== 6) count += 1;
    }
    return count;
  });

  await expect(previousMonth).toBeDisabled();
  await expect(nextMonth).toBeEnabled();

  let countedBookableDays = 0;
  let monthCount = 0;
  while (monthCount < 4) {
    countedBookableDays += await panel.locator("button[data-calendar-day]:not([disabled])").count();
    monthCount += 1;
    if (!(await nextMonth.isEnabled())) break;
    await nextMonth.click();
    await page.waitForTimeout(250);
  }

  expect(countedBookableDays).toBe(expectedBookableDays);
  expect(monthCount).toBeGreaterThanOrEqual(2);
  expect(monthCount).toBeLessThanOrEqual(3);
  await expect(nextMonth).toBeDisabled();
  await expect(previousMonth).toBeEnabled();
});

test("never makes the current date bookable", async ({ page }) => {
  await page.goto("/contact");
  await page.locator("button[data-calendar-day]").first().waitFor();

  const dates = await page.evaluate(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const buttons = [...document.querySelectorAll<HTMLButtonElement>("button[data-calendar-day]")];
    const todayButton = buttons.find(
      (button) => button.getAttribute("data-calendar-day") === today.toISOString(),
    );
    const selected = buttons.find((button) => button.getAttribute("aria-pressed") === "true");
    const selectedDate = selected ? new Date(selected.getAttribute("data-calendar-day") ?? "") : null;
    return {
      todayExists: Boolean(todayButton),
      todayDisabled: todayButton?.disabled ?? false,
      selectedAfterToday: selectedDate ? selectedDate.getTime() > today.getTime() : false,
    };
  });

  expect(dates.todayExists).toBe(true);
  expect(dates.todayDisabled).toBe(true);
  expect(dates.selectedAfterToday).toBe(true);
});

test("submits the direct contact form and shows the animated confirmation", async ({ page }) => {
  await page.route("**/api/contact", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ ok: true }),
    }),
  );

  await page.goto("/contact");
  const tablist = page.getByRole("tablist", { name: "Contact options" });
  await tablist.getByRole("tab", { name: "Direct contact" }).click();

  const panel = page.getByRole("tabpanel");
  await panel.getByLabel("Your name").fill("Anmol Singh");
  await panel.getByLabel("Email address").fill("anmolbhambra24@gmail.com");
  await panel.getByLabel("Message").fill("I would like to discuss a new project with you.");
  await panel.getByRole("button", { name: "Send message" }).click();

  await expect(panel.getByRole("button", { name: "Message sent" })).toBeVisible();
  await expect(panel.getByRole("button", { name: "Message sent" })).toBeDisabled();
  await expect(panel.getByLabel("Your name")).toHaveValue("");
});

test("supports arrow-key tab navigation", async ({ page }) => {
  await page.goto("/contact");

  const tablist = page.getByRole("tablist", { name: "Contact options" });
  await tablist.getByRole("tab", { name: "Book a call" }).focus();
  await page.keyboard.press("ArrowRight");

  await expect(tablist.getByRole("tab", { name: "Direct contact" })).toHaveAttribute("aria-selected", "true");
  await expect(tablist.getByRole("tab", { name: "Direct contact" })).toBeFocused();
});

test("shortens the direct contact form only on mobile", async ({ page }, testInfo) => {
  await page.goto("/contact");
  await page.getByRole("tab", { name: "Direct contact" }).click();
  const form = page.locator("form.contact-tabs-inner");
  await expect(form).toBeVisible();
  const metrics = await form.evaluate((element) => {
    const textarea = element.querySelector("textarea");
    const button = element.querySelector('button[type="submit"]');
    const inputs = [...element.querySelectorAll('input:not([name="website"])')];
    return {
      formHeight: Math.round(element.getBoundingClientRect().height),
      textareaHeight: textarea ? Math.round(textarea.getBoundingClientRect().height) : 0,
      inputHeights: inputs.map((input) => Math.round(input.getBoundingClientRect().height)),
      buttonHeight: button ? Math.round(button.getBoundingClientRect().height) : 0,
    };
  });

  if (testInfo.project.name === "mobile") {
    expect(metrics.formHeight).toBeLessThanOrEqual(410);
    expect(metrics.textareaHeight).toBeLessThanOrEqual(120);
    expect(metrics.inputHeights.every((height) => height >= 44 && height <= 46)).toBe(true);
    expect(metrics.buttonHeight).toBe(44);
  } else {
    expect(metrics.formHeight).toBeGreaterThanOrEqual(426);
    expect(metrics.textareaHeight).toBeGreaterThanOrEqual(176);
    expect(metrics.inputHeights.every((height) => height === 56)).toBe(true);
    expect(metrics.buttonHeight).toBe(48);
  }
});

test("uses smaller direct contact typography only on mobile", async ({ page }, testInfo) => {
  await page.goto("/contact");
  await page.getByRole("tab", { name: "Direct contact" }).click();
  const panel = page.getByRole("tabpanel");
  await expect(panel.getByRole("heading", { name: "Get in touch" })).toBeVisible();

  const typography = await panel.evaluate((element) => {
    const labelIds = ["direct-name", "direct-email", "direct-message"];
    const labels = labelIds.map((id) => {
      const label = element.querySelector(`label[for="${id}"]`);
      return label ? Number.parseFloat(getComputedStyle(label).fontSize) : 0;
    });
    const input = element.querySelector("#direct-name");
    const textarea = element.querySelector("#direct-message");
    const button = element.querySelector('form button[type="submit"]');
    return {
      labels,
      input: input ? Number.parseFloat(getComputedStyle(input).fontSize) : 0,
      textarea: textarea ? Number.parseFloat(getComputedStyle(textarea).fontSize) : 0,
      inputPlaceholder: input ? Number.parseFloat(getComputedStyle(input, "::placeholder").fontSize) : 0,
      textareaPlaceholder: textarea ? Number.parseFloat(getComputedStyle(textarea, "::placeholder").fontSize) : 0,
      button: button ? Number.parseFloat(getComputedStyle(button).fontSize) : 0,
    };
  });

  if (testInfo.project.name === "mobile") {
    expect(typography.labels).toEqual([12, 12, 12]);
    expect(typography.input).toBe(14);
    expect(typography.textarea).toBe(14);
    expect(typography.inputPlaceholder).toBe(14);
    expect(typography.textareaPlaceholder).toBe(14);
    expect(typography.button).toBe(14);
  } else {
    expect(typography.labels).toEqual([13, 13, 13]);
    expect(typography.input).toBe(14);
    expect(typography.textarea).toBe(14);
    expect(typography.inputPlaceholder).toBe(14);
    expect(typography.textareaPlaceholder).toBe(14);
    expect(typography.button).toBe(15);
  }
});

test("hides the booking intro copy only on mobile", async ({ page }, testInfo) => {
  await page.goto("/contact");
  const panel = page.getByRole("tabpanel");
  const heading = panel.getByRole("heading", { name: "Book a call", exact: true });
  const description = panel.getByText("Grab 30 minutes with me. We'll talk through what you're building, where you're stuck, and whether I can help.");

  if (testInfo.project.name === "mobile") {
    await expect(heading).toBeHidden();
    await expect(description).toBeHidden();
  } else {
    await expect(heading).toBeVisible();
    await expect(description).toBeVisible();
  }
});

test("reorders the two contact tabs with a pointer drag", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name === "mobile", "Pointer reorder is verified on desktop.");
  await page.goto("/contact");

  const tablist = page.getByRole("tablist", { name: "Contact options" });
  const book = tablist.getByRole("tab", { name: "Book a call" });
  const direct = tablist.getByRole("tab", { name: "Direct contact" });
  const bookBox = await book.boundingBox();
  const directBox = await direct.boundingBox();
  expect(bookBox).not.toBeNull();
  expect(directBox).not.toBeNull();

  await page.mouse.move(bookBox!.x + bookBox!.width / 2, bookBox!.y + bookBox!.height / 2);
  await page.mouse.down();
  await page.mouse.move(directBox!.x + directBox!.width / 2, directBox!.y + directBox!.height / 2, {
    steps: 12,
  });
  await page.mouse.up();
  await page.waitForTimeout(800);

  const labels = await tablist.getByRole("tab").allTextContents();
  expect(labels).toEqual(["Direct contact", "Book a call"]);
});

test("keeps the contact page responsive and accessible", async ({ page }) => {
  for (const width of [1440, 768, 521, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/contact");

    const hasHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(hasHorizontalOverflow, `horizontal overflow at ${width}px`).toBe(false);

    const tablist = page.getByRole("tablist", { name: "Contact options" });
    await expect(tablist).toBeVisible();
    const box = await tablist.boundingBox();
    expect(box).not.toBeNull();
    expect(box!.x).toBeGreaterThanOrEqual(0);
    expect(box!.x + box!.width).toBeLessThanOrEqual(width + 1);

    const tabMetrics = await tablist.getByRole("tab").evaluateAll((tabs) =>
      tabs.map((tab) => {
        const label = tab.querySelector("span:last-child");
        return label ? { clientWidth: label.clientWidth, scrollWidth: label.scrollWidth } : { clientWidth: 0, scrollWidth: 0 };
      }),
    );
    expect(tabMetrics.every((tab) => tab.scrollWidth <= tab.clientWidth + 1), `clipped tab label at ${width}px`).toBe(true);

    const calendarMetrics = await page.locator("[data-calendar-day]").first().evaluate((day) => {
      const calendar = day.parentElement;
      return calendar ? { clientWidth: calendar.clientWidth, scrollWidth: calendar.scrollWidth } : null;
    });
    expect(calendarMetrics).not.toBeNull();
    expect(calendarMetrics!.scrollWidth, `clipped calendar at ${width}px`).toBeLessThanOrEqual(calendarMetrics!.clientWidth + 3);
  }

  await page.waitForTimeout(900);
  const results = await new AxeBuilder({ page }).analyze();
  const blockingViolations = results.violations.filter(
    (violation) => violation.impact === "serious" || violation.impact === "critical",
  );
  expect(blockingViolations).toEqual([]);
});

test("uses compact text inside mobile contact fields", async ({ page }) => {
  await page.goto("/contact");
  const coarsePointer = await page.evaluate(() => window.matchMedia("(pointer: coarse)").matches);
  test.skip(!coarsePointer, "Touch input is only present in the mobile project.");

  await page.getByRole("tab", { name: "Direct contact" }).click();
  const sizes = await page.locator("#direct-name, #direct-email, #direct-message").evaluateAll((fields) =>
    fields.map((field) => Number.parseFloat(getComputedStyle(field).fontSize)),
  );
  expect(sizes).toEqual([14, 14, 14]);
});
