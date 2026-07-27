import test from "node:test";
import assert from "node:assert/strict";
import { access, readdir } from "node:fs/promises";
import { flattenLessons } from "../app/content-schema.js";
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

function existingVisualMatches(lesson, entry) {
  const segments = lesson.blocks.flatMap((block) => block.segments ?? []);
  if (entry.kind === "diagram") {
    return lesson.diagram === entry.src
      || segments.some((segment) => segment.kind === "figure" && segment.src === entry.src);
  }
  return lesson.lab === entry.id
    || segments.some((segment) => segment.kind === "lab" && segment.id === entry.id);
}

test("course has the exact twelve parts and sixty-one lesson ids", () => {
  assert.equal(course.length, 12);
  assert.deepEqual(course.map(({ number }) => number), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  assert.deepEqual(course.map(({ lessons }) => lessons.length), [5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 5, 6]);
  assert.deepEqual(flattenLessons(course).map(({ id }) => id), expectedLessonIds);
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

test("the other twenty-three entries reuse a visual already present in that lesson", () => {
  const generatedIds = new Set(generatedLessonIds);
  const existingLessonIds = expectedLessonIds.filter((id) => !generatedIds.has(id));

  assert.equal(existingLessonIds.length, 23);
  for (const lessonId of existingLessonIds) {
    const lesson = lessonById.get(lessonId);
    const entries = visualManifest[lessonId] ?? [];
    assert.ok(entries.length > 0, `${lessonId} manifest entry`);
    for (const entry of entries) {
      assert.ok(existingVisualMatches(lesson, entry), `${lessonId} invents a new visual`);
    }
  }
});
