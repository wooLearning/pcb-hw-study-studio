import test from "node:test";
import assert from "node:assert/strict";
import { flattenLessons, validateCourse } from "../app/content-schema.js";

const sampleCourse = [{
  id: "foundations",
  number: 1,
  title: "기초",
  subtitle: "보이는 것부터 모델링하기",
  lessons: [{
    id: "sample-lesson",
    title: "샘플 Lesson",
    summary: "핵심 개념을 한 문장으로 연결한다.",
    duration: 12,
    tags: ["기초"],
    blocks: [
      { type: "question", title: "질문", body: "무엇을 설명할 것인가?" },
      { type: "answer", title: "한 문장 답", body: "물리량 사이의 관계를 설명한다." },
    ],
  }],
}];

test("validateCourse accepts a well-formed course and flattenLessons adds part context", () => {
  assert.deepEqual(validateCourse(sampleCourse), []);
  const lessons = flattenLessons(sampleCourse);
  assert.equal(lessons.length, 1);
  assert.equal(lessons[0].partId, "foundations");
  assert.equal(lessons[0].partNumber, 1);
});

test("validateCourse reports duplicate lesson IDs and malformed blocks", () => {
  const broken = structuredClone(sampleCourse);
  broken[0].lessons.push({
    ...broken[0].lessons[0],
    blocks: [{ type: "", body: "" }],
  });
  const errors = validateCourse(broken);
  assert.ok(errors.some((error) => error.includes("duplicate lesson id")));
  assert.ok(errors.some((error) => error.includes("block type")));
  assert.ok(errors.some((error) => error.includes("block body")));
});

test("validateCourse rejects empty course data", () => {
  assert.ok(validateCourse([]).length > 0);
  assert.ok(validateCourse(null).length > 0);
});
