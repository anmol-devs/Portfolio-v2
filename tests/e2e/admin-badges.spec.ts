import { expect, test, type Locator, type Page } from "@playwright/test";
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

function visibleBadges(page: Page, tone?: "neutral" | "success" | "warning" | "danger" | "info" | "paper") {
  return visible(page.locator(tone ? `[data-admin-badge][data-tone="${tone}"]` : "[data-admin-badge]"));
}

async function expectHealthyBadges(page: Page) {
  await page.waitForTimeout(120);
  const report = await page.evaluate(() => {
    const badges = [...document.querySelectorAll("[data-admin-badge]")].filter((badge) => {
      const rect = badge.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0;
    });
    return {
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      clipped: badges
        .filter((badge) => {
          const rect = badge.getBoundingClientRect();
          const label = badge.querySelector("span.truncate");
          return (
            rect.left < -1 ||
            rect.right > window.innerWidth + 1 ||
            (label ? label.scrollWidth > label.clientWidth + 1 : false)
          );
        })
        .map((badge) => badge.textContent?.trim() ?? ""),
    };
  });

  expect(report.overflow).toBeLessThanOrEqual(0);
  expect(report.clipped).toEqual([]);
}

test.beforeAll(async () => {
  await connectAdminTestDb();
});

test.beforeEach(async ({ context, page }) => {
  page.setDefaultTimeout(20_000);
  session = await createAdminTestSession();
  await context.addCookies([session.cookie]);
});

test.afterEach(async () => {
  await session?.cleanup();
});

test.afterAll(async () => {
  await disconnectAdminTestDb();
});

