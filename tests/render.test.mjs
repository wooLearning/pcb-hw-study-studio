import test from "node:test";
import assert from "node:assert/strict";
import { renderCourseRail } from "../app/render/shell.js";
import { renderLesson } from "../app/render/lesson.js";

const course = [{
  id: "part",
  number: 1,
  title: "기초",
  subtitle: "원리부터",
  accent: "cyan",
  lessons: [{
    id: "lesson",
    title: "전압과 전류",
    summary: "두 물리량을 구분한다.",
    duration: 12,
    tags: ["회로"],
    lab: "db-scale",
    blocks: [
      { type: "question", title: "질문", body: "전압은 무엇인가?" },
      { type: "formula", title: "수식", body: "p(t)=v(t)i(t)" },
    ],
  }],
}];

test("course rail exposes part, lesson and progress semantics", () => {
  const html = renderCourseRail(course, { completed: ["lesson"], currentLessonId: "lesson" });
  assert.match(html, /PART 01/);
  assert.match(html, /aria-current="page"/);
  assert.match(html, /is-complete/);
});

test("course rail exposes scan-friendly chapter semantics", () => {
  const html = renderCourseRail(course, {
    completed: ["lesson"],
    currentLessonId: "lesson",
    expandedParts: ["part"],
  });
  assert.match(html, /class="course-part"/);
  assert.match(html, /aria-controls="part-part-lessons"/);
  assert.match(html, /id="part-part-lessons"/);
  assert.match(html, /aria-current="page"/);
  assert.match(html, /1\/1/);
});

test("course rail keeps collapsed parts hidden and the current part visible", () => {
  const collapsed = renderCourseRail(course);
  assert.match(collapsed, /class="course-part__lessons" hidden/);

  const current = renderCourseRail(course, { currentLessonId: "lesson" });
  assert.doesNotMatch(current, /class="course-part__lessons" hidden/);
  assert.match(current, /aria-expanded="true"/);
});

test("course rail creates escaped unique DOM ids and lesson URLs", () => {
  const unsafeCourse = [
    {
      ...course[0],
      id: "alpha beta",
      lessons: [{ ...course[0].lessons[0], id: 'lesson/" onclick="boom' }],
    },
    {
      ...course[0],
      id: "alpha@beta",
      lessons: [{ ...course[0].lessons[0], id: "second" }],
    },
  ];

  const html = renderCourseRail(unsafeCourse, { expandedParts: ["alpha beta", "alpha@beta"] });
  assert.match(html, /data-part-id="alpha beta"/);
  assert.match(html, /aria-controls="part-alpha-beta-lessons"/);
  assert.match(html, /aria-controls="part-alpha-beta-lessons-2"/);
  assert.match(html, /href="#\/lesson\/lesson%2F%22%20onclick%3D%22boom"/);
  assert.doesNotMatch(html, /onclick="boom"/);
});

test("lesson renderer creates block sections, lab action and navigation", () => {
  const html = renderLesson(course[0].lessons[0], {
    part: course[0],
    previous: null,
    next: { id: "next", title: "다음" },
    completed: false,
  });
  assert.match(html, /data-block="question"/);
  assert.match(html, /data-lab="db-scale"/);
  assert.match(html, /href="#\/lesson\/next"/);
});
