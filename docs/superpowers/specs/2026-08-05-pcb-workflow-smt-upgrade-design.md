# PCB Workflow and SMT Upgrade Design

## Purpose

Extend the Study Studio as the in-depth companion in the two-track curriculum. The upgrade adds one dedicated circuit-design workflow lesson and one dedicated SMT process lesson while preserving the existing twelve-Part architecture, reader behavior, and lesson schema.

## Audience and success criteria

The primary reader is a beginner preparing to review PCB work with engineers, fabricators, and assemblers. After the upgrade, the reader must be able to:

- trace requirements into a block diagram, schematic, BOM, layout constraints, manufacturing data, assembly data, and verification evidence;
- explain why ERC, DRC, DFM feedback, SPI, AOI, X-ray, and functional test answer different questions;
- distinguish artwork/layout decisions from bare-board fabrication and SMT assembly decisions;
- review revision consistency and acceptance evidence across design handoffs;
- recognize important failure mechanisms without mistaking generic examples for universal process limits.

## Curriculum architecture

Keep Parts 01–12 and insert two lessons:

- Part 05, after `digital-io`: `design-handoff`, titled `회로설계 업무 흐름과 인수물`;
- Part 07, after `dft-manufacturing`: `smt-process-control`, titled `SMT 공정과 품질 관리`.

The course grows from 61 to 63 lessons. Part 05 and Part 07 grow from five to six lessons. Navigation, progress, bookmarks, search, outlines, and print rendering consume the same lesson schema and require no new application API.

## Lesson design

### `design-handoff`

The lesson follows the existing question-to-measurement structure and covers:

- product requirements, operating states, interfaces, environment, and acceptance criteria;
- block diagram, power tree, voltage domains, reset/clock paths, and protection boundaries;
- part selection using recommended operating conditions, tolerances, derating, availability, and approved alternates;
- schematic capture, calculations, simulation, ERC, and peer review as complementary evidence;
- BOM, net classes, impedance/current constraints, placement constraints, test points, and layout notes;
- revision-controlled handoff from schematic owner to PCB layout, SI/PI, firmware, mechanical, procurement, and validation owners.

The lesson's central limit statement is that a correct schematic does not prove a manufacturable, stable, thermally safe, SI/PI-compliant, or testable board.

Its structured measurement exercise is a release-package audit: select one power rail and one digital interface, trace their requirements through schematic, BOM, layout constraint, test point, and acceptance evidence, then record missing or inconsistent revisions.

### `smt-process-control`

The lesson covers:

- incoming bare-board and component controls;
- stencil and solder-paste printing followed by SPI;
- pick-and-place using centroid data, rotation, package, polarity, and fiducials;
- reflow as a component-, paste-, board-, and oven-specific thermal process;
- AOI for visible joints and orientation, X-ray for hidden joints/voiding where justified, electrical/functional test, and controlled rework;
- defects including insufficient/excess solder, bridging, tombstoning, opens, skew, polarity/orientation errors, voids, head-in-pillow, and process contamination;
- lot, machine program, stencil, paste, profile, inspection, deviation, and rework traceability.

The lesson distinguishes SPI/AOI/X-ray detection coverage from root cause and explains that none independently proves electrical function or lifetime reliability.

Its structured measurement exercise compares first-article paste, placement, thermal-profile, AOI/X-ray, and functional-test evidence against the released BOM, centroid data, paste layer, and assembly drawing.

## Visual design

Create two local, accessible technical diagrams following the existing light textbook style:

- `assets/diagrams/design-handoff.svg`: requirement-to-evidence handoff map;
- `assets/diagrams/smt-process.svg`: paste-to-inspection process flow with feedback arrows.

Each diagram receives Korean alternative text and a concise caption in `course/visual-manifest.js`. They must remain legible at 16:9 lesson width and in print. No raster generation, external assets, or new runtime dependency is required.

## Evidence and sourcing

Each new lesson must include traceable public sources with official HTTP(S) URLs. Use official IPC/JEDEC standard landing pages for the scope of land-pattern, assembly, acceptability, stencil, and reflow standards, plus official manufacturer process guidance where a practical example is necessary. Do not reproduce paid normative tables or claim a single aperture, temperature profile, AOI threshold, or defect limit applies universally.

## Data and code changes

- Extend `course/part-05-devices.js` and `course/part-07-pcb.js` using the shared structured lesson DSL.
- Extend `course/visual-manifest.js` with exactly the two new lesson IDs.
- Update `course/manifest.js` metadata date while preserving version `2.0` unless application behavior changes.
- Update exact lesson-ID and per-Part-count expectations in `tests/content-depth.test.mjs` and any course-completeness contracts.
- Add targeted assertions for workflow ordering, handoff artifacts, SMT stage ordering, defect/inspection limits, and official-source metadata.

## Testing

Use test-first changes. The initial tests must fail because the two lesson IDs and their required concepts are absent. After implementation:

- `node scripts/content-audit.mjs` reports 63 lessons and zero errors;
- every new lesson has at least three objectives, source metadata, structured narrative, a meaningful visual, a formula with conditions or explicit exemption, and all measurement roles;
- the visual-manifest key set exactly matches the 63 lesson IDs;
- search, routing, outline, progress, bookmarks, accessibility, print, and responsive contracts remain green;
- the complete `node --test tests/*.test.mjs` suite passes.

## Non-goals

- vendor-specific placement-machine or AOI programming tutorials;
- universal stencil, reflow, acceptability, or reliability numbers;
- a thirteenth or fourteenth Part;
- changes to the application shell, router, storage schema, or Three.js labs;
- publishing paid standards content.

## Delivery

Commit the upgrade in the `pcb-hw-study-studio` repository after the audit and complete test suite pass. If GitHub authentication is already available, push the verified commit to `origin/main` so the existing GitHub Pages workflow can deploy it; otherwise stop before the push and report the required login step.
