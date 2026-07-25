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

test("source blocks render safe external links", () => {
  const sourceChapter = {
    ...chapter,
    blocks: [
      {
        type: "sources",
        title: "공식 자료",
        items: [{ label: "Example", url: "https://example.com/reference", note: "설명" }],
      },
    ],
  };

  const html = renderChapter(sourceChapter, { previous: null, next: null, isRead: false });
  assert.match(html, /rel="noreferrer noopener"/);
  assert.match(html, /https:\/\/example\.com\/reference/);
});

test("calculator blocks render labeled numeric inputs and a live result region", () => {
  const calculatorChapter = {
    ...chapter,
    blocks: [
      {
        type: "calculator",
        calculator: "rc-cutoff",
        title: "RC 차단주파수 계산기",
        description: "이상적인 1차 RC를 계산합니다.",
        fields: [
          { name: "resistance", label: "저항", unit: "kΩ", value: 1 },
          { name: "capacitance", label: "커패시턴스", unit: "nF", value: 100 },
        ],
      },
    ],
  };

  const html = renderChapter(calculatorChapter, { previous: null, next: null, isRead: false });
  assert.match(html, /data-calculator="rc-cutoff"/);
  assert.match(html, /name="resistance"/);
  assert.match(html, /aria-live="polite"/);
});
