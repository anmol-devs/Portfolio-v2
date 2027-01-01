import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import {
  connectAdminTestDb,
  createAdminTestSession,
  disconnectAdminTestDb,
} from "./helpers/admin-session";

test("redirects unauthenticated admin routes to login", async ({ page }) => {
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/admin\/login$/);
  await expect(page.getByRole("heading", { level: 1, name: "Sign in to the control room." })).toBeVisible();

  await page.goto("/admin/security");
  await expect(page).toHaveURL(/\/admin\/login$/);

  await page.goto("/admin/media");
  await expect(page).toHaveURL(/\/admin\/login$/);

  await page.goto("/admin/messages");
  await expect(page).toHaveURL(/\/admin\/login$/);

  await page.goto("/admin/tech-stack");
  await expect(page).toHaveURL(/\/admin\/login$/);
});

test("accepts a username-style admin ID at the login step", async ({ page }) => {
  await page.goto("/admin/login");
  const adminId = page.getByLabel("Admin ID");
  await expect(adminId).toHaveAttribute("type", "text");
  await adminId.fill("anmol.creates");
  await page.getByRole("button", { name: "Continue securely" }).click();
  await expect(page.locator("form").getByRole("alert")).toContainText("Enter your password.");
});

test("sets security headers on public and admin responses", async ({ page }) => {
  const publicResponse = await page.goto("/?intro=0");
  expect(publicResponse).not.toBeNull();
  const publicHeaders = publicResponse!.headers();
  expect(publicHeaders["content-security-policy"]).toContain("default-src 'self'");
  expect(publicHeaders["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(publicHeaders["content-security-policy"]).not.toContain("nonce-");
  expect(publicHeaders["x-content-type-options"]).toBe("nosniff");
  expect(publicHeaders["x-frame-options"]).toBe("DENY");
  expect(publicHeaders["referrer-policy"]).toBe("strict-origin-when-cross-origin");

  const adminResponse = await page.goto("/admin/login");
  expect(adminResponse).not.toBeNull();
  const adminCsp = adminResponse!.headers()["content-security-policy"];
  expect(adminCsp).toContain("nonce-");
  expect(adminCsp).toContain("'strict-dynamic'");
  expect(adminCsp).toContain("frame-ancestors 'none'");
  expect(adminResponse!.headers()["cache-control"]).toContain("no-store");
  expect(adminResponse!.headers()["x-robots-tag"]).toContain("noindex");
});

test("disables public admin registration", async ({ request }) => {
  const response = await request.post("/api/auth/sign-up/email", {
    data: {
      name: "Unauthorized visitor",
      email: `blocked-${Date.now()}@example.com`,
      password: "not-a-valid-admin-password",
    },
  });

  expect(response.ok()).toBe(false);
});

test("rate limits direct sign-in attempts by account", async ({ request }) => {
  const email = `missing-${Date.now()}-${Math.random()}@example.com`;
  const statuses: number[] = [];

  for (let attempt = 0; attempt < 6; attempt += 1) {
    const response = await request.post("/api/auth/sign-in/email", {
      data: { email, password: "incorrect-password-value" },
    });
    statuses.push(response.status());
  }

  expect(statuses.at(-1)).toBe(429);
});

test("accepts sanitized CSP reports", async ({ request }) => {
  const response = await request.post("/api/security/csp-report", {
    data: {
      "csp-report": {
        "document-uri": "http://127.0.0.1:3000/",
        "blocked-uri": "https://attacker.example/script.js",
        "violated-directive": "script-src-elem",
      },
    },
  });

  expect(response.status()).toBe(204);
});

test("blocks direct API attempts to disable two-factor authentication", async ({ context }) => {
  const session = await createAdminTestSession();
  const db = await connectAdminTestDb();
  try {
    const user = await db.collection("user").findOne({ twoFactorEnabled: true });
    expect(user).not.toBeNull();
    await context.addCookies([session.cookie]);
    const response = await context.request.post("/api/auth/two-factor/disable", {
      headers: { origin: "http://127.0.0.1:3000" },
      data: { password: "Incorrect#Password1" },
    });
    expect(response.status()).toBe(403);
    const unchanged = await db.collection("user").findOne({ _id: user!._id });
    expect(unchanged?.twoFactorEnabled).toBe(true);
  } finally {
    await session.cleanup();
    await disconnectAdminTestDb();
  }
});

test("has no serious accessibility violations on admin login", async ({ page }) => {
  await page.goto("/admin/login");
  const results = await new AxeBuilder({ page }).analyze();
  const blockingViolations = results.violations.filter(
    (violation) => violation.impact === "serious" || violation.impact === "critical",
  );
  expect(blockingViolations).toEqual([]);
});
