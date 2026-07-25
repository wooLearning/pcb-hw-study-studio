# PCB HW Study Studio V2 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers-executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 기존 가이드를 완전히 제거하고 회로이론부터 보드 검증까지 원리·시각화·인터랙티브 실험으로 연결하는 새 한국어 HTML 교재를 제작해 GitHub Pages에 배포한다.

**Architecture:** 빌드 과정이 없는 HTML/CSS/ES Modules 정적 사이트로 구성한다. 12개 Part의 구조화된 콘텐츠와 공통 렌더러, 상태·검색·라우팅 모듈, 독립적인 Canvas/SVG Lab 모듈을 분리하고 Node 내장 테스트로 스키마·계산·상호작용 계약을 검증한다.

**Tech Stack:** HTML5, CSS3, vanilla JavaScript ES Modules, Canvas 2D, SVG, Node.js `node:test`, in-app browser QA, GitHub Pages

---

## File Map

```text
.
├── index.html
├── 404.html
├── .nojekyll
├── package.json
├── README.md
├── .github/workflows/pages.yml
├── styles/
│   ├── tokens.css
│   ├── shell.css
│   ├── lesson.css
│   ├── lab.css
│   └── print.css
├── app/
│   ├── bootstrap.js
│   ├── content-schema.js
│   ├── router.js
│   ├── search.js
│   ├── store.js
│   ├── render/
│   │   ├── shell.js
│   │   ├── lesson.js
│   │   ├── blocks.js
│   │   └── lab.js
│   └── labs/
│       ├── math.js
│       ├── registry.js
│       ├── db-scale.js
│       ├── rc-transient.js
│       ├── rlc-response.js
│       ├── harmonic-builder.js
│       ├── reflection-line.js
│       ├── crosstalk.js
│       ├── probe-loading.js
│       ├── aliasing.js
│       ├── capacitor-impedance.js
│       ├── pdn-target.js
│       ├── common-mode.js
│       └── debug-tree.js
├── course/
│   ├── manifest.js
│   ├── part-01-orientation.js
│   ├── part-02-math-signals.js
│   ├── part-03-circuit-foundations.js
│   ├── part-04-energy-dynamics.js
│   ├── part-05-active-interfaces.js
│   ├── part-06-fields-propagation.js
│   ├── part-07-pcb-system.js
│   ├── part-08-signal-integrity.js
│   ├── part-09-power-integrity.js
│   ├── part-10-emc.js
│   ├── part-11-measurement-lab.js
│   ├── part-12-verification-debug.js
│   └── tools-reference.js
├── assets/
│   ├── diagrams/
│   └── icons/
└── tests/
    ├── static-site.test.mjs
    ├── content-schema.test.mjs
    ├── content-completeness.test.mjs
    ├── search.test.mjs
    ├── store.test.mjs
    ├── lab-math.test.mjs
    └── render.test.mjs
```

## Task 1: 안전한 초기화와 새 정적 셸

**Files:**
- Remove: 기존 `.github`, `assets`, `content`, `scripts`, `styles`, `tests`
- Remove: 기존 `index.html`, `404.html`, `.nojekyll`, `package.json`, `README.md`
- Remove: 기존 V1 설계·계획·작업 기록
- Preserve: `.git`, `.worktrees`, `docs/superpowers/specs/2026-07-25-pcb-hw-study-studio-v2-design.md`, this plan
- Create: `package.json`
- Create: `tests/static-site.test.mjs`
- Create: `index.html`

- [ ] **Step 1: 삭제 대상을 절대경로로 확인**

```powershell
$projectRoot = (Resolve-Path '.').Path
$expectedRoot = 'C:\Users\user\Desktop\MAIN_ing\30_Resources\03_Books\HW'
if ($projectRoot -ne $expectedRoot) { throw "Unexpected project root: $projectRoot" }
git status --short
git worktree list
```

Expected: root가 정확히 일치하고 `.git`, `.worktrees`, V2 명세와 계획이 존재한다.

- [ ] **Step 2: 명시한 기존 구현만 삭제**

