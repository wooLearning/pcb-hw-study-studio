import test from "node:test";
import assert from "node:assert/strict";
import { renderSegments } from "../app/render/segments.js";
import { renderBlock } from "../app/render/blocks.js";
import { block } from "../course/helpers.js";

test("renderSegments mixes narrative, bullets, and equations", () => {
  const html = renderSegments([
    { kind: "paragraph", text: "장은 공간의 상태다." },
    { kind: "bullets", items: ["단위 확인", "방향 확인"] },
    { kind: "equation", expression: "u_E = 1/2 ε|E|²", label: "전기장 에너지 밀도" },
  ]);
  assert.match(html, /<p>장은 공간의 상태다.<\/p>/);
  assert.match(html, /<ul>/);
  assert.match(html, /class="equation"/);
  assert.match(html, /aria-label="전기장 에너지 밀도"/);
});

test("renderSegments renders figures, labs, notes, and checklists", () => {
  const html = renderSegments([
    { kind: "figure", src: "field.svg", alt: "전기장 선", caption: "점전하의 전기장" },
    { kind: "lab", id: "field-lab", title: "전기장 실험" },
    { kind: "note", text: "벡터 방향도 확인한다." },
    { kind: "checklist", items: ["단위", "방향"] },
  ]);

  assert.match(html, /<figure class="inline-figure">/);
  assert.match(html, /<img src="field.svg" alt="전기장 선" loading="lazy">/);
  assert.match(html, /<figcaption>점전하의 전기장<\/figcaption>/);
  assert.match(html, /data-inline-lab="field-lab"/);
  assert.match(html, /aria-label="전기장 실험"/);
  assert.match(html, /<strong>참고<\/strong>/);
  assert.match(html, /<ol class="checklist">/);
});

test("renderSegments emits an empty figcaption when a figure caption is absent", () => {
  const html = renderSegments([
    { kind: "figure", src: "field.svg", alt: "전기장 선" },
  ]);

  assert.match(html, /<figcaption><\/figcaption>/);
});

test("renderSegments escapes every dynamic field", () => {
  const html = renderSegments([
    { kind: "paragraph", text: "<script>alert(1)</script>" },
    { kind: "bullets", items: ['<img src=x onerror="alert(1)">'] },
    { kind: "equation", expression: "<b>E</b>", label: '" onclick="alert(1)' },
    { kind: "figure", src: '" onerror="alert(1)', alt: "<field>", caption: "<caption>" },
    { kind: "lab", id: '" onmouseover="alert(1)', title: "<lab>" },
    { kind: "note", title: "<strong>", tone: '" bad="yes', text: "<em>note</em>" },
    { kind: "checklist", items: ["<check>"] },
  ]);

  assert.doesNotMatch(html, /<script|<img src=x|<b>|<field>|<caption>|<lab>|<em>|<check>/);
  assert.match(html, /&lt;script&gt;/);
  assert.match(html, /&quot; onclick=&quot;alert\(1\)/);
  assert.match(html, /src="&quot; onerror=&quot;alert\(1\)"/);
  assert.match(html, /data-inline-lab="&quot; onmouseover=&quot;alert\(1\)"/);
  assert.match(html, /data-tone="&quot; bad=&quot;yes"/);
  assert.doesNotMatch(html, /undefined/);
});

test("renderSegments rejects malformed and unsupported segments", () => {
  for (const segments of [
    null,
    [],
    [null],
    [[]],
    [{ kind: "unknown" }],
  ]) {
    assert.throws(() => renderSegments(segments), { name: "TypeError" });
  }
});

test("renderBlock prefers segments and keeps legacy body fallback", () => {
  const rich = renderBlock({
    type: "principle",
    title: "원리",
    body: "이 문장은 렌더링하지 않는다.",
    segments: [{ kind: "paragraph", text: "세그먼트 본문" }],
  }, 0);
  const legacy = renderBlock({
    type: "answer",
    title: "답",
    body: "legacy body",
  }, 1);

  assert.match(rich, /<p>세그먼트 본문<\/p>/);
  assert.doesNotMatch(rich, /이 문장은 렌더링하지 않는다/);
  assert.match(legacy, /<p><code>legacy<\/code> <code>body<\/code><\/p>/);
});

test("block helper passes segments through without changing legacy calls", () => {
  const segments = [{ kind: "paragraph", text: "구조화 본문" }];

  assert.deepEqual(block("answer", "답", "기존 본문"), {
    type: "answer",
    title: "답",
    body: "기존 본문",
  });
  assert.deepEqual(block("answer", "답", "대체 본문", { segments, emphasis: true }), {
    type: "answer",
    title: "답",
    body: "대체 본문",
    emphasis: true,
    segments,
  });
});
