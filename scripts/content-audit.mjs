import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { course } from "../course/manifest.js";

const isText = (value) => typeof value === "string" && value.trim().length > 0;
export const measurementRoles = Object.freeze([
  "connection",
  "settings",
  "observation",
  "uncertainty",
]);
const filterUsage = "Usage: npm run audit:content -- --parts=1,2,3";

function isHttpUrl(value) {
  if (!isText(value)) return false;
  try {
    const { protocol } = new URL(value);
    return protocol === "http:" || protocol === "https:";
  } catch {
    return false;
  }
}

function isValidSource(source) {
  return source !== null
    && typeof source === "object"
    && !Array.isArray(source)
    && isText(source.title)
    && isText(source.kind)
    && isHttpUrl(source.url);
}

function countNarrativeParagraphs(lesson) {
  return (lesson.blocks ?? [])
    .flatMap((block) => block.segments ?? [])
    .filter((segment) => segment?.kind === "paragraph" && isText(segment.text))
    .length;
}

function countVisuals(lesson) {
  const visualKeys = new Set();
  const addVisual = (kind, value) => {
    if (isText(value)) visualKeys.add(`${kind}:${value.trim()}`);
  };

  addVisual("diagram", lesson.diagram);
  addVisual("lab", lesson.lab);
  for (const visual of lesson.visuals ?? []) {
    if (visual?.kind === "diagram") addVisual("diagram", visual.src);
    if (visual?.kind === "lab") addVisual("lab", visual.id);
  }
  for (const segment of (lesson.blocks ?? []).flatMap((block) => block.segments ?? [])) {
    if (segment?.kind === "figure") addVisual("diagram", segment.src);
    if (segment?.kind === "lab") addVisual("lab", segment.id);
  }

  return visualKeys.size;
}

function hasFormulaDepth(lesson) {
  const formulaBlocks = (lesson.blocks ?? []).filter((block) => block?.type === "formula");
  return formulaBlocks.length > 0 && formulaBlocks.every((block) => (
    (Array.isArray(block.conditions)
      && block.conditions.length > 0
      && block.conditions.every(isText))
    || isText(block.exemptReason)
  ));
}

function hasSegmentContent(segment) {
  if (isText(segment?.text)) return true;
  if (Array.isArray(segment?.items) && segment.items.length > 0) {
    return segment.items.every(isText);
  }
  return isText(segment?.expression) && isText(segment?.label);
}

function missingMeasurementRoles(lesson) {
  const coveredRoles = new Set(
    (lesson.blocks ?? [])
      .filter((block) => block?.type === "measure")
      .flatMap((block) => block.segments ?? [])
      .filter(hasSegmentContent)
      .map((segment) => segment.measurementRole),
  );
  return measurementRoles.filter((role) => !coveredRoles.has(role));
}

export function parsePartFilter(argv, availablePartNumbers = null) {
  if (argv.length === 0) return null;
  if (argv.length !== 1 || !argv[0].startsWith("--parts=")) {
    throw new TypeError(`Invalid Part filter. ${filterUsage}`);
  }

  const rawNumbers = argv[0].slice("--parts=".length).split(",");
  if (
    rawNumbers.length === 0
    || rawNumbers.some((value) => !/^[1-9]\d*$/.test(value))
  ) {
    throw new TypeError(`Invalid Part filter. ${filterUsage}`);
  }

  const partNumbers = rawNumbers.map(Number);
  if (new Set(partNumbers).size !== partNumbers.length) {
    throw new TypeError(`Invalid Part filter. ${filterUsage}`);
  }
  if (
    availablePartNumbers !== null
    && partNumbers.some((number) => !availablePartNumbers.includes(number))
  ) {
    throw new TypeError(`Invalid Part filter. ${filterUsage}`);
  }
  return partNumbers;
}

