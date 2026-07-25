import test from "node:test";
import assert from "node:assert/strict";
import { validateParts, flattenChapters } from "../scripts/content-model.js";

const valid = [
  {
    id: "part-0",
    title: "학습 지도",
    chapters: [
      {
        id: "learning-map",
        title: "개념 지도",
        summary: "전체 흐름",
        searchText: "study map",
        blocks: [],
      },
    ],
  },
];

test("valid content flattens in reading order", () => {
  assert.deepEqual(
    flattenChapters(valid).map((item) => item.id),
    ["learning-map"],
  );
});

test("duplicate chapter ids are rejected", () => {
  assert.throws(
    () =>
      validateParts([
        ...valid,
        {
          id: "part-1",
          title: "중복",
          chapters: [valid[0].chapters[0]],
        },
      ]),
    /duplicate chapter id: learning-map/,
  );
});

test("chapter requires a summary and block list", () => {
  assert.throws(
    () =>
      validateParts([
        {
          id: "part-bad",
          title: "잘못된 데이터",
          chapters: [{ id: "broken", title: "누락" }],
        },
      ]),
    /invalid chapter in part-bad/,
  );
});
