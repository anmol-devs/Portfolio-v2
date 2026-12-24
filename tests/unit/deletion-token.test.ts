import { describe, expect, it } from "vitest";
import {
  createDeleteApprovalPayload,
  createDeleteApprovalToken,
  verifyDeleteApprovalToken,
} from "@/server/admin/deletion-token";

const secret = "unit-test-deletion-secret-value";
const expected = {
  type: "project" as const,
  id: "0123456789abcdef01234567",
  version: "2026-12-16T10:00:00.000Z",
  title: "Crodonian",
  actorId: "admin-1",
};

describe("deletion approval tokens", () => {
  it("verifies a fresh token bound to the entity and actor", () => {
    const payload = createDeleteApprovalPayload({ ...expected, now: 1_000, nonce: "nonce" });
    const token = createDeleteApprovalToken(payload, secret);
    expect(verifyDeleteApprovalToken(token, expected, { now: 2_000, secret })).toMatchObject({ ok: true });
  });

  it("rejects tampered, mismatched and expired tokens", () => {
    const payload = createDeleteApprovalPayload({ ...expected, now: 1_000, nonce: "nonce" });
    const token = createDeleteApprovalToken(payload, secret);
    expect(verifyDeleteApprovalToken(`${token}x`, expected, { now: 2_000, secret })).toMatchObject({ ok: false, reason: "invalid" });
    expect(verifyDeleteApprovalToken(token, { ...expected, title: "Other" }, { now: 2_000, secret })).toMatchObject({ ok: false, reason: "mismatch" });
    expect(verifyDeleteApprovalToken(token, expected, { now: 10_000_000, secret })).toMatchObject({ ok: false, reason: "expired" });
  });

  it("binds testimonial approvals to the testimonial entity type", () => {
    const testimonialExpected = {
      ...expected,
      type: "testimonial" as const,
      title: "Aarav Sharma",
    };
    const payload = createDeleteApprovalPayload({ ...testimonialExpected, now: 1_000, nonce: "nonce" });
    const token = createDeleteApprovalToken(payload, secret);
    expect(verifyDeleteApprovalToken(token, testimonialExpected, { now: 2_000, secret })).toMatchObject({ ok: true });
    expect(verifyDeleteApprovalToken(token, expected, { now: 2_000, secret })).toMatchObject({ ok: false, reason: "mismatch" });
  });
});
