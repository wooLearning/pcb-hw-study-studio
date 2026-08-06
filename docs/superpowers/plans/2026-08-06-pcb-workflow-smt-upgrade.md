# PCB Workflow and SMT Upgrade Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add dedicated circuit-design handoff and SMT process-control lessons to the twelve-Part Study Studio.

**Architecture:** Insert one shared-DSL lesson into Part 05 and one into Part 07, increasing the course from 61 to 63 lessons without changing application APIs. Each lesson receives one local SVG diagram registered through the immutable visual manifest; all navigation, search, progress, outline, accessibility, and print behavior continues to consume the existing schema.

**Tech Stack:** JavaScript ES modules, shared lesson DSL, static SVG, Node.js `node:test`, custom content audit.

## Global Constraints

- Preserve exactly twelve Parts, course version `2.0`, app shell, router, storage schema, and existing lab APIs.
- Grow the course from 61 to exactly 63 lessons; Part 05 and Part 07 each grow from five to six lessons.
- New lesson IDs are exactly `design-handoff` and `smt-process-control`.
- Add no external asset, dependency, raster generation, vendor-machine tutorial, universal stencil/reflow/acceptability number, or paid standards content.
- Each new lesson must satisfy the full shared structured lesson schema, content audit, source metadata, safety, visual, formula-conditions, measurement-role, and visible-body contracts.
- Use the bundled Node executable at `C:\Users\scott.woo\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe`.

---

### Task 1: Add the failing circuit-handoff contract

**Files:**
- Modify: `tests/content-depth.test.mjs`
- Modify: `tests/course-completeness.test.mjs`

**Interfaces:**
- Consumes: `course`, `part05`, `part07`, `visualManifest`, `flattenLessons`, and `segmentsToText`.
- Produces: the intermediate 62-lesson order plus the content, source, and visual requirements for `design-handoff`.

- [ ] **Step 1: Extend the expected lesson order and per-Part counts**

In `tests/content-depth.test.mjs`, insert `design-handoff` immediately after `digital-io` in `expectedLessonIds`. Change the exact count test to the intermediate RED target:

```js
assert.equal(course.length, 12);
assert.deepEqual(course.map(({ number }) => number), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
assert.deepEqual(course.map(({ lessons }) => lessons.length), [5, 5, 5, 5, 6, 5, 5, 5, 5, 5, 5, 6]);
assert.equal(flattenLessons(course).length, 62);
assert.deepEqual(flattenLessons(course).map(({ id }) => id), expectedLessonIds);
```

- [ ] **Step 2: Add targeted lesson-content assertions**

Add this contract after the existing Part 07–09 source tests:

```js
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
```

- [ ] **Step 3: Tighten the course-completeness range**

In `tests/course-completeness.test.mjs`, replace its 56–64 lesson count assertion with the intermediate target:

```js
assert.equal(lessons.length, 62, "course contains the handoff-expanded sixty-two lessons");
```

- [ ] **Step 4: Run the contracts and confirm RED**

```powershell
& 'C:\Users\scott.woo\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe' --test tests/content-depth.test.mjs tests/course-completeness.test.mjs
```

Expected: failures report missing `design-handoff`, an incorrect Part 05 count, and 61 rather than 62 lessons. Keep the RED tests uncommitted until Task 2 makes them pass.

### Task 2: Implement the circuit-design handoff lesson and diagram

**Files:**
- Modify: `course/part-05-devices.js`
- Modify: `course/visual-manifest.js`
- Create: `assets/diagrams/design-handoff.svg`

**Interfaces:**
- Consumes: `conceptLesson`, `narrative`, `formulaBlock`, `pcbBlock`, `measurementBlock`, `failureBlock`, and `checkpointBlock` from `course/helpers.js`.
- Produces: lesson ID `design-handoff`, diagram asset, and matching visual-manifest key.

- [ ] **Step 1: Add official source constants**

At the top of `course/part-05-devices.js`, add:

