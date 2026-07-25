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
