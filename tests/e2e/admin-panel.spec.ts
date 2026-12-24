import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Locator } from "@playwright/test";
import {
  connectAdminTestDb,
  createAdminTestSession,
  disconnectAdminTestDb,
  uniqueTestSuffix,
} from "./helpers/admin-session";

let session: Awaited<ReturnType<typeof createAdminTestSession>>;

function visible(locator: Locator) {
  return locator.filter({ visible: true });
}

test.beforeAll(async () => {
  await connectAdminTestDb();
});

test.beforeEach(async ({ context, page }) => {
  page.setDefaultTimeout(15_000);
  session = await createAdminTestSession();
  await context.addCookies([session.cookie]);
});

test.afterEach(async () => {
  await session?.cleanup();
});

test.afterAll(async () => {
  await disconnectAdminTestDb();
});

test("navigates the admin shell, dashboard ranges, and analytics views", async ({ page }, testInfo) => {
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/admin$/);
  await expect(page.getByRole("heading", { level: 1, name: "Dashboard." })).toBeVisible();
  const db = await connectAdminTestDb();
  const settings = await db.collection("sitesettings").findOne({ key: "site" });
  const portraitId = settings?.hero?.portraitMediaId;
  if (portraitId) {
    await expect(page.locator("header [data-admin-avatar] img")).toBeVisible();
    await expect(page.locator("header [data-admin-avatar-menu] img")).toBeVisible();
    await expect.poll(async () => page.locator("header [data-admin-avatar] img").evaluate((image) => (image as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  } else {
    await expect(page.locator("header [data-admin-avatar]")).toHaveText("AS");
  }

  const topNav = page.getByRole("navigation", { name: "Admin sections" });
  await expect(topNav).toBeVisible();
  await expect(topNav.getByRole("link", { name: "Dashboard" })).toHaveAttribute("aria-current", "page");
  await expect(topNav.getByRole("link", { name: "Testimonials" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Site readiness" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Page views", exact: true })).toBeVisible();
  if (testInfo.project.name === "desktop") {
    await expect(page.locator("header").getByRole("link", { name: /^(Inbox clear|\d+ unread( inquiries)?)$/ })).toHaveCount(1);
    await expect(page.locator("main").getByText(/^(Inbox clear|\d+ unread( inquiries)?)$/).filter({ visible: true })).toHaveCount(0);
    const kpi = page.locator(".admin-tile-lift").first();
    await kpi.hover();
    await expect.poll(async () => kpi.evaluate((element) => getComputedStyle(element).transform)).toContain("-3");
    await page.mouse.move(700, 120);
  }

  const rangeTabs = page.getByRole("tablist", { name: "Dashboard date range" });
  await expect(rangeTabs.getByRole("tab", { name: "30 days" })).toHaveAttribute("aria-selected", "true");
  await rangeTabs.getByRole("tab", { name: "7 days" }).click();
  await expect(rangeTabs.getByRole("tab", { name: "7 days" })).toHaveAttribute("aria-selected", "true");
  await rangeTabs.getByRole("tab", { name: "7 days" }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(rangeTabs.getByRole("tab", { name: "30 days" })).toHaveAttribute("aria-selected", "true");
  await page.keyboard.press("End");
  await expect(rangeTabs.getByRole("tab", { name: "90 days" })).toHaveAttribute("aria-selected", "true");
  await page.keyboard.press("Home");
  await expect(rangeTabs.getByRole("tab", { name: "7 days" })).toHaveAttribute("aria-selected", "true");

  if (testInfo.project.name === "mobile") {
    const more = page.getByRole("button", { name: "More admin tools" });
    await expect(more).toBeVisible();
    await more.click();
    await expect(more).toHaveAttribute("aria-expanded", "true");
    const menu = page.getByRole("menu", { name: "Admin tools" });
    await expect(menu.getByRole("menuitem", { name: "Settings" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(menu).toBeHidden();
    await expect(more).toHaveAttribute("aria-expanded", "false");
  } else {
    const rail = page.getByRole("complementary", { name: "Admin tools" });
    await expect(rail).toBeVisible();
    await expect(rail.getByRole("link", { name: "Settings" })).toBeVisible();
    await expect(rail.getByRole("link", { name: "Media Library" })).toBeVisible();
  }

  const account = page.getByRole("button", { name: "Admin account menu" });
  await account.focus();
  await page.keyboard.press("Enter");
  await expect(account).toHaveAttribute("aria-expanded", "true");
  const accountMenu = page.getByRole("menu", { name: "Account" });
  await expect(accountMenu).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(accountMenu).toBeHidden();
  await expect(account).toHaveAttribute("aria-expanded", "false");

  await topNav.getByRole("link", { name: "Analytics" }).click();
  await expect(page).toHaveURL(/\/admin\/analytics$/);
  await expect(page.getByRole("heading", { level: 1, name: "Analytics." })).toBeVisible();
  const analyticsTabs = page.getByRole("tablist", { name: "Analytics date range" });
  await expect(analyticsTabs.getByRole("tab", { name: "30 days" })).toHaveAttribute("aria-selected", "true");
  await analyticsTabs.getByRole("tab", { name: "1 year" }).click();
  await expect(analyticsTabs.getByRole("tab", { name: "1 year" })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("heading", { name: "Top pages" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Daily traffic" })).toBeVisible();
});

test("uses smooth dropdown selects with pointer and keyboard support", async ({ page }) => {
  await page.goto("/admin/projects/new");
  await expect(page.getByRole("heading", { level: 1, name: "New project." })).toBeVisible();

  const status = page.getByRole("combobox", { name: "Status", exact: true });
  await expect(status).toHaveText("Draft");
  await status.focus();
  await page.keyboard.press("ArrowDown");
  await expect(status).toHaveAttribute("aria-expanded", "true");
  await expect(page.getByRole("listbox", { name: "Status", exact: true })).toBeVisible();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(status).toHaveText("Published");
  await expect(status).toHaveAttribute("aria-expanded", "false");

  const cover = page.getByRole("combobox", { name: "Hero / cover image" });
  await cover.click();
  await expect(cover).toHaveAttribute("aria-expanded", "true");
  await expect(page.getByRole("listbox", { name: "Hero / cover image" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(cover).toHaveAttribute("aria-expanded", "false");
  await expect(cover).toBeFocused();
});

test("uses Geist typography everywhere and centers circular chart labels", async ({ page }) => {
  await page.goto("/admin");
  await expect(page.getByRole("heading", { level: 1, name: "Dashboard." })).toBeVisible();

  const fontAudit = await page.evaluate(() => {
    const rootFont = getComputedStyle(document.querySelector(".admin-theme")!).fontFamily;
    const monoFonts = [...document.querySelectorAll<HTMLElement>(".admin-theme .font-mono")]
      .slice(0, 12)
      .map((element) => getComputedStyle(element).fontFamily);
    return { rootFont, monoFonts };
  });
  expect(fontAudit.rootFont).toContain("Geist");
  expect(fontAudit.monoFonts.length).toBeGreaterThan(0);
  expect(fontAudit.monoFonts.every((font) => font.includes("Geist") && !font.includes("Geist Mono"))).toBe(true);

  const donut = page.locator('svg[aria-label^="Traffic source mix"]');
  await donut.scrollIntoViewIfNeeded();
  const geometry = await donut.evaluate((svg) => {
    const ring = svg.getBoundingClientRect();
    const centerGroup = svg.parentElement?.querySelector<HTMLElement>(".pointer-events-none.absolute.inset-0");
    if (!centerGroup) return null;
    const text = centerGroup.getBoundingClientRect();
    return {
      offsetX: text.x + text.width / 2 - (ring.x + ring.width / 2),
      offsetY: text.y + text.height / 2 - (ring.y + ring.height / 2),
    };
  });
  expect(geometry).not.toBeNull();
  expect(Math.abs(geometry!.offsetX)).toBeLessThan(1);
  expect(Math.abs(geometry!.offsetY)).toBeLessThan(1);
});

test("clears the monthly chart tooltip when hover ends or focus leaves", async ({ page }) => {
  await page.goto("/admin");
  await expect(page.getByRole("heading", { level: 1, name: "Dashboard." })).toBeVisible();

  const monthlyChart = page.locator('[role="group"][aria-label^="Monthly page views for"]');
  await monthlyChart.scrollIntoViewIfNeeded();
  const tooltip = page.locator("[data-month-tooltip]");
  await expect(tooltip).toHaveCount(0);
  await expect(monthlyChart.locator('[data-month-active="true"]')).toHaveCount(0);
  const activeMonthLabels = page.locator('[data-month-label-active="true"]');
  await expect(activeMonthLabels).toHaveCount(0);

  await monthlyChart.locator("[data-month-bar]").nth(5).hover();
  await expect(tooltip).toBeVisible();
  await expect(tooltip).toContainText("June");
  await expect(monthlyChart.locator("[data-month-bar]").nth(5)).toHaveAttribute("data-month-active", "true");
  await expect(monthlyChart.locator('[data-month-bar][data-month-active="true"]')).toHaveCount(1);
  await expect(activeMonthLabels).toHaveCount(1);
  await page.mouse.move(0, 0);
  await expect(tooltip).toHaveCount(0);
  await expect(monthlyChart.locator('[data-month-active="true"]')).toHaveCount(0);
  await expect(activeMonthLabels).toHaveCount(0);

  await monthlyChart.locator("[data-month-bar]").nth(11).focus();
  await expect(tooltip).toBeVisible();
  await expect(tooltip).toContainText("December");
  await expect(monthlyChart.locator("[data-month-bar]").nth(11)).toHaveAttribute("data-month-active", "true");
  await page.keyboard.press("Tab");
  await expect(tooltip).toHaveCount(0);
  await expect(monthlyChart.locator('[data-month-active="true"]')).toHaveCount(0);
});

test("edits experience dates with the smooth admin date picker", async ({ page }) => {
  await page.goto("/admin/experience/new");
  await expect(page.getByRole("heading", { level: 1, name: "New experience." })).toBeVisible();
  await expect(page.locator('input[type="date"]')).toHaveCount(0);

  const startTrigger = page.getByRole("button", { name: "Start date" });
  const endTrigger = page.getByRole("button", { name: "End date" });
  await startTrigger.click();
  await expect(startTrigger).toHaveAttribute("aria-expanded", "true");
  const dialog = page.getByRole("dialog", { name: "Choose date" });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("grid")).toBeFocused();
  const pickerAxe = await new AxeBuilder({ page }).include("[data-date-picker]").analyze();
  expect(pickerAxe.violations.filter((violation) => violation.impact === "critical" || violation.impact === "serious")).toEqual([]);

  const monthLabel = dialog.locator('[id^="startDate-month-"]');
  const initialMonth = await monthLabel.textContent();
  await dialog.getByRole("button", { name: "Next month" }).click();
  await expect(monthLabel).not.toHaveText(initialMonth ?? "");
  await dialog.getByRole("button", { name: "Today" }).click();
  await expect(startTrigger).toHaveAttribute("aria-expanded", "false");
  const todayIso = await page.evaluate(() => {
    const date = new Date();
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  });
  await expect(page.locator('input[name="startDate"]')).toHaveValue(todayIso);

  await endTrigger.click();
  await expect(endTrigger).toHaveAttribute("aria-expanded", "true");
  const endDialog = page.getByRole("dialog", { name: "Choose date" });
  await expect(endDialog.getByRole("grid")).toBeFocused();
  const tomorrowIso = await page.evaluate(() => {
    const date = new Date();
    date.setDate(date.getDate() + 1);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  });
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Enter");
  await expect(endTrigger).toHaveAttribute("aria-expanded", "false");
  await expect(page.locator('input[name="endDate"]')).toHaveValue(tomorrowIso);

  await endTrigger.click();
  const openDialog = page.getByRole("dialog", { name: "Choose date" });
  await expect(openDialog).toBeVisible();
  const panelBox = await openDialog.boundingBox();
  const viewportWidth = await page.evaluate(() => window.innerWidth);
  expect(panelBox).not.toBeNull();
  expect(panelBox!.x).toBeGreaterThanOrEqual(0);
  expect(panelBox!.x + panelBox!.width).toBeLessThanOrEqual(viewportWidth + 1);
  await openDialog.getByRole("button", { name: "Clear" }).click();
  await expect(page.locator('input[name="endDate"]')).toHaveValue("");

  await page.locator("#isCurrent").check();
  await expect(endTrigger).toBeDisabled();
});

test("edits rich formatting with live marks in the homepage About editor", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name === "mobile", "Rich-text toolbar interactions are covered on desktop.");
  await page.goto("/admin/about");
  await expect(page.getByRole("heading", { level: 1, name: "About section." })).toBeVisible();
  await expect(page.getByRole("complementary", { name: "Admin tools" }).getByRole("link", { name: "About Section" })).toHaveAttribute("href", "/admin/about");
  await expect(page.getByRole("link", { name: "View on homepage" })).toHaveAttribute("href", "/#about");
  await expect(page.getByRole("heading", { name: "Education" })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Working principles" })).toHaveCount(0);

  const editor = page.getByRole("textbox", { name: "Paragraph 1" });
  await expect(editor).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Paragraph 2" })).toBeVisible();
  await expect(editor).toContainText("I like the part where a problem is still messy.", { timeout: 15_000 });
  await expect.poll(async () => editor.locator("[data-rich-marks]").count(), { timeout: 15_000 }).toBeGreaterThan(0);

  const toolbar = page.getByRole("toolbar", { name: "Paragraph 1 formatting" });
  const highlightButton = toolbar.getByRole("button", { name: "Highlight selection" });
  const underlineButton = toolbar.getByRole("button", { name: "Dashed underline selection" });
  const clearButton = toolbar.getByRole("button", { name: "Clear formatting from selection" });
  await expect(highlightButton).toBeDisabled();

  const selectedText = await editor.evaluate((root) => {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let node = walker.nextNode() as Text | null;
    while (node) {
      const parent = node.parentElement;
      if (parent && !parent.closest("[data-rich-marks]")) {
        const match = node.textContent?.match(/\S{6,}/);
        if (match && match.index !== undefined) {
          const start = match.index;
          const end = start + match[0].length;
          (root as HTMLElement).focus();
          const range = document.createRange();
          range.setStart(node, start);
          range.setEnd(node, end);
          const selection = window.getSelection();
          selection?.removeAllRanges();
          selection?.addRange(range);
          document.dispatchEvent(new Event("selectionchange"));
          return match[0];
        }
      }
      node = walker.nextNode() as Text | null;
    }
    return "";
  });
  expect(selectedText.length).toBeGreaterThanOrEqual(6);

  await expect(highlightButton).toBeEnabled();
  await highlightButton.click();
  await expect.poll(async () => editor.evaluate((root, text) => (
    [...root.querySelectorAll("[data-rich-marks]")].some((span) => (
      span.textContent === text && (span.getAttribute("data-rich-marks") ?? "").includes("emphasis")
    ))
  ), selectedText)).toBe(true);

  await expect(underlineButton).toBeEnabled();
  await underlineButton.click();
  await expect.poll(async () => editor.evaluate((root, text) => (
    [...root.querySelectorAll("[data-rich-marks]")].some((span) => (
      span.textContent === text && (span.getAttribute("data-rich-marks") ?? "").includes("underline")
    ))
  ), selectedText)).toBe(true);

  await expect(clearButton).toBeEnabled();
  await clearButton.click();
  await expect.poll(async () => editor.evaluate((root, text) => (
    [...root.querySelectorAll("[data-rich-marks]")].every((span) => span.textContent !== text)
  ), selectedText)).toBe(true);
  await expect(editor).toContainText("I like the part where a problem is still messy.");

  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.locator("form").getByRole("status")).toContainText("Homepage About section saved.", { timeout: 15_000 });

  await page.goto("/admin/settings?tab=copy");
  await expect(page.getByRole("textbox", { name: "Projects paragraph 1" })).toBeVisible();
  await expect(page.getByRole("textbox", { name: "About paragraph 1" })).toHaveCount(0);
});

test("filters typed inquiries and updates read state in the detail view", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name === "mobile", "Inquiry table interactions are covered on desktop.");
  const db = await connectAdminTestDb();
  const suffix = uniqueTestSuffix("inq");
  const now = new Date();
  const submissionIds = [`sub-a-${suffix}`, `sub-b-${suffix}`, `sub-c-${suffix}`];
  const inserted = await db.collection("contactmessages").insertMany([
    {
      type: "book_call",
      name: `Book A ${suffix}`,
      email: `book-a-${suffix}@example.com`,
      subject: `Booking A ${suffix}`,
      message: `Booked call A ${suffix}`,
      booking: { date: "2026-12-18", time: "9:30 AM", timezone: "Asia/Kolkata" },
      isRead: false,
      notificationStatus: "pending",
      submissionId: submissionIds[0],
      requestId: `req-a-${suffix}`,
      createdAt: now,
      updatedAt: now,
    },
    {
      type: "book_call",
      name: `Book B ${suffix}`,
      email: `book-b-${suffix}@example.com`,
      subject: `Booking B ${suffix}`,
      message: `Booked call B ${suffix}`,
      booking: { date: "2026-12-21", time: "11:00 AM", timezone: "Asia/Kolkata" },
      isRead: true,
      repliedAt: now,
      notificationStatus: "sent",
      submissionId: submissionIds[1],
      requestId: `req-b-${suffix}`,
      createdAt: new Date(now.getTime() - 1000),
      updatedAt: now,
    },
    {
      type: "direct_contact",
      name: `Direct A ${suffix}`,
      email: `direct-a-${suffix}@example.com`,
      subject: `Message ${suffix}`,
      message: `Direct message ${suffix}`,
      isRead: true,
      repliedAt: now,
      notificationStatus: "sent",
      submissionId: submissionIds[2],
      requestId: `req-c-${suffix}`,
      createdAt: new Date(now.getTime() - 2000),
      updatedAt: now,
    },
  ]);
  const bookAId = inserted.insertedIds[0];

  try {
    await page.goto(`/admin/inquiries?q=${suffix}`);
    await expect(page.getByRole("heading", { level: 1, name: "Inquiries." })).toBeVisible();
    await expect(visible(page.getByText(`Book A ${suffix}`, { exact: true }))).toHaveCount(1);
    await expect(visible(page.getByText(`Book B ${suffix}`, { exact: true }))).toHaveCount(1);
    await expect(visible(page.getByText(`Direct A ${suffix}`, { exact: true }))).toHaveCount(1);

    const typeTabs = page.getByRole("tablist", { name: "Inquiry type" });
    await typeTabs.getByRole("tab", { name: /Book a Call/ }).click();
    await expect(page).toHaveURL(/type=book_call/);
    await expect(visible(page.getByText(`Book A ${suffix}`, { exact: true }))).toHaveCount(1);
    await expect(visible(page.getByText(`Book B ${suffix}`, { exact: true }))).toHaveCount(1);
    await expect(visible(page.getByText(`Direct A ${suffix}`, { exact: true }))).toHaveCount(0);

    const statusTabs = page.getByRole("tablist", { name: "Inquiry status" });
    await statusTabs.getByRole("tab", { name: /Unread/ }).click();
    await expect(page).toHaveURL(/filter=unread/);
    await expect(visible(page.getByText(`Book A ${suffix}`, { exact: true }))).toHaveCount(1);
    await expect(visible(page.getByText(`Book B ${suffix}`, { exact: true }))).toHaveCount(0);

    await visible(page.getByRole("link", { name: `Book A ${suffix}` })).click();
    await expect(page).toHaveURL(new RegExp(`/admin/inquiries/${bookAId.toString()}$`));
    await expect(page.getByText("Requested call slot", { exact: true })).toBeVisible();
    await expect(visible(page.getByText(/9:30 AM/)).first()).toBeVisible();

    const markRead = page.getByRole("button", { name: "Mark read", exact: true });
    await expect(markRead).toBeVisible();
    await markRead.click();
    await expect(page.getByRole("button", { name: "Mark unread", exact: true })).toBeVisible({ timeout: 10_000 });
    await expect.poll(async () => (await db.collection("contactmessages").findOne({ _id: bookAId }))?.isRead).toBe(true);
  } finally {
    await db.collection("contactmessages").deleteMany({ submissionId: { $in: submissionIds } });
  }
});

test("requires double approval to delete a custom social URL", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name === "mobile", "Double-approval dialog interaction is covered on desktop.");
  const db = await connectAdminTestDb();
  const suffix = uniqueTestSuffix("social");
  const label = `E2E Link ${suffix}`;
  const url = `https://example.com/${suffix}`;
  const now = new Date();
  const inserted = await db.collection("sociallinks").insertOne({
    platform: "Other",
    label,
    url,
    isActive: false,
    order: 9999,
    createdAt: now,
    updatedAt: now,
  });
  const id = inserted.insertedId;

  try {
    await page.goto("/admin/settings?tab=links");
    await expect(page.getByRole("heading", { level: 1, name: "Settings." })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Other URLs" })).toBeVisible();
    const urlInput = page.locator(`input[value="${url}"]`);
    await expect(urlInput).toBeVisible();
    const wrapper = urlInput.locator("xpath=ancestor::form[1]/..");

    await wrapper.getByRole("button", { name: "Delete", exact: true }).click();
    const reviewDialog = page.getByRole("dialog");
    await expect(reviewDialog).toBeVisible();
    await expect(reviewDialog).toBeFocused();
    await expect(reviewDialog.getByRole("heading", { name: "Review this deletion" })).toBeVisible();
    await expect(reviewDialog.getByText(label, { exact: true })).toBeVisible();
    await reviewDialog.getByRole("button", { name: "Cancel", exact: true }).click();
    await expect(reviewDialog).toBeHidden();
    await expect(wrapper.getByRole("button", { name: "Delete", exact: true })).toBeFocused();
    expect(await db.collection("sociallinks").countDocuments({ _id: id })).toBe(1);

    await wrapper.getByRole("button", { name: "Delete", exact: true }).click();
    const confirmDialog = page.getByRole("dialog");
    await expect(confirmDialog.getByRole("heading", { name: "Review this deletion" })).toBeVisible();
    await confirmDialog.getByRole("button", { name: "Continue to final confirmation" }).click();
    await expect(confirmDialog.getByRole("heading", { name: "Confirm permanent deletion" })).toBeVisible({ timeout: 10_000 });
    const confirmButton = confirmDialog.getByRole("button", { name: "Delete permanently" });
    await expect(confirmButton).toBeDisabled();
    const confirmInput = confirmDialog.locator('input[autocomplete="off"]');
    await confirmInput.fill("Wrong title");
    await expect(confirmButton).toBeDisabled();
    await confirmInput.fill(label);
    await expect(confirmButton).toBeEnabled();
    await confirmButton.click();
    await expect(confirmDialog).toBeHidden({ timeout: 10_000 });
    await expect.poll(async () => db.collection("sociallinks").countDocuments({ _id: id })).toBe(0);
    await expect(page.locator(`input[value="${url}"]`)).toHaveCount(0);
  } finally {
    await db.collection("sociallinks").deleteOne({ _id: id });
  }
});

test("paginates and searches the Media Library instead of rendering every asset", async ({ page }) => {
  await page.goto("/admin/media");
  await expect(page.getByRole("heading", { level: 1, name: "Media library." })).toBeVisible();
  const firstPage = page.getByText(/Showing 1–9 of \d+ active assets/);
  await expect(firstPage).toBeVisible();
  const summary = await firstPage.textContent();
  const total = Number(summary?.match(/of (\d+) active assets/)?.[1] ?? 0);
  expect(total).toBeGreaterThan(9);
  await expect(page.locator("main article")).toHaveCount(9);

  await page.getByRole("link", { name: "Next page" }).click();
  await expect(page).toHaveURL(/page=2/);
  await expect(page.getByText(/Showing 10–18 of \d+ active assets/)).toBeVisible();
  await expect(page.locator("main article")).toHaveCount(9);

  await page.getByRole("link", { name: "Previous page" }).click();
  await expect(page).not.toHaveURL(/page=/);
  await page.locator("#media-search").fill("Aphrodite");
  await page.getByRole("button", { name: "Search" }).click();
  await expect(page).toHaveURL(/q=Aphrodite/);
  await expect(page.getByText(/Showing 1–\d+ of \d+ active assets/)).toBeVisible();
  const filteredCount = await page.locator("main article").count();
  expect(filteredCount).toBeGreaterThan(0);
  expect(filteredCount).toBeLessThanOrEqual(9);
});

test("renders touch-friendly Experience cards on mobile", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "mobile", "Mobile card behavior is covered in the mobile project.");
  await page.goto("/admin/experience");
  await expect(page.getByRole("heading", { level: 1, name: "Experience." })).toBeVisible();
  await expect(page.locator("table")).toBeHidden();
  await expect(page.getByRole("link", { name: "Edit", exact: true }).first()).toBeVisible();
});

test("keeps shell controls visible and prevents root overflow at narrow admin breakpoints", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name === "mobile", "The breakpoint sweep runs once from the desktop project.");
  test.slow();
  test.setTimeout(180_000);
  const cases = [
    { width: 1440, routes: ["/admin/music", "/admin/settings?tab=seo"] },
    { width: 1024, routes: ["/admin", "/admin/music", "/admin/settings?tab=seo"] },
    { width: 390, routes: ["/admin/music", "/admin/settings?tab=seo", "/admin/media"] },
    { width: 320, routes: ["/admin/projects/new", "/admin/music", "/admin/media", "/admin/settings?tab=copy"] },
  ];
  for (const { width, routes } of cases) {
    await page.setViewportSize({ width, height: width <= 430 ? 844 : 900 });
    for (const route of routes) {
      await page.goto(route, { waitUntil: "domcontentloaded" });
      await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
      await expect.poll(async () => page.evaluate(() => {
        const bodyRect = document.body.getBoundingClientRect();
        const headerGrid = document.querySelector("header")?.firstElementChild;
        const parts = headerGrid ? [...headerGrid.children].map((element) => element.getBoundingClientRect()) : [];
        const overlaps = (left: DOMRect, right: DOMRect) => left.left < right.right - 1 && left.right > right.left + 1 && left.top < right.bottom - 1 && left.bottom > right.top + 1;
        const headerOverlap = parts.length >= 3 && (overlaps(parts[0], parts[1]) || overlaps(parts[0], parts[2]) || overlaps(parts[1], parts[2]));
        const activeNav = document.querySelector('header nav[aria-label="Admin sections"] a[aria-current="page"]');
        const navScroller = activeNav?.closest("nav")?.parentElement;
        const navVisible = !activeNav
          ? true
          : Boolean(navScroller && activeNav.getBoundingClientRect().left >= navScroller.getBoundingClientRect().left - 1 && activeNav.getBoundingClientRect().right <= navScroller.getBoundingClientRect().right + 1);
        const hiddenTabs = [...document.querySelectorAll('[role="tablist"]')]
          .filter((list) => (list as HTMLElement).offsetParent !== null)
          .filter((list) => {
            const active = list.querySelector('[role="tab"][aria-selected="true"]');
            if (!active) return false;
            const listRect = list.getBoundingClientRect();
            const activeRect = active.getBoundingClientRect();
            return activeRect.left < listRect.left - 1 || activeRect.right > listRect.right + 1;
          }).length;
        const offenders = [...document.querySelectorAll("main *")].filter((element) => {
          const style = getComputedStyle(element);
          if (style.display === "none" || style.visibility === "hidden" || style.position === "fixed" || element.closest(".sr-only")) return false;
          const rect = element.getBoundingClientRect();
          if (rect.width <= 2 || rect.height <= 2) return false;
          let parent = element.parentElement;
          while (parent && parent !== document.body && parent !== document.documentElement) {
            if (["auto", "scroll", "hidden", "clip"].includes(getComputedStyle(parent).overflowX)) return false;
            parent = parent.parentElement;
          }
          return rect.right > bodyRect.right + 1 || rect.left < bodyRect.left - 1;
        }).length;
        return {
          overflowOk: document.documentElement.scrollWidth - document.documentElement.clientWidth <= 1 && document.body.scrollWidth - document.body.clientWidth <= 1 && offenders === 0,
          headerOk: !headerOverlap,
          navVisible,
          tabsVisible: hiddenTabs === 0,
        };
      }), { timeout: 10_000 }).toEqual({
        overflowOk: true,
        headerOk: true,
        navVisible: true,
        tabsVisible: true,
      });
    }
  }
});

test("shows homepage selection state and keeps draft projects unselectable", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name === "mobile", "Projects table selection state is covered on desktop.");
  const db = await connectAdminTestDb();
  const suffix = uniqueTestSuffix("draft");
  const tempTitle = `E2E Draft ${suffix}`;
  const tempSlug = `e2e-draft-${suffix}`;
  const template = await db.collection("projects").findOne({ status: "published" });
  if (!template) throw new Error("A published project must exist for the draft fixture.");
  const { _id: templateId, ...rest } = template;
  if (!templateId) throw new Error("The template project has no identifier.");
  const draftDoc: Record<string, unknown> = {
    ...rest,
    title: tempTitle,
    slug: tempSlug,
    status: "draft",
    isFeatured: false,
    order: 9999,
  };
  delete draftDoc.publishedAt;
  await db.collection("projects").insertOne(draftDoc);

  try {
    await page.goto("/admin/projects");
    await expect(page.getByRole("heading", { level: 1, name: "Projects." })).toBeVisible();
    await expect(page.getByText("Homepage folder", { exact: true })).toBeVisible();
    await expect(page.getByText("3/3", { exact: true })).toBeVisible();
    await expect(visible(page.getByRole("button", { name: "In homepage", exact: true }))).toHaveCount(3);

    const draftRow = visible(page.locator("tr").filter({ hasText: tempTitle }));
    await expect(draftRow).toBeVisible();
    await expect(draftRow.getByText("Publish to select", { exact: true })).toBeVisible();
    await expect(draftRow.getByRole("button", { name: "Show on homepage" })).toHaveCount(0);
  } finally {
    await db.collection("projects").deleteOne({ slug: tempSlug });
  }
});

