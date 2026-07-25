# PCB HW Study Guide Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers-subagent-driven-development (recommended) or superpowers-executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 회로이론부터 PCB, SI/PI, EMC, 계측, 보드 검증까지 근본 원리와 실제 현상을 연결하는 고품질 한국어 정적 학습 사이트를 만든다.

**Architecture:** 빌드 과정이 없는 HTML/CSS/ES Modules 구조로 GitHub Pages 하위 경로에서도 동작하게 한다. 장별 콘텐츠는 구조화된 JavaScript 데이터로 분리하고, 공통 렌더러가 목차·검색·진행률·복습 UI를 생성한다. 핵심 도해는 독립 SVG로 제작하고 기술적 정확성, 축소 가독성, 접근성을 검수한다.

**Tech Stack:** HTML5, CSS3, vanilla JavaScript ES modules, SVG, Node.js `node:test`, in-app browser visual QA

---

## File Map

```text
.
├── index.html                         # 시맨틱 사이트 셸과 접근성 기본 구조
├── 404.html                           # GitHub Pages 진입 복구
├── package.json                       # 로컬 서버·테스트 명령
├── README.md                          # 사용법과 GitHub Pages 배포법
├── assets/
│   └── diagrams/                      # 독립형 접근 가능 SVG 도해
├── content/
│   ├── foundations.js                 # 학습 지도·회로이론
│   ├── electromagnetics-pcb.js        # 전자기학·PCB 기초
│   ├── integrity-emc.js               # SI·PI·EMC
│   ├── measurement-debug.js           # 계측·보드 검증
│   └── references.js                  # 용어·공식·출처
├── scripts/
│   ├── app.js                         # 초기화 및 이벤트 조립
│   ├── content-model.js               # 스키마 검증·색인·경로 처리
│   ├── render.js                      # 콘텐츠와 탐색 UI 렌더링
│   ├── search.js                      # 정규화·검색·결과 순위
│   ├── progress.js                    # localStorage 진행률
│   └── calculators.js                 # RC·대역폭·반사 계산
├── styles/
│   ├── tokens.css                     # 색·타입·간격 토큰
│   ├── layout.css                     # 반응형 셸
│   └── components.css                 # 카드·도해·퀴즈·검색 UI
└── tests/
    ├── content-model.test.mjs
    ├── search.test.mjs
    ├── calculators.test.mjs
    └── static-site.test.mjs
```

### Task 1: 정적 사이트 골격과 자동 검증 기반

**Files:**
- Create: `package.json`
- Create: `index.html`
- Create: `tests/static-site.test.mjs`

- [ ] **Step 1: 필수 문서 구조가 없을 때 실패하는 테스트 작성**

```js
// tests/static-site.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

test("index has semantic application landmarks", async () => {
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  for (const marker of ["<header", "<nav", "<main", "id=\"search-input\"", "id=\"chapter-view\""]) {
    assert.ok(html.includes(marker), `missing ${marker}`);
  }
});
```

- [ ] **Step 2: 테스트를 실행해 파일 부재 실패 확인**

Run: `node --test tests/static-site.test.mjs`  
Expected: FAIL with `ENOENT: no such file or directory, open ...index.html`

- [ ] **Step 3: 패키지 명령과 시맨틱 HTML 셸 구현**

```json
{
  "name": "pcb-hw-study-guide",
  "private": true,
  "type": "module",
  "scripts": {
    "test": "node --test tests/*.test.mjs",
    "serve": "python -m http.server 4173"
  }
}
```

`index.html`에는 skip link, `<header>`, `<nav aria-label="학습 목차">`, `<main id="chapter-view">`, 검색 dialog, 우측 페이지 목차, 모바일 drawer backdrop을 만든다. 모든 CSS/JS 경로는 `/`로 시작하지 않는 상대 경로를 사용한다.

- [ ] **Step 4: 테스트 통과 확인**

Run: `npm test`  
Expected: PASS `index has semantic application landmarks`

- [ ] **Step 5: 골격 커밋**

```powershell
git add package.json index.html tests/static-site.test.mjs
git commit -m "feat: scaffold static study guide"
```

### Task 2: 콘텐츠 모델과 안전한 색인

