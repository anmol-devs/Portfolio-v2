import { describe, expect, it } from "vitest";
import { planMissingTechStack, planProjectShowcaseUpdates } from "@/config/portfolio-showcase";
import { resolveTechnologyIcon } from "@/config/technology-icons";

describe("technology icons", () => {
  it("resolves common project labels and aliases", () => {
    expect(resolveTechnologyIcon("React.js")).toBe("react");
    expect(resolveTechnologyIcon("Node")).toBe("nodejs");
    expect(resolveTechnologyIcon("Mongo")).toBe("mongodb");
    expect(resolveTechnologyIcon("Tailwind CSS")).toBe("tailwind");
    expect(resolveTechnologyIcon("Unknown tool")).toBeUndefined();
  });
});

describe("showcase backfill planning", () => {
  it("fills project defaults without replacing existing content", () => {
    expect(
      planProjectShowcaseUpdates([
        { slug: "crodonian", technologies: [] },
        { slug: "staywise", category: "Custom category", launchStatus: "building", technologies: ["React"] },
      ]),
    ).toEqual([
      {
        slug: "crodonian",
        updates: {
          category: "Company website",
          launchStatus: "live",
          technologies: ["React", "Node.js", "MongoDB"],
        },
      },
    ]);
  });

  it("returns no duplicate Tech Stack records on a second run", () => {
    expect(planMissingTechStack(["React", "Next.js", "Tailwind CSS", "TypeScript", "JavaScript", "Node.js", "MongoDB", "Redis"])).toEqual([]);
  });
});
