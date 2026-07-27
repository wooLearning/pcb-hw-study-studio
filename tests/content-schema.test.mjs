import test from "node:test";
import assert from "node:assert/strict";
import { flattenLessons, validateCourse } from "../app/content-schema.js";

const sampleCourse = [{
  id: "foundations",
  number: 1,
  title: "기초",
  subtitle: "보이는 것부터 모델링하기",
  lessons: [{
    id: "sample-lesson",
    title: "샘플 Lesson",
    summary: "핵심 개념을 한 문장으로 연결한다.",
    duration: 12,
    tags: ["기초"],
    blocks: [
      { type: "question", title: "질문", body: "무엇을 설명할 것인가?" },
      { type: "answer", title: "한 문장 답", body: "물리량 사이의 관계를 설명한다." },
    ],
  }],
}];

test("validateCourse accepts a well-formed course and flattenLessons adds part context", () => {
  assert.deepEqual(validateCourse(sampleCourse), []);
  const lessons = flattenLessons(sampleCourse);
  assert.equal(lessons.length, 1);
  assert.equal(lessons[0].partId, "foundations");
  assert.equal(lessons[0].partNumber, 1);
});

test("validateCourse accepts textbook segments", () => {
  const rich = structuredClone(sampleCourse);
  rich[0].lessons[0].blocks[0].segments = [
    { kind: "paragraph", text: "전류가 흐르면 주변 공간에 자기장이 생긴다." },
    { kind: "bullets", items: ["방향은 오른손 법칙", "크기는 전류와 거리에 의존"] },
    { kind: "equation", expression: "H = I / (2πr)", label: "긴 직선 도선 근사" },
  ];
  assert.deepEqual(validateCourse(rich), []);
});

test("validateCourse preserves the legacy body-only block contract", () => {
  assert.deepEqual(validateCourse(structuredClone(sampleCourse)), []);
});

test("validateCourse rejects malformed optional textbook depth metadata", () => {
  const cases = [
    {
      field: "learningObjectives",
      value: "원리 설명",
    },
    {
      field: "learningObjectives",
      value: ["원리 설명", " "],
    },
    {
      field: "sources",
      value: [{ title: "공식 문서", url: "ftp://example.com", kind: "reference" }],
    },
    {
      field: "sources",
      value: [{ title: "", url: "https://example.com", kind: "reference" }],
    },
    {
      field: "safety",
      value: ["전원을 끈다.", ""],
    },
    {
      field: "safety",
      value: "전원을 끈다.",
    },
  ];

  for (const { field, value } of cases) {
    const broken = structuredClone(sampleCourse);
    broken[0].lessons[0][field] = value;
    assert.ok(
      validateCourse(broken).some((error) => error.includes(field)),
      `${field}: ${JSON.stringify(value)}`,
    );
  }
});

test("validateCourse rejects malformed formula and measurement depth fields", () => {
  const cases = [
    {
      field: "conditions",
      mutate(block) {
        block.conditions = "선형 영역";
      },
    },
    {
      field: "conditions",
      mutate(block) {
        block.conditions = ["선형 영역", ""];
      },
    },
    {
      field: "exemptReason",
      mutate(block) {
        block.exemptReason = " ";
      },
    },
    {
      field: "exemptReason",
      mutate(block) {
        block.exemptReason = [];
      },
    },
    {
      field: "measurementRole",
      mutate(block) {
        block.segments = [{
          kind: "note",
          text: "측정 설명",
          measurementRole: "setup",
        }];
      },
    },
    {
      field: "measurementRole",
      mutate(block) {
        block.segments = [{
          kind: "note",
          text: "측정 설명",
          measurementRole: 1,
        }];
      },
    },
  ];

  for (const { field, mutate } of cases) {
    const broken = structuredClone(sampleCourse);
    mutate(broken[0].lessons[0].blocks[0]);
    assert.ok(
      validateCourse(broken).some((error) => error.includes(field)),
      field,
    );
  }

  const valid = structuredClone(sampleCourse);
  Object.assign(valid[0].lessons[0], {
    learningObjectives: [],
    sources: [],
    safety: [],
  });
  Object.assign(valid[0].lessons[0].blocks[0], {
    conditions: [],
    exemptReason: "이 개념 블록에는 계산식이 적용되지 않는다.",
    segments: [{
      kind: "note",
      text: "프로브를 부하 양단에 연결한다.",
      measurementRole: "connection",
    }],
  });
  assert.deepEqual(validateCourse(valid), []);
});