```powershell
$directories = @(
  '.github','assets','content','scripts','styles','tests',
  '.planning/2026-07-25-pcb-hw-study-guide'
)
$files = @(
  'index.html','404.html','.nojekyll','package.json','README.md',
  'docs/superpowers/specs/2026-07-25-pcb-hw-study-guide-design.md',
  'docs/superpowers/plans/2026-07-25-pcb-hw-study-guide.md'
)
foreach ($relative in $directories) {
  $target = Join-Path $projectRoot $relative
  if ((Test-Path -LiteralPath $target) -and $target.StartsWith($projectRoot + [IO.Path]::DirectorySeparatorChar)) {
    Remove-Item -LiteralPath $target -Recurse -Force
  }
}
foreach ($relative in $files) {
  $target = Join-Path $projectRoot $relative
  if (Test-Path -LiteralPath $target) { Remove-Item -LiteralPath $target -Force }
}
```

Expected: `.git`, `.worktrees`, `docs`는 남고 기존 웹 구현은 사라진다.

- [ ] **Step 3: 새 셸 계약의 실패 테스트 작성**

```js
// tests/static-site.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

test("new study studio shell exposes course, lesson and lab landmarks", async () => {
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  for (const marker of [
    'id="course-rail"',
    'id="lesson-stage"',
    'id="lab-dock"',
    'id="command-search"',
    'src="app/bootstrap.js"',
  ]) assert.ok(html.includes(marker), `missing ${marker}`);
});
```

- [ ] **Step 4: 실패 확인**

Run: `node --test tests/static-site.test.mjs`
Expected: FAIL with `ENOENT` for `index.html`.

- [ ] **Step 5: 최소 새 셸과 패키지 구현**

```json
{
  "name": "pcb-hw-study-studio",
  "version": "2.0.0",
  "private": true,
  "type": "module",
  "scripts": {
    "test": "node --test tests/*.test.mjs",
    "serve": "python -m http.server 4173"
  }
}
```

`index.html`은 `header`, `nav#course-rail`, `main#lesson-stage`, `aside#lab-dock`, `dialog#command-search`와 `app/bootstrap.js` 모듈을 포함한다.

- [ ] **Step 6: 셸 테스트 통과**

Run: `npm test`
Expected: 1 test PASS.

## Task 2: 콘텐츠 스키마와 12 Part 매니페스트

**Files:**
- Create: `app/content-schema.js`
- Create: `course/manifest.js`
- Create: `tests/content-schema.test.mjs`

- [ ] **Step 1: 스키마 실패 테스트 작성**

```js
import test from "node:test";
import assert from "node:assert/strict";
import { validateCourse, flattenLessons } from "../app/content-schema.js";

const valid = [{
  id: "orientation",
  number: "01",
  title: "Orientation",
  lessons: [{ id: "study-map", title: "전체 지도", summary: "과목 연결", blocks: [] }],
}];

test("valid course flattens in reading order", () => {
  assert.deepEqual(flattenLessons(valid).map(({ id }) => id), ["study-map"]);
});

test("duplicate lesson ids fail closed", () => {
  assert.throws(() => validateCourse([...valid, { ...valid[0], id: "copy" }]), /duplicate lesson id/);
});
```

- [ ] **Step 2: 실패 확인**

Run: `node --test tests/content-schema.test.mjs`
Expected: FAIL with `ERR_MODULE_NOT_FOUND`.

- [ ] **Step 3: 스키마 구현**

```js
export function validateCourse(parts) {
  if (!Array.isArray(parts) || !parts.length) throw new TypeError("course requires parts");
  const ids = new Set();
  for (const part of parts) {
    if (!part.id || !part.number || !part.title || !Array.isArray(part.lessons)) {
      throw new TypeError("invalid part");
    }
    for (const lesson of part.lessons) {
      if (!lesson.id || !lesson.title || !lesson.summary || !Array.isArray(lesson.blocks)) {
        throw new TypeError(`invalid lesson in ${part.id}`);
      }
      if (ids.has(lesson.id)) throw new Error(`duplicate lesson id: ${lesson.id}`);
      ids.add(lesson.id);
    }
  }
  return parts;
}

export const flattenLessons = (parts) =>
  validateCourse(parts).flatMap((part) =>
    part.lessons.map((lesson) => ({ ...lesson, partId: part.id, partTitle: part.title }))
  );
```

`course/manifest.js`는 12개 Part를 정확한 순서로 import하고 export한다.

- [ ] **Step 4: 통과 확인**

Run: `npm test`
Expected: 스키마와 셸 테스트 PASS.

## Task 3: 새 디자인 시스템과 반응형 Course Shell

**Files:**
- Create: `styles/tokens.css`
- Create: `styles/shell.css`
- Create: `styles/lesson.css`
- Create: `styles/lab.css`
- Create: `styles/print.css`
- Create: `app/render/shell.js`
- Modify: `index.html`
- Create: `tests/render.test.mjs`

