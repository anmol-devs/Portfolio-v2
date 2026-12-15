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
  await expect(clock).toHaveText(/^\d{1,2}:\d{2}:\d{2}\s(?:AM|PM)$/);

  const firstTime = await clock.textContent();
  await page.waitForTimeout(1_200);
  const secondTime = await clock.textContent();

  expect(secondTime).not.toBe(firstTime);
  expect(apiRequests).toEqual([]);
});

test("reserves clear breathing room above the contact masthead", async ({ page }) => {
  await page.goto("/contact");

  const paddingTop = await page
    .locator('section[aria-labelledby="contact-heading"]')
    .evaluate((element) => getComputedStyle(element).paddingTop);

  expect(paddingTop).toBe("104px");
});

test("matches the contact tab shell to the page canvas", async ({ page }) => {
  await page.goto("/contact");

  const colors = await page.evaluate(() => {
    const tablist = document.querySelector('[role="tablist"]');
    const shell = tablist?.closest(".relative.isolate");
    const panel = document.querySelector('[role="tabpanel"]');
    return {
      body: getComputedStyle(document.body).backgroundColor,
      shell: shell ? getComputedStyle(shell).backgroundColor : null,
      panel: panel ? getComputedStyle(panel).backgroundColor : null,
    };
  });

  expect(colors.shell).toBe(colors.body);
  expect(colors.panel).not.toBe(colors.body);
});

test("uses pointer cursors for every enabled contact action", async ({ page }) => {
  await page.goto("/contact");

  const tablist = page.getByRole("tablist", { name: "Contact options" });
  const panel = page.getByRole("tabpanel");
  await expect(tablist.getByRole("tab")).toHaveCount(2);
  await expect(panel.getByRole("button", { name: "9:00 AM", exact: true })).toBeVisible();

  const assertPointerCursors = async (scope: typeof tablist | typeof panel) => {
    const cursors = await scope.locator("button, [role='button'], a[href]").evaluateAll((elements) =>
      elements
        .filter((element) => !(element as HTMLButtonElement).disabled && element.getAttribute("aria-disabled") !== "true")
        .map((element) => getComputedStyle(element).cursor),
    );
    expect(cursors.length).toBeGreaterThan(0);
    expect(cursors).toEqual(cursors.map(() => "pointer"));
  };

  await assertPointerCursors(tablist);
  await assertPointerCursors(panel);

  await tablist.getByRole("tab", { name: "Direct contact" }).click();
  await expect(panel.getByRole("heading", { name: "Get in touch" })).toBeVisible();
  await assertPointerCursors(panel);
});

test("uses one crisp outline on every contact field", async ({ page }) => {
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
  await panel.getByRole("button", { name: "9:30 AM", exact: true }).click();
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

test("completes the book-a-call flow from calendar to confirmation", async ({ page }) => {
  await page.goto("/contact");

  const panel = page.getByRole("tabpanel");
  await expect(panel.getByRole("button", { name: "Next month" })).toBeVisible();

  await panel.getByRole("button", { name: "9:30 AM", exact: true }).click();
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
  await panel.getByRole("button", { name: "Book another time" }).click();
  await expect(panel.getByRole("button", { name: "9:00 AM", exact: true })).toBeVisible();
  await expect(panel.getByRole("button", { name: "Next", exact: true })).toBeDisabled();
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

test("prevents mobile browsers from zooming into contact fields", async ({ page }) => {
  await page.goto("/contact");
  const coarsePointer = await page.evaluate(() => window.matchMedia("(pointer: coarse)").matches);
  test.skip(!coarsePointer, "Touch input is only present in the mobile project.");

  await page.getByRole("tab", { name: "Direct contact" }).click();
  const sizes = await page.locator("#direct-name, #direct-email, #direct-message").evaluateAll((fields) =>
    fields.map((field) => Number.parseFloat(getComputedStyle(field).fontSize)),
  );
  expect(sizes.every((size) => size >= 16)).toBe(true);
});
