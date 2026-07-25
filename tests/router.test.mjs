import test from "node:test";
import assert from "node:assert/strict";
import { renderCourseRail } from "../app/render/shell.js";
import { lessonRouteHref, parseRoute } from "../app/router.js";

function renderLessonHref(lessonId) {
  const html = renderCourseRail([{
    id: "routing",
    number: 1,
    title: "라우팅",
    lessons: [{ id: lessonId, title: "경로 테스트" }],
  }], { expandedParts: ["routing"] });
  return html.match(/href="([^"]+)"/)?.[1];
}

test("encoded course lesson links round-trip through route parsing", () => {
  for (const lessonId of [
    "space id",
    "신호 무결성",
    "reserved/?:#[]@!$&+,;=",
  ]) {
    const href = renderLessonHref(lessonId);
    assert.deepEqual(parseRoute(href), { kind: "lesson", id: lessonId });
  }
});

test("malformed percent escapes produce an explicit invalid route", () => {
  assert.deepEqual(
    parseRoute("#/lesson/bad%E0%A4%A"),
    { kind: "invalid", id: "bad%E0%A4%A" },
  );
});

test("lesson route helper encodes path segments and preserves normal slugs", () => {
  assert.equal(lessonRouteHref("study-map"), "#/lesson/study-map");
  assert.equal(
    lessonRouteHref("한글 path/%"),
    "#/lesson/%ED%95%9C%EA%B8%80%20path%2F%25",
  );
});
