import test from "node:test";
import assert from "node:assert/strict";
import { normalize, searchChapters } from "../scripts/search.js";

test("normalizes case, compatibility characters and repeated spaces", () => {
  assert.equal(normalize("  Ｒeturn   PATH "), "return path");
});

test("finds Korean title and English alias", () => {
  const rows = [
    {
      id: "return-path",
      title: "리턴 패스",
      summary: "전류가 돌아오는 경로",
      searchText: "return path 귀환 전류",
    },
  ];

  assert.equal(searchChapters(rows, "RETURN path")[0].id, "return-path");
  assert.equal(searchChapters(rows, "귀환 전류")[0].id, "return-path");
});

test("requires every query term to match", () => {
  const rows = [
    { id: "reflection", title: "반사", summary: "임피던스 불연속", searchText: "reflection" },
    { id: "return", title: "리턴 패스", summary: "기준면", searchText: "return path" },
  ];

  assert.deepEqual(searchChapters(rows, "반사 기준면"), []);
});