- [ ] **Step 1: 셸 렌더 계약 테스트 작성**

```js
import test from "node:test";
import assert from "node:assert/strict";
import { renderCourseRail } from "../app/render/shell.js";

test("course rail groups lessons beneath their part", () => {
  const html = renderCourseRail([{ id:"p", number:"01", title:"Part", lessons:[
    { id:"l", title:"Lesson", summary:"S", blocks:[] }
  ]}]);
  assert.match(html, /data-part-id="p"/);
  assert.match(html, /href="#\/lesson\/l"/);
});
```

- [ ] **Step 2: 실패 확인**

Run: `node --test tests/render.test.mjs`
Expected: FAIL with missing `shell.js`.

- [ ] **Step 3: 토큰과 레이아웃 구현**

`tokens.css`는 navy/charcoal 배경, ivory lesson surface, phosphor green, amber, signal cyan, coral 경고색과 AA 대비를 정의한다.
`shell.css`는 데스크톱 `280px minmax(0,1fr) 340px`, 태블릿 2열, 800px 이하 단일 열과 off-canvas Course Rail/하단 Lab Sheet를 구현한다.
`print.css`는 탐색 UI를 숨기고 모든 Lesson을 연속 인쇄한다.

- [ ] **Step 4: 렌더러 구현**

```js
export function renderCourseRail(parts) {
  return parts.map((part) => `
    <section class="course-part" data-part-id="${part.id}">
      <button class="part-toggle" aria-expanded="true">
        <span>${part.number}</span><strong>${part.title}</strong>
      </button>
      <div class="part-lessons">
        ${part.lessons.map((lesson) =>
          `<a href="#/lesson/${lesson.id}" data-lesson-link="${lesson.id}">${lesson.title}</a>`
        ).join("")}
      </div>
    </section>`).join("");
}
```

- [ ] **Step 5: 통과 확인**

Run: `npm test`
Expected: 모든 테스트 PASS.

## Task 4: 라우팅, 검색, 북마크와 진행률

**Files:**
- Create: `app/router.js`
- Create: `app/search.js`
- Create: `app/store.js`
- Create: `tests/search.test.mjs`
- Create: `tests/store.test.mjs`

- [ ] **Step 1: 검색·상태 실패 테스트 작성**

```js
import test from "node:test";
import assert from "node:assert/strict";
import { searchLessons } from "../app/search.js";
import { createStudyStore } from "../app/store.js";

test("search matches Korean and English aliases", () => {
  const rows = [{ id:"return-path", title:"리턴 경로", summary:"", searchText:"return path 귀환 전류" }];
  assert.equal(searchLessons(rows, "RETURN path")[0].id, "return-path");
});

test("study store toggles bookmarks without duplicates", () => {
  const store = createStudyStore({ getItem:()=>null, setItem:()=>{} });
  store.toggleBookmark("a");
  store.toggleBookmark("a");
  assert.deepEqual(store.snapshot().bookmarks, []);
});
```

- [ ] **Step 2: 실패 확인**

Run: `node --test tests/search.test.mjs tests/store.test.mjs`
Expected: missing module failures.

- [ ] **Step 3: 기능 구현**

라우터는 `#/lesson/<id>`와 `#/tools/<id>`를 파싱하고 알 수 없는 ID를 첫 Lesson으로 복구한다.
검색은 NFKC, 한글/영문 소문자화와 모든 검색어 일치를 사용한다.
스토어는 `pcb-studio:v2` 키 아래 `read`, `bookmarks`, `theme`, `lastLesson`을 저장하고 storage 실패 시 메모리로 동작한다.

- [ ] **Step 4: 통과 확인**

Run: `npm test`
Expected: 검색·상태와 기존 테스트 PASS.

## Task 5: Lesson 블록 렌더러와 Lab Dock

**Files:**
- Create: `app/render/blocks.js`
- Create: `app/render/lesson.js`
- Create: `app/render/lab.js`
- Create: `app/labs/registry.js`
- Modify: `tests/render.test.mjs`

- [ ] **Step 1: Lesson 블록 실패 테스트 추가**

```js
import { renderLesson } from "../app/render/lesson.js";

test("lesson renders question, formulas, failure lens and lab mount", () => {
  const html = renderLesson({
    id:"x", title:"X", summary:"S", partTitle:"P",
    blocks:[
      { type:"question", text:"왜?" },
      { type:"formula", expression:"V=IR", variables:[["V","전압 [V]"]] },
      { type:"failure", wrong:"항상", correct:"조건부" },
      { type:"lab", lab:"db-scale" },
    ],
  });
  for (const marker of ["lesson-question","formula-panel","failure-lens","data-lab-id=\"db-scale\""]) {
    assert.match(html, new RegExp(marker));
  }
});
```