test("creates a hidden language and a default track with duration-filtered LRC lyrics", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name === "mobile", "Music admin mutation flow is covered on desktop.");
  test.slow();
  const db = await connectAdminTestDb();
  const suffix = uniqueTestSuffix("music");
  const tempKey = `e2e-hidden-${suffix}`;
  const tempLabel = `E2E Hidden ${suffix}`;
  const trackTitle = `E2E Track ${suffix}`;
  const originalDefault = await db.collection("musictracks").findOne({ isDefault: true });

  try {
    await page.goto("/admin/music/languages");
    await expect(page.getByRole("heading", { level: 1, name: "Languages." })).toBeVisible();
    const addSection = page.locator("section").filter({ has: page.getByRole("heading", { name: "Add another language" }) });
    await addSection.getByLabel("Language key").fill(tempKey);
    await addSection.getByLabel("Playlist label").fill(tempLabel);
    await addSection.getByLabel("Visible publicly").uncheck();
    await addSection.getByRole("button", { name: "Add language" }).click();
    await expect(addSection.getByRole("status")).toContainText("Language added.", { timeout: 10_000 });
    await page.reload();
    await expect.poll(async () => page.locator('input[name="label"]').evaluateAll(
      (inputs, value) => inputs.some((input) => (input as HTMLInputElement).value === value),
      tempLabel,
    )).toBe(true);

    await page.goto("/admin/music/new");
    await expect(page.getByRole("heading", { level: 1, name: "New track." })).toBeVisible();
    await page.locator("#title").fill(trackTitle);
    await page.locator("#artist").fill("E2E Artist");
    const languageSelect = page.getByRole("combobox", { name: "Language playlist" });
    await languageSelect.click();
    await expect(languageSelect).toHaveAttribute("aria-expanded", "true");
    await page.getByRole("option", { name: `${tempLabel} (hidden)` }).click();
    await expect(languageSelect).toHaveText(`${tempLabel} (hidden)`);
    await expect(languageSelect).toHaveAttribute("aria-expanded", "false");

    const audioSelect = page.getByRole("combobox", { name: "Audio file" });
    await audioSelect.click();
    await expect(audioSelect).toHaveAttribute("aria-expanded", "true");
    const audioOption = page.getByRole("option", { name: /Aphrodite\.mp3/ });
    await expect(audioOption).toBeVisible();
    await audioOption.click();
    await expect(audioSelect).toContainText("Aphrodite.mp3");
    await expect(page.getByText(/Audio duration: 2:/)).toBeVisible();

    await page.locator("#lyrics-file").setInputFiles({
      name: "e2e-lyrics.lrc",
      mimeType: "text/plain",
      buffer: Buffer.from(`[00:01.00]Opening ${suffix}\n[01:00.00]Second line ${suffix}\n[03:30.00]Beyond duration ${suffix}\n`),
    });
    await expect(page.getByText("2 timed lines ready")).toBeVisible();
    await expect(page.getByText(/1 beyond audio duration will be omitted/)).toBeVisible();

    await page.locator("#isDefault").check();
    await page.getByRole("button", { name: "Create track" }).click();
    await expect(page).toHaveURL(/\/admin\/music\/[a-f0-9]{24}\/edit$/, { timeout: 15_000 });

    const track = await db.collection("musictracks").findOne({ title: trackTitle });
    expect(track).not.toBeNull();
    expect(track?.language).toBe(tempKey);
    expect(track?.isPublished).toBe(true);
    expect(track?.isDefault).toBe(true);
    expect(track?.hasLyrics).toBe(true);
    expect(track?.lyrics).toHaveLength(2);
    expect(Number(track?.durationSeconds)).toBeGreaterThan(140);
    expect(await db.collection("musictracks").countDocuments({ isDefault: true })).toBe(1);
    if (originalDefault) {
      expect(await db.collection("musictracks").countDocuments({ _id: originalDefault._id, isDefault: true })).toBe(0);
    }
  } finally {
    await db.collection("musictracks").deleteMany({ language: tempKey });
    await db.collection("musiclanguages").deleteOne({ key: tempKey });
    await db.collection("musictracks").updateMany({ isDefault: true }, { $set: { isDefault: false } });
    if (originalDefault) {
      await db.collection("musictracks").updateOne({ _id: originalDefault._id }, { $set: { isDefault: true } });
    }
  }
});