export function auditCourse(parts, { partNumbers = null } = {}) {
  const errors = [];
  const partReports = [];
  const selectedParts = partNumbers === null
    ? parts
    : parts.filter((part) => partNumbers.includes(part.number));

  for (const part of selectedParts) {
    const partErrorStart = errors.length;
    let narrativeParagraphCount = 0;
    let visualCount = 0;
    let sourceCount = 0;
    let safetyWarningCount = 0;

    for (const lesson of part.lessons) {
      const lessonNarrativeCount = countNarrativeParagraphs(lesson);
      const lessonVisualCount = countVisuals(lesson);
      narrativeParagraphCount += lessonNarrativeCount;
      visualCount += lessonVisualCount;
      sourceCount += Array.isArray(lesson.sources) ? lesson.sources.length : 0;
      safetyWarningCount += Array.isArray(lesson.safety)
        ? lesson.safety.filter(isText).length
        : 0;

      if (
        !Array.isArray(lesson.learningObjectives)
        || lesson.learningObjectives.length < 3
        || !lesson.learningObjectives.every(isText)
      ) {
        errors.push(
          `[${lesson.id}] learningObjectives: expected at least 3 non-empty strings`,
        );
      }
      if (
        !Array.isArray(lesson.sources)
        || lesson.sources.length === 0
        || !lesson.sources.every(isValidSource)
      ) {
        errors.push(
          `[${lesson.id}] sources: expected at least 1 source with non-empty title, kind, and HTTP(S) URL`,
        );
      }
      if (lessonNarrativeCount < 3) {
        errors.push(
          `[${lesson.id}] narrative: expected at least 3 non-empty paragraph segments`,
        );
      }
      if (lessonVisualCount < 1) {
        errors.push(`[${lesson.id}] visuals: expected at least 1 diagram or lab`);
      }
      if (!hasFormulaDepth(lesson)) {
        errors.push(
          `[${lesson.id}] formula: expected non-empty conditions or exemptReason`,
        );
      }
      const missingRoles = missingMeasurementRoles(lesson);
      if (missingRoles.length > 0) {
        errors.push(
          `[${lesson.id}] measurement: missing structured role(s): ${missingRoles.join(", ")}`,
        );
      }
    }

    const lessonCount = part.lessons.length;
    partReports.push({
      number: part.number,
      title: part.title,
      lessonCount,
      averageNarrativeParagraphCount: lessonCount === 0
        ? 0
        : narrativeParagraphCount / lessonCount,
      visualCount,
      sourceCount,
      safetyWarningCount,
      errors: errors.slice(partErrorStart),
    });
  }

  return { parts: partReports, errors };
}

export function formatAuditReport(report) {
  const lines = ["Content depth audit"];
  let lessonCount = 0;

  for (const part of report.parts) {
    lessonCount += part.lessonCount;
    lines.push(
      `Part ${String(part.number).padStart(2, "0")} ${part.title}`
      + ` | lessons ${part.lessonCount}`
      + ` | avg paragraphs ${part.averageNarrativeParagraphCount.toFixed(2)}`
      + ` | visuals ${part.visualCount}`
      + ` | sources ${part.sourceCount}`
      + ` | safety warnings ${part.safetyWarningCount}`
      + ` | errors ${part.errors.length}`,
    );
    for (const error of part.errors) lines.push(`ERROR ${error}`);
  }

  lines.push(
    `${report.errors.length === 0 ? "PASS" : "FAIL"}: `
    + `${lessonCount} lesson(s), ${report.errors.length} error(s)`,
  );
  return lines.join("\n");
}

export function runContentAuditCli(
  argv,
  {
    parts = course,
    write = (message) => console.log(message),
    writeError = (message) => console.error(message),
  } = {},
) {
  try {
    const availablePartNumbers = parts.map((part) => part.number);
    const partNumbers = parsePartFilter(argv, availablePartNumbers);
    const report = auditCourse(parts, { partNumbers });
    write(formatAuditReport(report));
    return report.errors.length === 0 ? 0 : 1;
  } catch (error) {
    writeError(error instanceof Error ? error.message : String(error));
    return 1;
  }
}

const isMain = process.argv[1]
  && pathToFileURL(resolve(process.argv[1])).href === import.meta.url;

if (isMain) {
  process.exitCode = runContentAuditCli(process.argv.slice(2));
}
