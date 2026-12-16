import { normalizeRichText, type RichText } from "@/lib/rich-text";

export const DEFAULT_ABOUT_TITLE = "About";

export function getDefaultHomepageCopy(): {
  aboutParagraphs: RichText[];
  projectParagraphs: RichText[];
} {
  return {
    aboutParagraphs: [
      normalizeRichText([
        { text: "I like the part where a problem is still messy.", marks: ["emphasis"] },
        { text: " I ask questions, test the edges, and keep shaping an idea until it becomes something ", marks: [] },
        { text: "real", marks: ["emphasis", "underline"] },
        { text: ". The best work usually starts before the brief is clear, when the shape is still open and there is ", marks: [] },
        { text: "room to think", marks: ["emphasis"] },
        { text: ".", marks: [] },
      ]),
      normalizeRichText([
        { text: "Most of what I build starts with curiosity.", marks: ["emphasis"] },
        { text: " I enjoy learning a new API, pulling apart a system, and following an idea until it becomes something ", marks: [] },
        { text: "people can actually use", marks: ["emphasis"] },
        { text: ". The stack matters, but the ", marks: [] },
        { text: "decisions", marks: ["emphasis", "underline"] },
        { text: " behind it matter more. I would rather understand the ", marks: [] },
        { text: "problem deeply", marks: ["emphasis"] },
        { text: " than reach for the familiar answer.", marks: [] },
      ]),
    ],
    projectParagraphs: [
      normalizeRichText([
        { text: "I build products around a real problem, then carry them through to something ", marks: ["emphasis"] },
        { text: "people can use", marks: ["emphasis", "underline"] },
        { text: ".", marks: ["emphasis"] },
        { text: " The work starts with ", marks: [] },
        { text: "listening closely", marks: ["emphasis"] },
        { text: ", then narrowing the idea until the ", marks: [] },
        { text: "first version feels clear", marks: ["emphasis", "underline"] },
        { text: ".", marks: [] },
      ]),
      normalizeRichText([
        { text: "The system stays understandable, the interface stays clear, and the ", marks: ["emphasis"] },
        { text: "details hold up", marks: ["emphasis", "underline"] },
        { text: " after the first impression.", marks: ["emphasis"] },
        { text: " I care about the ", marks: [] },
        { text: "quiet decisions", marks: ["emphasis"] },
        { text: " that make a product feel ", marks: [] },
        { text: "steady when it grows", marks: ["emphasis", "underline"] },
        { text: ".", marks: [] },
      ]),
    ],
  };
}