**Files:**
- Create: `scripts/content-model.js`
- Create: `tests/content-model.test.mjs`
- Create: `content/foundations.js`

- [ ] **Step 1: 중복 ID와 누락 필드를 잡는 실패 테스트 작성**

```js
// tests/content-model.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { validateParts, flattenChapters } from "../scripts/content-model.js";

const valid = [{
  id: "part-0",
  title: "학습 지도",
  chapters: [{ id: "map", title: "개념 지도", summary: "전체 흐름", blocks: [] }]
}];

test("valid content flattens in reading order", () => {
  assert.deepEqual(flattenChapters(valid).map((item) => item.id), ["map"]);
});

test("duplicate chapter ids are rejected", () => {
  assert.throws(() => validateParts([...valid, {
    id: "part-1", title: "중복", chapters: [valid[0].chapters[0]]
  }]), /duplicate chapter id: map/);
});
```

- [ ] **Step 2: 테스트 실패 확인**

Run: `node --test tests/content-model.test.mjs`  
Expected: FAIL with `ERR_MODULE_NOT_FOUND`

- [ ] **Step 3: 모델 구현**

```js
// scripts/content-model.js
export function validateParts(parts) {
  const ids = new Set();
  for (const part of parts) {
    if (!part.id || !part.title || !Array.isArray(part.chapters)) {
      throw new TypeError("part requires id, title, chapters");
    }
    for (const chapter of part.chapters) {
      if (!chapter.id || !chapter.title || !chapter.summary || !Array.isArray(chapter.blocks)) {
        throw new TypeError(`invalid chapter in ${part.id}`);
      }
      if (ids.has(chapter.id)) throw new Error(`duplicate chapter id: ${chapter.id}`);
      ids.add(chapter.id);
    }
  }
  return parts;
}

export function flattenChapters(parts) {
  return validateParts(parts).flatMap((part) =>
    part.chapters.map((chapter) => ({ ...chapter, partId: part.id, partTitle: part.title }))
  );
}
```

`content/foundations.js`는 `part-0`, `part-1`의 첫 장을 실제 내용으로 작성해 렌더러가 사용할 기준 샘플을 제공한다.

- [ ] **Step 4: 모델 테스트 통과 확인**

Run: `node --test tests/content-model.test.mjs`  
Expected: 2 tests PASS

- [ ] **Step 5: 콘텐츠 모델 커밋**

```powershell
git add scripts/content-model.js tests/content-model.test.mjs content/foundations.js
git commit -m "feat: add validated chapter content model"
```

### Task 3: 반응형 디자인 시스템과 읽기 화면

**Files:**
- Create: `styles/tokens.css`
- Create: `styles/layout.css`
- Create: `styles/components.css`
- Create: `scripts/render.js`
- Modify: `index.html`

- [ ] **Step 1: 디자인 토큰과 테마 정의**

`tokens.css`에 `--ink`, `--muted`, `--surface`, `--accent`, `--formula`, `--warning`, 4px 기반 간격, 본문 최대 폭 74ch를 정의한다. `html[data-theme="dark"]`는 색 대비 4.5:1 이상을 유지한다.

- [ ] **Step 2: 3열 데스크톱·1열 모바일 레이아웃 구현**

`layout.css`는 `280px minmax(0, 1fr) 240px` 그리드를 사용한다. 1120px 아래에서 우측 패널을 숨기고, 800px 아래에서 좌측 목차를 off-canvas drawer로 전환한다. `prefers-reduced-motion`에서는 전환 애니메이션을 제거한다.

- [ ] **Step 3: 학습 컴포넌트 스타일 구현**

`components.css`에 핵심 요약, 원리, 공식, 측정, 오해, 경고, 그림, 표, 퀴즈 카드 변형을 만든다. 공식은 가로 스크롤 없이 줄바꿈되며 `<var>`와 단위를 분리한다.

- [ ] **Step 4: 블록 렌더러 구현**

