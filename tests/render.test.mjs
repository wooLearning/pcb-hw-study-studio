import test from "node:test";
import assert from "node:assert/strict";
import { focusCoursePartToggle, renderCourseRail } from "../app/render/shell.js";
import { renderBlock } from "../app/render/blocks.js";
import { renderLesson, renderToolPage } from "../app/render/lesson.js";
import { renderPageOutline } from "../app/render/outline.js";

const course = [{
  id: "part",
  number: 1,
  title: "기초",
  subtitle: "원리부터",
  accent: "cyan",
  lessons: [{
    id: "lesson",
    title: "전압과 전류",
    summary: "두 물리량을 구분한다.",
    duration: 12,
    tags: ["회로"],
    lab: "db-scale",
    blocks: [
      { type: "question", title: "질문", body: "전압은 무엇인가?" },
      { type: "formula", title: "수식", body: "p(t)=v(t)i(t)" },
    ],
  }],
}];

test("course rail exposes part, lesson and progress semantics", () => {
  const html = renderCourseRail(course, { completed: ["lesson"], currentLessonId: "lesson" });
  assert.match(html, /PART 01/);
  assert.match(html, /aria-current="page"/);
  assert.match(html, /is-complete/);
});

test("course rail exposes scan-friendly chapter semantics", () => {
  const html = renderCourseRail(course, {
    completed: ["lesson"],
    currentLessonId: "lesson",
    expandedParts: ["part"],
  });
  assert.match(html, /class="course-part"/);
  assert.match(html, /aria-controls="part-part-lessons"/);
  assert.match(html, /id="part-part-lessons"/);
  assert.match(html, /aria-current="page"/);
  assert.match(html, /1\/1/);
});

test("course rail keeps collapsed parts hidden and the current part visible", () => {
  const collapsed = renderCourseRail(course);
  assert.match(collapsed, /class="course-part__lessons" hidden/);

  const current = renderCourseRail(course, { currentLessonId: "lesson" });
  assert.doesNotMatch(current, /class="course-part__lessons" hidden/);
  assert.match(current, /aria-expanded="true"/);
});

test("course rail restores focus to the rerendered toggle by part id", () => {
  let focusedPartId = null;
  const buttons = ["signals", "power"].map((partId) => ({
    dataset: { partId },
    focus() { focusedPartId = partId; },
  }));
  const tree = {
    querySelectorAll(selector) {
      assert.equal(selector, ".course-part__toggle");
      return buttons;
    },
  };

  const restored = focusCoursePartToggle(tree, "power");

  assert.equal(restored, true);
  assert.equal(focusedPartId, "power");
});

test("course rail creates escaped unique DOM ids and lesson URLs", () => {
  const unsafeCourse = [
    {
      ...course[0],
      id: "alpha beta",
      lessons: [{ ...course[0].lessons[0], id: 'lesson/" onclick="boom' }],
    },
    {
      ...course[0],
      id: "alpha@beta",
      lessons: [{ ...course[0].lessons[0], id: "second" }],
    },
  ];

  const html = renderCourseRail(unsafeCourse, { expandedParts: ["alpha beta", "alpha@beta"] });
  assert.match(html, /data-part-id="alpha beta"/);
  assert.match(html, /aria-controls="part-alpha-beta-lessons"/);
  assert.match(html, /aria-controls="part-alpha-beta-lessons-2"/);
  assert.match(html, /href="#\/lesson\/lesson%2F%22%20onclick%3D%22boom"/);
  assert.doesNotMatch(html, /onclick="boom"/);
});

test("lesson renderer creates block sections, inline lab and navigation", () => {
  const html = renderLesson(course[0].lessons[0], {
    part: course[0],
    previous: null,
    next: { id: "next", title: "다음" },
    completed: false,
  });
  assert.match(html, /data-block="question"/);
  assert.match(html, /data-inline-lab="db-scale"/);
  assert.doesNotMatch(html, /data-lab=/);
  assert.match(html, /href="#\/lesson\/next"/);
});

test("lesson renderer surfaces escaped objectives and safety before lesson blocks", () => {
  const lesson = {
    ...course[0].lessons[0],
    learningObjectives: [
      "전압 <기준>을 설명한다.",
      "전력을 계산한다.",
    ],
    safety: [
      '보호접지 <script>alert("x")</script>를 확인한다.',
    ],
  };
  const html = renderLesson(lesson, {
    part: course[0],
    previous: null,
    next: null,
    completed: false,
  });

  assert.match(html, /class="lesson-objectives"[^>]*aria-labelledby="lesson-objectives-title"/);
  assert.match(html, /<h2 id="lesson-objectives-title">학습 목표<\/h2>/);
  assert.match(html, /전압 &lt;기준&gt;을 설명한다\./);
  assert.match(html, /class="lesson-safety" role="note"[^>]*aria-labelledby="lesson-safety-title"/);
  assert.match(html, /<h2 id="lesson-safety-title">안전 먼저<\/h2>/);
  assert.match(html, /보호접지 &lt;script&gt;alert\(&quot;x&quot;\)&lt;\/script&gt;를 확인한다\./);
  assert.doesNotMatch(html, /<script>/);

  const objectiveIndex = html.indexOf('class="lesson-objectives"');
  const safetyIndex = html.indexOf('class="lesson-safety"');
  const blocksIndex = html.indexOf('class="lesson-blocks"');
  assert.ok(objectiveIndex > html.indexOf('class="lesson-summary"'));
  assert.ok(objectiveIndex < safetyIndex);
  assert.ok(safetyIndex < blocksIndex);
});

