import { describe, expect, it } from "vitest";
import { planProjectCaseStudyUpdates, PROJECT_CASE_STUDIES } from "@/config/project-case-studies";

describe("project case studies", () => {
  it("provides three grounded paragraphs for each featured project", () => {
    for (const slug of ["crodonian", "staywise", "intervor"]) {
      const words = PROJECT_CASE_STUDIES[slug].tagline.replace(/[,.]/g, "").split(/\s+/).length;
      expect(words).toBeGreaterThanOrEqual(3);
      expect(words).toBeLessThanOrEqual(4);
      expect(PROJECT_CASE_STUDIES[slug].paragraphs).toHaveLength(3);
      expect(PROJECT_CASE_STUDIES[slug].imageCaptions).toHaveLength(2);
    }
  });

  it("backfills only missing case-study fields and is idempotent", () => {
    const changes = planProjectCaseStudyUpdates([
      { slug: "crodonian", caseStudy: null },
      { slug: "staywise", caseStudy: { tagline: "Existing tagline", paragraphs: [] } },
      { slug: "intervor", caseStudy: PROJECT_CASE_STUDIES.intervor },
      { slug: "unrelated", caseStudy: null },
    ]);

    expect(changes.map((change) => change.slug)).toEqual(["crodonian", "staywise"]);
    expect(changes[1].updates["caseStudy.tagline"]).toBe("Existing tagline");
    expect(planProjectCaseStudyUpdates([
      { slug: "crodonian", caseStudy: PROJECT_CASE_STUDIES.crodonian },
      { slug: "staywise", caseStudy: PROJECT_CASE_STUDIES.staywise },
      { slug: "intervor", caseStudy: PROJECT_CASE_STUDIES.intervor },
    ])).toEqual([]);
  });
});