```js
// scripts/render.js
const blockRenderers = {
  prose: (block) => `<section class="concept"><h3>${block.title}</h3>${block.html}</section>`,
  formula: (block) => `<aside class="formula-card"><p>${block.expression}</p><dl>${
    block.variables.map(([name, meaning]) => `<div><dt>${name}</dt><dd>${meaning}</dd></div>`).join("")
  }</dl></aside>`,
  figure: (block) => `<figure><img src="${block.src}" alt="${block.alt}"><figcaption>${block.caption}</figcaption></figure>`,
  quiz: (block) => `<details class="quiz"><summary>${block.question}</summary><p>${block.answer}</p></details>`
};

export function renderChapter(chapter) {
  return `<article data-chapter-id="${chapter.id}">
    <p class="eyebrow">${chapter.partTitle}</p>
    <h1>${chapter.title}</h1>
    <p class="lead">${chapter.summary}</p>
    ${chapter.blocks.map((block) => blockRenderers[block.type](block)).join("")}
  </article>`;
}
```

- [ ] **Step 5: 로컬 브라우저에서 1440px, 768px, 390px 확인**

Run: `npm run serve`  
Expected: 셸이 각 폭에서 겹치지 않고 본문이 74ch 이하이며 모바일 목차가 화면 밖에 위치한다.

- [ ] **Step 6: 디자인 셸 커밋**

```powershell
git add index.html styles scripts/render.js
git commit -m "feat: build responsive learning interface"
```

### Task 4: 탐색, 검색, 테마, 진행률

**Files:**
- Create: `scripts/search.js`
- Create: `scripts/progress.js`
- Create: `scripts/app.js`
- Create: `tests/search.test.mjs`
- Modify: `scripts/render.js`

- [ ] **Step 1: 한글·영문 검색 정규화 실패 테스트**

```js
// tests/search.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { normalize, searchChapters } from "../scripts/search.js";

test("normalizes case and repeated spaces", () => {
  assert.equal(normalize("  Return   PATH "), "return path");
});

test("finds Korean title and English alias", () => {
  const rows = [{ id: "return-path", title: "리턴 패스", searchText: "return path 귀환 전류" }];
  assert.equal(searchChapters(rows, "RETURN path")[0].id, "return-path");
  assert.equal(searchChapters(rows, "귀환 전류")[0].id, "return-path");
});
```

- [ ] **Step 2: 검색 테스트 실패 확인**

Run: `node --test tests/search.test.mjs`  
Expected: FAIL with `ERR_MODULE_NOT_FOUND`

- [ ] **Step 3: 검색과 진행률 구현**

```js
// scripts/search.js
export const normalize = (text) => text.normalize("NFKC").toLocaleLowerCase("ko").trim().replace(/\s+/g, " ");

export function searchChapters(rows, query) {
  const terms = normalize(query).split(" ").filter(Boolean);
  if (!terms.length) return [];
  return rows
    .map((row) => {
      const haystack = normalize(`${row.title} ${row.summary ?? ""} ${row.searchText ?? ""}`);
      const score = terms.reduce((sum, term) => sum + (haystack.includes(term) ? 1 : 0), 0);
      return { ...row, score };
    })
    .filter((row) => row.score === terms.length)
    .sort((a, b) => b.score - a.score || a.title.localeCompare(b.title, "ko"));
}
```

`progress.js`는 `pcb-guide:v1:read`와 `pcb-guide:v1:theme`만 localStorage에 저장하고, 저장소 접근 실패 시 메모리 상태로 동작한다.

- [ ] **Step 4: app 조립**

`app.js`에서 콘텐츠 배열을 합치고 검증한 뒤 URL hash, 목차 클릭, 이전·다음, 검색 dialog, 테마, 읽음 상태를 연결한다. 알 수 없는 hash는 첫 장으로 이동하고 `aria-live`에 상태를 알린다.

- [ ] **Step 5: 검색 테스트와 전체 테스트 통과 확인**

Run: `npm test`  
Expected: 모든 테스트 PASS

- [ ] **Step 6: 상호작용 커밋**

```powershell
git add scripts tests/search.test.mjs
git commit -m "feat: add navigation search theme and progress"
```

### Task 5: 회로이론·전자기학·PCB 기초 콘텐츠

