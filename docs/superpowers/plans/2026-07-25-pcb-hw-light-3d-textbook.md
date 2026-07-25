# PCB HW Light 3D Textbook Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers-subagent-driven-development (recommended) or superpowers-executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 기존 PCB HW Study Studio를 밝고 가독성 높은 교재형 UI로 전환하고, 61개 Lesson을 전공책 깊이의 본문·시각자료·본문 삽입형 2D/3D 실험으로 확장한 뒤 GitHub Pages에 배포한다.

**Architecture:** 기존 정적 ES Module 구조와 12 Part/61 Lesson 데이터는 유지한다. Lesson 렌더러는 기존 문자열 블록과 새로운 구조화 `segments`를 함께 지원하고, Lab registry는 모든 실험을 본문 안의 독립 mount point에 지연 로드한다. Three.js는 공간적 이해가 필요한 네 개 Lab에서만 로컬 vendored module로 동적 import하며, 모든 3D Lab에는 정적 PNG fallback과 접근성 설명을 제공한다.

**Tech Stack:** HTML5, CSS custom properties, vanilla ES modules, Canvas 2D, Three.js local vendor build, Node.js built-in test runner, GitHub Actions/Pages, PNG technical diagrams generated with the built-in image tool.

---

## Scope decomposition

이 명세는 서로 독립적으로 검증할 수 있는 네 개 milestone으로 나눈다.

1. **Reader foundation:** 밝은 shell, Course Navigator, Page Outline, 구조화 본문, 본문 삽입형 Lab.
2. **Visual learning system:** 2D Lab 이관, Three.js 기반 3D Lab 네 개, 정적 fallback과 PNG 기술도.
3. **Textbook content:** 12개 Part/61개 Lesson의 서술·수식·조건·PCB·측정·출처 확장.
4. **Quality and release:** 반응형, 접근성, 성능, 사실 검증, 시각 비교, GitHub Pages 배포.

각 milestone이 끝날 때 전체 테스트가 통과하고 브라우저에서 독립적으로 학습 가능한 상태를 만든다.

## File map

### Create

- `app/render/outline.js` — 현재 Lesson 섹션 목차와 활성 항목 추적.
- `app/render/segments.js` — 문단, 목록, 수식, 주의, 그림, Lab segment 렌더링.
- `app/labs/inline.js` — 본문 mount point 탐색, 지연 로드, 해제.
- `app/labs/two-d/chart-shell.js` — 기존 2D 실험의 밝은 공통 그래프 프레임.
- `app/labs/three-d/scene-shell.js` — renderer, camera, orbit, resize, pause, dispose.
- `app/labs/three-d/field-lines.js` — 학습용 장선과 화살표 geometry.
- `app/labs/three-d/pcb-geometry.js` — trace, dielectric, plane, via geometry.
- `app/labs/three-d/return-path-lab.js` — 연속/분할 기준면 비교.
- `app/labs/three-d/field-energy-lab.js` — E/H장과 포인팅 벡터.
- `app/labs/three-d/via-transition-lab.js` — 층 전환과 리턴 비아.
- `app/labs/three-d/probe-loop-lab.js` — 프로브 접지 루프.
- `app/labs/three-d/static-fallback.js` — WebGL 실패 시 PNG와 설명.
- `styles/outline.css` — 우측 Page Outline.
- `styles/three-d.css` — 3D viewport, control bar, legend, fallback.
- `scripts/vendor-three.mjs` — 설치된 Three.js browser module을 `vendor/`로 복사.
- `scripts/content-audit.mjs` — Lesson 깊이, 시각자료, 출처, 안전 문구 검사.
- `vendor/three.module.min.js` — 브라우저에서 사용하는 고정 Three.js module.
- `assets/lab-fallbacks/*.png` — 네 3D Lab의 정적 비교 이미지.
- `assets/generated/*.png` — Lesson별 기술도.
- `tests/segments.test.mjs` — 구조화 본문 렌더링.
- `tests/outline.test.mjs` — Page Outline.
- `tests/inline-labs.test.mjs` — inline Lab 계약.
- `tests/three-d-contract.test.mjs` — 3D Lab/fallback/dispose 정적 계약.
- `tests/content-depth.test.mjs` — 61개 Lesson의 깊이와 시각자료 coverage.
- `tests/accessibility-contract.test.mjs` — 키보드, 대체 설명, reduced motion 계약.

### Modify

- `index.html` — 밝은 기본 테마, top bar, Page Outline, Lab Dock 제거.
- `package.json` — Three.js 고정 버전과 vendor/content audit scripts.
- `app/bootstrap.js` — outline·inline Lab lifecycle, theme 제거/단순화.
- `app/content-schema.js` — `segments`, `visuals`, `sources`, `safety` 검증.
- `app/render/shell.js` — 새 Course Navigator markup.
- `app/render/lesson.js` — reader layout, outline data, inline Lab.
- `app/render/blocks.js` — legacy body와 structured segments 호환.
- `app/labs/registry.js` — `renderLab`/`mountLab`/`dispose` 계약.
- `course/helpers.js` — textbook Lesson builder.
- `course/part-01-orientation.js` … `course/part-12-verification.js` — 심화 본문과 시각자료.
- `styles/tokens.css` — 밝은 색·활자·간격 토큰.
- `styles/shell.css` — 3단 reader shell과 반응형.
- `styles/lesson.css` — 장문형 본문과 inline figure/Lab.
- `styles/lab.css` — 밝은 2D Lab.
- `styles/print.css` — Page Outline/control 제거와 인쇄 가독성.
- `tests/render.test.mjs`, `tests/content-schema.test.mjs`, `tests/course-completeness.test.mjs`, `tests/assets.test.mjs` — 새 계약.
- `README.md` — 학습 범위, 로컬 실행, visual fallback, 출처 원칙.

## Milestone 1 — Reader foundation

### Task 1: 밝은 디자인 토큰을 테스트로 고정

**Files:**
- Modify: `tests/static-site.test.mjs`
- Modify: `styles/tokens.css`
- Modify: `index.html`

- [ ] **Step 1: Write the failing light-theme contract**

`tests/static-site.test.mjs`에 다음 검사를 추가한다.

```js
test("the document ships the light textbook theme", async () => {
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  const tokens = await readFile(new URL("../styles/tokens.css", import.meta.url), "utf8");
  assert.match(html, /<html lang="ko" data-theme="light">/);
  assert.match(html, /name="theme-color" content="#f5f5f7"/i);
  assert.match(tokens, /--page:\s*#f5f5f7/i);
  assert.match(tokens, /--text-primary:\s*#1d1d1f/i);
  assert.match(tokens, /--accent:\s*#0071e3/i);
});
```

- [ ] **Step 2: Run the targeted test**

Run: `node --test tests/static-site.test.mjs`

Expected: FAIL because `index.html` still declares the dark theme and the new token names do not exist.

- [ ] **Step 3: Replace the root tokens and document metadata**