test("validateCourse limits measurementRole to rendered narrative segment kinds", () => {
  const invalidSegments = [
    {
      kind: "equation",
      expression: "V = IR",
      label: "옴의 법칙",
      measurementRole: "connection",
    },
    {
      kind: "figure",
      src: "measurement.svg",
      alt: "측정 그림",
      measurementRole: "settings",
    },
    {
      kind: "lab",
      id: "measurement-lab",
      title: "측정 실험",
      measurementRole: "observation",
    },
  ];

  for (const segment of invalidSegments) {
    const broken = structuredClone(sampleCourse);
    broken[0].lessons[0].blocks[0].segments = [segment];
    assert.ok(
      validateCourse(broken).some((error) => error.includes("measurementRole")),
      segment.kind,
    );
  }

  const validSegments = [
    { kind: "paragraph", text: "프로브를 연결한다." },
    { kind: "bullets", items: ["대역폭을 제한한다."] },
    { kind: "checklist", items: ["관찰값을 기록한다."] },
    { kind: "note", text: "접지 루프 오차를 기록한다." },
  ];
  for (const [index, segment] of validSegments.entries()) {
    const valid = structuredClone(sampleCourse);
    valid[0].lessons[0].blocks[0].segments = [{
      ...segment,
      measurementRole: ["connection", "settings", "observation", "uncertainty"][index],
    }];
    assert.deepEqual(validateCourse(valid), [], segment.kind);
  }
});

test("validateCourse rejects unsupported and malformed segment values", () => {
  for (const segments of [
    [],
    [null],
    [[]],
    ["paragraph"],
    [{ kind: "video", src: "demo.mp4" }],
  ]) {
    const broken = structuredClone(sampleCourse);
    broken[0].lessons[0].blocks[0].segments = segments;
    assert.ok(validateCourse(broken).length > 0, JSON.stringify(segments));
  }
});

test("validateCourse rejects empty paragraph, bullets, and checklist segments", () => {
  for (const segment of [
    { kind: "paragraph", text: "  " },
    { kind: "bullets", items: [] },
    { kind: "bullets", items: ["valid", ""] },
    { kind: "checklist", items: [] },
    { kind: "checklist", items: [null] },
  ]) {
    const broken = structuredClone(sampleCourse);
    broken[0].lessons[0].blocks[0].segments = [segment];
    assert.ok(validateCourse(broken).length > 0, JSON.stringify(segment));
  }
});

test("validateCourse rejects incomplete equations and figures", () => {
  for (const segment of [
    { kind: "equation", expression: "", label: "옴의 법칙" },
    { kind: "equation", expression: "V = IR" },
    { kind: "figure", src: "", alt: "자기장 방향" },
    { kind: "figure", src: "field.svg" },
  ]) {
    const broken = structuredClone(sampleCourse);
    broken[0].lessons[0].blocks[0].segments = [segment];
    assert.ok(validateCourse(broken).length > 0, JSON.stringify(segment));
  }
});

test("validateCourse rejects incomplete labs and notes without text", () => {
  for (const segment of [
    { kind: "lab", id: "", title: "필드 실험" },
    { kind: "lab", id: "field-lab" },
    { kind: "note" },
    { kind: "note", text: "" },
  ]) {
    const broken = structuredClone(sampleCourse);
    broken[0].lessons[0].blocks[0].segments = [segment];
    assert.ok(validateCourse(broken).length > 0, JSON.stringify(segment));
  }
});

test("validateCourse reports duplicate lesson IDs and malformed blocks", () => {
  const broken = structuredClone(sampleCourse);
  broken[0].lessons.push({
    ...broken[0].lessons[0],
    blocks: [{ type: "", body: "" }],
  });
  const errors = validateCourse(broken);
  assert.ok(errors.some((error) => error.includes("duplicate lesson id")));
  assert.ok(errors.some((error) => error.includes("block type")));
  assert.ok(errors.some((error) => error.includes("block body")));
});

test("validateCourse rejects duplicate positive Part numbers", () => {
  const broken = structuredClone(sampleCourse);
  const duplicate = structuredClone(broken[0]);
  duplicate.id = "duplicate-foundations";
  duplicate.title = "중복 번호 Part";
  duplicate.lessons[0].id = "duplicate-lesson";
  broken.push(duplicate);

  assert.ok(
    validateCourse(broken).some((error) => error.includes('duplicate part number "1"')),
  );
});

test("validateCourse rejects empty course data", () => {
  assert.ok(validateCourse([]).length > 0);
  assert.ok(validateCourse(null).length > 0);
});
