import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { access, readFile, readdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { flattenLessons } from "../app/content-schema.js";
import { segmentsToText } from "../app/render/segments.js";
import * as contentAudit from "../scripts/content-audit.mjs";
import { labIds } from "../app/labs/registry.js";
import { course } from "../course/manifest.js";
import { visualManifest } from "../course/visual-manifest.js";
import { part01 } from "../course/part-01-orientation.js";
import { part02 } from "../course/part-02-signals.js";
import { part03 } from "../course/part-03-circuits.js";
import { part04 } from "../course/part-04-dynamics.js";
import { part05 } from "../course/part-05-devices.js";
import { part06 } from "../course/part-06-fields.js";
import { part07 } from "../course/part-07-pcb.js";
import { part08 } from "../course/part-08-si.js";
import { part09 } from "../course/part-09-pi.js";
import { part10 } from "../course/part-10-emc.js";
import { part11 } from "../course/part-11-measurement.js";
import { part12 } from "../course/part-12-verification.js";

const expectedLessonIds = [
  "study-map",
  "units-dimensions",
  "scale-intuition",
  "reading-datasheets",
  "model-boundaries",
  "log-db",
  "complex-phase",
  "derivatives-energy",
  "sine-frequency",
  "fourier-spectrum",
  "charge-voltage-current",
  "ohm-power",
  "kcl-kvl",
  "thevenin-norton",
  "loading-source-input",
  "capacitor-inductor",
  "rc-rl-transient",
  "rlc-resonance",
  "impedance-bode",
  "transfer-function",
  "diode-junction",
  "mosfet-switching",
  "bjt-bias",
  "opamp-feedback",
  "digital-io",
  "design-handoff",
  "electric-field",
  "magnetic-field",
  "induction-displacement",
  "energy-flow",
  "return-path",
  "pcb-materials",
  "stackup-reference",
  "vias-discontinuities",
  "placement-routing",
  "dft-manufacturing",
  "smt-process-control",
  "rise-time",
  "transmission-line",
  "reflection-termination",
  "loss-dispersion",
  "crosstalk-timing",
  "pdn-target-impedance",
  "real-capacitor",
  "decoupling-layout",
  "plane-package",
  "control-loop",
  "source-path-victim",
  "coupling-mechanisms",
  "common-differential",
  "shielding-filtering",
  "precompliance",
  "scope-chain",
  "bandwidth-sampling",
  "probe-grounding",
  "sampling-fft",
  "noise-uncertainty",
  "pre-power",
  "controlled-bringup",
  "interfaces",
  "esd-eos",
  "thermal-derating",
  "debug-loop",
];

const generatedLessonIds = [
  "units-dimensions",
  "scale-intuition",
  "reading-datasheets",
  "model-boundaries",
  "complex-phase",
  "derivatives-energy",
  "sine-frequency",
  "charge-voltage-current",
  "ohm-power",
  "kcl-kvl",
  "thevenin-norton",
  "capacitor-inductor",
  "impedance-bode",
  "transfer-function",
  "diode-junction",
  "mosfet-switching",
  "bjt-bias",
  "opamp-feedback",
  "digital-io",
  "magnetic-field",
  "induction-displacement",
  "pcb-materials",
  "placement-routing",
  "dft-manufacturing",
  "rise-time",
  "loss-dispersion",
  "plane-package",
  "control-loop",
  "coupling-mechanisms",
  "shielding-filtering",
  "precompliance",
  "bandwidth-sampling",
  "noise-uncertainty",
  "pre-power",
  "controlled-bringup",
  "interfaces",
  "esd-eos",
  "thermal-derating",
];

const sourceParts = [
  part01, part02, part03, part04, part05, part06,
  part07, part08, part09, part10, part11, part12,
];

const isText = (value) => typeof value === "string" && value.trim().length > 0;
const lessonById = new Map(flattenLessons(course).map((lesson) => [lesson.id, lesson]));
const { auditCourse } = contentAudit;
const repositoryRoot = fileURLToPath(new URL("../", import.meta.url));

function visibleBlockText(lessonId, blockType) {
  const lesson = lessonById.get(lessonId);
  const block = lesson?.blocks.find(({ type }) => type === blockType);
  assert.ok(block?.segments, `${lessonId} ${blockType} structured block`);
  return segmentsToText(block.segments);
}

function auditFixture() {
  return [{
    id: "audit-part",
    number: 1,
    title: "감사 Part",
    lessons: [{
      id: "audit-lesson",
      title: "감사 Lesson",
      summary: "깊이 계약을 만족하는 Lesson",
      learningObjectives: ["원리 설명", "계산 적용", "측정 판단"],
      sources: [{
        title: "공식 참고 문서",
        url: "https://example.com/reference",
        kind: "reference",
      }],
      safety: ["전원을 끈 뒤 연결한다."],
      visuals: [{ kind: "diagram", src: "assets/audit.png", alt: "감사 그림" }],
      blocks: [
        {
          type: "principle",
          title: "원리",
          body: "원리 설명",
          segments: [
            { kind: "paragraph", text: "첫 번째 서술 문단" },
            { kind: "paragraph", text: "두 번째 서술 문단" },
            { kind: "paragraph", text: "세 번째 서술 문단" },
          ],
        },
        {
          type: "formula",
          title: "수식",
          body: "V = IR",
          conditions: ["저항이 선형 영역에 있다."],
        },
        {
          type: "measure",
          title: "측정",
          body: "구조화된 측정 절차",
          segments: [
            { kind: "note", measurementRole: "connection", text: "프로브를 부하 양단에 연결한다." },
            { kind: "note", measurementRole: "settings", text: "대역폭을 20 MHz로 제한한다." },
            { kind: "note", measurementRole: "observation", text: "정상 전압과 리플을 기록한다." },
            { kind: "note", measurementRole: "uncertainty", text: "프로브 부하와 접지 루프 오차를 적는다." },
          ],
        },
      ],
    }],
  }];
}

function existingVisualMatches(lesson, entry) {
  const segments = lesson.blocks.flatMap((block) => block.segments ?? []);
  if (entry.kind === "diagram") {
    return lesson.diagram === entry.src
      || segments.some((segment) => segment.kind === "figure" && segment.src === entry.src);
  }
  return lesson.lab === entry.id
    || segments.some((segment) => segment.kind === "lab" && segment.id === entry.id);
}

test("course has the exact twelve parts and sixty-three lesson ids", () => {
  assert.equal(course.length, 12);
  assert.deepEqual(course.map(({ number }) => number), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  assert.deepEqual(course.map(({ lessons }) => lessons.length), [5, 5, 5, 5, 6, 5, 6, 5, 5, 5, 5, 6]);
  assert.equal(flattenLessons(course).length, 63);
  assert.deepEqual(flattenLessons(course).map(({ id }) => id), expectedLessonIds);
});

test("content audit requires at least three learning objectives per lesson", () => {
  const parts = auditFixture();

  for (const learningObjectives of [
    ["원리 설명", " "],
    ["원리 설명", "계산 적용", "측정 판단", " "],
  ]) {
    parts[0].lessons[0].learningObjectives = learningObjectives;
    assert.deepEqual(auditCourse(parts).errors, [
      "[audit-lesson] learningObjectives: expected at least 3 non-empty strings",
    ]);
  }

  parts[0].lessons[0].learningObjectives = ["원리 설명", "계산 적용", "측정 판단"];
  assert.deepEqual(auditCourse(parts).errors, []);
});

test("content audit requires a complete HTTP or HTTPS source", () => {
  const parts = auditFixture();
  const lesson = parts[0].lessons[0];

  for (const sources of [
    [],
    [{ title: "", url: "https://example.com", kind: "reference" }],
    [{ title: "문서", url: "ftp://example.com/reference", kind: "reference" }],
    [{ title: "문서", url: "https://example.com", kind: " " }],
  ]) {
    lesson.sources = sources;
    assert.deepEqual(auditCourse(parts).errors, [
      "[audit-lesson] sources: expected at least 1 source with non-empty title, kind, and HTTP(S) URL",
    ]);
  }

  lesson.sources = [{
    title: "공식 참고 문서",
    url: "https://example.com/reference",
    kind: "reference",
  }];
  assert.deepEqual(auditCourse(parts).errors, []);
});

test("content audit requires three structured narrative paragraphs", () => {
  const parts = auditFixture();
  parts[0].lessons[0].blocks[0].segments.pop();

  assert.deepEqual(auditCourse(parts).errors, [
    "[audit-lesson] narrative: expected at least 3 non-empty paragraph segments",
  ]);

  parts[0].lessons[0].blocks[0].segments.push({
    kind: "paragraph",
    text: "복구된 세 번째 문단",
  });
  assert.deepEqual(auditCourse(parts).errors, []);
});

test("content audit requires at least one meaningful visual", () => {
  const parts = auditFixture();
  parts[0].lessons[0].visuals = [];

  assert.deepEqual(auditCourse(parts).errors, [
    "[audit-lesson] visuals: expected at least 1 diagram or lab",
  ]);

  parts[0].lessons[0].diagram = "assets/legacy-audit.svg";
  assert.deepEqual(auditCourse(parts).errors, []);
});

test("content audit requires formula conditions or an explicit exemption", () => {
  const parts = auditFixture();
  const formula = parts[0].lessons[0].blocks.find((block) => block.type === "formula");
  formula.conditions = [" "];

  assert.deepEqual(auditCourse(parts).errors, [
    "[audit-lesson] formula: expected non-empty conditions or exemptReason",
  ]);

  delete formula.conditions;
  formula.exemptReason = "이 방향 제시 Lesson에는 계산식이 적용되지 않는다.";
  assert.deepEqual(auditCourse(parts).errors, []);
});

test("content audit requires all four structured measurement roles", () => {
  const requiredRoles = ["connection", "settings", "observation", "uncertainty"];

  for (const missingRole of requiredRoles) {
    const parts = auditFixture();
    const measure = parts[0].lessons[0].blocks.find((block) => block.type === "measure");
    measure.segments = measure.segments.filter(
      (segment) => segment.measurementRole !== missingRole,
    );

    assert.deepEqual(auditCourse(parts).errors, [
      `[audit-lesson] measurement: missing structured role(s): ${missingRole}`,
    ]);
  }

  assert.deepEqual(auditCourse(auditFixture()).errors, []);
});

test("content audit refuses measurement roles on hidden, blank, or unsupported content", () => {
  const invalidSegments = [
    {
      kind: "figure",
      src: "assets/measurement.png",
      alt: "측정 그림",
      text: "렌더러가 무시하는 연결 설명",
    },
    {
      kind: "lab",
      id: "measurement-lab",
      title: "측정 실험",
      text: "렌더러가 무시하는 연결 설명",
    },
    {
      kind: "equation",
      expression: "V = IR",
      label: "연결을 설명하지 않는 수식",
    },
    {
      kind: "paragraph",
      text: " ",
    },
    {
      kind: "video",
      text: "지원하지 않는 segment의 연결 설명",
    },
  ];

  for (const invalidSegment of invalidSegments) {
    const parts = auditFixture();
    const measure = parts[0].lessons[0].blocks.find((block) => block.type === "measure");
    measure.segments[0] = {
      ...invalidSegment,
      measurementRole: "connection",
    };

    assert.deepEqual(auditCourse(parts).errors, [
      "[audit-lesson] measurement: missing structured role(s): connection",
    ], invalidSegment.kind);
  }
});

test("content audit reports stable per-Part depth metrics", () => {
  assert.equal(typeof contentAudit.formatAuditReport, "function");
  const parts = auditFixture();
  const secondLesson = structuredClone(parts[0].lessons[0]);
  secondLesson.id = "audit-lesson-2";
  secondLesson.blocks[0].segments.push(
    { kind: "paragraph", text: "네 번째 서술 문단" },
    { kind: "paragraph", text: "다섯 번째 서술 문단" },
  );
  secondLesson.visuals.push({
    kind: "lab",
    id: "audit-lab",
    alt: "감사 실험",
  });
  secondLesson.sources.push({
    title: "두 번째 공식 문서",
    url: "http://example.com/second",
    kind: "datasheet",
  });
  secondLesson.safety = [];
  parts[0].lessons.push(secondLesson);

  const report = auditCourse(parts);

  assert.deepEqual(report.parts, [{
    number: 1,
    title: "감사 Part",
    lessonCount: 2,
    averageNarrativeParagraphCount: 4,
    visualCount: 3,
    sourceCount: 3,
    safetyWarningCount: 1,
    errors: [],
  }]);
  assert.equal(
    contentAudit.formatAuditReport(report),
    [
      "Content depth audit",
      "Part 01 감사 Part | lessons 2 | avg paragraphs 4.00 | visuals 3 | sources 3 | safety warnings 1 | errors 0",
      "PASS: 2 lesson(s), 0 error(s)",
    ].join("\n"),
  );
});

test("content audit parses only a strict comma-separated Part filter", () => {
  assert.equal(typeof contentAudit.parsePartFilter, "function");
  assert.equal(contentAudit.parsePartFilter([], [1, 2, 3]), null);
  assert.deepEqual(
    contentAudit.parsePartFilter(["--parts=1,2,3"], [1, 2, 3]),
    [1, 2, 3],
  );

  for (const argv of [
    ["--parts"],
    ["--parts="],
    ["--parts=1,,2"],
    ["--parts=1,two"],
    ["--parts=1,1"],
    ["--parts=4"],
    ["--other=1"],
    ["--parts=1", "--parts=2"],
  ]) {
    assert.throws(
      () => contentAudit.parsePartFilter(argv, [1, 2, 3]),
      /Usage: npm run audit:content -- --parts=1,2,3/,
      argv.join(" "),
    );
  }
});

test("content audit limits metrics and errors to selected Parts", () => {
  const parts = auditFixture();
  parts[0].lessons[0].learningObjectives = [];
  const cleanPart = structuredClone(auditFixture()[0]);
  cleanPart.id = "audit-part-2";
  cleanPart.number = 2;
  cleanPart.title = "두 번째 감사 Part";
  cleanPart.lessons[0].id = "audit-lesson-2";
  parts.push(cleanPart);

  const report = auditCourse(parts, { partNumbers: [2] });

  assert.deepEqual(report.errors, []);
  assert.deepEqual(report.parts.map((part) => part.number), [2]);
});

test("content audit and CLI reject an empty course", () => {
  const report = auditCourse([]);

  assert.deepEqual(report.errors, [
    "[course] structure: expected at least 1 Part",
  ]);
  assert.match(
    contentAudit.formatAuditReport(report),
    /ERROR \[course\] structure: expected at least 1 Part/,
  );

  const stdout = [];
  const status = contentAudit.runContentAuditCli([], {
    parts: [],
    write: (message) => stdout.push(message),
    writeError: assert.fail,
  });
  assert.equal(status, 1);
  assert.match(stdout.join("\n"), /FAIL: 0 lesson\(s\), 1 error\(s\)/);
});

test("content audit and CLI reject a Part without lessons", () => {
  const parts = auditFixture();
  parts[0].lessons = [];

  const report = auditCourse(parts);

  assert.deepEqual(report.errors, [
    "[part:audit-part] structure: expected at least 1 lesson",
  ]);
  assert.deepEqual(report.parts[0].errors, report.errors);
  assert.match(
    contentAudit.formatAuditReport(report),
    /Part 01 감사 Part .* errors 1\nERROR \[part:audit-part\] structure:/,
  );

  const status = contentAudit.runContentAuditCli([], {
    parts,
    write: () => {},
    writeError: assert.fail,
  });
  assert.equal(status, 1);
});

test("content audit rejects a filter that selects zero lessons", () => {
  const report = auditCourse(auditFixture(), { partNumbers: [99] });

  assert.deepEqual(report.parts, []);
  assert.deepEqual(report.errors, [
    "[course] selection: --parts=99 selected 0 lessons",
  ]);
  assert.match(
    contentAudit.formatAuditReport(report),
    /ERROR \[course\] selection: --parts=99 selected 0 lessons/,
  );
});

test("content audit and CLI reject duplicate positive Part numbers", () => {
  const parts = auditFixture();
  const duplicate = structuredClone(parts[0]);
  duplicate.id = "audit-part-duplicate";
  duplicate.title = "중복 번호 Part";
  duplicate.lessons[0].id = "audit-lesson-duplicate";
  parts.push(duplicate);

  const report = auditCourse(parts);

  assert.deepEqual(report.errors, [
    "[course] structure: duplicate Part number 1 (audit-part, audit-part-duplicate)",
  ]);
  assert.deepEqual(report.courseErrors, report.errors);
  assert.match(
    contentAudit.formatAuditReport(report),
    /ERROR \[course\] structure: duplicate Part number 1/,
  );
  assert.equal(contentAudit.runContentAuditCli([], {
    parts,
    write: () => {},
    writeError: assert.fail,
  }), 1);
});

test("Part 01-03 meet the content depth contract with zero errors", () => {
  const report = auditCourse(course, { partNumbers: [1, 2, 3] });

  assert.deepEqual(report.errors, []);
  assert.equal(report.parts.length, 3);
  assert.equal(report.parts.reduce((sum, part) => sum + part.lessonCount, 0), 15);
});

test("Part 01-03 structured blocks preserve legacy bodies and formula conditions visibly", () => {
  const foundations = flattenLessons(course).filter(({ partNumber }) =>
    [1, 2, 3].includes(partNumber));

  for (const lesson of foundations) {
    for (const block of lesson.blocks.filter(({ segments }) => segments !== undefined)) {
      const visibleText = segmentsToText(block.segments);
      assert.ok(
        visibleText.includes(block.body),
        `${lesson.id} ${block.type} must visibly preserve its legacy body`,
      );
      if (block.type === "formula") {
        for (const condition of block.conditions ?? []) {
          assert.ok(
            visibleText.includes(condition),
            `${lesson.id} formula must visibly preserve condition: ${condition}`,
          );
        }
      }
    }
  }
});

test("Part 01-03 import the shared structured lesson DSL without local copies", async () => {
  for (const file of [
    "../course/part-01-orientation.js",
    "../course/part-02-signals.js",
    "../course/part-03-circuits.js",
  ]) {
    const source = await readFile(new URL(file, import.meta.url), "utf8");
    assert.match(source, /from "\.\/helpers\.js"/, file);
    for (const name of [
      "withVisibleBody",
      "narrative",
      "formulaBlock",
      "pcbBlock",
      "measurementBlock",
      "failureBlock",
      "checkpointBlock",
    ]) {
      assert.doesNotMatch(
        source,
        new RegExp(String.raw`const ${name}\s*=`),
        `${file} ${name}`,
      );
    }
    for (const imported of [
      "narrative",
      "formulaBlock",
      "pcbBlock",
      "measurementBlock",
      "failureBlock",
      "checkpointBlock",
    ]) {
      assert.match(
        source,
        new RegExp(
          String.raw`import[\s\S]*?\b${imported}\b[\s\S]*?from "\.\/helpers\.js"`,
        ),
        `${file} imports ${imported}`,
      );
    }
  }
});

test("Part 04-06 meet the content depth contract with zero errors", () => {
  const report = auditCourse(course, { partNumbers: [4, 5, 6] });

  assert.deepEqual(report.errors, []);
  assert.equal(report.parts.length, 3);
  assert.equal(report.parts.reduce((sum, part) => sum + part.lessonCount, 0), 16);
});

test("Part 04-06 structured blocks preserve legacy bodies and formula conditions visibly", () => {
  const dynamicsDevicesFields = flattenLessons(course).filter(({ partNumber }) =>
    [4, 5, 6].includes(partNumber));

  for (const lesson of dynamicsDevicesFields) {
    for (const block of lesson.blocks.filter(({ segments }) => segments !== undefined)) {
      const visibleText = segmentsToText(block.segments);
      assert.ok(
        visibleText.includes(block.body),
        `${lesson.id} ${block.type} must visibly preserve its legacy body`,
      );
      if (block.type === "formula") {
        for (const condition of block.conditions ?? []) {
          assert.ok(
            visibleText.includes(condition),
            `${lesson.id} formula must visibly preserve condition: ${condition}`,
          );
        }
      }
    }
  }
});

test("Part 04-06 import the shared structured lesson DSL without local copies", async () => {
  for (const file of [
    "../course/part-04-dynamics.js",
    "../course/part-05-devices.js",
    "../course/part-06-fields.js",
  ]) {
    const source = await readFile(new URL(file, import.meta.url), "utf8");
    assert.match(source, /from "\.\/helpers\.js"/, file);
    for (const name of [
      "withVisibleBody",
      "narrative",
      "formulaBlock",
      "pcbBlock",
      "measurementBlock",
      "failureBlock",
      "checkpointBlock",
    ]) {
      assert.doesNotMatch(
        source,
        new RegExp(String.raw`const ${name}\s*=`),
        `${file} ${name}`,
      );
    }
    for (const imported of [
      "narrative",
      "formulaBlock",
      "pcbBlock",
      "measurementBlock",
      "failureBlock",
      "checkpointBlock",
    ]) {
      assert.match(
        source,
        new RegExp(
          String.raw`import[\s\S]*?\b${imported}\b[\s\S]*?from "\.\/helpers\.js"`,
        ),
        `${file} imports ${imported}`,
      );
    }
  }
});

test("Part 07-09 meet the content depth contract with zero errors", () => {
  const report = auditCourse(course, { partNumbers: [7, 8, 9] });

  assert.deepEqual(report.errors, []);
  assert.equal(report.parts.length, 3);
  assert.equal(report.parts.reduce((sum, part) => sum + part.lessonCount, 0), 16);
});

test("Part 07-09 structured blocks preserve legacy bodies and formula conditions visibly", () => {
  const pcbSiPi = flattenLessons(course).filter(({ partNumber }) =>
    [7, 8, 9].includes(partNumber));

  for (const lesson of pcbSiPi) {
    for (const block of lesson.blocks.filter(({ segments }) => segments !== undefined)) {
      const visibleText = segmentsToText(block.segments);
      assert.ok(
        visibleText.includes(block.body),
        `${lesson.id} ${block.type} must visibly preserve its legacy body`,
      );
      if (block.type === "formula") {
        for (const condition of block.conditions ?? []) {
          assert.ok(
            visibleText.includes(condition),
            `${lesson.id} formula must visibly preserve condition: ${condition}`,
          );
        }
      }
    }
  }
});

test("Part 07-09 import the shared structured lesson DSL without local copies", async () => {
  for (const file of [
    "../course/part-07-pcb.js",
    "../course/part-08-si.js",
    "../course/part-09-pi.js",
  ]) {
    const source = await readFile(new URL(file, import.meta.url), "utf8");
    assert.match(source, /from "\.\/helpers\.js"/, file);
    for (const name of [
      "withVisibleBody",
      "narrative",
      "formulaBlock",
      "pcbBlock",
      "measurementBlock",
      "failureBlock",
      "checkpointBlock",
    ]) {
      assert.doesNotMatch(
        source,
        new RegExp(String.raw`const ${name}\s*=`),
        `${file} ${name}`,
      );
    }
    for (const imported of [
      "narrative",
      "formulaBlock",
      "pcbBlock",
      "measurementBlock",
      "failureBlock",
      "checkpointBlock",
    ]) {
      assert.match(
        source,
        new RegExp(
          String.raw`import[\s\S]*?\b${imported}\b[\s\S]*?from "\.\/helpers\.js"`,
        ),
        `${file} imports ${imported}`,
      );
    }
  }
});

test("Part 07-09 state the critical fabrication, SI, and PI model limits", () => {
  const materials = [
    visibleBlockText("pcb-materials", "principle"),
    visibleBlockText("pcb-materials", "pcb"),
  ].join(" ");
  assert.match(materials, /Dk[^.]*(주파수|온도)/);
  assert.match(materials, /(glass weave|유리직조)/i);
  assert.match(materials, /(동박 거칠기|copper roughness)/i);
  assert.match(materials, /(제조사|fabricator)[^.]*(데이터시트|공정|스택업)/i);

  const riseTime = [
    visibleBlockText("rise-time", "answer"),
    visibleBlockText("rise-time", "formula"),
  ].join(" ");
  assert.match(riseTime, /클록[^.]*(상승시간|하강시간)/);
  assert.match(riseTime, /(가우시안|단일극|10[–-]90%)/);
  assert.match(riseTime, /(경험식|휴리스틱|검토 시작)/);

  const crosstalk = [
    visibleBlockText("crosstalk-timing", "principle"),
    visibleBlockText("crosstalk-timing", "pcb"),
  ].join(" ");
  assert.match(crosstalk, /(NEXT|근단)/);
  assert.match(crosstalk, /(FEXT|원단)/);
  assert.match(crosstalk, /3W[^.]*(절대|보장|보편)/);
  assert.match(crosstalk, /(필드 솔버|S-parameter|측정)/);

  const target = [
    visibleBlockText("pdn-target-impedance", "principle"),
    visibleBlockText("pdn-target-impedance", "formula"),
    visibleBlockText("pdn-target-impedance", "failure"),
    visibleBlockText("pdn-target-impedance", "checkpoint"),
  ].join(" ");
  assert.match(target, /(공학적 상한|설계 경계|engineering bound)/i);
  assert.match(target, /I_low/);
  assert.match(target, /I_high/);
  assert.match(target, /ΔI_full\s*=\s*I_high\s*[−-]\s*I_low/);
  assert.match(target, /−ΔI_full\/2\s*→\s*\+ΔI_full\/2/);
  assert.match(target, /0\s*→\s*2 A[^.]*−1 A\s*→\s*\+1 A[^.]*ΔI_full\s*=\s*2 A/);
  assert.match(target, /ΔI_one-sided\s*=\s*ΔI_full\/2/);
  assert.match(target, /ΔV_one-sided/);
  assert.match(target, /ΔV_pp/);
  assert.match(target, /40 mV\s*\/\s*2 A\s*=\s*20 mΩ/);
  assert.match(target, /20 mV\s*\/\s*1 A\s*=\s*20 mΩ/);
  assert.doesNotMatch(target, /0→I 전체 전류 스텝인지 ±I\/2의 반쪽 전류 스텝인지/);
  assert.doesNotMatch(target, /2 A full step을 ±1 A step/);
  assert.match(target, /(대역|주파수)[^.]*(공간|관측 위치)/);

  const decoupling = [
    visibleBlockText("decoupling-layout", "principle"),
    visibleBlockText("decoupling-layout", "pcb"),
  ].join(" ");
  assert.match(decoupling, /(anti-resonance|안티레조넌스|반공진)/i);
  assert.match(decoupling, /(감쇠|damping)/i);
  assert.match(decoupling, /(값 뿌리기|용량값만|명목값만)/);

  const controlLoop = [
    visibleBlockText("control-loop", "answer"),
    visibleBlockText("control-loop", "principle"),
  ].join(" ");
  assert.match(controlLoop, /(위상여유|phase margin)/i);
  assert.match(controlLoop, /(광대역 PDN|목표 임피던스)[^.]*(구분|같지|별개)/);
  assert.match(controlLoop, /(소자|토폴로지|제조사)[^.]*(안정|조건)/);
});

test("Part 07-09 attach primary sources to material, loss, and control-loop claims", () => {
  const sourceUrls = (lessonId) => new Set(
    lessonById.get(lessonId)?.sources.map(({ url }) => url),
  );

  const materialUrls = sourceUrls("pcb-materials");
  for (const url of [
    "https://isola-group.com/wp-content/uploads/data-sheets/370hr.pdf",
    "https://www.rogerscorp.com/-/media/project/rogerscorp/documents/advanced-electronics-solutions/english/data-sheets/ro4835-laminate-data-sheet.pdf",
    "https://www.rogerscorp.com/blog/2017/woven-glass-laminates-in-pcbs",
    "https://rogerscorp.com/-/media/project/rogerscorp/documents/articles/english/advanced-connectivity-solutions/selection-of-pcb-materials-for-5g.pdf",
  ]) {
    assert.ok(materialUrls.has(url), `pcb-materials primary source ${url}`);
  }

  const lossUrls = sourceUrls("loss-dispersion");
  for (const url of [
    "https://helpfiles.keysight.com/csg/N1930xB/Analyzing/Analyzing_Transmission_Line_Parameters.html",
    "https://helpfiles.keysight.com/scopes/FlexDCA-UG/Content/Topics/Licenses/Licenses/202.htm",
    "https://www.rohde-schwarz.com/us/applications/testing-insertion-loss-of-pcb-signal-structures-with-delta-l-4.0_56279-1238788.html",
  ]) {
    assert.ok(lossUrls.has(url), `loss-dispersion primary source ${url}`);
  }

  const controlLoopUrls = sourceUrls("control-loop");
  for (const url of [
    "https://www.ti.com/lit/an/slva465a/slva465a.pdf",
    "https://www.ti.com/lit/an/snva364a/snva364a.pdf",
    "https://www.ti.com/video/series/considerations-for-measuring-loop-gain-in-power-supplies.html",
  ]) {
    assert.ok(controlLoopUrls.has(url), `control-loop primary source ${url}`);
  }

  const correctedTitles = flattenLessons(course)
    .flatMap((lesson) => lesson.sources ?? [])
    .filter(({ url }) => [
      "https://www.ti.com/lit/an/spraav0a/spraav0a.pdf",
      "https://www.ti.com/document-viewer/lit/html/SSZTCM4",
    ].includes(url))
    .map(({ url, title }) => [url, title]);

  for (const [url, title] of correctedTitles) {
    if (url.endsWith("spraav0a.pdf")) {
      assert.equal(
        title,
        "Texas Instruments — Understanding TI's PCB Routing Rule-Based DDR Timing Specification",
      );
    } else {
      assert.equal(
        title,
        "Texas Instruments — Differential Pairs: Four Things You Need to Know about Vias",
      );
    }
  }
  assert.ok(correctedTitles.length >= 2, "corrected TI source titles are used");

  const sourceByUrl = new Map(
    flattenLessons(course)
      .flatMap((lesson) => lesson.sources ?? [])
      .map((source) => [source.url, source]),
  );
  const expectedMetadata = [
    [
      "https://helpfiles.keysight.com/scopes/FlexDCA-UG/Content/Topics/Licenses/Licenses/202.htm",
      "Keysight FlexDCA User Guide — S-Parameter and Time Domain Characterization License",
      "instrument-vendor-product-user-guide",
    ],
    [
      "https://www.ti.com/lit/an/sprabj7/sprabj7.pdf",
      "Texas Instruments — PCB Design Requirements for VDD_MPU_IVA Power Distribution Network for TI OMAP3630, AM37xx and DM37xx Microprocessors",
      "manufacturer-application-note",
    ],
    [
      "https://www.ti.com/lit/pdf/swpa222",
      "Texas Instruments SWPA222A — Power Delivery Network Analysis (OMAP4430 Blaze PCB example)",
      "manufacturer-application-note",
    ],
    [
      "https://www.keysight.com/us/en/use-cases/perform-power-integrity-analysis.html",
      "Keysight — How to Perform Power Integrity Analysis",
      "instrument-vendor-use-case",
    ],
    [
      "https://www.keysight.com/us/en/assets/3119-1097/application-notes/5992-4272.pdf",
      "Keysight — Optimize Power Distribution Networks for Flat Impedance",
      "instrument-vendor-application-note",
    ],
    [
      "https://www.ti.com/lit/an/slva465a/slva465a.pdf",
      "Texas Instruments SLVA465A — How to Measure the Control Loop of DCS-Control Devices (TPS62130 example and family-specific setup)",
      "regulator-manufacturer-application-note",
    ],
    [
      "https://www.ti.com/lit/an/snva364a/snva364a.pdf",
      "Texas Instruments AN-1889 — How to Measure the Loop Transfer Function of Power Supplies",
      "regulator-manufacturer-application-note",
    ],
    [
      "https://www.ti.com/video/series/considerations-for-measuring-loop-gain-in-power-supplies.html",
      "Texas Instruments — Considerations for measuring loop gain in power supplies",
      "regulator-manufacturer-training-series",
    ],
  ];

  for (const [url, title, kind] of expectedMetadata) {
    const source = sourceByUrl.get(url);
    assert.ok(source, `source metadata exists for ${url}`);
    assert.equal(source.title, title, `${url} title`);
    assert.equal(source.kind, kind, `${url} kind`);
  }
});

test("circuit handoff lesson preserves ordered design evidence", () => {
  const visibleLessonText = (id) => lessonById.get(id).blocks
    .flatMap((block) => block.segments ?? [])
    .map((segment) => segment.text ?? segment.items?.join(" ") ?? segment.expression ?? "")
    .join(" ");

  const handoff = visibleLessonText("design-handoff");
  assert.match(handoff, /요구사항[\s\S]*블록도[\s\S]*회로도[\s\S]*BOM[\s\S]*layout constraint/);
  assert.match(handoff, /ERC[^.]*보장하지/);
  for (const artifact of ["power tree", "net class", "test point", "revision", "acceptance"]) {
    assert.match(handoff, new RegExp(artifact, "i"), `handoff artifact ${artifact}`);
  }
});

test("circuit handoff lesson uses official traceable sources and a local diagram", () => {
  const handoff = lessonById.get("design-handoff");
  assert.equal(handoff.diagram, "assets/diagrams/design-handoff.svg");
  assert.ok(handoff.sources.some(({ url }) => url === "https://www.ipc.org/ipc-design-standards"));
});

test("SMT lesson preserves ordered process evidence and inspection limits", () => {
  const lesson = lessonById.get("smt-process-control");
  const smt = lesson.blocks
    .flatMap((block) => block.segments ?? [])
    .map((segment) => segment.text ?? segment.items?.join(" ") ?? segment.expression ?? "")
    .join(" ");
  assert.match(smt, /solder paste[\s\S]*SPI[\s\S]*pick-and-place[\s\S]*reflow[\s\S]*AOI/i);
  assert.match(smt, /X-ray[^.]*hidden|hidden[^.]*X-ray/i);
  assert.match(smt, /SPI[^.]*AOI[^.]*X-ray[^.]*(보장하지|각각|coverage)/i);
  for (const defect of ["bridging", "tombstone", "open", "void", "head-in-pillow"]) {
    assert.match(smt, new RegExp(defect, "i"), `SMT defect ${defect}`);
  }
  assert.equal(lesson.diagram, "assets/diagrams/smt-process.svg");
  assert.ok(lesson.sources.some(({ url }) => url === "https://www.ipc.org/ipc-document-revision-table"));
  assert.ok(lesson.sources.some(({ url }) => url === "https://www.ipc.org/news-release/ipc-releases-j-revisions-two-leading-standards-electronics-assembly"));
});

test("Part 10-12 import the shared structured lesson DSL without local copies", async () => {
  for (const file of [
    "../course/part-10-emc.js",
    "../course/part-11-measurement.js",
    "../course/part-12-verification.js",
  ]) {
    const source = await readFile(new URL(file, import.meta.url), "utf8");
    assert.match(source, /from "\.\/helpers\.js"/, file);
    for (const name of [
      "withVisibleBody",
      "narrative",
      "formulaBlock",
      "pcbBlock",
      "measurementBlock",
      "failureBlock",
      "checkpointBlock",
    ]) {
      assert.doesNotMatch(
        source,
        new RegExp(String.raw`const ${name}\s*=`),
        `${file} ${name}`,
      );
    }
    for (const imported of [
      "narrative",
      "formulaBlock",
      "pcbBlock",
      "measurementBlock",
      "failureBlock",
      "checkpointBlock",
    ]) {
      assert.match(
        source,
        new RegExp(
          String.raw`import[\s\S]*?\b${imported}\b[\s\S]*?from "\.\/helpers\.js"`,
        ),
        `${file} imports ${imported}`,
      );
    }
  }
});

test("Part 11-12 lessons carry explicit situation-specific safety guidance", () => {
  for (const lesson of [...part11.lessons, ...part12.lessons]) {
    assert.ok(
      Array.isArray(lesson.safety) && lesson.safety.length >= 1,
      `${lesson.id} safety`,
    );
    assert.ok(
      lesson.safety.every((warning) =>
        /전원|접지|정격|에너지|고전압|감전|단락|과열|ESD|보호구역|방전|연결|프로브|CAT/i.test(warning)),
      `${lesson.id} safety must name a concrete hazard or control`,
    );
  }
});

test("pre-power safety prevents a DMM current-terminal parallel short", () => {
  const safety = (lessonById.get("pre-power")?.safety ?? []).join(" ");

  assert.match(safety, /A\/mA[^.]*(직렬)[^.]*(전류 측정)/);
  assert.match(safety, /COM[^.]*(V\/Ω)[^.]*(리드|단자)[^.]*(복귀|확인)/);
  assert.match(safety, /(전압|저항)[^.]*(다이오드)[^.]*(연속성)/);
  assert.match(safety, /(병렬|양단)[^.]*(저임피던스)[^.]*(단락|쇼트)/);
  assert.match(safety, /(퓨즈|아크)[^.]*(보드|계측기)[^.]*(손상|부상)/);
  assert.match(safety, /(무전원|전원 분리)[^.]*(잔류에너지|잔류전압)[^.]*(방전|0 V)/);
});

test("EMC lessons distinguish mechanisms, boundaries, and formal compliance", () => {
  const sourcePath = [
    visibleBlockText("source-path-victim", "principle"),
    visibleBlockText("source-path-victim", "pcb"),
  ].join(" ");
  assert.match(sourcePath, /방출[^.]*(내성|immunity)/i);
  assert.match(sourcePath, /(차동|differential)[^.]*(공통|common)/i);
  assert.match(sourcePath, /소스[^.]*(결합 경로|경로)[^.]*(피해원|victim)/i);
  assert.match(sourcePath, /(경계|boundary)[^.]*(완화|필터|차단)/i);

  const coupling = [
    visibleBlockText("coupling-mechanisms", "principle"),
    visibleBlockText("coupling-mechanisms", "formula"),
  ].join(" ");
  assert.match(coupling, /C[^.]*(dv\/dt|dV\/dt)/i);
  assert.match(coupling, /M[^.]*(di\/dt|dI\/dt)/i);
  assert.match(coupling, /(근접장|near field)[^.]*(원거리장|far field)/i);
  assert.match(coupling, /(장 임피던스|field impedance)[^.]*(소스|기하|거리|주파수)/i);

  const modes = [
    visibleBlockText("common-differential", "principle"),
    visibleBlockText("common-differential", "failure"),
  ].join(" ");
  assert.match(modes, /(불균형|비대칭)[^.]*(모드 변환|공통모드)/);
  assert.match(modes, /차동[^.]*(EMI|방사)[^.]*(없애|제거|보장)[^.]*않/i);

  const shielding = [
    visibleBlockText("shielding-filtering", "principle"),
    visibleBlockText("shielding-filtering", "formula"),
    visibleBlockText("shielding-filtering", "pcb"),
    visibleBlockText("shielding-filtering", "failure"),
  ].join(" ");
  assert.doesNotMatch(shielding, /ideal corner/i);
  assert.match(shielding, /(무감쇠|undamped)[^.]*(고유|공진)[^.]*(주파수|frequency)/i);
  assert.match(
    shielding,
    /(-3 dB|corner)[^.]*(topology|토폴로지)[^.]*(source\/load|소스\/부하)[^.]*(damping|감쇠)[^.]*(parasitic|기생)/i,
  );
  assert.match(shielding, /(360°|피그테일|pigtail)[^.]*(주파수|파장|고주파)/i);
  assert.match(shielding, /(필터|feedthrough|피드스루)[^.]*(경계|커넥터)/i);
  assert.match(shielding, /(X|Y)[ -]?커패시터[^.]*(안전|규격|인증)/i);

  const precompliance = [
    visibleBlockText("precompliance", "answer"),
    visibleBlockText("precompliance", "principle"),
    visibleBlockText("precompliance", "failure"),
  ].join(" ");
  assert.match(precompliance, /(제품|환경)[^.]*(표준|규격)[^.]*(선정|선택)/);
  assert.match(precompliance, /(RBW|분해능 대역폭)[^.]*(detector|검출기)[^.]*(dwell|체류)/i);
  assert.match(precompliance, /프리컴플라이언스[^.]*(인증|적합성)[^.]*(보증|대체)[^.]*않/);
});

test("oscilloscope lessons preserve loading, sampling, and floating-measurement limits", () => {
  const chain = [
    visibleBlockText("scope-chain", "principle"),
    visibleBlockText("scope-chain", "measure"),
  ].join(" ");
  assert.match(chain, /DUT[^.]*(프로브|accessory)[^.]*(프론트엔드|감쇠기)[^.]*(ADC)[^.]*(DSP|표시)/i);
  assert.match(chain, /(부하|loading)[^.]*(동적 범위|dynamic range)[^.]*(노이즈|noise)/i);

  const bandwidth = [
    visibleBlockText("bandwidth-sampling", "principle"),
    visibleBlockText("bandwidth-sampling", "formula"),
    visibleBlockText("bandwidth-sampling", "failure"),
  ].join(" ");
  assert.match(bandwidth, /-3 dB/);
  assert.match(bandwidth, /(가우시안|단일극)[^.]*(상승시간|rise time)/i);
  assert.match(bandwidth, /Nyquist[^.]*(대역 제한|band-limit)/i);
  assert.match(bandwidth, /(2배|2×|2\s*f)[^.]*(파형 충실도|waveform fidelity)[^.]*(충분|보장)[^.]*않/i);

  const probe = [
    visibleBlockText("probe-grounding", "principle"),
    visibleBlockText("probe-grounding", "measure"),
    visibleBlockText("probe-grounding", "failure"),
    ...(lessonById.get("probe-grounding")?.safety ?? []),
  ].join(" ");
  assert.match(probe, /(보호접지|protective earth)[^.]*(절대|never)[^.]*(해제|제거|띄우)[^.]*않/i);
  assert.match(probe, /(접지 클립|ground clip)[^.]*(대지 기준|earth-referenced)[^.]*(DUT|회로)[^.]*(GND|접지)/i);
  assert.match(probe, /(부유|floating|고측|high-side)[^.]*(차동|절연)[^.]*(프로브|채널)[^.]*(CAT|공통모드|차동모드|working voltage|동작 전압)/i);
  assert.match(probe, /CMRR[^.]*(주파수|frequency)/i);

  const fft = [
    visibleBlockText("sampling-fft", "principle"),
    visibleBlockText("sampling-fft", "formula"),
    visibleBlockText("sampling-fft", "measure"),
    visibleBlockText("sampling-fft", "failure"),
  ].join(" ");
  assert.match(fft, /(sample rate|샘플률|시간축)[^.]*(바꾸|변경)[^.]*(alias|에일리어스)/i);
  assert.match(fft, /Δf\s*=\s*f_s\/N\s*=\s*1\/T/);
  assert.doesNotMatch(fft, /f_alias\s*=\s*\|f_in[−-]k\s*f_s\|/);
  assert.match(fft, /f_alias\s*=\s*min_\{k∈ℤ\}\|f_in[−-]k\s*f_s\|/);
  assert.match(fft, /\[0,\s*f_s\/2\][^.]*(DC)[^.]*(Nyquist)/i);
  assert.match(fft, /(스코프|오실로스코프)[^.]*(FFT)[^.]*(적합성|컴플라이언스|인증)[^.]*(아니|대체|보장)/i);

  const uncertainty = [
    visibleBlockText("noise-uncertainty", "principle"),
    visibleBlockText("noise-uncertainty", "formula"),
    visibleBlockText("noise-uncertainty", "measure"),
  ].join(" ");
  assert.match(uncertainty, /(독립|비상관)[^.]*(1\/√N|sqrt\\(N\\)|제곱근)/i);
  assert.match(uncertainty, /(정확도|accuracy)[^.]*(정밀도|precision)[^.]*(분해능|resolution)[^.]*(불확도|uncertainty)/i);
  assert.match(uncertainty, /(불확도 예산|uncertainty budget)/i);
});

test("verification lessons reject unsafe shortcuts and preserve failure evidence", () => {
  const prePower = [
    visibleBlockText("pre-power", "principle"),
    visibleBlockText("pre-power", "measure"),
    visibleBlockText("pre-power", "failure"),
  ].join(" ");
  assert.match(prePower, /(커패시터|capacitor)[^.]*(충전|시간)[^.]*(저항|resistance)/i);
  assert.match(prePower, /(다이오드|diode)[^.]*(경로|path)/i);
  assert.match(prePower, /(단일|보편|universal)[^.]*(저항|resistance)[^.]*(임계|기준|threshold)[^.]*(없|아니)/i);

  const bringup = [
    visibleBlockText("controlled-bringup", "principle"),
    visibleBlockText("controlled-bringup", "formula"),
    visibleBlockText("controlled-bringup", "failure"),
  ].join(" ");
  assert.match(bringup, /(전류 제한|current limit)[^.]*(돌입|inrush)[^.]*(높|허용)/i);
  assert.match(bringup, /(전류 제한|current limit)[^.]*(에너지|손상)[^.]*(낮|제한)/i);
  assert.match(bringup, /(역전원|backfeed|reverse power)/i);

  const esd = [
    visibleBlockText("esd-eos", "principle"),
    visibleBlockText("esd-eos", "failure"),
  ].join(" ");
  assert.match(esd, /(HBM|CDM)[^.]*(IEC 61000-4-2|시스템)/i);
  assert.match(esd, /ESD[^.]*(EOS)[^.]*(부분집합|같지|구분)/i);
  assert.match(esd, /(absolute maximum|절대 최대)[^.]*(주입 전류|injection current)/i);
  assert.match(esd, /(증거|evidence)[^.]*(보존|preserv)/i);

  const thermal = [
    visibleBlockText("thermal-derating", "answer"),
    visibleBlockText("thermal-derating", "principle"),
    visibleBlockText("thermal-derating", "failure"),
  ].join(" ");
  assert.match(thermal, /(권장 동작|recommended operating)[^.]*(절대 최대|absolute maximum)/i);
  assert.match(thermal, /(θ|theta|Ψ|psi)[^.]*(보드|환경|시험 조건)/i);
  assert.match(thermal, /(정격저감|derating)[^.]*(제품|프로젝트|임무|mission)[^.]*(특정|조건)/i);

  const debug = [
    visibleBlockText("debug-loop", "principle"),
    visibleBlockText("debug-loop", "measure"),
    visibleBlockText("debug-loop", "failure"),
  ].join(" ");
  assert.match(debug, /관찰[^.]*(가설)[^.]*(구별 실험|판별 실험)[^.]*(결과)[^.]*(갱신|업데이트)/);
  assert.match(debug, /(상관|correlation)[^.]*(근본 원인|root cause)[^.]*(아니|증명)[^.]*않/i);
  assert.match(debug, /(보드 리비전|revision)[^.]*(펌웨어|firmware)[^.]*(원시 파형|raw waveform|증거)/i);
});

test("Part 10-12 attach traceable official sources with exact metadata", () => {
  const sourceByUrl = new Map(
    [...part10.lessons, ...part11.lessons, ...part12.lessons]
      .flatMap((lesson) => lesson.sources ?? [])
      .map((source) => [source.url, source]),
  );
  const expectedMetadata = [
    [
      "https://www.analog.com/en/resources/app-notes/an-1349.html",
      "Analog Devices AN-1349 — PCB Implementation Guidelines to Minimize Radiated Emissions on the ADM2582E/ADM2587E RS-485/RS-422 Transceivers",
      "device-specific-manufacturer-application-note",
    ],
    [
      "https://apps.fcc.gov/oetcf/kdb/forms/FTSSearchResultPage.cfm?id=21079&switch=P",
      "FCC KDB 300643 — Part 15 Intentional and Unintentional Radiator Measurement Procedures",
      "regulator-measurement-guidance",
    ],
    [
      "https://www.ti.com/lit/an/scaa082a/scaa082a.pdf",
      "Texas Instruments SCAA082A — High-Speed Layout Guidelines",
      "manufacturer-application-note",
    ],
    [
      "https://www.analog.com/media/en/training-seminars/tutorials/MT-095.pdf",
      "Analog Devices MT-095 — EMI, RFI, and Shielding Concepts",
      "manufacturer-tutorial",
    ],
    [
      "https://www.tek.com/en/documents/primer/evaluating-oscilloscopes",
      "Tektronix — Evaluating Oscilloscope Bandwidth, Sample Rate, and Key Specifications",
      "instrument-vendor-primer",
    ],
    [
      "https://www.tek.com/en/documents/technical-brief/floating-oscilloscope-measurements-and-operator-protection",
      "Tektronix — Floating Oscilloscope Measurements and Operator Protection",
      "instrument-vendor-technical-brief",
    ],
    [
      "https://community.nxp.com/pwmxy87654/attachments/pwmxy87654/imx-processors/225641/1/IMX93HDG.pdf",
      "NXP — i.MX 93 Hardware Design Guide",
      "processor-manufacturer-hardware-design-guide",
    ],
    [
      "https://www.ti.com/lit/an/slaa530b/slaa530b.pdf",
      "Texas Instruments SLAA530B — MSP430 System-Level ESD Considerations",
      "manufacturer-application-note",
    ],
    [
      "https://www.ti.com/lit/an/slua844b/slua844b.pdf",
      "Texas Instruments SLUA844B — How to Evaluate Junction Temperature Properly with Thermal Metrics (Rev. B)",
      "manufacturer-application-note",
    ],
  ];

  for (const [url, title, kind] of expectedMetadata) {
    const source = sourceByUrl.get(url);
    assert.ok(source, `source metadata exists for ${url}`);
    assert.equal(source.title, title, `${url} title`);
    assert.equal(source.kind, kind, `${url} kind`);
  }
});

test("Part 04-06 state the critical model limits used in hardware work", () => {
  const resonance = [
    visibleBlockText("rlc-resonance", "principle"),
    visibleBlockText("rlc-resonance", "formula"),
  ].join(" ");
  assert.match(resonance, /비감쇠 고유 각주파수/);
  assert.match(resonance, /감쇠 고유 각주파수/);
  assert.match(resonance, /공진 피크/);

  const mosfet = [
    visibleBlockText("mosfet-switching", "principle"),
    visibleBlockText("mosfet-switching", "failure"),
  ].join(" ");
  assert.match(mosfet, /V_GS\(th\)[^.]*(완전 도통|온 상태 저항)/);
  assert.match(mosfet, /Miller plateau/);

  const opamp = [
    visibleBlockText("opamp-feedback", "answer"),
    visibleBlockText("opamp-feedback", "principle"),
  ].join(" ");
  assert.match(opamp, /음귀환/);
  assert.match(opamp, /선형/);
  assert.match(opamp, /위상여유/);

  const digital = [
    visibleBlockText("digital-io", "principle"),
    visibleBlockText("digital-io", "failure"),
  ].join(" ");
  assert.match(digital, /V_IL/);
  assert.match(digital, /V_IH/);
  assert.match(digital, /스위칭 임계/);
  assert.match(digital, /주입 전류/);

  const fieldEnergy = visibleBlockText("energy-flow", "principle");
  assert.match(fieldEnergy, /S=E×H/);
  assert.match(fieldEnergy, /순간/);
  assert.match(fieldEnergy, /평균/);

  const returnPath = [
    visibleBlockText("return-path", "answer"),
    visibleBlockText("return-path", "pcb"),
  ].join(" ");
  assert.match(returnPath, /최소 임피던스/);
  assert.match(returnPath, /신호 바로 아래/);
  assert.match(returnPath, /슬롯|분할면/);
  assert.match(returnPath, /전자기 에너지[^.]*부하[^.]*(열|일)/);
  assert.match(returnPath, /전류와 전하[^.]*닫힌 귀환 경로[^.]*소스/);
  assert.match(returnPath, /(반사|무효|reactive)[^.]*에너지[^.]*소스/);
  assert.doesNotMatch(returnPath, /전하·에너지[^.]*소스에 돌아/);

  for (const labId of ["field-energy-3d", "return-path-3d"]) {
    assert.ok(
      part06.lessons.flatMap((lesson) =>
        lesson.blocks.flatMap((block) => block.segments ?? []))
        .some((segment) => segment.kind === "lab" && segment.id === labId),
      `${labId} must remain embedded in Part 06`,
    );
  }
});

test("scale intuition uses a physically consistent 100 ps length example", () => {
  const pcbText = visibleBlockText("scale-intuition", "pcb");

  assert.doesNotMatch(pcbText, /1 mm[^.]*100 ps/);
  assert.match(pcbText, /1 cm[^.]*100 ps/);
  assert.match(pcbText, /59[–-]75 ps/);
  assert.match(pcbText, /t_pd\/t_r[^.]*0\.59[–-]0\.75/);
});

test("datasheet threshold measurement respects transition-rate conditions and guarantee limits", () => {
  const measurementText = visibleBlockText("reading-datasheets", "measure");

  assert.match(measurementText, /Schmitt/);
  assert.match(measurementText, /최대 입력 전이 (시간|속도)/);
  assert.match(measurementText, /진폭 단계/);
  assert.match(measurementText, /공급전류/);
  assert.match(measurementText, /한 샘플[^.]*V_IL\(max\)[^.]*V_IH\(min\)[^.]*보증값이 아니다/);
});

test("square-wave sine series states its time-origin and shifted-phase convention", () => {
  const lesson = lessonById.get("fourier-spectrum");
  const formula = lesson.blocks.find(({ type }) => type === "formula");
  const conditionText = formula.conditions.join(" ");

  assert.match(conditionText, /시간 원점[^.]*전이/);
  assert.match(conditionText, /홀대칭/);
  assert.match(conditionText, /시간 이동[^.]*위상/);
});

test("cascaded dB insertion loss states the matching and multiple-reflection limit", () => {
  const pcbText = visibleBlockText("log-db", "pcb");

  assert.match(pcbText, /포트 정합/);
  assert.match(pcbText, /다중 반사/);
  assert.match(pcbText, /S-parameter/);
});

test("content CLI exits zero for completed Part 01-03", () => {
  const result = spawnSync(
    process.execPath,
    ["scripts/content-audit.mjs", "--parts=1,2,3"],
    { cwd: repositoryRoot, encoding: "utf8" },
  );

  assert.equal(result.status, 0, result.stderr);
  assert.equal(result.stderr, "");
  assert.match(result.stdout, /Part 01 학습의 좌표계 \| lessons 5/);
  assert.match(result.stdout, /Part 02 수학과 신호 \| lessons 5/);
  assert.match(result.stdout, /Part 03 회로이론의 뼈대 \| lessons 5/);
  assert.match(result.stdout, /PASS: 15 lesson\(s\), 0 error\(s\)/);
});

test("content CLI exits zero for a clean course", () => {
  assert.equal(typeof contentAudit.runContentAuditCli, "function");
  const stdout = [];
  const stderr = [];

  const status = contentAudit.runContentAuditCli([], {
    parts: auditFixture(),
    write: (message) => stdout.push(message),
    writeError: (message) => stderr.push(message),
  });

  assert.equal(status, 0);
  assert.deepEqual(stderr, []);
  assert.match(stdout.join("\n"), /PASS: 1 lesson\(s\), 0 error\(s\)/);
});

test("package exposes the content audit command", async () => {
  const packageJson = JSON.parse(
    await readFile(new URL("../package.json", import.meta.url), "utf8"),
  );

  assert.equal(packageJson.scripts["audit:content"], "node scripts/content-audit.mjs");
});

test("visual manifest keys equal the lesson ids with no missing or extra entries", () => {
  assert.deepEqual(Object.keys(visualManifest).sort(), [...expectedLessonIds].sort());
});

test("visual manifest and every attached visual are deeply frozen", () => {
  assert.equal(Object.isFrozen(visualManifest), true, "manifest map");
  for (const [lessonId, entries] of Object.entries(visualManifest)) {
    assert.equal(Object.isFrozen(entries), true, `${lessonId} visual array`);
    for (const entry of entries) {
      assert.equal(Object.isFrozen(entry), true, `${lessonId} visual entry`);
    }
  }
  for (const lesson of flattenLessons(course)) {
    assert.equal(Object.isFrozen(lesson.visuals), true, `${lesson.id} attached visuals`);
  }
});

test("strict-mode manifest mutations throw without changing manifest data", async () => {
  const moduleUrl = new URL("../course/visual-manifest.js", import.meta.url);
  moduleUrl.searchParams.set("mutation-test", `${process.pid}-${Date.now()}`);
  const { visualManifest: isolatedManifest } = await import(moduleUrl.href);
  const snapshot = structuredClone(isolatedManifest);
  const studyVisuals = isolatedManifest["study-map"];

  assert.throws(() => {
    isolatedManifest["study-map"] = [];
  }, TypeError);
  assert.throws(() => {
    studyVisuals.push({ kind: "lab", id: "db-scale", alt: "변조된 실험" });
  }, TypeError);
  assert.throws(() => {
    studyVisuals[0].alt = "변조된 대체 설명";
  }, TypeError);
  assert.deepEqual(isolatedManifest, snapshot);
});

test("course attaches a non-empty visual array without mutating source part modules", () => {
  for (const lesson of flattenLessons(course)) {
    assert.ok(Array.isArray(lesson.visuals), `${lesson.id} visuals must be an array`);
    assert.ok(lesson.visuals.length > 0, `${lesson.id} visuals must not be empty`);
    assert.strictEqual(lesson.visuals, visualManifest[lesson.id], `${lesson.id} manifest attachment`);
  }

  sourceParts.forEach((sourcePart, partIndex) => {
    assert.notStrictEqual(course[partIndex], sourcePart, `${sourcePart.id} should be copied`);
    sourcePart.lessons.forEach((sourceLesson, lessonIndex) => {
      assert.notStrictEqual(course[partIndex].lessons[lessonIndex], sourceLesson);
      assert.equal(
        Object.hasOwn(sourceLesson, "visuals"),
        false,
        `${sourceLesson.id} source module was mutated`,
      );
    });
  });
});

test("every manifest entry has a valid diagram or implemented lab contract", () => {
  for (const [lessonId, entries] of Object.entries(visualManifest)) {
    assert.ok(Array.isArray(entries) && entries.length > 0, `${lessonId} entries`);
    assert.equal(entries.length, 1, `${lessonId} must have one canonical visual entry`);
    for (const entry of entries) {
      assert.ok(["diagram", "lab"].includes(entry?.kind), `${lessonId} kind`);
      assert.match(entry.alt ?? "", /[가-힣]/, `${lessonId} Korean alt`);
      if (entry.kind === "diagram") {
        assert.ok(isText(entry.src), `${lessonId} diagram src`);
        assert.ok(isText(entry.caption), `${lessonId} diagram caption`);
      } else {
        assert.ok(isText(entry.id), `${lessonId} lab id`);
        assert.ok(labIds.includes(entry.id), `${lessonId} references missing lab ${entry.id}`);
      }
    }
  }
});

test("every lesson has at least one meaningful visual", () => {
  for (const lesson of flattenLessons(course)) {
    const visualCount = (lesson.visuals?.length ?? 0)
      + (lesson.diagram ? 1 : 0)
      + (lesson.lab ? 1 : 0)
      + lesson.blocks.flatMap((block) => block.segments ?? [])
        .filter((segment) => ["figure", "lab"].includes(segment.kind)).length;
    assert.ok(visualCount >= 1, `${lesson.id} has no visual`);
  }
});

test("all manifest diagrams exist and lab ids are implemented", async () => {
  for (const [lessonId, entries] of Object.entries(visualManifest)) {
    for (const entry of entries) {
      if (entry.kind === "diagram") {
        await access(new URL(`../${entry.src}`, import.meta.url));
      } else {
        assert.ok(labIds.includes(entry.id), `${lessonId} references missing lab ${entry.id}`);
      }
    }
  }
});

test("generated manifest paths cover exactly the thirty-eight generated assets", async () => {
  const expectedPaths = generatedLessonIds.map((id) => `assets/generated/${id}.png`).sort();
  const generatedEntries = Object.entries(visualManifest)
    .flatMap(([lessonId, entries]) => entries.map((entry) => ({ lessonId, entry })))
    .filter(({ entry }) => entry.kind === "diagram" && entry.src.startsWith("assets/generated/"));
  const generatedPaths = generatedEntries.map(({ entry }) => entry.src).sort();
  const generatedFiles = (await readdir(new URL("../assets/generated/", import.meta.url)))
    .filter((name) => name.endsWith(".png"))
    .map((name) => `assets/generated/${name}`)
    .sort();

  assert.equal(generatedEntries.length, 38);
  assert.deepEqual(generatedPaths, expectedPaths);
  assert.deepEqual(generatedPaths, generatedFiles);
  for (const { lessonId, entry } of generatedEntries) {
    assert.equal(entry.src, `assets/generated/${lessonId}.png`, lessonId);
  }
});

test("the other twenty-five entries reuse a visual already present in that lesson", () => {
  const generatedIds = new Set(generatedLessonIds);
  const existingLessonIds = expectedLessonIds.filter((id) => !generatedIds.has(id));

  assert.equal(existingLessonIds.length, 25);
  for (const lessonId of existingLessonIds) {
    const lesson = lessonById.get(lessonId);
    const entries = visualManifest[lessonId] ?? [];
    assert.ok(entries.length > 0, `${lessonId} manifest entry`);
    for (const entry of entries) {
      assert.ok(existingVisualMatches(lesson, entry), `${lessonId} invents a new visual`);
    }
  }
});
