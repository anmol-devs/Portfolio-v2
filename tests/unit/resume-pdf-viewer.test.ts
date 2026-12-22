import { describe, expect, it } from "vitest";
import {
  clampResumeZoom,
  RESUME_PDF_DEFAULT_ZOOM,
  RESUME_PDF_MAX_ZOOM,
  RESUME_PDF_MIN_ZOOM,
} from "@/features/resume/components/resume-pdf-viewer";

describe("resume PDF viewer zoom", () => {
  it("starts at fit-width size", () => {
    expect(RESUME_PDF_DEFAULT_ZOOM).toBe(100);
  });

  it("clamps fit zoom to the supported range", () => {
    expect(clampResumeZoom(10)).toBe(RESUME_PDF_MIN_ZOOM);
    expect(clampResumeZoom(500)).toBe(RESUME_PDF_MAX_ZOOM);
    expect(clampResumeZoom(110)).toBe(110);
  });
});