- [ ] **Step 2: 실패 확인**

Run: `node --test tests/render.test.mjs`
Expected: missing `lesson.js`.

- [ ] **Step 3: 블록 렌더러 구현**

지원 타입은 `question`, `answer`, `prose`, `formula`, `diagram`, `compare`, `measurement`, `failure`, `warning`, `lab`, `checkpoint`, `sources`로 고정한다. 모든 HTML 삽입 문자열은 작성자가 관리하는 정적 콘텐츠에만 허용하고 URL은 `https:`만 렌더한다.

- [ ] **Step 4: 통과 확인**

Run: `npm test`
Expected: 렌더 테스트 PASS.

## Task 6: Lab 수학 코어와 첫 6개 실험

**Files:**
- Create: `app/labs/math.js`
- Create: `app/labs/db-scale.js`
- Create: `app/labs/rc-transient.js`
- Create: `app/labs/rlc-response.js`
- Create: `app/labs/harmonic-builder.js`
- Create: `app/labs/reflection-line.js`
- Create: `app/labs/aliasing.js`
- Create: `tests/lab-math.test.mjs`

- [ ] **Step 1: 수학 실패 테스트 작성**

```js
import test from "node:test";
import assert from "node:assert/strict";
import { dbVoltage, rcValue, reflection, aliasFrequency } from "../app/labs/math.js";

test("lab math returns engineering reference values", () => {
  assert.ok(Math.abs(dbVoltage(2) - 6.0206) < 1e-3);
  assert.ok(Math.abs(rcValue(0, 1, 1) - 0.63212) < 1e-4);
  assert.equal(reflection(50, 50), 0);
  assert.equal(aliasFrequency(900, 1000), 100);
});
```

- [ ] **Step 2: 실패 확인**

Run: `node --test tests/lab-math.test.mjs`
Expected: missing `math.js`.

- [ ] **Step 3: 순수 함수 구현**

```js
const positive = (value, name) => {
  const number = Number(value);
  if (!Number.isFinite(number) || number <= 0) throw new RangeError(`${name} must be positive`);
  return number;
};

export const dbVoltage = (ratio) => 20 * Math.log10(positive(ratio, "ratio"));
export const rcValue = (initial, final, tauCount) =>
  final + (initial - final) * Math.exp(-positive(tauCount, "tauCount"));
export const reflection = (load, line) =>
  (positive(load, "load") - positive(line, "line")) /
  (positive(load, "load") + positive(line, "line"));
export const aliasFrequency = (signal, sample) => {
  const fs = positive(sample, "sample");
  const f = Math.abs(Number(signal));
  const folded = f % fs;
  return Math.min(folded, fs - folded);
};
```

- [ ] **Step 4: Canvas 실험 구현**

각 실험은 `mount(container, initialState)`와 `destroy()`를 제공한다. 슬라이더·숫자 입력은 연결하고 Canvas 옆에 현재 수치와 해석 문장을 출력한다. `prefers-reduced-motion`에서는 자동 애니메이션 없이 입력 변화에만 다시 그린다.

- [ ] **Step 5: 통과 확인**

Run: `npm test`
Expected: Lab 수학과 전체 테스트 PASS.

## Task 7: Orientation부터 Energy Dynamics까지 작성

**Files:**
- Create: `course/part-01-orientation.js`
- Create: `course/part-02-math-signals.js`
- Create: `course/part-03-circuit-foundations.js`
- Create: `course/part-04-energy-dynamics.js`
- Create: `tests/content-completeness.test.mjs`

- [ ] **Step 1: 범위 실패 테스트 작성**

```js
test("foundation sequence covers units, spectra, conservation and dynamics", () => {
  const ids = new Set(flattenLessons(course).map(({ id }) => id));
  for (const id of [
    "study-map","units-dimensions","log-db","complex-phase","fourier-spectrum",
    "charge-voltage-current","kcl-kvl","thevenin-norton","capacitor-inductor",
    "rc-rl-transient","rlc-resonance","transfer-function"
  ]) assert.ok(ids.has(id), `missing ${id}`);
});
```

- [ ] **Step 2: 실패 확인**

Run: `node --test tests/content-completeness.test.mjs`
Expected: missing Lesson assertions.

