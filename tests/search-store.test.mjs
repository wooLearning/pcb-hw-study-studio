import test from "node:test";
import assert from "node:assert/strict";
import { buildSearchIndex, searchLessons } from "../app/search.js";
import { createMemoryStorage, createStudyStore } from "../app/store.js";

const lessons = [
  { id: "return-path", title: "귀환 전류", summary: "리턴 패스", tags: ["EMC"], blocks: [{ body: "기준면을 따라 흐른다" }] },
  { id: "scope-chain", title: "오실로스코프", summary: "측정 사슬", tags: ["계측"], blocks: [{ body: "프로브 부하를 고려한다" }] },
];

test("search ranks exact title and Korean body matches", () => {
  const index = buildSearchIndex(lessons);
  assert.equal(searchLessons(index, "오실로스코프")[0].id, "scope-chain");
  assert.equal(searchLessons(index, "기준면")[0].id, "return-path");
  assert.deepEqual(searchLessons(index, "없는용어"), []);
});

test("search indexes visible segment text instead of hidden legacy body text", () => {
  const index = buildSearchIndex([{
    id: "segment-search",
    title: "구조화 검색",
    summary: "본문 검색 계약",
    tags: [],
    blocks: [{
      title: "원리",
      body: "숨겨진레거시본문",
      segments: [
        { kind: "paragraph", text: "보이는세그먼트본문" },
        { kind: "equation", expression: "V = IR", label: "옴의 법칙" },
      ],
    }],
  }]);

  assert.equal(searchLessons(index, "보이는세그먼트본문")[0].id, "segment-search");
  assert.equal(searchLessons(index, "옴의 법칙")[0].id, "segment-search");
  assert.deepEqual(searchLessons(index, "숨겨진레거시본문"), []);
});

test("search indexes objectives, safety guidance, and source titles", () => {
  const index = buildSearchIndex([{
    id: "metadata-search",
    title: "메타데이터 검색",
    summary: "고유어가 없는 요약",
    tags: [],
    learningObjectives: ["과도응답판단어를 설명한다."],
    safety: ["보호접지안전어를 확인한다."],
    sources: [{
      title: "공식원자료검색어",
      url: "https://example.com/reference",
      kind: "standard",
    }],
    blocks: [{ title: "본문", body: "일반 설명" }],
  }]);

  assert.equal(searchLessons(index, "과도응답판단어")[0].id, "metadata-search");
  assert.equal(searchLessons(index, "보호접지안전어")[0].id, "metadata-search");
  assert.equal(searchLessons(index, "공식원자료검색어")[0].id, "metadata-search");
});

test("search indexes the visible source kind independently of its title", () => {
  const index = buildSearchIndex([{
    id: "source-kind-search",
    title: "출처 종류 검색",
    summary: "일반 요약",
    tags: [],
    sources: [{
      title: "일반 자료명",
      url: "https://example.com/reference",
      kind: "manufacturer-kind-only-token",
    }],
    blocks: [{ title: "본문", body: "일반 설명" }],
  }]);

  assert.deepEqual(
    searchLessons(index, "manufacturer-kind-only-token").map(({ id }) => id),
    ["source-kind-search"],
  );
});

test("study store persists completion, bookmarks and theme", () => {
  const storage = createMemoryStorage();
  const store = createStudyStore(storage);
  store.toggleComplete("return-path");
  store.toggleBookmark("scope-chain");
  store.setTheme("light");

  const restored = createStudyStore(storage);
  assert.equal(restored.isComplete("return-path"), true);
  assert.equal(restored.isBookmarked("scope-chain"), true);
  assert.equal(restored.getState().theme, "light");
});

test("study store toggles and persists expanded course parts", () => {
  const storage = createMemoryStorage();
  const store = createStudyStore(storage);

  assert.equal(store.isPartExpanded("foundations"), false);
  assert.equal(store.toggleExpandedPart("foundations"), true);
  assert.equal(store.isPartExpanded("foundations"), true);
  assert.deepEqual(store.getState().expandedParts, ["foundations"]);
  assert.deepEqual(createStudyStore(storage).getState().expandedParts, ["foundations"]);

  assert.equal(store.toggleExpandedPart("foundations"), false);
  assert.deepEqual(createStudyStore(storage).getState().expandedParts, []);
});

test("study store normalizes malformed fields while migrating legacy state", () => {
  const legacyStorage = createMemoryStorage();
  legacyStorage.setItem("pcb-hw-study-studio:v2", JSON.stringify({
    completed: ["return-path"],
    bookmarks: ["scope-chain"],
    theme: "light",
    lastLesson: "scope-chain",
  }));
  assert.deepEqual(createStudyStore(legacyStorage).getState(), {
    completed: ["return-path"],
    bookmarks: ["scope-chain"],
    expandedParts: [],
    theme: "light",
    lastLesson: "scope-chain",
  });

  const malformedStorage = createMemoryStorage();
  malformedStorage.setItem("pcb-hw-study-studio:v2", JSON.stringify({
    completed: "return-path",
    bookmarks: ["scope-chain", "scope-chain", null],
    expandedParts: "foundations",
    theme: "solarized",
    lastLesson: 42,
  }));
  assert.deepEqual(createStudyStore(malformedStorage).getState(), {
    completed: [],
    bookmarks: ["scope-chain"],
    expandedParts: [],
    theme: "dark",
    lastLesson: "study-map",
  });
});
