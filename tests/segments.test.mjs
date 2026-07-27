import test from "node:test";
import assert from "node:assert/strict";
import { renderSegments, segmentsToText } from "../app/render/segments.js";
import { renderBlock } from "../app/render/blocks.js";
import { block, conceptLesson, lesson } from "../course/helpers.js";
import * as courseHelpers from "../course/helpers.js";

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

test("renderSegments throws stable TypeErrors for malformed fields in every segment kind", () => {
  const invalidSegments = [
    [{ kind: "paragraph" }, "paragraph text must be a non-empty string"],
    [{ kind: "paragraph", text: 42 }, "paragraph text must be a non-empty string"],
    [{ kind: "bullets" }, "bullets items must be a non-empty array of strings"],
    [{ kind: "bullets", items: ["valid", 42] }, "bullets items must be a non-empty array of strings"],
    [{ kind: "checklist" }, "checklist items must be a non-empty array of strings"],
    [{ kind: "checklist", items: "item" }, "checklist items must be a non-empty array of strings"],
    [{ kind: "equation", label: "옴의 법칙" }, "equation expression must be a non-empty string"],
    [{ kind: "equation", expression: 42, label: "옴의 법칙" }, "equation expression must be a non-empty string"],
    [{ kind: "equation", expression: "V = IR" }, "equation label must be a non-empty string"],
    [{ kind: "equation", expression: "V = IR", label: 42 }, "equation label must be a non-empty string"],
    [{ kind: "figure", alt: "전기장 선" }, "figure src must be a non-empty string"],
    [{ kind: "figure", src: 42, alt: "전기장 선" }, "figure src must be a non-empty string"],
    [{ kind: "figure", src: "field.svg" }, "figure alt must be a non-empty string"],
    [{ kind: "figure", src: "field.svg", alt: 42 }, "figure alt must be a non-empty string"],
    [{ kind: "lab", title: "전기장 실험" }, "lab id must be a non-empty string"],
    [{ kind: "lab", id: 42, title: "전기장 실험" }, "lab id must be a non-empty string"],
    [{ kind: "lab", id: "field-lab" }, "lab title must be a non-empty string"],
    [{ kind: "lab", id: "field-lab", title: 42 }, "lab title must be a non-empty string"],
    [{ kind: "note" }, "note text must be a non-empty string"],
    [{ kind: "note", text: 42 }, "note text must be a non-empty string"],
  ];

  for (const [segment, message] of invalidSegments) {
    assert.throws(() => renderSegments([segment]), {
      name: "TypeError",
      message,
    });
  }
});

test("segmentsToText projects all visible segment content in reading order", () => {
  const text = segmentsToText([
    { kind: "paragraph", text: "공간의 상태" },
    { kind: "bullets", items: ["단위 확인", "방향 확인"] },
    { kind: "equation", expression: "V = IR", label: "옴의 법칙" },
    { kind: "note", title: "주의", text: "극성을 확인한다." },
    { kind: "figure", src: "field.svg", alt: "전기장 선", caption: "점전하의 장" },
    { kind: "lab", id: "field-lab", title: "전기장 실험" },
    { kind: "checklist", items: ["연결 확인", "측정 확인"] },
  ]);

  assert.equal(
    text,
    "공간의 상태 단위 확인 방향 확인 V = IR 옴의 법칙 주의 극성을 확인한다. 전기장 선 점전하의 장 전기장 실험 연결 확인 측정 확인",
  );
  assert.equal(segmentsToText([{ kind: "note", text: "기본 제목" }]), "참고 기본 제목");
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
  assert.deepEqual(block("answer", "답", "null extra", null), {
    type: "answer",
    title: "답",
    body: "null extra",
  });
});

test("block helper accepts structured content without losing formula metadata", () => {
  const segments = [
    { kind: "paragraph", text: "조건과 변수 정의를 화면에 함께 보인다." },
  ];

  assert.deepEqual(block("formula", "수식", {
    body: "V = IR",
    segments,
    conditions: ["저항이 선형 동작 영역에 있다."],
    exemptReason: "구조 전달 검증용 표본",
  }), {
    type: "formula",
    title: "수식",
    body: "V = IR",
    segments,
    conditions: ["저항이 선형 동작 영역에 있다."],
    exemptReason: "구조 전달 검증용 표본",
  });
});