test("renders consistent semantic status badges without clipping across admin routes", async ({ page }) => {
  test.slow();
  const db = await connectAdminTestDb();
  const suffix = uniqueTestSuffix("badge");
  const now = new Date();
  const submissionIds = [`sub-a-${suffix}`, `sub-b-${suffix}`, `sub-c-${suffix}`];
  const inserted = await db.collection("contactmessages").insertMany([
    {
      type: "book_call",
      name: `Badge Booking ${suffix}`,
      email: `booking-${suffix}@example.com`,
      subject: `Booking ${suffix}`,
      message: `Booking badge verification ${suffix}`,
      booking: { date: "2026-12-22", time: "9:30 AM", timezone: "Asia/Kolkata" },
      isRead: false,
      notificationStatus: "pending",
      submissionId: submissionIds[0],
      requestId: `req-a-${suffix}`,
      createdAt: now,
      updatedAt: now,
    },
    {
      type: "book_call",
      name: `Badge Replied ${suffix}`,
      email: `replied-${suffix}@example.com`,
      subject: `Replied ${suffix}`,
      message: `Replied badge verification ${suffix}`,
      booking: { date: "2026-12-23", time: "11:00 AM", timezone: "Asia/Kolkata" },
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
      name: `Badge Failed ${suffix}`,
      email: `failed-${suffix}@example.com`,
      subject: `Failed ${suffix}`,
      message: `Failed badge verification ${suffix}`,
      isRead: true,
      notificationStatus: "failed",
      notificationError: "Simulated delivery failure",
      submissionId: submissionIds[2],
      requestId: `req-c-${suffix}`,
      createdAt: new Date(now.getTime() - 2000),
      updatedAt: now,
    },
  ]);
  const pendingInquiryId = inserted.insertedIds[0].toString();
  const repliedInquiryId = inserted.insertedIds[1].toString();
  const testimonialAuthor = `Badge Testimonial ${suffix}`;
  const testimonialInsert = await db.collection("testimonials").insertOne({
    authorName: testimonialAuthor,
    authorRole: "Founder",
    authorCompany: "Badge Co",
    quote: "A clear testimonial used to verify the admin badge styling.",
    quoteRich: [{ text: "A clear testimonial used to verify the admin badge styling.", marks: [] }],
    isVisible: true,
    order: 9999,
    createdAt: now,
    updatedAt: now,
  });
  const referencedMedia = await db.collection("media").findOne({ "references.0": { $exists: true } });
  const defaultTrack = await db.collection("musictracks").findOne({ isDefault: true });

  try {
    await page.goto("/admin/projects");
    await expect(page.getByRole("heading", { level: 1, name: "Projects." })).toBeVisible();
    await expect(visibleBadges(page, "success").filter({ hasText: "Published" }).first()).toBeVisible();
    await expectHealthyBadges(page);

    await page.goto("/admin/experience");
    await expect(page.getByRole("heading", { level: 1, name: "Experience." })).toBeVisible();
    await expect(visibleBadges(page, "success").filter({ hasText: "Visible" }).first()).toBeVisible();
    await expectHealthyBadges(page);

    await page.goto("/admin/testimonials");
    await expect(page.getByRole("heading", { level: 1, name: "Testimonials." })).toBeVisible();
    await expect(visibleBadges(page, "success").filter({ hasText: "Visible" }).first()).toBeVisible();
    await expectHealthyBadges(page);

    await page.goto("/admin/music");
    await expect(page.getByRole("heading", { level: 1, name: "Music." })).toBeVisible();
    await expect(visibleBadges(page, "success").filter({ hasText: "Audio ready" }).first()).toBeVisible();
    if (defaultTrack) {
      await expect(visibleBadges(page, "paper").filter({ hasText: "Default" })).toBeVisible();
    }
    await expectHealthyBadges(page);

    await page.goto("/admin/music/languages");
    await expect(page.getByRole("heading", { level: 1, name: "Languages." })).toBeVisible();
    await expect(visibleBadges(page, "info").first()).toBeVisible();
    await expectHealthyBadges(page);

    await page.goto(`/admin/inquiries?q=${suffix}`);
    await expect(page.getByRole("heading", { level: 1, name: "Inquiries." })).toBeVisible();
    await expect(visibleBadges(page, "info").filter({ hasText: "Book a Call" }).first()).toBeVisible();
    await expect(visibleBadges(page, "neutral").filter({ hasText: "Direct Contact" })).toBeVisible();
    await expect(visibleBadges(page, "warning").filter({ hasText: "Pending" })).toBeVisible();
    await expect(visibleBadges(page, "success").filter({ hasText: "Sent" })).toBeVisible();
    await expect(visibleBadges(page, "danger").filter({ hasText: "Failed" })).toBeVisible();
    await expectHealthyBadges(page);

    await page.goto(`/admin/inquiries/${pendingInquiryId}`);
    await expect(page.getByRole("heading", { level: 1, name: new RegExp(`Book a Call from Badge Booking ${suffix}`) })).toBeVisible();
    await expect(visibleBadges(page, "warning").filter({ hasText: "Unread" })).toBeVisible();
    await expect(visibleBadges(page, "warning").filter({ hasText: "Email: Pending" })).toBeVisible();
    await expectHealthyBadges(page);

    await page.goto(`/admin/inquiries/${repliedInquiryId}`);
    await expect(visibleBadges(page, "success").filter({ hasText: /^Replied / })).toBeVisible();
    await expect(visibleBadges(page, "success").filter({ hasText: "Email: Sent" })).toBeVisible();
    await expectHealthyBadges(page);

    await page.goto("/admin/media");
    await expect(page.getByRole("heading", { level: 1, name: "Media library." })).toBeVisible();
    await expect(visibleBadges(page).first()).toBeVisible();
    if (referencedMedia) {
      await expect(visibleBadges(page, "info").filter({ hasText: "In use" }).first()).toBeVisible();
    }
    await expectHealthyBadges(page);

    await page.goto("/admin/security");
    await expect(page.getByRole("heading", { level: 1, name: "Security." })).toBeVisible();
    await expect(visibleBadges(page, "success").filter({ hasText: "Current" })).toBeVisible();
    await expectHealthyBadges(page);

    await page.goto("/admin/settings?tab=social");
    await expect(page.getByRole("heading", { level: 1, name: "Settings." })).toBeVisible();
    await expect(visibleBadges(page, "neutral").filter({ hasText: /custom$/ }).first()).toBeVisible();
    await expectHealthyBadges(page);
  } finally {
    await db.collection("contactmessages").deleteMany({ submissionId: { $in: submissionIds } });
    await db.collection("testimonials").deleteOne({ _id: testimonialInsert.insertedId });
  }
});