**Files:**
- Expand: `content/foundations.js`
- Create: `content/electromagnetics-pcb.js`
- Create: `assets/diagrams/rc-transient.svg`
- Create: `assets/diagrams/field-energy-flow.svg`
- Create: `assets/diagrams/return-path.svg`
- Create: `assets/diagrams/pcb-stackup.svg`

- [ ] **Step 1: 회로이론 장 작성**

전하·전압·전류·전력, 옴/KCL/KVL, 테브난·노턴, C/L, RC/RL/RLC, 임피던스·위상·공진, 반도체 기초를 장별로 작성한다. 각 장은 한 문장 핵심, 직관, 원리, 공식과 단위, PCB 사례, 측정, 오해, 복습을 빠짐없이 포함한다.

- [ ] **Step 2: 전자기학 장 작성**

전기장, 자기장, 유도, 변위전류, 파동, 근접장·원거리장, 에너지 전달을 설명한다. “전자는 에너지를 빠르게 운반하는 작은 공” 같은 오해를 피하고, 도체 주변 장과 포인팅 벡터 설명에는 적용 범위를 표시한다.

- [ ] **Step 3: PCB 기초 장 작성**

재료·적층·트레이스·비아·기준면·제조를 설명하고, 배치와 배선 규칙에는 이유와 예외 조건을 함께 쓴다.

- [ ] **Step 4: 4개 핵심 SVG 후보 제작과 비교**

각 도해는 viewBox, `<title>`, `<desc>`, 명시적 화살표 범례를 갖춘다. 직접 SVG, `diagram-draw`, 인앱 ChatGPT 시안을 비교하여 다음 기준 합계가 높은 후보를 채택한다.

```text
기술 정확성 40 / 한눈에 읽힘 25 / 축소 가독성 15 / 본문과 연결 10 / 시각 완성도 10
```

- [ ] **Step 5: 콘텐츠 구조 검증**

Run: `npm test`  
Expected: 중복 ID, 누락 title/summary/blocks 없이 PASS

- [ ] **Step 6: 기초 콘텐츠 커밋**

```powershell
git add content/foundations.js content/electromagnetics-pcb.js assets/diagrams
git commit -m "content: add circuit electromagnetics and PCB foundations"
```

### Task 6: SI·PI·EMC 콘텐츠와 도해

**Files:**
- Create: `content/integrity-emc.js`
- Create: `assets/diagrams/transmission-reflection.svg`
- Create: `assets/diagrams/crosstalk-coupling.svg`
- Create: `assets/diagrams/decoupling-loop.svg`
- Create: `assets/diagrams/capacitor-impedance.svg`
- Create: `assets/diagrams/common-differential-mode.svg`
- Create: `assets/diagrams/emc-source-path-victim.svg`

- [ ] **Step 1: 신호 무결성 콘텐츠 작성**

상승시간, 전기적 길이, 특성 임피던스, 반사계수 `Γ = (ZL - Z0) / (ZL + Z0)`, 종단, 스텁, 크로스토크, 지터를 설명한다. “클록 주파수가 낮으면 SI가 안전하다”는 오해를 상승시간 관점에서 바로잡는다.

- [ ] **Step 2: 전원 무결성 콘텐츠 작성**

목표 임피던스 `Ztarget = ΔVallow / ΔIstep`, ESR/ESL, 자기공진, 안티레조넌스, 디커플링 루프, 플레인 공진, 레귤레이터 응답을 연결한다.

- [ ] **Step 3: EMC 콘텐츠 작성**

발생원–경로–피해 회로, 전도/방사, 공통/차동 모드, 결합 방식, 케이블·실드·필터, 프리컴플라이언스를 작성한다. 규격 한계값은 특정 제품 분류 없이 보편값처럼 제시하지 않는다.

- [ ] **Step 4: 6개 SVG 후보 비교·채택**

Task 5의 100점 평가표를 그대로 사용한다. 전류 방향, 기준면, 전압/전류 노드, 시간축과 주파수축을 혼동하지 않도록 도해별 사실 체크리스트를 작성한다.

- [ ] **Step 5: 전체 콘텐츠 모델 테스트**

Run: `npm test`  
Expected: PASS

- [ ] **Step 6: 무결성·EMC 커밋**

```powershell
git add content/integrity-emc.js assets/diagrams
git commit -m "content: explain signal power integrity and EMC"
```

