import test from "node:test";
import assert from "node:assert/strict";
import { course } from "../course/manifest.js";
import { flattenLessons, validateCourse } from "../app/content-schema.js";

test("course contains twelve coherent parts and the workflow-expanded sixty-three lessons", () => {
  assert.deepEqual(validateCourse(course), []);
  assert.equal(course.length, 12);
  const lessons = flattenLessons(course);
  assert.equal(lessons.length, 63, "course contains the workflow-expanded sixty-three lessons");
});

test("every lesson follows the principle-to-measurement learning sequence", () => {
  const required = ["question", "answer", "intuition", "principle", "formula", "pcb", "measure", "failure", "checkpoint"];
  for (const lesson of flattenLessons(course)) {
    const types = lesson.blocks.map((block) => block.type);
    for (const type of required) {
      assert.ok(types.includes(type), `${lesson.id} is missing ${type}`);
    }
  }
});

test("course exposes at least ten interactive lab entries", () => {
  const labs = new Set(flattenLessons(course).map((lesson) => lesson.lab).filter(Boolean));
  assert.ok(labs.size >= 10, `only ${labs.size} labs found`);
});
