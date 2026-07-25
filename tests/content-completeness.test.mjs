import test from "node:test";
import assert from "node:assert/strict";
import { access } from "node:fs/promises";
import { foundationParts } from "../content/foundations.js";
import { electromagneticsPcbParts } from "../content/electromagnetics-pcb.js";
import { integrityEmcParts } from "../content/integrity-emc.js";
import { measurementDebugParts } from "../content/measurement-debug.js";
import { referenceParts } from "../content/references.js";
import { flattenChapters, validateParts } from "../scripts/content-model.js";

const parts = [
  ...foundationParts,
  ...electromagneticsPcbParts,
  ...integrityEmcParts,
  ...measurementDebugParts,
  ...referenceParts,
];
const chapters = flattenChapters(validateParts(parts));

test("guide covers the complete learning path", () => {
  assert.deepEqual(
    parts.map((part) => part.id),
    ["part-0", "part-1", "part-2", "part-3", "part-4", "part-5", "part-6", "part-7", "part-8", "part-9"],
  );
  assert.ok(chapters.length >= 30, `expected at least 30 chapters, received ${chapters.length}`);
});

test("every teaching chapter has enough explanatory structure", () => {
  const teachingChapters = chapters.filter((chapter) => !["formula-sheet", "glossary", "references"].includes(chapter.id));
  for (const chapter of teachingChapters) {
    assert.ok(chapter.blocks.length >= 4, `${chapter.id} needs at least four blocks`);
    assert.ok(
      chapter.blocks.some((block) => ["key", "hero", "prose"].includes(block.type)),
      `${chapter.id} needs an explanatory opening`,
    );
  }
});

test("measurement safety and source references are explicit", () => {
  const measurement = chapters.find((chapter) => chapter.id === "probe-grounding");
  assert.ok(measurement.blocks.some((block) => block.tone === "danger"), "probe safety warning is required");

  const references = chapters.find((chapter) => chapter.id === "references");
  assert.ok(references.blocks.some((block) => block.type === "sources"), "reference links are required");
});

test("every referenced diagram exists in the project", async () => {
  const figures = chapters.flatMap((chapter) => chapter.blocks.filter((block) => block.type === "figure"));
  await Promise.all(
    figures.map((figure) => access(new URL(`../${figure.src}`, import.meta.url))),
  );
});