### Task 7: 계측·보드 검증·참고 콘텐츠

**Files:**
- Create: `content/measurement-debug.js`
- Create: `content/references.js`
- Create: `assets/diagrams/probe-ground-loop.svg`
- Create: `assets/diagrams/sampling-aliasing.svg`
- Create: `assets/diagrams/bringup-flow.svg`

- [ ] **Step 1: 오실로스코프와 프로브 콘텐츠 작성**

대역폭, 상승시간, 샘플링, 메모리, 트리거, 프로브 부하, 접지 인덕턴스, 차동 측정, 리플 측정을 설명한다. 접지 클립 사고 위험과 접지 기준이 다른 회로 측정 위험을 경고 카드로 표시한다.

- [ ] **Step 2: 검증과 디버깅 콘텐츠 작성**

문서 검토 → 무전원 검사 → 전류 제한 인가 → 전원/클록/리셋 → 인터페이스 → 스트레스 시험 순서와 가설 기반 디버깅 루프를 작성한다.

- [ ] **Step 3: 용어·공식·출처 콘텐츠 작성**

모든 기호에 단위와 적용 조건을 붙인다. 참고자료는 교과서, 공식 계측기 교육 자료, 반도체/EDA 업체 기술 문서를 유형별로 분리한다.

- [ ] **Step 4: 3개 SVG 후보 비교·채택**

프로브 접지 루프에는 기생 인덕턴스와 링잉 경로를, 에일리어싱에는 실제 신호·샘플 지점·겉보기 파형을, bring-up에는 중단 조건을 표시한다.

- [ ] **Step 5: 콘텐츠 모델 테스트**

Run: `npm test`  
Expected: PASS

- [ ] **Step 6: 계측·검증 커밋**

```powershell
git add content/measurement-debug.js content/references.js assets/diagrams
git commit -m "content: add measurement and board debug guide"
```

### Task 8: 계산기와 복습 상호작용

**Files:**
- Create: `scripts/calculators.js`
- Create: `tests/calculators.test.mjs`
- Modify: `scripts/render.js`
- Modify: `styles/components.css`

- [ ] **Step 1: 계산 함수 실패 테스트**

```js
// tests/calculators.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { rcCutoff, reflectionCoefficient, scopeRiseTime } from "../scripts/calculators.js";

test("RC cutoff uses Hz", () => {
  assert.ok(Math.abs(rcCutoff(1000, 1e-6) - 159.1549) < 0.001);
});

test("matched load has zero reflection", () => {
  assert.equal(reflectionCoefficient(50, 50), 0);
});

test("scope rise time follows 0.35/BW estimate", () => {
  assert.equal(scopeRiseTime(100e6), 3.5e-9);
});
```

- [ ] **Step 2: 테스트 실패 확인**

Run: `node --test tests/calculators.test.mjs`  
Expected: FAIL with `ERR_MODULE_NOT_FOUND`

- [ ] **Step 3: 순수 계산 함수 구현**

```js
// scripts/calculators.js
const positive = (value, name) => {
  const number = Number(value);
  if (!Number.isFinite(number) || number <= 0) throw new RangeError(`${name} must be positive`);
  return number;
};

export const rcCutoff = (resistance, capacitance) =>
  1 / (2 * Math.PI * positive(resistance, "R") * positive(capacitance, "C"));

export const reflectionCoefficient = (load, line) =>
  (positive(load, "ZL") - positive(line, "Z0")) / (positive(load, "ZL") + positive(line, "Z0"));

export const scopeRiseTime = (bandwidth) => 0.35 / positive(bandwidth, "bandwidth");
```

- [ ] **Step 4: 계산기·퀴즈 렌더러 연결**

입력에는 값, 단위 선택, 허용 범위를 제공하고 오류는 입력 옆 `aria-live`에 표시한다. 결과는 숫자뿐 아니라 “무엇을 의미하는가” 한 문장 해석을 함께 표시한다.

- [ ] **Step 5: 계산기 테스트 통과 확인**

Run: `npm test`  
Expected: 모든 테스트 PASS

- [ ] **Step 6: 학습 도구 커밋**

