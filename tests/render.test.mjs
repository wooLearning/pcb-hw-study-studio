import test from "node:test";
import assert from "node:assert/strict";
import { getPageSections, renderChapter, renderNavigation } from "../scripts/render.js";

const chapter = {
  id: "voltage",
  title: "전압",
  summary: "에너지 차이",
  partTitle: "회로이론",
  partNumber: 1,
  chapterNumber: 1,
  duration: "10분",
  level: "기초",
  blocks: [
    { type: "key", title: "핵심", text: "두 점 사이의 값" },
    {
      type: "formula",
      title: "정의",
      expression: "v = dW / dq",
      meaning: "전하당 에너지",
      variables: [["v", "전압 [V]"]],
    },
  ],
};

test("chapter renderer includes identity, metadata and block content", () => {
  const html = renderChapter(chapter, { previous: null, next: null, isRead: false });
  assert.match(html, /data-chapter-id="voltage"/);
  assert.match(html, /PART 01 · CHAPTER 01/);
  assert.match(html, /v = dW \/ dq/);
  assert.match(html, /학습 완료로 표시/);
});

test("navigation groups chapters beneath their part", () => {
  const html = renderNavigation([
    { id: "p1", number: "01", title: "회로", description: "기초", chapters: [chapter] },
  ]);
  assert.match(html, /회로/);
  assert.match(html, /href="#voltage"/);
});

test("Korean section titles remain meaningful in generated ids", () => {
  const [section] = getPageSections({
    blocks: [{ type: "key", title: "전류가 돌아오는 길" }],
  });

  assert.equal(section.id, "전류가-돌아오는-길-1");
});
