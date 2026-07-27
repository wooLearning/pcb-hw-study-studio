const isText = (value) => typeof value === "string" && value.trim().length > 0;
const segmentKinds = new Set([
  "paragraph",
  "bullets",
  "equation",
  "note",
  "figure",
  "lab",
  "checklist",
]);
const measurementRoles = new Set([
  "connection",
  "settings",
  "observation",
  "uncertainty",
]);
const measurementRoleSegmentKinds = new Set([
  "paragraph",
  "bullets",
  "checklist",
  "note",
]);

const isObject = (value) => {
  if (value === null || typeof value !== "object" || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
};

const isHttpUrl = (value) => {
  if (!isText(value)) return false;
  try {
    const { protocol } = new URL(value);
    return protocol === "http:" || protocol === "https:";
  } catch {
    return false;
  }
};

function validateOptionalTextArray(value, path, errors) {
  if (!Array.isArray(value) || !value.every(isText)) {
    errors.push(`${path}: must be an array of non-empty strings`);
  }
}

function validateSources(sources, path, errors) {
  if (!Array.isArray(sources)) {
    errors.push(`${path}: must be an array`);
    return;
  }
  sources.forEach((source, sourceIndex) => {
    const sourcePath = `${path}[${sourceIndex}]`;
    if (!isObject(source)) {
      errors.push(`${sourcePath}: source must be an object`);
      return;
    }
    if (!isText(source.title)) errors.push(`${sourcePath}: source title is required`);
    if (!isHttpUrl(source.url)) errors.push(`${sourcePath}: source url must use HTTP or HTTPS`);
    if (!isText(source.kind)) errors.push(`${sourcePath}: source kind is required`);
  });
}

function validateSegment(segment, path, errors) {
  if (!isObject(segment)) {
    errors.push(`${path}: segment must be an object`);
    return;
  }
  if (!segmentKinds.has(segment.kind)) {
    errors.push(`${path}: unsupported segment kind "${String(segment.kind)}"`);
    return;
  }

  if (segment.kind === "paragraph" && !isText(segment.text)) {
    errors.push(`${path}: paragraph text is required`);
  }
  if (segment.kind === "bullets" || segment.kind === "checklist") {
    if (!Array.isArray(segment.items) || segment.items.length === 0 || !segment.items.every(isText)) {
      errors.push(`${path}: ${segment.kind} items must be a non-empty array of strings`);
    }
  }
  if (segment.kind === "equation") {
    if (!isText(segment.expression)) errors.push(`${path}: equation expression is required`);
    if (!isText(segment.label)) errors.push(`${path}: equation label is required`);
  }
  if (segment.kind === "figure") {
    if (!isText(segment.src)) errors.push(`${path}: figure src is required`);
    if (!isText(segment.alt)) errors.push(`${path}: figure alt is required`);
    if (segment.caption !== undefined && !isText(segment.caption)) {
      errors.push(`${path}: figure caption must be a non-empty string`);
    }
  }
  if (segment.kind === "lab") {
    if (!isText(segment.id)) errors.push(`${path}: lab id is required`);
    if (!isText(segment.title)) errors.push(`${path}: lab title is required`);
  }
  if (segment.kind === "note") {
    if (!isText(segment.text)) errors.push(`${path}: note text is required`);
    if (segment.title !== undefined && !isText(segment.title)) {
      errors.push(`${path}: note title must be a non-empty string`);
    }
    if (segment.tone !== undefined && !isText(segment.tone)) {
      errors.push(`${path}: note tone must be a non-empty string`);
    }
  }
  if (
    segment.measurementRole !== undefined
    && !measurementRoles.has(segment.measurementRole)
  ) {
    errors.push(
      `${path}: measurementRole must be connection, settings, observation, or uncertainty`,
    );
  }
  if (
    segment.measurementRole !== undefined
    && !measurementRoleSegmentKinds.has(segment.kind)
  ) {
    errors.push(
      `${path}: measurementRole is only supported on paragraph, bullets, checklist, or note segments`,
    );
  }
}

export function validateCourse(parts) {
  const errors = [];
  if (!Array.isArray(parts) || parts.length === 0) {
    return ["course must contain at least one part"];
  }

  const partIds = new Set();
  const partNumbers = new Set();
  const lessonIds = new Set();

  parts.forEach((part, partIndex) => {
    const path = `part[${partIndex}]`;
    if (!isText(part?.id)) errors.push(`${path}: part id is required`);
    if (!Number.isInteger(part?.number) || part.number < 1) errors.push(`${path}: part number must be a positive integer`);
    if (!isText(part?.title)) errors.push(`${path}: part title is required`);
    if (partIds.has(part?.id)) errors.push(`${path}: duplicate part id "${part.id}"`);
    if (partNumbers.has(part?.number)) {
      errors.push(`${path}: duplicate part number "${part.number}"`);
    }
    partIds.add(part?.id);
    if (Number.isInteger(part?.number) && part.number > 0) partNumbers.add(part.number);

    if (!Array.isArray(part?.lessons) || part.lessons.length === 0) {
      errors.push(`${path}: lessons must be a non-empty array`);
      return;
    }

    part.lessons.forEach((lesson, lessonIndex) => {
      const lessonPath = `${path}.lesson[${lessonIndex}]`;
      if (!isText(lesson?.id)) errors.push(`${lessonPath}: lesson id is required`);
      if (!isText(lesson?.title)) errors.push(`${lessonPath}: lesson title is required`);
      if (!isText(lesson?.summary)) errors.push(`${lessonPath}: lesson summary is required`);
      if (lessonIds.has(lesson?.id)) errors.push(`${lessonPath}: duplicate lesson id "${lesson.id}"`);
      lessonIds.add(lesson?.id);
      if (lesson?.learningObjectives !== undefined) {
        validateOptionalTextArray(
          lesson.learningObjectives,
          `${lessonPath}.learningObjectives`,
          errors,
        );
      }
      if (lesson?.sources !== undefined) {
        validateSources(lesson.sources, `${lessonPath}.sources`, errors);
      }
      if (lesson?.safety !== undefined) {
        validateOptionalTextArray(lesson.safety, `${lessonPath}.safety`, errors);
      }

      if (!Array.isArray(lesson?.blocks) || lesson.blocks.length === 0) {
        errors.push(`${lessonPath}: blocks must be a non-empty array`);
        return;
      }
      lesson.blocks.forEach((block, blockIndex) => {
        const blockPath = `${lessonPath}.block[${blockIndex}]`;
        if (!isText(block?.type)) errors.push(`${blockPath}: block type is required`);
        if (!isText(block?.body)) errors.push(`${blockPath}: block body is required`);
        if (block?.conditions !== undefined) {
          validateOptionalTextArray(block.conditions, `${blockPath}.conditions`, errors);
        }
        if (block?.exemptReason !== undefined && !isText(block.exemptReason)) {
          errors.push(`${blockPath}.exemptReason: must be a non-empty string`);
        }
        if (block?.segments !== undefined) {
          if (!Array.isArray(block.segments) || block.segments.length === 0) {
            errors.push(`${blockPath}: segments must be a non-empty array`);
          } else {
            block.segments.forEach((segment, segmentIndex) => {
              validateSegment(segment, `${blockPath}.segment[${segmentIndex}]`, errors);
            });
          }
        }
      });
    });
  });

  return errors;
}

export function flattenLessons(parts) {
  if (!Array.isArray(parts)) return [];
  return parts.flatMap((part) =>
    (part.lessons ?? []).map((lesson, lessonIndex) => ({
      ...lesson,
      partId: part.id,
      partNumber: part.number,
      partTitle: part.title,
      lessonNumber: lessonIndex + 1,
    })),
  );
}

export function findLesson(parts, lessonId) {
  return flattenLessons(parts).find((lesson) => lesson.id === lessonId) ?? null;
}