`styles/tokens.css`의 root를 다음 기준으로 교체하고 기존 component가 잠시 동작하도록 compatibility alias를 둔다.

```css
:root {
  color-scheme: light;
  --page: #f5f5f7;
  --surface: #ffffff;
  --surface-muted: #f9f9fb;
  --text-primary: #1d1d1f;
  --text-secondary: #6e6e73;
  --line: rgba(0, 0, 0, .10);
  --line-strong: rgba(0, 0, 0, .18);
  --accent: #0071e3;
  --accent-soft: rgba(0, 113, 227, .08);
  --warning: #9a6700;
  --danger: #b42318;
  --font-sans: -apple-system, BlinkMacSystemFont, "Pretendard", "Noto Sans KR", sans-serif;
  --font-mono: "SFMono-Regular", Consolas, "Liberation Mono", monospace;
  --reader: 812px;
  --course-rail: 292px;
  --page-outline: 216px;
  --topbar: 52px;
  --radius-sm: 10px;
  --radius-md: 14px;
  --ease: cubic-bezier(.2, .8, .2, 1);

  --surface-1: var(--surface);
  --surface-2: var(--surface-muted);
  --surface-3: #ececf0;
  --ink-0: var(--text-primary);
  --ink-1: var(--text-primary);
  --ink-2: var(--text-secondary);
  --ink-3: #86868b;
  --phosphor: var(--accent);
  --phosphor-dim: #005bb5;
  --cyan: #0a84ff;
  --amber: #b26a00;
  --coral: var(--danger);
  --violet: #5e5ce6;
}
```

`index.html`은 `data-theme="light"`와 `theme-color="#f5f5f7"`를 사용한다.

- [ ] **Step 4: Run tests**

Run: `npm test`

Expected: all tests PASS.

- [ ] **Step 5: Commit**

```bash
git add index.html styles/tokens.css tests/static-site.test.mjs
git commit -m "style: establish light textbook tokens"
```

### Task 2: Lab Dock 없는 3단 reader shell

**Files:**
- Modify: `index.html`
- Modify: `styles/shell.css`
- Modify: `app/bootstrap.js`
- Modify: `tests/static-site.test.mjs`

- [ ] **Step 1: Write the failing shell test**

```js
test("the shell uses course, reader, and page-outline regions", async () => {
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  assert.match(html, /id="course-rail"/);
  assert.match(html, /id="lesson-stage"/);
  assert.match(html, /id="page-outline"/);
  assert.doesNotMatch(html, /id="lab-dock"/);
  assert.doesNotMatch(html, /LAB ONLINE|LAB DOCK|NO ACTIVE SIGNAL/);
});
```

- [ ] **Step 2: Run the targeted test**

Run: `node --test tests/static-site.test.mjs`

Expected: FAIL because `lab-dock` exists and `page-outline` is missing.

- [ ] **Step 3: Replace the shell markup**

`index.html`의 body shell은 다음 landmark 구조를 사용한다.

```html
<header class="global-bar">
  <button class="icon-button mobile-only" id="course-toggle" type="button"
    aria-controls="course-rail" aria-expanded="false" aria-label="학습 경로 열기"></button>
  <a class="studio-brand" href="#/lesson/study-map">PCB HW Study Studio</a>
  <span class="course-label">Course&nbsp;&nbsp;/&nbsp;&nbsp;12 Parts</span>
  <div class="global-actions">
    <button class="search-button" id="search-open" type="button">개념 검색 <kbd>/</kbd></button>
    <button class="icon-button" id="bookmark-toggle" type="button"
      aria-label="현재 Lesson 북마크" aria-pressed="false"></button>
  </div>
</header>
<div class="reader-shell">
  <nav id="course-rail" class="course-rail" aria-label="전체 학습 경로"></nav>
  <main id="lesson-stage" tabindex="-1"></main>
  <aside id="page-outline" class="page-outline" aria-label="이 페이지에서"></aside>
</div>
```

기존 검색 dialog, skip link, shade는 유지한다. 테마 버튼, lab close 버튼과 lab stage는 삭제한다.

- [ ] **Step 4: Implement the responsive grid**

`styles/shell.css`는 다음 grid를 중심으로 다시 작성한다.

```css
.reader-shell {
  min-height: calc(100vh - var(--topbar));
  display: grid;
  grid-template-columns: var(--course-rail) minmax(0, 1fr) var(--page-outline);
}
.course-rail {
  position: sticky;
  top: var(--topbar);
  height: calc(100vh - var(--topbar));
  overflow: auto;
  border-right: 1px solid var(--line);
  background: rgba(255, 255, 255, .92);
}
#lesson-stage { min-width: 0; background: var(--surface); }
.page-outline {
  position: sticky;
  top: var(--topbar);
  height: calc(100vh - var(--topbar));
  border-left: 1px solid var(--line);
  background: var(--surface);
}
@media (max-width: 1180px) {
  .reader-shell { grid-template-columns: var(--course-rail) minmax(0, 1fr); }
  .page-outline { display: none; }
}
@media (max-width: 760px) {
  .reader-shell { display: block; }
  .course-rail { position: fixed; z-index: 40; left: 0; transform: translateX(-100%); }
  body.course-open .course-rail { transform: translateX(0); }
}
```

`app/bootstrap.js`에서 dock 참조, `openLab`, `lab-open`과 테마 토글을 제거한다.

- [ ] **Step 5: Run tests and commit**

Run: `npm test`

Expected: all tests PASS.

```bash
git add index.html styles/shell.css app/bootstrap.js tests/static-site.test.mjs
git commit -m "feat: replace lab dock with textbook reader shell"
```

### Task 3: Course Navigator를 밝은 계층 탐색으로 교체

**Files:**
- Modify: `app/render/shell.js`
- Modify: `styles/shell.css`
- Modify: `app/bootstrap.js`
- Modify: `tests/render.test.mjs`

- [ ] **Step 1: Extend the rail test**

```js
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
```

- [ ] **Step 2: Run the test and confirm failure**

Run: `node --test tests/render.test.mjs`

Expected: FAIL because the current classes and ARIA linkage differ.

- [ ] **Step 3: Render explicit button/list relationships**

`renderCourseRail`은 `course-part`, `course-part__toggle`, `course-lesson` 이름을 사용하고, Part button의 `aria-controls`가 해당 lesson list ID를 가리키게 한다. 현재 Part만 기본 펼침이며 사용자가 펼친 Part는 `expandedParts`에 포함한다.

```js
const listId = `part-${part.id}-lessons`;
const expanded = state.expandedParts?.includes(part.id)
  || part.lessons.some((lesson) => lesson.id === state.currentLessonId);
return `<section class="course-part">
  <button class="course-part__toggle" type="button"
    aria-expanded="${expanded}" aria-controls="${listId}">
    <span><small>PART ${String(part.number).padStart(2, "0")}</small>
    <strong>${escapeHtml(part.title)}</strong></span>
    <span>${done}/${part.lessons.length}</span>
  </button>
  <ol id="${listId}" class="course-part__lessons"${expanded ? "" : " hidden"}>
    ${lessonLinks}
  </ol>
