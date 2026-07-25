const requiredString = (value) => typeof value === "string" && value.trim().length > 0;

export function validateParts(parts) {
  if (!Array.isArray(parts)) {
    throw new TypeError("content must be an array of parts");
  }

  const partIds = new Set();
  const chapterIds = new Set();

  for (const part of parts) {
    if (!requiredString(part?.id) || !requiredString(part?.title) || !Array.isArray(part?.chapters)) {
      throw new TypeError("part requires id, title, chapters");
    }
    if (partIds.has(part.id)) throw new Error(`duplicate part id: ${part.id}`);
    partIds.add(part.id);

    for (const chapter of part.chapters) {
      if (
        !requiredString(chapter?.id) ||
        !requiredString(chapter?.title) ||
        !requiredString(chapter?.summary) ||
        !Array.isArray(chapter?.blocks)
      ) {
        throw new TypeError(`invalid chapter in ${part.id}`);
      }
      if (chapterIds.has(chapter.id)) throw new Error(`duplicate chapter id: ${chapter.id}`);
      chapterIds.add(chapter.id);
    }
  }

  return parts;
}

export function flattenChapters(parts) {
  return validateParts(parts).flatMap((part, partIndex) =>
    part.chapters.map((chapter, chapterIndex) => ({
      ...chapter,
      partId: part.id,
      partTitle: part.title,
      partNumber: partIndex,
      chapterNumber: chapterIndex + 1,
    })),
  );
}

export function createSearchIndex(chapters) {
  return chapters.map((chapter) => ({
    id: chapter.id,
    title: chapter.title,
    summary: chapter.summary,
    partTitle: chapter.partTitle,
    searchText: [
      chapter.searchText ?? "",
      ...chapter.blocks.flatMap((block) => [
        block.title ?? "",
        block.kicker ?? "",
        block.text ?? "",
        block.html?.replace(/<[^>]+>/g, " ") ?? "",
      ]),
    ].join(" "),
  }));
}

export function getChapterNeighbors(chapters, chapterId) {
  const index = chapters.findIndex((chapter) => chapter.id === chapterId);
  if (index < 0) return { previous: null, next: null };
  return {
    previous: chapters[index - 1] ?? null,
    next: chapters[index + 1] ?? null,
  };
}