test("lesson helpers pass learning metadata and optional safety through", () => {
  const metadata = {
    duration: 25,
    tags: ["회로"],
    lab: "helper-lab",
    diagram: "assets/helper.svg",
    learningObjectives: ["전압을 정의한다.", "전력을 계산한다.", "측정 결과를 판단한다."],
    sources: [{
      title: "공식 강의",
      url: "https://example.com/official",
      kind: "course",
    }],
    safety: ["전류 모드 리드를 전압원 양단에 연결하지 않는다."],
  };
  const direct = lesson("direct", "직접 Lesson", "메타데이터 전달", [], metadata);

  assert.deepEqual(direct.learningObjectives, metadata.learningObjectives);
  assert.deepEqual(direct.sources, metadata.sources);
  assert.deepEqual(direct.safety, metadata.safety);

  const generated = conceptLesson({
    id: "generated",
    title: "생성 Lesson",
    summary: "구조화 블록과 메타데이터 전달",
    ...metadata,
    question: { body: "질문", segments: [{ kind: "paragraph", text: "질문을 구체화한다." }] },
    answer: "답",
    intuition: "직관",
    principle: "원리",
    formula: {
      body: "p = vi",
      segments: [{ kind: "equation", expression: "p = vi", label: "순간 전력" }],
      conditions: ["전압과 전류가 같은 기준 방향을 쓴다."],
    },
    pcb: "PCB 연결",
    measure: "측정",
    failure: "실패",
    checkpoint: "점검",
  });

  assert.deepEqual(generated.learningObjectives, metadata.learningObjectives);
  assert.deepEqual(generated.sources, metadata.sources);
  assert.deepEqual(generated.safety, metadata.safety);
  assert.deepEqual(generated.blocks[0].segments, [
    { kind: "paragraph", text: "질문을 구체화한다." },
  ]);
  assert.deepEqual(generated.blocks[4].conditions, [
    "전압과 전류가 같은 기준 방향을 쓴다.",
  ]);
});

test("shared structured DSL preserves the exact visible-body block shapes", () => {
  for (const name of [
    "narrative",
    "formulaBlock",
    "pcbBlock",
    "measurementBlock",
    "failureBlock",
    "checkpointBlock",
  ]) {
    assert.equal(typeof courseHelpers[name], "function", `${name} export`);
  }

  assert.deepEqual(courseHelpers.narrative("기존 본문", "추가 설명", "기존 본문"), {
    body: "기존 본문",
    segments: [
      { kind: "paragraph", text: "기존 본문" },
      { kind: "paragraph", text: "추가 설명" },
    ],
  });
  assert.deepEqual(courseHelpers.formulaBlock({
    body: "V=IR",
    expression: "V = IR",
    label: "옴의 법칙",
    conditions: ["선형 저항이다."],
    notes: ["단위를 확인한다."],
  }), {
    body: "V=IR",
    conditions: ["선형 저항이다."],
    segments: [
      { kind: "paragraph", text: "V=IR" },
      { kind: "equation", expression: "V = IR", label: "옴의 법칙" },
      { kind: "bullets", items: ["성립 조건 — 선형 저항이다."] },
      { kind: "paragraph", text: "단위를 확인한다." },
    ],
  });
  assert.deepEqual(courseHelpers.measurementBlock("측정 본문", {
    connection: "연결",
    settings: "설정",
    observation: "관찰",
    uncertainty: "오차",
  }), {
    body: "측정 본문",
    segments: [
      { kind: "paragraph", text: "측정 본문" },
      { kind: "paragraph", text: "연결", measurementRole: "connection" },
      { kind: "paragraph", text: "설정", measurementRole: "settings" },
      { kind: "paragraph", text: "관찰", measurementRole: "observation" },
      { kind: "paragraph", text: "오차", measurementRole: "uncertainty" },
    ],
  });
});

test("lesson clones and deep-freezes independent metadata collections", () => {
  const learningObjectives = ["원리를 설명한다.", "값을 계산한다.", "결과를 판단한다."];
  const safety = ["전원을 끈 뒤 연결한다."];
  const sharedSource = {
    title: "공식 자료",
    url: "https://example.com/reference",
    kind: "standard",
  };
  const sources = [sharedSource];
  const first = lesson("first", "첫 Lesson", "첫 설명", [], {
    learningObjectives,
    sources,
    safety,
  });
  const second = lesson("second", "둘째 Lesson", "둘째 설명", [], {
    learningObjectives,
    sources,
    safety,
  });

  assert.notStrictEqual(first.learningObjectives, learningObjectives);
  assert.notStrictEqual(first.safety, safety);
  assert.notStrictEqual(first.sources, sources);
  assert.notStrictEqual(first.sources[0], sharedSource);
  assert.notStrictEqual(first.sources, second.sources);
  assert.notStrictEqual(first.sources[0], second.sources[0]);
  assert.equal(Object.isFrozen(first.learningObjectives), true);
  assert.equal(Object.isFrozen(first.safety), true);
  assert.equal(Object.isFrozen(first.sources), true);
  assert.equal(Object.isFrozen(first.sources[0]), true);
  assert.throws(() => first.learningObjectives.push("변조"));
  assert.throws(() => {
    first.sources[0].title = "변조";
  });
  assert.deepEqual(learningObjectives, ["원리를 설명한다.", "값을 계산한다.", "결과를 판단한다."]);
  assert.equal(sharedSource.title, "공식 자료");
});