</section>`;
```

- [ ] **Step 4: Persist expanded Part state**

`app/bootstrap.js`에서 click 시 `hidden`과 `aria-expanded`를 함께 갱신한다. `app/store.js`의 상태에 `expandedParts`와 `toggleExpandedPart(partId)`를 추가하고 렌더링에 전달한다.

- [ ] **Step 5: Run tests and commit**

Run: `npm test`

Expected: all tests PASS.

```bash
git add app/render/shell.js app/bootstrap.js app/store.js styles/shell.css tests/render.test.mjs tests/search-store.test.mjs
git commit -m "feat: add readable persistent course navigation"
```

### Task 4: 구조화 본문 segment 계약

**Files:**
- Create: `app/render/segments.js`
- Create: `tests/segments.test.mjs`
- Modify: `app/content-schema.js`
- Modify: `app/render/blocks.js`
- Modify: `course/helpers.js`
- Modify: `tests/content-schema.test.mjs`

- [ ] **Step 1: Write failing schema and renderer tests**

```js
test("validateCourse accepts textbook segments", () => {
  const rich = structuredClone(sampleCourse);
  rich[0].lessons[0].blocks[0].segments = [
    { kind: "paragraph", text: "전류가 흐르면 주변 공간에 자기장이 생긴다." },
    { kind: "bullets", items: ["방향은 오른손 법칙", "크기는 전류와 거리에 의존"] },
    { kind: "equation", expression: "H = I / (2πr)", label: "긴 직선 도선 근사" },
  ];
  assert.deepEqual(validateCourse(rich), []);
});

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
```

- [ ] **Step 2: Run tests**

Run: `node --test tests/content-schema.test.mjs tests/segments.test.mjs`

Expected: FAIL because `segments.js` and segment validation do not exist.

- [ ] **Step 3: Implement segment validation**

허용 kind는 `paragraph`, `bullets`, `equation`, `note`, `figure`, `lab`, `checklist`로 제한한다. paragraph는 `text`, bullets/checklist는 비어 있지 않은 `items`, equation은 `expression`과 `label`, figure는 `src`와 `alt`, lab은 `id`와 `title`을 요구한다.

```js
const segmentKinds = new Set([
  "paragraph", "bullets", "equation", "note", "figure", "lab", "checklist",
]);

function validateSegment(segment, path, errors) {
  if (!segmentKinds.has(segment?.kind)) errors.push(`${path} has unsupported segment kind`);
  if (segment?.kind === "paragraph" && !segment.text?.trim()) errors.push(`${path} paragraph text required`);
  if (["bullets", "checklist"].includes(segment?.kind) && !segment.items?.length) {
    errors.push(`${path} ${segment.kind} items required`);
  }
  if (segment?.kind === "equation" && (!segment.expression?.trim() || !segment.label?.trim())) {
    errors.push(`${path} equation expression and label required`);
  }
  if (segment?.kind === "figure" && (!segment.src?.trim() || !segment.alt?.trim())) {
    errors.push(`${path} figure src and alt required`);
  }
  if (segment?.kind === "lab" && (!segment.id?.trim() || !segment.title?.trim())) {
    errors.push(`${path} lab id and title required`);
  }
}
```

- [ ] **Step 4: Implement safe segment rendering**

`app/render/segments.js`는 모든 텍스트를 `escapeHtml`로 처리한다.