```js
const IPC_DESIGN_STANDARDS = {
  title: "IPC — PCB Design Standards",
  url: "https://www.ipc.org/ipc-design-standards",
  kind: "standards-body-catalog",
};

const NASA_DERATING = {
  title: "NASA NEPP — EEE-INST-002 Instructions for EEE Parts Selection, Screening, Qualification, and Derating",
  url: "https://nepp.nasa.gov/pages/EEE-INST-002.cfm",
  kind: "government-reliability-standard-home",
};
```

- [ ] **Step 2: Add `design-handoff` after `digital-io`**

Create one `conceptLesson` with:

```js
{
  id: "design-handoff",
  title: "회로설계 업무 흐름과 인수물",
  summary: "요구사항을 회로도·BOM·layout constraint와 검증 evidence로 연결한다.",
  duration: 38,
  tags: ["회로설계", "BOM", "ERC", "인수물"],
  diagram: "assets/diagrams/design-handoff.svg",
  sources: [TI_LOGIC, IPC_DESIGN_STANDARDS, NASA_DERATING],
  safety: ["전원·고전압·배터리·대용량 capacitor가 포함된 설계 review에서는 저장에너지, 방전, 절연, current limit과 측정 category를 제품별 안전 절차로 먼저 고정한다."],
}
```

Its five objectives must cover requirements/acceptance, block diagram/power tree, part selection/derating, schematic/ERC limits, and revision-controlled handoff. Its nine blocks must state:

- ordered requirements → block diagram/power tree → part selection → schematic/calculation/simulation/ERC → BOM/alternates → net classes/layout constraints/test points → acceptance evidence;
- `ERC 통과는 연결 규칙을 확인할 뿐 정격·안정도·SI/PI margin·안전·layout 품질을 보장하지 않는다`;
- a formula block using `M = limit − worst-case prediction`, with conditions requiring the same physical quantity, reference direction, operating state, PVT/environment, tolerance/aging, and evidence revision;
- a PCB block assigning artifacts to layout, SI/PI, firmware, mechanical, procurement, and validation owners;
- a measurement block that audits one power rail and one digital interface through schematic, BOM, layout constraints, test points, and acceptance evidence;
- a failure block covering stale revisions, typical-value design, unqualified alternates, ERC-as-proof, and missing test access;
- a checkpoint with one concept, one voltage-margin calculation, and one handoff judgment.

- [ ] **Step 3: Create the handoff SVG**

Create a local `viewBox="0 0 1200 675"` SVG with six left-to-right boxes labelled `요구사항`, `블록도·전원 트리`, `회로도·계산`, `BOM·제약조건`, `Artwork·SI/PI`, `검증 evidence`. Use the existing diagram palette and fonts, arrow markers, a lower feedback arrow from validation to requirements, a descriptive `<title>`, and `<desc>`. Do not embed scripts, external links, filters, or raster images.

- [ ] **Step 4: Register the visual**

Add to `course/visual-manifest.js` immediately after `digital-io`:

```js
"design-handoff": [{
  kind: "diagram",
  src: "assets/diagrams/design-handoff.svg",
  alt: "요구사항에서 블록도·회로도·BOM·Artwork와 검증 evidence로 이어지는 회로설계 인수 흐름",
  caption: "각 단계의 판단을 다음 담당자가 검토할 수 있는 revision-controlled 인수물로 연결합니다.",
}],
```

- [ ] **Step 5: Run Part 05 and asset contracts**

```powershell
& 'C:\Users\scott.woo\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe' scripts/content-audit.mjs --parts=5
& 'C:\Users\scott.woo\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe' --test tests/content-depth.test.mjs tests/assets.test.mjs
```

Expected: Part 05 reports six lessons with zero errors and the intermediate 62-lesson handoff contracts pass.

- [ ] **Step 6: Commit the handoff lesson**

```powershell
git add tests/content-depth.test.mjs tests/course-completeness.test.mjs course/part-05-devices.js course/visual-manifest.js assets/diagrams/design-handoff.svg
git commit -m "feat: add circuit design handoff lesson"
```

### Task 3: Implement the SMT process-control lesson and diagram

**Files:**
- Modify: `course/part-07-pcb.js`
- Modify: `course/visual-manifest.js`
- Create: `assets/diagrams/smt-process.svg`