- [ ] **Step 3: 4개 Part 작성**

각 Part는 5~6개 Lesson으로 작성한다. 모든 Lesson은 question/answer, prose, formula 또는 diagram, PCB 연결, measurement 또는 failure, checkpoint를 포함한다. `log-db`, `rc-rl-transient`, `rlc-resonance`, `fourier-spectrum`에는 해당 Lab을 연결한다.

- [ ] **Step 4: 통과 확인**

Run: `npm test`
Expected: 기초 범위 테스트 PASS.

## Task 8: 능동소자·전자기학·PCB·SI 작성

**Files:**
- Create: `course/part-05-active-interfaces.js`
- Create: `course/part-06-fields-propagation.js`
- Create: `course/part-07-pcb-system.js`
- Create: `course/part-08-signal-integrity.js`
- Create: `assets/diagrams/*.svg`
- Modify: `tests/content-completeness.test.mjs`

- [ ] **Step 1: 범위 실패 테스트 추가**

필수 ID는 `diode`, `mosfet`, `op-amp-feedback`, `digital-io`, `electric-field`, `magnetic-field`, `energy-flow`, `return-path`, `pcb-materials`, `stackup-reference`, `placement-routing`, `rise-time`, `transmission-line`, `reflection-termination`, `loss-dispersion`, `crosstalk-timing`이다.

- [ ] **Step 2: 실패 확인**

Run: `node --test tests/content-completeness.test.mjs`
Expected: 필수 ID 누락 실패.

- [ ] **Step 3: 콘텐츠와 새 도해 작성**

도해는 필드/에너지 흐름, 리턴 경로, 스택업, 레이어 전환, 진행파·반사, 손실·분산, 크로스토크를 새 SVG 언어로 제작한다. 기존 자산은 복사하지 않는다.

- [ ] **Step 4: 통과 확인**

Run: `npm test`
Expected: 범위와 자산 존재 테스트 PASS.

## Task 9: PI·EMC·Measurement·Verification 작성

**Files:**
- Create: `course/part-09-power-integrity.js`
- Create: `course/part-10-emc.js`
- Create: `course/part-11-measurement-lab.js`
- Create: `course/part-12-verification-debug.js`
- Create: `course/tools-reference.js`
- Create: remaining `app/labs/*.js`
- Modify: `tests/content-completeness.test.mjs`

- [ ] **Step 1: 범위·안전 실패 테스트 추가**

필수 ID는 `target-impedance`, `real-capacitor`, `decoupling-layout`, `control-loop`, `source-path-victim`, `common-differential`, `coupling-filtering`, `precompliance`, `scope-chain`, `probe-grounding`, `sampling-fft`, `noise-uncertainty`, `pre-power`, `controlled-bringup`, `interfaces`, `esd-eos`, `thermal-derating`, `debug-loop`이다.

안전 테스트는 `보호접지`, `차동 프로브`, `전류 모드`, `잔류 에너지`, `역전원`, `손목밴드`를 요구한다.

- [ ] **Step 2: 실패 확인**

Run: `node --test tests/content-completeness.test.mjs`
Expected: 범위·안전 키워드 실패.

- [ ] **Step 3: 콘텐츠·실험·도구 작성**

`capacitor-impedance`, `pdn-target`, `common-mode`, `probe-loading`, `debug-tree` Lab을 연결한다. Tools에는 공식 치트시트, 용어집, 측정 체크리스트, 공식 참고자료를 제공한다.

- [ ] **Step 4: 통과 확인**

Run: `npm test`
Expected: 전체 콘텐츠·안전 테스트 PASS.

## Task 10: 인앱 ChatGPT 감수와 공식 원자료 교차검증

**Files:**
- Modify: `course/*.js`
- Modify: `course/tools-reference.js`
- Create/Modify: `.planning/2026-07-25-pcb-hw-study-studio-v2/findings.md`

- [ ] **Step 1: ChatGPT 반례 감수**

12개 Part의 목차와 핵심 주장 목록을 인앱 ChatGPT에 제공하고 누락, 반례, 초심자 오해와 계측 안전 위험을 수집한다. 응답 자체를 출처로 사용하지 않는다.

- [ ] **Step 2: 공식 원자료 대조**

계측은 Tektronix/Keysight/Rohde & Schwarz, PCB·SI/PI는 TI/Analog Devices/Intel/NXP, 안전과 규격은 제조사 매뉴얼과 적용 규격 원문을 우선한다. 각 주장에 `적용 조건 / 근거 URL / 채택 여부`를 findings에 기록한다.