test("creates, reorders, hides, protects the avatar reference, and double-approval deletes a testimonial", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name === "mobile", "Testimonial CRUD mutation flow runs once on desktop.");
  test.slow();
  const db = await connectAdminTestDb();
  const suffix = uniqueTestSuffix("testimonial");
  const authorName = `E2E Author ${suffix}`;
  const secondAuthor = `E2E Second ${suffix}`;
  const mediaFileName = `e2e-avatar-${suffix}.png`;
  const now = new Date();
  const templateAsset = await db.collection("mediaassets").findOne({ status: "active", kind: "image" });
  const mediaInsert = await db.collection("mediaassets").insertOne({
    kind: "image",
    provider: "vercel-blob",
    storageKey: `portfolio_e2e/testimonials/${mediaFileName}`,
    url: templateAsset?.url ?? "https://example.com/e2e-avatar.png",
    fileName: mediaFileName,
    mimeType: templateAsset?.mimeType ?? "image/png",
    sizeBytes: templateAsset?.sizeBytes ?? 1024,
    width: templateAsset?.width ?? 400,
    height: templateAsset?.height ?? 400,
    altText: "E2E testimonial avatar",
    status: "active",
    createdAt: now,
    updatedAt: now,
  });

  try {
    await page.goto("/admin/testimonials/new");
    await expect(page.getByRole("heading", { level: 1, name: "New testimonial." })).toBeVisible();
    await page.locator("#authorName").fill(authorName);
    await page.locator("#authorRole").fill("Product Lead");
    await page.locator("#authorCompany").fill("Acme Studio");

    const editor = page.getByRole("textbox", { name: "Testimonial quote" });
    await editor.fill(`Working with Anmol brought rare clarity and steady delivery ${suffix}.`);
    const selectedText = await editor.evaluate((root) => {
      const target = "clarity";
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      let node = walker.nextNode() as Text | null;
      while (node) {
        const parent = node.parentElement;
        if (parent && !parent.closest("[data-rich-marks]")) {
          const start = node.textContent?.indexOf(target) ?? -1;
          if (start >= 0) {
            (root as HTMLElement).focus();
            const range = document.createRange();
            range.setStart(node, start);
            range.setEnd(node, start + target.length);
            const selection = window.getSelection();
            selection?.removeAllRanges();
            selection?.addRange(range);
            document.dispatchEvent(new Event("selectionchange"));
            return target;
          }
        }
        node = walker.nextNode() as Text | null;
      }
      return "";
    });
    expect(selectedText).toBe("clarity");

    const toolbar = page.getByRole("toolbar", { name: "Testimonial quote formatting" });
    await expect(toolbar.getByRole("button", { name: "Highlight selection" })).toBeEnabled();
    await toolbar.getByRole("button", { name: "Highlight selection" }).click();
    await expect.poll(async () => editor.evaluate((root) => (
      [...root.querySelectorAll("[data-rich-marks]")].some((span) => span.textContent === "clarity" && (span.getAttribute("data-rich-marks") ?? "").includes("emphasis"))
    ))).toBe(true);
    await expect(toolbar.getByRole("button", { name: "Dashed underline selection" })).toBeEnabled();
    await toolbar.getByRole("button", { name: "Dashed underline selection" }).click();
    await expect.poll(async () => editor.evaluate((root) => (
      [...root.querySelectorAll("[data-rich-marks]")].some((span) => span.textContent === "clarity" && (span.getAttribute("data-rich-marks") ?? "").includes("underline"))
    ))).toBe(true);

    const avatarSelect = page.getByRole("combobox", { name: "Author avatar image" });
    await avatarSelect.click();
    const avatarList = page.getByRole("listbox", { name: "Author avatar image" });
    const avatarOption = avatarList.getByRole("option", { name: new RegExp(mediaFileName) });
    await expect(avatarOption).toBeVisible();
    await avatarOption.click();
    await expect(avatarSelect).toContainText(mediaFileName);

    await page.getByRole("button", { name: "Create testimonial" }).click();
    await expect(page).toHaveURL(/\/admin\/testimonials\/[a-f0-9]{24}\/edit$/, { timeout: 15_000 });
    const createdId = page.url().match(/\/admin\/testimonials\/([a-f0-9]{24})\/edit$/)?.[1];
    expect(createdId).toBeTruthy();

    const created = await db.collection("testimonials").findOne({ authorName });
    expect(created).not.toBeNull();
    expect(created?.authorRole).toBe("Product Lead");
    expect(created?.authorCompany).toBe("Acme Studio");
    expect(created?.avatarMediaId?.toString()).toBe(mediaInsert.insertedId.toString());
    expect(created?.isVisible).toBe(true);
    expect(created?.quoteRich).toEqual(expect.arrayContaining([
      expect.objectContaining({ text: "clarity", marks: expect.arrayContaining(["emphasis", "underline"]) }),
    ]));

    const secondInsert = await db.collection("testimonials").insertOne({
      authorName: secondAuthor,
      quote: "Second testimonial quote for ordering verification.",
      quoteRich: [{ text: "Second testimonial quote for ordering verification.", marks: [] }],
      isVisible: false,
      order: Number(created?.order ?? 0) + 1,
      createdAt: new Date(now.getTime() + 1000),
      updatedAt: new Date(now.getTime() + 1000),
    });
    expect(secondInsert.insertedId).toBeTruthy();

    await page.goto("/admin/testimonials");
    await expect(page.getByRole("heading", { level: 1, name: "Testimonials." })).toBeVisible();
    await expect(page.getByRole("link", { name: authorName })).toBeVisible();
    await expect(page.getByRole("link", { name: secondAuthor })).toBeVisible();
    const moveSecondUp = page.getByRole("button", { name: `Move ${secondAuthor} up` });
    await expect(moveSecondUp).toBeEnabled();
    await moveSecondUp.click();
    await expect.poll(async () => {
      const [first, second] = await Promise.all([
        db.collection("testimonials").findOne({ authorName }),
        db.collection("testimonials").findOne({ authorName: secondAuthor }),
      ]);
      return Boolean(first && second && Number(second.order) < Number(first.order));
    }).toBe(true);

    await page.goto("/");
    const publicCard = page.locator("#testimonials article").filter({ hasText: authorName });
    await publicCard.scrollIntoViewIfNeeded();
    await expect(publicCard).toBeVisible();
    await expect(publicCard.getByRole("img", { name: "E2E testimonial avatar" })).toBeVisible();
    await expect(publicCard.locator(".prose-emphasis")).toContainText("clarity");
    await expect(publicCard.locator("span.underline")).toContainText("clarity");

    await page.goto(`/admin/media?q=${encodeURIComponent(mediaFileName)}`);
    await expect(page.getByText(`Testimonial avatar: ${authorName}`)).toBeVisible();
    await expect(page.getByText("Remove references before trashing")).toBeVisible();
    await expect(page.getByRole("button", { name: "Move to trash" })).toHaveCount(0);

    await page.goto(`/admin/testimonials/${createdId}/edit`);
    await expect(page.getByRole("heading", { level: 1, name: authorName })).toBeVisible();
    await page.locator("#isVisible").uncheck();
    await page.getByRole("button", { name: "Save testimonial" }).click();
    await expect(page.locator("form").getByRole("status")).toContainText("Testimonial saved.", { timeout: 15_000 });
    await expect.poll(async () => (await db.collection("testimonials").findOne({ authorName }))?.isVisible).toBe(false);

    await page.goto("/");
    await expect(page.locator("#testimonials article").filter({ hasText: authorName })).toHaveCount(0);

    await page.goto(`/admin/testimonials/${createdId}/edit`);
    await page.getByRole("button", { name: "Delete this testimonial" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.getByRole("heading", { name: "Review this deletion" })).toBeVisible();
    await dialog.getByRole("button", { name: "Continue to final confirmation" }).click({ timeout: 15_000 });
    await expect(dialog.getByRole("heading", { name: "Confirm permanent deletion" })).toBeVisible({ timeout: 15_000 });
    await dialog.locator("input").fill(authorName);
    await dialog.getByRole("button", { name: "Delete permanently" }).click();
    await expect(page).toHaveURL(/\/admin\/testimonials$/, { timeout: 15_000 });
    await expect.poll(async () => db.collection("testimonials").countDocuments({ authorName })).toBe(0);
  } finally {
    await db.collection("testimonials").deleteMany({ authorName: { $in: [authorName, secondAuthor] } });
    await db.collection("mediaassets").deleteOne({ _id: mediaInsert.insertedId });
  }
});