**Interfaces:**
- Consumes: the same shared lesson DSL and immutable visual-manifest structure as Task 2.
- Produces: lesson ID `smt-process-control`, diagram asset, and matching visual-manifest key.

- [ ] **Step 1: Add the failing 63-lesson and SMT content contracts**

Insert `smt-process-control` immediately after `dft-manufacturing` in `expectedLessonIds`, change the per-Part counts to `[5, 5, 5, 5, 6, 5, 6, 5, 5, 5, 5, 6]`, and change both total assertions from 62 to 63. Add:

```js
test("SMT lesson preserves ordered process evidence and inspection limits", () => {
  const lesson = lessonById.get("smt-process-control");
  const smt = lesson.blocks.flatMap((block) => block.segments ?? [])
    .map((segment) => segment.text ?? segment.items?.join(" ") ?? segment.expression ?? "")
    .join(" ");
  assert.match(smt, /solder paste[\s\S]*SPI[\s\S]*pick-and-place[\s\S]*reflow[\s\S]*AOI/);
  assert.match(smt, /X-ray[^.]*hidden|hidden[^.]*X-ray/i);
  assert.match(smt, /SPI[^.]*AOI[^.]*X-ray[^.]*(보장하지|각각|coverage)/i);
  for (const defect of ["bridging", "tombstone", "open", "void", "head-in-pillow"]) {
    assert.match(smt, new RegExp(defect, "i"), `SMT defect ${defect}`);
  }
  assert.equal(lesson.diagram, "assets/diagrams/smt-process.svg");
  assert.ok(lesson.sources.some(({ url }) => url === "https://www.ipc.org/ipc-document-revision-table"));
  assert.ok(lesson.sources.some(({ url }) => url === "https://www.ipc.org/news-release/ipc-releases-j-revisions-two-leading-standards-electronics-assembly"));
});
```

Run and confirm RED because the SMT lesson is absent:

```powershell
& 'C:\Users\scott.woo\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe' --test tests/content-depth.test.mjs tests/course-completeness.test.mjs
```

- [ ] **Step 2: Add official assembly source constants**

At the top of `course/part-07-pcb.js`, add:

```js
const IPC_DOCUMENT_REVISIONS = {
  title: "IPC — Document Revision Table",
  url: "https://www.ipc.org/ipc-document-revision-table",
  kind: "standards-body-revision-resource",
};

const IPC_ASSEMBLY_J_RELEASE = {
  title: "IPC — J Revisions to J-STD-001 and IPC-A-610",
  url: "https://www.ipc.org/news-release/ipc-releases-j-revisions-two-leading-standards-electronics-assembly",
  kind: "standards-body-news-release",
};
```

- [ ] **Step 3: Add `smt-process-control` after `dft-manufacturing`**

Create one `conceptLesson` with:

```js
{
  id: "smt-process-control",
  title: "SMT 공정과 품질 관리",
  summary: "Bare PCB와 부품을 paste·placement·reflow·inspection evidence로 PCBA에 연결한다.",
  duration: 42,
  tags: ["SMT", "SPI", "AOI", "reflow", "PCBA"],
  diagram: "assets/diagrams/smt-process.svg",
  sources: [IPC_DOCUMENT_REVISIONS, IPC_ASSEMBLY_J_RELEASE, IPC_DESIGN_STANDARDS],
  safety: ["reflow oven·hot plate·soldering iron과 방금 나온 PCBA는 화상 위험이 있고 flux·cleaner는 흄과 인화 위험이 있으므로 승인된 배기·PPE·화학물질 절차와 냉각 시간을 적용한다."],
}
```

Its five objectives must cover the ordered SMT line, stencil/paste/SPI, centroid/polarity/fiducials, reflow-profile context, and complementary inspection/traceability. Its nine blocks must state:

- incoming bare-board/component control → solder-paste printing → SPI → pick-and-place → reflow → AOI → X-ray where justified → electrical/functional test → controlled rework;
- inputs BOM, centroid, assembly drawing, paste layer, polarity/pin-1, substitutions, fiducials, and inspection criteria;
- defect mechanisms for insufficient/excess solder, bridging, tombstone, open, skew, void, head-in-pillow, polarity/orientation error, and contamination;
- a formula block with process capability `Cpk = min((USL−μ)/(3σ), (μ−LSL)/(3σ))`, conditions requiring stable approximately normal data, independent samples, capable measurement, and customer/process-specific limits;
- a PCB block connecting land pattern, paste aperture, thermal mass, courtyard, fiducials, panel support, and inspection access;
- a measurement block comparing first-article paste, placement, board-specific thermal profile, AOI/X-ray, and functional evidence against released data;
- the explicit limit that SPI, AOI, X-ray, and functional test answer different questions and none independently proves root cause or lifetime reliability.

- [ ] **Step 4: Create the SMT process SVG**

Create a local `viewBox="0 0 1200 675"` SVG showing `Bare PCB·부품`, `Paste 인쇄`, `SPI`, `Pick-and-place`, `Reflow`, `AOI·X-ray`, and `전기·기능 시험`, plus feedback arrows from each inspection stage to its process input. Include a `<title>` and `<desc>`, use existing light-theme diagram colors, and include no script, external URL, filter, or raster image.

- [ ] **Step 5: Register the SMT visual**

Add to `course/visual-manifest.js` immediately after `dft-manufacturing`:

```js
"smt-process-control": [{
  kind: "diagram",
  src: "assets/diagrams/smt-process.svg",
  alt: "Bare PCB와 부품이 paste 인쇄·SPI·배치·reflow·AOI와 X-ray·기능 시험을 거쳐 PCBA가 되는 SMT 흐름",
  caption: "검사 결과를 합격 도장으로만 쓰지 않고 paste·placement·thermal process의 feedback으로 연결합니다.",
}],
```

- [ ] **Step 6: Run Part 07, content, and asset contracts**

```powershell
& 'C:\Users\scott.woo\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe' scripts/content-audit.mjs --parts=7
& 'C:\Users\scott.woo\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe' --test tests/content-depth.test.mjs tests/course-completeness.test.mjs tests/assets.test.mjs
```

Expected: Part 07 reports six lessons with zero errors; the course reports exactly 63 lesson IDs; targeted tests pass.

- [ ] **Step 7: Commit the SMT lesson**

```powershell
git add tests/content-depth.test.mjs tests/course-completeness.test.mjs course/part-07-pcb.js course/visual-manifest.js assets/diagrams/smt-process.svg
git commit -m "feat: add smt process control lesson"
```

### Task 4: Update metadata and run complete verification

**Files:**
- Modify: `course/manifest.js`
- Verify: whole repository

**Interfaces:**
- Consumes: both lessons, diagrams, manifest entries, and test contracts.
- Produces: metadata dated `2026-08-06` and a branch ready for PR and GitHub Pages deployment.

- [ ] **Step 1: Update only the course date**

```js
export const courseMeta = {
  title: "PCB HW Study Studio",
  subtitle: "회로의 언어에서 보드 검증의 판단까지",
  version: "2.0",
  updated: "2026-08-06",
};
```

- [ ] **Step 2: Run the content audit**

```powershell
& 'C:\Users\scott.woo\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe' scripts/content-audit.mjs
```

Expected: Parts 05 and 07 report six lessons, total is 63, and the audit reports zero errors.

- [ ] **Step 3: Run the complete test suite**

```powershell
& 'C:\Users\scott.woo\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe' --test tests/*.test.mjs
```

Expected: all tests pass with zero failures, including search, routing, outline, progress, bookmarks, accessibility, print, responsive, content-depth, asset, and visual-manifest contracts.

- [ ] **Step 4: Verify Git scope**

```powershell
git diff --check
git status --short
git diff --stat origin/main...HEAD
```

Expected: only the spec, plan, two tests, four course/manifest files, two SVGs, and metadata named by this plan are changed.

- [ ] **Step 5: Commit metadata and any final contract adjustments**

```powershell
git add course/manifest.js tests/content-depth.test.mjs tests/course-completeness.test.mjs
git diff --cached --quiet; if ($LASTEXITCODE -ne 0) { git commit -m "docs: finalize expanded pcb curriculum metadata" }
```