```powershell
git add scripts/calculators.js scripts/render.js styles/components.css tests/calculators.test.mjs
git commit -m "feat: add engineering calculators and review tools"
```

### Task 9: 사실 검증과 시각 QA

**Files:**
- Modify: `content/*.js`
- Modify: `assets/diagrams/*.svg`
- Update: `.planning/2026-07-25-pcb-hw-study-guide/findings.md`

- [ ] **Step 1: 장별 주장 검증표 작성**

각 공식, 경험 법칙, 안전 경고에 대해 `주장 / 적용 조건 / 근거 유형 / 확인 결과`를 findings에 기록한다. ChatGPT 검토 결과는 아이디어나 누락 탐지로만 쓰고, 최종 근거로 표시하지 않는다.

- [ ] **Step 2: 인앱 ChatGPT로 설명 누락과 오해 가능성 점검**

회로이론, 전자기학, SI/PI, EMC, 계측의 각 묶음을 질문해 반례와 오해 소지를 수집한다. 채택 여부를 원자료 조건과 비교하여 findings에 남긴다.

- [ ] **Step 3: 전체 기능 브라우저 검증**

다음 viewport에서 목차, 검색, 테마, 진행률, 계산기, 이전·다음, hash 공유를 확인한다.

```text
1440 × 1000
1024 × 768
768 × 1024
390 × 844
```

- [ ] **Step 4: 시각 회귀 스크린샷 검토**

표지/학습 지도, 수식 많은 장, SVG 도해 장, 계산기, 검색 결과, 다크 테마를 캡처한다. 잘림, 과밀, 대비, 선 굵기, 글자 크기 문제를 수정한다.

- [ ] **Step 5: 키보드와 접근성 수동 검증**

Tab 순서, skip link, drawer focus 복귀, dialog Escape 닫기, details 접근, SVG 대체 설명을 확인한다.

- [ ] **Step 6: 전체 테스트와 콘솔 확인**

Run: `npm test`  
Expected: 모든 테스트 PASS, 브라우저 console error 0

- [ ] **Step 7: QA 커밋**

```powershell
git add content assets/diagrams .planning/2026-07-25-pcb-hw-study-guide/findings.md
git commit -m "fix: refine technical accuracy and visual clarity"
```

### Task 10: GitHub Pages 배포 준비

**Files:**
- Create: `404.html`
- Create: `.nojekyll`
- Create: `README.md`
- Modify: `tests/static-site.test.mjs`

- [ ] **Step 1: 상대 자산 경로 테스트 추가**

```js
test("site does not use root-relative local assets", async () => {
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  assert.doesNotMatch(html, /(?:src|href)="\/(?!\/)/);
});
```

- [ ] **Step 2: Pages 복구와 안내 문서 작성**

`404.html`은 현재 경로를 query에 보존해 `index.html`로 이동한다. `README.md`에는 `npm test`, `npm run serve`, GitHub Settings → Pages → Deploy from branch 설정, 하위 경로 검증법을 적는다.

- [ ] **Step 3: 최종 테스트**

Run: `npm test`  
Expected: 모든 테스트 PASS

- [ ] **Step 4: 깨진 상대 링크 검사**

Run: `rg -n '(src|href)="/' index.html 404.html content scripts styles`  
Expected: no matches

- [ ] **Step 5: 최종 커밋**

```powershell
git add 404.html .nojekyll README.md tests/static-site.test.mjs
git commit -m "docs: prepare guide for GitHub Pages"
```

## Completion Criteria

- 최소 9개 Part와 설계 명세의 전체 주제가 탐색 가능하다.
- 핵심 도해 13개 이상이 독립 SVG로 제공되고 접근 가능한 제목·설명이 있다.
- 중요한 도해는 최소 2개 생성 방식의 후보를 비교한 기록이 있다.
- 검색, 테마, 진행률, 계산기, 복습 문제, hash 공유가 동작한다.
- 4개 viewport와 라이트·다크 테마에서 시각 QA를 통과한다.
- `npm test`가 모두 통과하고 브라우저 console error가 없다.
- 루트 상대경로가 없어 GitHub Pages 프로젝트 하위 경로에서 동작한다.