test("keeps admin routes responsive, keyboard-usable, and free of critical axe violations", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name === "mobile", "The breakpoint sweep runs once from the desktop project.");
  test.slow();
  test.setTimeout(180_000);
  const routes = [
    "/admin",
    "/admin/analytics",
    "/admin/inquiries",
    "/admin/projects",
    "/admin/experience",
    "/admin/testimonials",
    "/admin/music",
    "/admin/settings",
  ];
  const widths = [1440, 1024, 768, 390, 320];
  const pageErrors: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));

  for (const width of widths) {
    await page.setViewportSize({ width, height: width <= 430 ? 844 : 900 });
    for (const route of routes) {
      await page.goto(route, { waitUntil: "domcontentloaded" });
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expect(page.getByRole("navigation", { name: "Admin sections" })).toBeVisible();
      const overflow = await page.evaluate(() => ({
        document: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        body: document.body.scrollWidth - document.body.clientWidth,
      }));
      expect(overflow.document, `document overflow at ${width}px on ${route}`).toBeLessThanOrEqual(1);
      expect(overflow.body, `body overflow at ${width}px on ${route}`).toBeLessThanOrEqual(1);
    }
  }
  expect(pageErrors).toEqual([]);

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/admin");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Skip to admin content" })).toBeFocused();

  for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(viewport);
    for (const route of [
      "/admin",
      "/admin/inquiries",
      "/admin/projects",
      "/admin/experience",
      "/admin/testimonials",
      "/admin/music",
      "/admin/media",
      "/admin/settings?tab=copy",
      "/admin/settings?tab=seo",
    ]) {
      await page.goto(route);
      await page.waitForTimeout(1_000);
      const results = await new AxeBuilder({ page }).analyze();
      const blocking = results.violations.filter((violation) => violation.impact === "serious" || violation.impact === "critical");
      expect(
        blocking,
        `axe violations on ${route} at ${viewport.width}px: ${blocking.map((violation) => violation.id).join(", ")}`,
      ).toEqual([]);
    }
  }
});
