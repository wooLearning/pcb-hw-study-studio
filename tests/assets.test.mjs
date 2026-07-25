import test from "node:test";
import assert from "node:assert/strict";
import { access } from "node:fs/promises";
import { course } from "../course/manifest.js";
import { flattenLessons } from "../app/content-schema.js";
import { labIds } from "../app/labs/registry.js";

test("all referenced diagrams exist and all lessons reference implemented labs", async () => {
  const lessons = flattenLessons(course);
  for (const lesson of lessons) {
    if (lesson.diagram) {
      await access(new URL(`../${lesson.diagram}`, import.meta.url));
    }
    if (lesson.lab) {
      assert.ok(labIds.includes(lesson.lab), `${lesson.id} references missing lab ${lesson.lab}`);
    }
  }
});
