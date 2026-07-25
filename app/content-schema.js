const isText = (value) => typeof value === "string" && value.trim().length > 0;

export function validateCourse(parts) {
  const errors = [];
  if (!Array.isArray(parts) || parts.length === 0) {
    return ["course must contain at least one part"];
  }

  const partIds = new Set();
  const lessonIds = new Set();

  parts.forEach((part, partIndex) => {
    const path = `part[${partIndex}]`;
    if (!isText(part?.id)) errors.push(`${path}: part id is required`);
    if (!Number.isInteger(part?.number) || part.number < 1) errors.push(`${path}: part number must be a positive integer`);
    if (!isText(part?.title)) errors.push(`${path}: part title is required`);
    if (partIds.has(part?.id)) errors.push(`${path}: duplicate part id "${part.id}"`);
    partIds.add(part?.id);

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

      if (!Array.isArray(lesson?.blocks) || lesson.blocks.length === 0) {
        errors.push(`${lessonPath}: blocks must be a non-empty array`);
        return;
      }
      lesson.blocks.forEach((block, blockIndex) => {
        const blockPath = `${lessonPath}.block[${blockIndex}]`;
        if (!isText(block?.type)) errors.push(`${blockPath}: block type is required`);
        if (!isText(block?.body)) errors.push(`${blockPath}: block body is required`);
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