- [ ] **Step 3: 도해 시안 검토**

필드·리턴·전송선로·EMC 도해는 직접 SVG와 이미지 생성 시안을 비교한다. 기술 정확성 40, 즉시성 25, 축소 가독성 15, 본문 연결 10, 시각 완성도 10으로 평가하고 높은 후보만 사용한다.

- [ ] **Step 4: 콘텐츠 테스트 재실행**

Run: `npm test`
Expected: 전체 PASS.

## Task 11: 브라우저 기능·시각·접근성 QA

**Files:**
- Modify: `styles/*.css`
- Modify: `app/**/*.js`
- Modify: `course/*.js`

- [ ] **Step 1: 4개 viewport 점검**

`1440×1000`, `1024×768`, `768×1024`, `390×844`에서 Course Rail, Lesson, Lab Dock/Sheet, 표·수식·Canvas의 가로 넘침을 검사한다.

- [ ] **Step 2: 상호작용 점검**

검색, hash 직접 진입, 이전/다음, 읽음, 북마크, 테마, Lab 초기화, 체크포인트와 인쇄 모드를 확인한다.

- [ ] **Step 3: 접근성 점검**

skip link, Tab 순서, drawer/dialog focus 복귀, Escape 닫기, Canvas 대체 설명, 대비와 reduced-motion을 확인한다.

- [ ] **Step 4: 콘솔과 전체 테스트 확인**

Run: `npm test`
Expected: 모든 테스트 PASS, 브라우저 warning/error 0.

Run: `git diff --check`
Expected: exit 0.

## Task 12: GitHub Pages 저장소 생성·배포

**Files:**
- Create: `.github/workflows/pages.yml`
- Create: `.nojekyll`
- Create: `404.html`
- Create: `README.md`
- Modify: `tests/static-site.test.mjs`

- [ ] **Step 1: Pages 파일 실패 테스트 추가**

```js
test("GitHub Pages deployment files use project-relative assets", async () => {
  const [index, fallback, workflow] = await Promise.all([
    readFile(new URL("../index.html", import.meta.url), "utf8"),
    readFile(new URL("../404.html", import.meta.url), "utf8"),
    readFile(new URL("../.github/workflows/pages.yml", import.meta.url), "utf8"),
  ]);
  assert.doesNotMatch(index, /(?:src|href)="\/(?!\/)/);
  assert.match(fallback, /sessionStorage/);
  assert.match(workflow, /actions\/deploy-pages/);
});
```

- [ ] **Step 2: 실패 확인**

Run: `node --test tests/static-site.test.mjs`
Expected: missing Pages files.

- [ ] **Step 3: Pages 배포 파일 구현**

Workflow는 `actions/checkout`, `actions/configure-pages`, `actions/upload-pages-artifact`, `actions/deploy-pages`를 사용한다. `404.html`은 현재 project path/hash를 `sessionStorage`에 보존하고 `index.html`로 복귀한다.

- [ ] **Step 4: 최종 검증**

Run: `npm test`
Expected: 모든 테스트 PASS.

Run: `rg -n '(src|href)="/' index.html 404.html app course styles`
Expected: no matches.

- [ ] **Step 5: GitHub 원격과 Pages 배포**

GitHub 연결을 사용해 `pcb-hw-study-studio` 저장소를 생성하거나 사용 가능한 동일 목적 저장소를 확인한다. 현재 브랜치를 push하고 Pages를 GitHub Actions source로 활성화한다. Workflow가 성공 상태가 될 때까지 확인한다.

- [ ] **Step 6: 공개 URL 검증**

최종 `https://<owner>.github.io/pcb-hw-study-studio/`에서 첫 Lesson, 직접 hash 진입, CSS/JS/도해와 Lab 동작을 확인한다.

## Completion Criteria

- 기존 구현 자산을 재사용하지 않은 새 V2 사이트다.
- 12개 Part, 56~64개 Lesson과 최소 10개 인터랙티브 Lab이 있다.
- 새 SVG/Canvas 시각화가 핵심 개념을 설명한다.
- 검색, 관련 개념, 진도, 북마크, 체크포인트, 인쇄와 모바일 Lab Sheet가 동작한다.
- 공식 원자료와 인앱 ChatGPT 감수 결과가 적용 조건별로 검토됐다.
- 자동 테스트, 4개 viewport, 접근성, 콘솔과 상대경로 검증이 통과한다.
- GitHub Pages workflow가 성공하고 공개 `github.io` 링크가 동작한다.
