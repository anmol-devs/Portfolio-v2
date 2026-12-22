import { describe, expect, it } from "vitest";
import {
  ADMIN_SESSION_DURATION_DAYS,
  ADMIN_SESSION_EXPIRES_IN_SECONDS,
  ADMIN_SESSION_REMEMBER_ME,
  ADMIN_SESSION_UPDATE_AGE_SECONDS,
} from "@/server/auth/session-policy";

describe("admin session policy", () => {
  it("keeps admin sign-in persistent for five days", () => {
    expect(ADMIN_SESSION_DURATION_DAYS).toBe(5);
    expect(ADMIN_SESSION_EXPIRES_IN_SECONDS).toBe(5 * 24 * 60 * 60);
    expect(ADMIN_SESSION_UPDATE_AGE_SECONDS).toBe(24 * 60 * 60);
    expect(ADMIN_SESSION_REMEMBER_ME).toBe(true);
  });
});