```js
export function renderSegments(segments = []) {
  return segments.map((segment) => {
    if (segment.kind === "paragraph") return `<p>${escapeHtml(segment.text)}</p>`;
    if (segment.kind === "bullets") return `<ul>${segment.items.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>`;
    if (segment.kind === "checklist") return `<ol class="checklist">${segment.items.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ol>`;
    if (segment.kind === "equation") return `<figure class="equation" aria-label="${escapeHtml(segment.label)}"><code>${escapeHtml(segment.expression)}</code><figcaption>${escapeHtml(segment.label)}</figcaption></figure>`;
    if (segment.kind === "figure") return `<figure class="inline-figure"><img src="${escapeHtml(segment.src)}" alt="${escapeHtml(segment.alt)}" loading="lazy"><figcaption>${escapeHtml(segment.caption ?? "")}</figcaption></figure>`;
    if (segment.kind === "lab") return `<section class="inline-lab" data-inline-lab="${escapeHtml(segment.id)}" aria-label="${escapeHtml(segment.title)}"></section>`;
    return `<aside class="textbook-note" data-tone="${escapeHtml(segment.tone ?? "info")}"><strong>${escapeHtml(segment.title ?? "참고")}</strong><p>${escapeHtml(segment.text ?? "")}</p></aside>`;
  }).join("");
}
```

`renderBlock`은 `block.segments?.length ? renderSegments(block.segments) : markupBody(block.body, block.type)`로 legacy와 호환한다.

- [ ] **Step 5: Run tests and commit**

Run: `npm test`

Expected: all tests PASS.

```bash
git add app/content-schema.js app/render/segments.js app/render/blocks.js course/helpers.js tests/content-schema.test.mjs tests/segments.test.mjs
git commit -m "feat: support textbook narrative and visual segments"
```

### Task 5: Page Outline 생성과 활성 섹션 추적

**Files:**
- Create: `app/render/outline.js`
- Create: `styles/outline.css`
- Create: `tests/outline.test.mjs`
- Modify: `index.html`
- Modify: `app/bootstrap.js`
- Modify: `app/render/blocks.js`

- [ ] **Step 1: Write failing outline tests**

```js
test("outline links point to stable lesson section ids", () => {
  const sections = [
    { id: "section-intuition", title: "먼저 잡을 직관" },
    { id: "section-pcb", title: "PCB에서의 의미" },
  ];
  const html = renderPageOutline(sections, "section-intuition");
  assert.match(html, /href="#section-intuition"/);
  assert.match(html, /aria-current="location"/);
  assert.match(html, /PCB에서의 의미/);
});
```

- [ ] **Step 2: Run the test**

Run: `node --test tests/outline.test.mjs`

Expected: FAIL because `outline.js` does not exist.

- [ ] **Step 3: Add stable IDs and outline renderer**

`renderBlock(block, index)`는 `id="section-${slug}"`를 출력한다. slug는 `block.id`가 있으면 사용하고, 없으면 `${block.type}-${index + 1}`을 사용한다.

```js
export function renderPageOutline(sections, activeId = sections[0]?.id) {
  return `<div class="page-outline__inner">
    <strong>이 페이지에서</strong>
    <ol>${sections.map((section) => `<li><a href="#${escapeHtml(section.id)}"${section.id === activeId ? ' aria-current="location"' : ""}>${escapeHtml(section.title)}</a></li>`).join("")}</ol>
  </div>`;
}
```

- [ ] **Step 4: Observe sections**

`bootstrap.js`에서 Lesson render 후 `data-outline-title`이 있는 section을 수집하고 `IntersectionObserver`로 가장 위에 진입한 섹션의 outline 링크에 `aria-current="location"`를 옮긴다. route 변경 전 observer를 disconnect한다.

- [ ] **Step 5: Run tests and commit**

Run: `npm test`

Expected: all tests PASS.

```bash
git add app/render/outline.js app/render/blocks.js app/bootstrap.js styles/outline.css index.html tests/outline.test.mjs
git commit -m "feat: add sticky lesson page outline"
```

### Task 6: 본문 삽입형 Lab lifecycle

**Files:**
- Create: `app/labs/inline.js`
- Create: `tests/inline-labs.test.mjs`
- Modify: `app/labs/registry.js`
- Modify: `app/bootstrap.js`
- Modify: `app/render/lesson.js`

- [ ] **Step 1: Write failing registry contract**

```js
test("every lab exposes mount and dispose lifecycle", () => {
  for (const id of labIds) {
    const lab = getLab(id);
    assert.equal(typeof lab.mount, "function", `${id} mount`);
    assert.equal(typeof lab.dispose, "function", `${id} dispose`);
    assert.ok(lab.title.length > 0, `${id} title`);
  }
});
```

- [ ] **Step 2: Run the test**

Run: `node --test tests/inline-labs.test.mjs`

Expected: FAIL because `getLab` and `dispose` do not exist.

- [ ] **Step 3: Introduce an inline registry adapter**

기존 config 기반 Lab은 다음 adapter로 감싼다.

```js
export function getLab(id) {
  const config = configs[id];
  if (!config) return null;
  let cleanup = () => {};
  return {
    title: config.title,
    mount(container) {
      cleanup = mountConfiguredLab(config, container);
      return cleanup;
    },
    dispose() { cleanup(); cleanup = () => {}; },
  };
}
```

`mountConfiguredLab`은 등록한 input/event listener와 animation frame을 cleanup 함수에서 제거한다.

- [ ] **Step 4: Lazy mount inline Lab elements**

`app/labs/inline.js`는 `[data-inline-lab]`을 `IntersectionObserver`로 관찰하고 400px root margin 안에 들어오면 mount한다. route 변경 시 모든 instance의 `dispose()`를 호출한다.

```js
export function mountInlineLabs(root) {
  const mounted = new Map();
  const observer = new IntersectionObserver(async (entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting || mounted.has(entry.target)) continue;
      const lab = getLab(entry.target.dataset.inlineLab);
      if (!lab) {
        entry.target.innerHTML = `<p class="lab-error">이 실험을 불러올 수 없습니다.</p>`;
        continue;
      }
      lab.mount(entry.target);
      mounted.set(entry.target, lab);
      observer.unobserve(entry.target);
    }
  }, { rootMargin: "400px 0px" });
  root.querySelectorAll("[data-inline-lab]").forEach((element) => observer.observe(element));
  return () => {
    observer.disconnect();
    mounted.forEach((lab) => lab.dispose());
    mounted.clear();
  };
}
```

- [ ] **Step 5: Render legacy `lesson.lab` inline**

`renderLesson`은 기존 `lesson.lab`을 버튼 invitation 대신 `data-inline-lab` section으로 출력한다. 구조화 segment에 같은 Lab ID가 있으면 중복 출력하지 않는다.

- [ ] **Step 6: Run tests and commit**

Run: `npm test`

Expected: all tests PASS.

```bash
git add app/labs/inline.js app/labs/registry.js app/bootstrap.js app/render/lesson.js tests/inline-labs.test.mjs
git commit -m "feat: mount learning labs inside lesson flow"
```

### Task 7: 장문형 Lesson 스타일과 print

**Files:**
- Modify: `styles/lesson.css`
- Modify: `styles/lab.css`
- Modify: `styles/print.css`
- Modify: `tests/static-site.test.mjs`

- [ ] **Step 1: Add readability assertions**

```js
test("reader styles enforce textbook line length and accessible body type", async () => {
  const css = await readFile(new URL("../styles/lesson.css", import.meta.url), "utf8");
  assert.match(css, /--reader/);
  assert.match(css, /font-size:\s*clamp\(17px/);
  assert.match(css, /line-height:\s*1\.8/);
  assert.doesNotMatch(css, /repeating-linear-gradient/);
});
```

- [ ] **Step 2: Run the test**

Run: `node --test tests/static-site.test.mjs`

Expected: FAIL because the current reader is dark/card-heavy and uses smaller body text.

- [ ] **Step 3: Rebuild lesson typography**

```css
.lesson-page, .tool-page {
  width: min(var(--reader), calc(100% - 64px));
  margin: 0 auto;
  padding: 56px 0 112px;
}
.lesson-summary,
.block-body > p {
  font-size: clamp(17px, 1.25vw, 18px);
  line-height: 1.8;
  word-break: keep-all;
}
.lesson-block {
  display: block;
  padding: 34px 0;
  border: 0;
  border-top: 1px solid var(--line);
  background: transparent;
}
.lesson-block ul,
.lesson-block ol { padding-left: 1.35em; line-height: 1.78; }
.equation {
  margin: 24px 0;
  padding: 20px 22px;
  border: 1px solid rgba(0, 113, 227, .22);
  border-radius: var(--radius-md);
  background: #f7fbff;
}
```

Lab과 figure만 독립 표면을 사용하고 질문·직관·원리 블록은 카드가 아닌 읽기 흐름으로 표시한다.

- [ ] **Step 4: Run tests and commit milestone**

Run: `npm test`

Expected: all tests PASS.

```bash
git add styles/lesson.css styles/lab.css styles/print.css tests/static-site.test.mjs
git commit -m "style: establish long-form textbook reading rhythm"
```

## Milestone 2 — Visual learning system

### Task 8: Three.js를 로컬 고정 의존성으로 준비

**Files:**
- Modify: `package.json`
- Create: `scripts/vendor-three.mjs`
- Create: `vendor/three.module.min.js`
- Create: `vendor/LICENSE.three.txt`
- Modify: `tests/assets.test.mjs`

- [ ] **Step 1: Write failing vendor asset test**

```js
test("three.js runtime and license are vendored for offline labs", async () => {
  await access(new URL("../vendor/three.module.min.js", import.meta.url));
  const license = await readFile(new URL("../vendor/LICENSE.three.txt", import.meta.url), "utf8");
  assert.match(license, /MIT License/);
});
```

- [ ] **Step 2: Run the test**

Run: `node --test tests/assets.test.mjs`

Expected: FAIL because the vendor files do not exist.

- [ ] **Step 3: Install and vendor the verified fixed release**

The npm registry reports Three.js `0.185.1` with the MIT license on 2026-07-25. Save that release exactly:

```powershell
npm install --save-exact three@0.185.1
```

`scripts/vendor-three.mjs`:

```js
import { copyFile, mkdir } from "node:fs/promises";
await mkdir(new URL("../vendor/", import.meta.url), { recursive: true });
await copyFile(
  new URL("../node_modules/three/build/three.module.min.js", import.meta.url),
  new URL("../vendor/three.module.min.js", import.meta.url),
);
await copyFile(
  new URL("../node_modules/three/LICENSE", import.meta.url),
  new URL("../vendor/LICENSE.three.txt", import.meta.url),
);
```

`package.json` scripts에 `"vendor:three": "node scripts/vendor-three.mjs"`를 추가하고 실행한다.

- [ ] **Step 4: Run tests and commit**

Run: `npm run vendor:three && npm test`

Expected: vendor copy succeeds and all tests PASS.

```bash
git add package.json package-lock.json scripts/vendor-three.mjs vendor tests/assets.test.mjs
git commit -m "build: vendor three runtime for offline labs"
```

### Task 9: 재사용 가능한 3D scene shell

**Files:**
- Create: `app/labs/three-d/scene-shell.js`
- Create: `app/labs/three-d/static-fallback.js`
- Create: `styles/three-d.css`
- Create: `tests/three-d-contract.test.mjs`
- Modify: `index.html`

- [ ] **Step 1: Write the static lifecycle contract**

```js
test("3d scene shell supports pause, resize, and disposal", async () => {
  const source = await readFile(new URL("../app/labs/three-d/scene-shell.js", import.meta.url), "utf8");
  assert.match(source, /visibilitychange/);
  assert.match(source, /ResizeObserver/);
  assert.match(source, /cancelAnimationFrame/);
  assert.match(source, /renderer\.dispose\(\)/);
  assert.match(source, /devicePixelRatio,\s*2/);
});
```

- [ ] **Step 2: Run the test**

Run: `node --test tests/three-d-contract.test.mjs`

Expected: FAIL because the scene shell does not exist.

- [ ] **Step 3: Implement the scene factory**

`createSceneShell(container, options)`는 다음 public API를 반환한다.

```js
return {
  scene,
  camera,
  renderer,
  controls: { rotateBy, zoomBy, resetView },
  setAnimating(next) { animating = Boolean(next); },
  renderOnce,
  dispose,
};
```

renderer pixel ratio는 `Math.min(globalThis.devicePixelRatio, 2)`로 제한한다. `ResizeObserver`로 canvas 크기를 맞추고, document hidden 또는 viewport 밖이면 RAF를 멈춘다. `dispose()`는 observer, listener, RAF, geometry, material, texture와 renderer를 모두 해제한다.

- [ ] **Step 4: Implement WebGL fallback**

`supportsWebGL()`이 false이거나 renderer 생성이 throw하면 `renderStaticFallback(container, {src, alt, explanation})`을 호출한다.

- [ ] **Step 5: Run tests and commit**

Run: `npm test`

Expected: all tests PASS.

```bash
git add app/labs/three-d/scene-shell.js app/labs/three-d/static-fallback.js styles/three-d.css index.html tests/three-d-contract.test.mjs
git commit -m "feat: add accessible three dimensional lab shell"
```

### Task 10: PCB geometry와 field primitives

**Files:**
- Create: `app/labs/three-d/pcb-geometry.js`
- Create: `app/labs/three-d/field-lines.js`
- Modify: `tests/three-d-contract.test.mjs`

- [ ] **Step 1: Write pure geometry tests**

```js
test("return-current profile is normalized and narrows with frequency", async () => {
  const { createReturnCurrentProfile } = await import("../app/labs/three-d/field-lines.js");
  const low = createReturnCurrentProfile({ frequencyHz: 1e6, widthM: 1e-3 });
  const high = createReturnCurrentProfile({ frequencyHz: 1e9, widthM: 1e-3 });
  assert.ok(Math.abs(low.points.reduce((sum, point) => sum + point.weight, 0) - 1) < 1e-9);
  assert.ok(high.spread < low.spread);
});
```

- [ ] **Step 2: Run the test**

Run: `node --test tests/three-d-contract.test.mjs`

Expected: FAIL because `field-lines.js` does not exist.

- [ ] **Step 3: Implement deterministic learning geometry**

`createPcbStack({splitPlane, viaTransition})`는 trace, dielectric, plane과 선택적 split/via group을 반환한다. `createFieldLoops({kind, count, dimensions})`는 E장과 H장에 서로 다른 line style metadata를 붙인다. `createReturnCurrentProfile`은 `{points, spread}` 형태의 정성적 normalized distribution을 반환하고 UI에 “정성적 학습 모델” 라벨을 요구한다.

- [ ] **Step 4: Run tests and commit**

Run: `npm test`

Expected: all tests PASS.

```bash
git add app/labs/three-d/pcb-geometry.js app/labs/three-d/field-lines.js tests/three-d-contract.test.mjs
git commit -m "feat: add reusable pcb field geometry"
```

### Task 11: 3D 리턴 경로 비교 Lab

**Files:**
- Create: `app/labs/three-d/return-path-lab.js`
- Create: `assets/lab-fallbacks/return-path-continuous-vs-split.png`
- Modify: `app/labs/registry.js`
- Modify: `course/part-06-fields.js`
- Modify: `tests/three-d-contract.test.mjs`
- Modify: `tests/assets.test.mjs`

- [ ] **Step 1: Write the Lab contract test**

```js
test("return path lab declares controls, explanation, and fallback", () => {
  const lab = getLab("return-path-3d");
  assert.equal(lab.kind, "three-d");
  assert.deepEqual(lab.controls.map((control) => control.id), [
    "frequency", "show-e", "show-h", "show-current", "reset-view",
  ]);
  assert.match(lab.fallback.src, /return-path-continuous-vs-split\.png$/);
  assert.match(lab.disclaimer, /정성적 학습 모델/);
});
```

- [ ] **Step 2: Run the test**

Run: `node --test tests/three-d-contract.test.mjs`

Expected: FAIL because the Lab is not registered.

- [ ] **Step 3: Generate and inspect the PNG fallback**

Use the built-in image generation tool with `scientific-educational` use case. Generate one bright 16:9 PNG comparing a continuous reference plane and split reference plane. Require blue E-field lines, amber H-field loops, directly labeled return-current density, correct signal/return arrows, no decorative text, no watermark. Inspect the image at original resolution and reject incorrect current directions or disconnected field lines.

Save final asset to `assets/lab-fallbacks/return-path-continuous-vs-split.png`.

- [ ] **Step 4: Implement the Lab**

The Lab renders two synchronized viewports, a log-scale 1 MHz–10 GHz slider, layer toggles, direct labels, dynamic caption and camera reset. The caption reports that increasing frequency concentrates return current nearer the signal path on a continuous plane, while a split forces detour and increases loop area.

- [ ] **Step 5: Add the Lab to the electromagnetic Lesson**

`course/part-06-fields.js`의 리턴 경로 Lesson에 다음 segment를 넣는다.

```js
{
  kind: "lab",
  id: "return-path-3d",
  title: "연속 기준면과 분할된 기준면 비교",
}
```

- [ ] **Step 6: Run tests and commit**

Run: `npm test`

Expected: all tests PASS.

```bash
git add app/labs/three-d/return-path-lab.js app/labs/registry.js course/part-06-fields.js assets/lab-fallbacks/return-path-continuous-vs-split.png tests/three-d-contract.test.mjs tests/assets.test.mjs
git commit -m "feat: add three dimensional return path lesson"
```

### Task 12: 나머지 3D Lab 세 개

**Files:**
- Create: `app/labs/three-d/field-energy-lab.js`
- Create: `app/labs/three-d/via-transition-lab.js`
- Create: `app/labs/three-d/probe-loop-lab.js`
- Create: `assets/lab-fallbacks/field-energy.png`
- Create: `assets/lab-fallbacks/via-transition.png`
- Create: `assets/lab-fallbacks/probe-loop.png`
- Modify: `app/labs/registry.js`
- Modify: `course/part-06-fields.js`
- Modify: `course/part-07-pcb.js`
- Modify: `course/part-11-measurement.js`
- Modify: `tests/three-d-contract.test.mjs`

- [ ] **Step 1: Add registry expectations**

```js
test("the curriculum includes four spatial 3d labs", () => {
  const ids = ["return-path-3d", "field-energy-3d", "via-transition-3d", "probe-loop-3d"];
  for (const id of ids) {
    const lab = getLab(id);
    assert.equal(lab.kind, "three-d", id);
    assert.ok(lab.fallback?.src, `${id} fallback`);
    assert.equal(typeof lab.mount, "function", `${id} mount`);
    assert.equal(typeof lab.dispose, "function", `${id} dispose`);
  }
});
```

- [ ] **Step 2: Run the test**

Run: `node --test tests/three-d-contract.test.mjs`

Expected: FAIL for the three unimplemented IDs.

- [ ] **Step 3: Generate the three fallback images**

Create separate PNGs with the same white/blue/amber visual language:

- `field-energy.png`: microstrip E/H field and Poynting-vector direction.
- `via-transition.png`: signal via transition with and without adjacent return via.
- `probe-loop.png`: short spring ground versus long flying ground lead.

Inspect each image for current direction, geometry, direct labels and legibility before saving.

- [ ] **Step 4: Implement each interaction**

- `field-energy-3d`: toggle E, H and Poynting vectors; adjust voltage/current phase.
- `via-transition-3d`: move return via distance; show qualitative loop area and discontinuity caption.
- `probe-loop-3d`: adjust ground lead length and edge rate; show loop area and induced-error tendency.

- [ ] **Step 5: Run tests and commit**

Run: `npm test`

Expected: all tests PASS and four 3D Lab IDs are registered.

```bash
git add app/labs/three-d app/labs/registry.js course/part-06-fields.js course/part-07-pcb.js course/part-11-measurement.js assets/lab-fallbacks tests/three-d-contract.test.mjs
git commit -m "feat: complete spatial electromagnetic lab set"
```

### Task 13: 기존 2D Lab을 밝은 inline chart로 이관

**Files:**
- Create: `app/labs/two-d/chart-shell.js`
- Modify: `app/labs/registry.js`
- Modify: `styles/lab.css`
- Modify: `tests/inline-labs.test.mjs`

- [ ] **Step 1: Add a keyboard and numeric-output contract**

```js
test("2d labs expose labelled controls and text readouts", () => {
  for (const id of labIds.filter((item) => !item.endsWith("-3d"))) {
    const lab = getLab(id);
    assert.ok(lab.controls.every((control) => control.label && control.unit !== undefined), id);
    assert.equal(typeof lab.describe, "function", `${id} describe`);
  }
});
```

- [ ] **Step 2: Run the test**

Run: `node --test tests/inline-labs.test.mjs`

Expected: FAIL because legacy configs lack the normalized contract.

- [ ] **Step 3: Normalize the 2D Lab adapter**

`chart-shell.js`는 white plot, gray grid, blue primary series, amber comparison series, explicit axes and legend를 만든다. 모든 range input은 연결된 `output`과 단위를 표시한다. `describe(values)`가 canvas와 동일한 핵심 결과를 텍스트로 출력한다.

- [ ] **Step 4: Run tests and commit**

Run: `npm test`

Expected: all tests PASS.

```bash
git add app/labs/two-d/chart-shell.js app/labs/registry.js styles/lab.css tests/inline-labs.test.mjs
git commit -m "feat: migrate signal labs to bright inline charts"
```

### Task 14: 61개 Lesson visual manifest와 PNG 기술도

**Files:**
- Create: `course/visual-manifest.js`
- Create: `tests/content-depth.test.mjs`
- Create: `assets/generated/*.png`
- Modify: `tests/assets.test.mjs`

- [ ] **Step 1: Write the visual coverage test**

```js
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
```

- [ ] **Step 2: Run the test and record every failing Lesson ID**

Run: `node --test tests/content-depth.test.mjs`

Expected: FAIL and list every Lesson without a diagram or Lab.

- [ ] **Step 3: Create a concrete manifest**

`course/visual-manifest.js` exports one entry per Lesson:

```js
export const visualManifest = {
  "study-map": [{ kind: "diagram", src: "assets/generated/study-map.png", alt: "전하에서 검증까지 이어지는 개념 지도" }],
  "field-energy": [{ kind: "lab", id: "field-energy-3d", alt: "마이크로스트립 장 에너지 3D 실험" }],
  "scope-probe": [{ kind: "lab", id: "probe-loop-3d", alt: "프로브 접지 루프 3D 비교" }],
};
```

실제 파일에는 61개 Lesson ID가 빠짐없이 있어야 한다. 이미 의미 있는 Lab이 있는 Lesson은 Lab entry를 사용하고, 나머지는 개념 관계를 설명하는 PNG entry를 사용한다.

- [ ] **Step 4: Generate diagrams in reviewable batches**

Built-in image generation tool을 사용해 아래 batch 순서로 생성한다.

1. Part 01–03: 좌표계, 단위, 신호, 회로 보존법칙.
2. Part 04–06: 소자, 과도응답, 전자기장.
3. Part 07–09: PCB, SI, PI.
4. Part 10–12: EMC, 계측, 검증.

각 이미지 prompt는 `scientific-educational` 또는 hardware overview용 `diagram-draw style1`을 사용한다. 흰 배경, 검은 본문 라벨, blue/amber 최대 두 강조색, 큰 한국어 라벨, 단일 주제, 정확한 화살표를 요구한다. 각 파일을 원본 해상도로 검사한 뒤 `assets/generated/`에 저장한다.

- [ ] **Step 5: Run tests and commit each batch**

Run after each batch: `node --test tests/assets.test.mjs tests/content-depth.test.mjs`

Expected: missing visual count decreases to zero.

Commit messages:

```bash
git commit -m "assets: add foundations learning diagrams"
git commit -m "assets: add circuits and fields learning diagrams"
git commit -m "assets: add pcb si and pi learning diagrams"
git commit -m "assets: add emc measurement and verification diagrams"
```

## Milestone 3 — Textbook content

### Task 15: 콘텐츠 깊이 자동 감사기

**Files:**
- Create: `scripts/content-audit.mjs`
- Modify: `package.json`
- Modify: `tests/content-depth.test.mjs`
- Modify: `app/content-schema.js`

- [ ] **Step 1: Write failing depth tests**

```js
test("every lesson contains textbook depth metadata", () => {
  for (const lesson of flattenLessons(course)) {
    assert.ok(lesson.learningObjectives?.length >= 3, `${lesson.id} objectives`);
    assert.ok(lesson.sources?.length >= 1, `${lesson.id} sources`);
    assert.ok(lesson.blocks.some((block) => block.type === "formula" && block.conditions?.length), `${lesson.id} formula conditions`);
    assert.ok(lesson.blocks.some((block) => block.type === "measure" && block.segments?.length), `${lesson.id} measurement detail`);
  }
});
```

- [ ] **Step 2: Run and confirm failure**

Run: `node --test tests/content-depth.test.mjs`

Expected: FAIL for lessons lacking objectives, sources, formula conditions or structured measurement details.

- [ ] **Step 3: Extend the schema**

Lesson에 `learningObjectives: string[]`, `sources: {title, url, kind}[]`, 선택적 `safety: string[]`를 추가한다. formula block은 `conditions: string[]`를 요구한다. 공식이 적용되지 않는 orientation Lesson은 `formula.exemptReason`을 명시할 수 있다.

- [ ] **Step 4: Add the audit CLI**

`scripts/content-audit.mjs`는 Part별 Lesson 수, 평균 paragraph 수, visual 수, source 수, safety 경고 수와 오류를 출력하고 오류가 있으면 exit code 1로 끝난다. `package.json`에 `"audit:content": "node scripts/content-audit.mjs"`를 추가한다.

- [ ] **Step 5: Run tests and commit**

Run: `npm run audit:content`

Expected: FAIL with an actionable Lesson ID list; the CLI itself runs without crashing.

```bash
git add scripts/content-audit.mjs package.json app/content-schema.js tests/content-depth.test.mjs
git commit -m "test: define textbook content depth contract"
```

### Task 16: Part 01–03 심화

**Files:**
- Modify: `course/part-01-orientation.js`
- Modify: `course/part-02-signals.js`
- Modify: `course/part-03-circuits.js`
- Modify: `course/helpers.js`

- [ ] **Step 1: Expand every Lesson with the fixed sequence**

각 Lesson에 다음을 추가한다.

- 3~5 learning objectives.
- 3개 이상의 narrative paragraph segment.
- 조건과 단위가 있는 공식 또는 exempt reason.
- PCB 연결 bullet 3개 이상.
- 측정 segment에 장비 연결, 설정, 관찰값, 오차원인.
- checkpoint에 개념·계산·판단 문제.
- 최소 1개 공식 원자료 source.

Part 01은 모델·단위·근사·데이터시트 조건, Part 02는 복소수·dB·미분·푸리에·샘플링, Part 03은 전하·전압·전류·전력·KCL/KVL·등가회로를 다룬다.

- [ ] **Step 2: Run the content audit**

Run: `npm run audit:content -- --parts=1,2,3`

Expected: Part 01–03 report zero depth errors.

- [ ] **Step 3: Run tests and commit**

Run: `npm test`

Expected: all tests PASS.

```bash
git add course/part-01-orientation.js course/part-02-signals.js course/part-03-circuits.js course/helpers.js
git commit -m "content: deepen math signals and circuit foundations"
```

### Task 17: Part 04–06 심화

**Files:**
- Modify: `course/part-04-dynamics.js`
- Modify: `course/part-05-devices.js`
- Modify: `course/part-06-fields.js`

- [ ] **Step 1: Expand passive, active, and field Lessons**

Part 04는 R/C/L 에너지, 과도응답, 임피던스, 공진과 전달함수의 유도를 포함한다. Part 05는 다이오드, MOSFET/BJT, Op Amp와 디지털 I/O의 동작 영역·기생성분·안정성을 포함한다. Part 06은 벡터장, Gauss/Ampère/Faraday, 변위전류, 경계조건, 포인팅 벡터, 파동, 전송선로와 리턴 경로를 연결한다.

전자기학 Lesson에는 “정의 → 장선 직관 → 적분/미분형 관계 → 경계조건 → PCB 구조 → 측정 가능량” 순서를 지킨다.

- [ ] **Step 2: Verify official sources**

대학 공개 교재, NIST 단위 자료, 공식 제조사 application note를 사용한다. 현재 유효한 URL과 문서 제목을 직접 열어 확인하고 `sources`에 기록한다. 생성형 모델을 source로 기록하지 않는다.

- [ ] **Step 3: Run audit, tests, and commit**

Run: `npm run audit:content -- --parts=4,5,6 && npm test`

Expected: Part 04–06 zero depth errors and all tests PASS.

```bash
git add course/part-04-dynamics.js course/part-05-devices.js course/part-06-fields.js
git commit -m "content: deepen devices dynamics and electromagnetics"
```

### Task 18: Part 07–09 심화

**Files:**
- Modify: `course/part-07-pcb.js`
- Modify: `course/part-08-si.js`
- Modify: `course/part-09-pi.js`

- [ ] **Step 1: Expand PCB, SI, and PI Lessons**

Part 07은 재료, 제조, 스택업, 기준면, 비아, 배치·배선과 DFM/DFT를 다룬다. Part 08은 상승시간, 전송선로 조건, 반사, 종단, 손실, 크로스토크와 타이밍을 다룬다. Part 09는 PDN, 목표 임피던스, 실제 커패시터, 안티레조넌스, 디커플링과 regulator loop를 다룬다.

모든 경험식은 geometry, frequency range, dielectric assumption과 근사 오차를 함께 적는다.

- [ ] **Step 2: Run audit, tests, and commit**

Run: `npm run audit:content -- --parts=7,8,9 && npm test`

Expected: Part 07–09 zero depth errors and all tests PASS.

```bash
git add course/part-07-pcb.js course/part-08-si.js course/part-09-pi.js
git commit -m "content: deepen pcb signal and power integrity"
```

### Task 19: Part 10–12 심화와 안전 문구

**Files:**
- Modify: `course/part-10-emc.js`
- Modify: `course/part-11-measurement.js`
- Modify: `course/part-12-verification.js`
- Modify: `tests/content-depth.test.mjs`

- [ ] **Step 1: Add safety contract**

```js
test("measurement and verification lessons carry explicit safety guidance", () => {
  const safetyCritical = flattenLessons(course).filter((lesson) =>
    lesson.partNumber >= 11 && /전원|프로브|전류|ESD|bring-up|고장|열/i.test(`${lesson.title} ${lesson.summary}`));
  for (const lesson of safetyCritical) {
    assert.ok(lesson.safety?.length >= 1, `${lesson.id} safety`);
  }
});
```

- [ ] **Step 2: Expand EMC, measurement, and verification Lessons**

Part 10은 source–path–victim, capacitive/inductive/radiated coupling, common mode, cable, shield, filter와 pre-compliance를 다룬다. Part 11은 scope signal path, bandwidth, sampling, probes, grounding, differential measurement, FFT, noise와 uncertainty를 다룬다. Part 12는 review, power-off checks, current-limited bring-up, interface validation, ESD/EOS, thermal, reliability와 hypothesis-driven debugging을 다룬다.

- [ ] **Step 3: Add explicit safety**

보호접지 scope ground, high-side/floating node, differential probe rating, DMM current terminal, residual energy, reverse powering, current limit, hot surface와 ESD에 조건별 경고를 둔다.

- [ ] **Step 4: Run full audit and commit**

Run: `npm run audit:content && npm test`

Expected: 61 Lesson zero depth/visual/source/safety errors and all tests PASS.

```bash
git add course/part-10-emc.js course/part-11-measurement.js course/part-12-verification.js tests/content-depth.test.mjs
git commit -m "content: deepen emc measurement and verification"
```

## Milestone 4 — Quality and release

### Task 20: 반응형·접근성·성능 계약

**Files:**
- Create: `tests/accessibility-contract.test.mjs`
- Modify: `styles/shell.css`
- Modify: `styles/lesson.css`
- Modify: `styles/three-d.css`
- Modify: `app/labs/three-d/scene-shell.js`

- [ ] **Step 1: Write static accessibility checks**

```js
test("interactive visuals expose fallback text and reduced-motion handling", async () => {
  const scene = await readFile(new URL("../app/labs/three-d/scene-shell.js", import.meta.url), "utf8");
  const css = await readFile(new URL("../styles/three-d.css", import.meta.url), "utf8");
  assert.match(scene, /aria-describedby/);
  assert.match(scene, /prefers-reduced-motion/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)/);
  assert.match(css, /:focus-visible/);
});
```

- [ ] **Step 2: Run the test**

Run: `node --test tests/accessibility-contract.test.mjs`

Expected: FAIL until the contracts are implemented.

- [ ] **Step 3: Implement mobile and accessibility behavior**

At 1180px hide the right outline, at 760px make the Course Navigator a sheet, at 520px stack comparison viewports and move Lab controls into a compact wrapping row. Ensure 44px minimum touch targets, visible focus, no horizontal overflow and static field arrows under reduced motion.

- [ ] **Step 4: Run tests and commit**

Run: `npm test`

Expected: all tests PASS.

```bash
git add tests/accessibility-contract.test.mjs styles/shell.css styles/lesson.css styles/three-d.css app/labs/three-d/scene-shell.js
git commit -m "fix: harden responsive accessible visual learning"
```

### Task 21: 브라우저 기능·시각 QA

**Files:**
- Modify: any files implicated by visible QA defects

- [ ] **Step 1: Start the local site**

Run: `npm run serve`

Expected: the server responds on the configured local port without 404s.

- [ ] **Step 2: Verify core journey in the in-app browser**

At 1440×1024:

1. Open the study map.
2. Expand and collapse Parts.
3. Search for `리턴 경로`.
4. Open the electromagnetic Lesson.
5. Use Page Outline links.
6. Adjust the return-path frequency slider and layer toggles.
7. Rotate, zoom, and reset both 3D views.
8. Mark the Lesson complete and bookmark it.
9. Move to next/previous Lesson.

Expected: controls work, URL updates, state persists and the console has no warning/error.

- [ ] **Step 3: Compare against the selected design image**

Capture the prototype at 1440×1024. Put the selected reference image and prototype screenshot into the same comparison input. Check typography scale, column widths, border density, radii, whitespace, sidebar hierarchy and inline Lab placement. Fix visible discrepancies and recapture until the layout reads as the same design direction.

- [ ] **Step 4: Verify responsive sizes**

Check 1280×800, 1024×768, 768×1024 and 390×844. Expected: no horizontal overflow, Course Navigator remains reachable, outline collapses, Lab controls remain usable and equations do not clip.

- [ ] **Step 5: Commit fixes**

```bash
git add index.html app styles course assets tests
git commit -m "fix: polish reader layout after visual qa"
```

### Task 22: 전체 검증과 문서

**Files:**
- Modify: `README.md`
- Modify: `.github/workflows/pages.yml` if build/vendor checks are missing

- [ ] **Step 1: Document the finished learning system**

README에 12 Part, 61 Lesson, inline 2D/3D Labs, WebGL fallback, 로컬 실행, 콘텐츠 audit, 테스트, 출처·안전 원칙과 GitHub Pages URL을 설명한다.

- [ ] **Step 2: Make CI deterministic**

Workflow는 다음을 실행해야 한다.

```yaml
- uses: actions/setup-node@v4
  with:
    node-version: 22
    cache: npm
- run: npm ci
- run: npm run vendor:three
- run: npm run audit:content
- run: npm test
```

검증 후 repository root를 Pages artifact로 업로드한다.

- [ ] **Step 3: Run the final local gate**

Run:

```powershell
npm ci
npm run vendor:three
npm run audit:content
npm test
git diff --check
git status --short
```

Expected: audit and tests PASS, diff check prints nothing, and only intended README/workflow changes remain.

- [ ] **Step 4: Commit**

```bash
git add README.md .github/workflows/pages.yml package.json package-lock.json
git commit -m "docs: document light 3d study studio"
```

### Task 23: GitHub Pages release

**Files:**
- No source edits unless release verification finds a defect.

- [ ] **Step 1: Push the verified branch**

Run: `git push origin HEAD:main`

Expected: the remote main branch advances to the verified commit.

- [ ] **Step 2: Wait for Pages workflow**

Use GitHub Actions status and wait until the Pages deployment run is `completed/success`.

- [ ] **Step 3: Verify the public URL**

Open `https://woolearning.github.io/pcb-hw-study-studio/` in the in-app browser. Hard-refresh once, open a deep Lesson hash directly, run search, open one 2D Lab and one 3D Lab, and inspect console logs.

Expected: no stale dark theme, no missing module/asset, no cross-origin error and no console warning/error.

- [ ] **Step 4: Record release**

Update the release verification note in README only if the current deployment date or behavior differs from its documented state. Commit and repeat the workflow when a correction is needed.

## Final acceptance gate

Run:

```powershell
npm run audit:content
npm test
git diff --check
git status --short --branch
```

Confirm:

- 12 Part and exactly 61 Lesson are present.
- Every Lesson has at least one meaningful visual.
- The spatial 3D Lab IDs are `return-path-3d`, `field-energy-3d`, `via-transition-3d`, and `probe-loop-3d`.
- At least 12 total interactive Labs are registered.
- Every 3D Lab has a reviewed PNG fallback and text explanation.
- Every Lesson includes objectives, sources, formula conditions or an explicit exemption, PCB connection, measurement guidance and checkpoints.
- Safety-critical measurement and bring-up Lessons include explicit warnings.
- Desktop and mobile visual QA match the selected light 1+3 design direction.
- Public GitHub Pages deployment succeeds.