test("lesson renderer sanitizes references and keeps invalid URLs non-clickable", () => {
  const lesson = {
    ...course[0].lessons[0],
    sources: [
      {
        title: "공식 <자료>",
        url: "https://example.com/reference?a=1&b=2",
        kind: "standard",
      },
      {
        title: "스크립트 <출처>",
        url: "javascript:alert(1)",
        kind: "unsafe",
      },
      {
        title: "FTP 자료",
        url: "ftp://example.com/reference",
        kind: "archive",
      },
      {
        title: "깨진 URL 자료",
        url: "not a url",
        kind: "reference",
      },
    ],
  };
  const html = renderLesson(lesson, {
    part: course[0],
    previous: null,
    next: null,
    completed: false,
  });
  const references = html.match(/<footer class="lesson-references"[\s\S]*?<\/footer>/)?.[0];

  assert.ok(references);
  assert.match(references, /<h2 id="lesson-references-title">참고 자료<\/h2>/);
  assert.match(
    references,
    /href="https:\/\/example\.com\/reference\?a=1&amp;b=2" target="_blank" rel="noopener noreferrer"/,
  );
  assert.match(references, /공식 &lt;자료&gt;/);
  assert.match(references, /스크립트 &lt;출처&gt;/);
  assert.match(references, /FTP 자료/);
  assert.match(references, /깨진 URL 자료/);
  assert.equal((references.match(/<a /g) ?? []).length, 1);
  assert.doesNotMatch(references, /href="(?:javascript|ftp):/);
  assert.ok(html.indexOf('class="lesson-references"') > html.indexOf('class="lesson-blocks"'));
  assert.ok(html.indexOf('class="lesson-references"') < html.indexOf('class="completion-card"'));
});

test("lesson renderer omits empty optional metadata regions", () => {
  const html = renderLesson(course[0].lessons[0], {
    part: course[0],
    previous: null,
    next: null,
    completed: false,
  });

  assert.doesNotMatch(html, /lesson-objectives|lesson-safety|lesson-references/);
});

test("lesson renderer displays generated manifest diagrams as lazy accessible figures", () => {
  const lesson = {
    ...course[0].lessons[0],
    lab: null,
    visuals: [{
      kind: "diagram",
      src: "assets/generated/lesson.png",
      alt: "전압과 전류의 관계를 나타낸 회로도",
      caption: "기준 방향을 먼저 정하고 관계를 읽습니다.",
    }],
  };

  const html = renderLesson(lesson, {
    part: course[0],
    previous: null,
    next: null,
    completed: false,
  });

  assert.match(html, /class="lesson-figure lesson-figure--manifest"/);
  assert.match(html, /src="assets\/generated\/lesson\.png"/);
  assert.match(html, /alt="전압과 전류의 관계를 나타낸 회로도"/);
  assert.match(html, /loading="lazy"/);
  assert.match(html, /<figcaption>기준 방향을 먼저 정하고 관계를 읽습니다\.<\/figcaption>/);
});

test("lesson renderer escapes every manifest diagram field", () => {
  const lesson = {
    ...course[0].lessons[0],
    lab: null,
    visuals: [{
      kind: "diagram",
      src: 'asset.png" onerror="boom',
      alt: "<img src=x onerror=boom>",
      caption: "<script>alert(1)</script>",
    }],
  };

  const html = renderLesson(lesson, {
    part: course[0],
    previous: null,
    next: null,
    completed: false,
  });

  assert.match(html, /src="asset\.png&quot; onerror=&quot;boom"/);
  assert.match(html, /alt="&lt;img src=x onerror=boom&gt;"/);
  assert.match(html, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
  assert.doesNotMatch(html, /src="asset\.png" onerror="boom"/);
  assert.doesNotMatch(html, /<script>|<img src=x/);
});

test("lesson renderer keeps the legacy diagram once and preserves its default caption", () => {
  const lesson = {
    ...course[0].lessons[0],
    diagram: "assets/diagrams/legacy.svg",
    lab: null,
    visuals: [
      {
        kind: "diagram",
        src: "assets/diagrams/legacy.svg",
        alt: "중복되면 안 되는 기존 회로도",
        caption: "중복 캡션",
      },
      {
        kind: "diagram",
        src: "assets/generated/additional.png",
        alt: "추가 개념도",
        caption: "추가 관계를 읽습니다.",
      },
    ],
  };

  const html = renderLesson(lesson, {
    part: course[0],
    previous: null,
    next: null,
    completed: false,
  });

  assert.equal((html.match(/src="assets\/diagrams\/legacy\.svg"/g) ?? []).length, 1);
  assert.equal((html.match(/src="assets\/generated\/additional\.png"/g) ?? []).length, 1);
  assert.match(html, /구조를 따라가며 전압·전류·장·귀환 경로를 함께 읽어 보세요\./);
  assert.doesNotMatch(html, /중복 캡션/);
});

test("manifest lab metadata never creates its own lab mount", () => {
  const lesson = {
    ...course[0].lessons[0],
    lab: null,
    visuals: [{
      kind: "lab",
      id: "db-scale",
      alt: "데시벨 비율을 비교하는 실험",
    }],
  };

  const html = renderLesson(lesson, {
    part: course[0],
    previous: null,
    next: null,
    completed: false,
  });

  assert.doesNotMatch(html, /data-inline-lab=/);
});

test("manifest lab metadata does not duplicate a structured lab mount", () => {
  const lesson = {
    ...course[0].lessons[0],
    lab: "db-scale",
    visuals: [{
      kind: "lab",
      id: "db-scale",
      alt: "데시벨 비율을 비교하는 실험",
    }],
    blocks: [{
      type: "question",
      title: "질문",
      body: "레거시 본문",
      segments: [{ kind: "lab", id: "db-scale", title: "데시벨 비교 실험" }],
    }],
  };

  const html = renderLesson(lesson, {
    part: course[0],
    previous: null,
    next: null,
    completed: false,
  });

  assert.equal((html.match(/data-inline-lab="db-scale"/g) ?? []).length, 1);
});

test("lesson blocks emit escaped outline metadata with stable unique ids", () => {
  const lesson = {
    ...course[0].lessons[0],
    blocks: [
      { id: "shared id", type: "question", title: '먼저 <직관>', body: "질문" },
      { id: "shared id", type: "question", title: "PCB에서의 의미", body: "답" },
      { type: "question", title: "한 번 더", body: "확인" },
    ],
  };

  const html = renderLesson(lesson, {
    part: course[0],
    previous: null,
    next: null,
    completed: false,
  });

  assert.match(html, /id="section-shared-id"/);
  assert.match(html, /id="section-shared-id-2"/);
  assert.match(html, /id="section-question-3"/);
  assert.match(html, /data-outline-title="먼저 &lt;직관&gt;"/);
  assert.equal(new Set([...html.matchAll(/id="(section-[^"]+)"/g)].map((match) => match[1])).size, 3);
});

test("outline targets correspond exactly to generated lesson section ids", () => {
  const lessonHtml = renderLesson(course[0].lessons[0], {
    part: course[0],
    previous: null,
    next: null,
    completed: false,
  });
  const sections = [...lessonHtml.matchAll(/id="(section-[^"]+)"[^>]*data-outline-title="([^"]*)"/g)]
    .map(([, id, title]) => ({ id, title }));
  const outlineHtml = renderPageOutline(sections);
  const hrefs = [...outlineHtml.matchAll(/href="#([^"]+)"/g)].map((match) => match[1]);
  const targets = [...outlineHtml.matchAll(/data-outline-target="([^"]+)"/g)]
    .map((match) => match[1]);

  assert.deepEqual(hrefs, sections.map(({ id }) => id));
  assert.deepEqual(targets, sections.map(({ id }) => id));
});

test("direct block rendering defaults to a stable first-section id", () => {
  const html = renderBlock({ type: "question", title: "질문", body: "본문" });

  assert.match(html, /id="section-question-1"/);
  assert.doesNotMatch(html, /NaN/);
});

test("lesson renderer encodes adjacent lesson ids as route segments", () => {
  const html = renderLesson(course[0].lessons[0], {
    part: course[0],
    previous: null,
    next: { id: "다음 /%", title: "다음" },
    completed: false,
  });

  assert.match(html, /href="#\/lesson\/%EB%8B%A4%EC%9D%8C%20%2F%25"/);
});

test("tool indexes encode linked lesson ids as route segments", () => {
  const html = renderToolPage("formulas", [{
    id: "공식 /%",
    title: "공식",
    blocks: [{ type: "formula", body: "v=ir" }],
  }]);

  assert.match(html, /href="#\/lesson\/%EA%B3%B5%EC%8B%9D%20%2F%25"/);
});

test("formula pocketbook renders visible segment text instead of hidden legacy body", () => {
  const html = renderToolPage("formulas", [{
    id: "visible-formula",
    title: "구조화 공식",
    blocks: [{
      type: "formula",
      body: "숨겨진 레거시 공식",
      segments: [
        { kind: "equation", expression: "P = VI", label: "전력 공식" },
        { kind: "note", text: "부호를 확인한다." },
      ],
    }],
  }]);

  assert.match(html, /P = VI 전력 공식 참고 부호를 확인한다\./);
  assert.doesNotMatch(html, /숨겨진 레거시 공식/);
});
