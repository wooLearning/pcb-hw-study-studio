import { segmentsToText } from "./render/segments.js";

const normalize = (value) => String(value ?? "").toLocaleLowerCase("ko-KR").replace(/\s+/g, " ").trim();
const blockText = (block) => block.segments?.length ? segmentsToText(block.segments) : block.body;

export function buildSearchIndex(lessons) {
  return lessons.map((lesson) => ({
    ...lesson,
    searchTitle: normalize(lesson.title),
    searchTags: normalize((lesson.tags ?? []).join(" ")),
    searchBody: normalize([
      lesson.summary,
      ...(lesson.learningObjectives ?? []),
      ...(lesson.safety ?? []),
      ...(lesson.sources ?? []).flatMap((source) => [source?.title, source?.kind]),
      ...(lesson.blocks ?? []).flatMap((block) => [block.title, blockText(block)]),
    ].join(" ")),
  }));
}

export function searchLessons(index, rawQuery, limit = 12) {
  const query = normalize(rawQuery);
  const terms = query.split(" ").filter(Boolean);
  if (terms.length === 0) return [];

  return index
    .map((lesson) => {
      let score = 0;
      if (lesson.searchTitle.includes(query)) score += 18;
      if (lesson.searchTags.includes(query)) score += 8;
      if (lesson.searchBody.includes(query)) score += 6;
      for (const term of terms) {
        if (lesson.searchTitle === term) score += 20;
        else if (lesson.searchTitle.startsWith(term)) score += 12;
        else if (lesson.searchTitle.includes(term)) score += 8;
        if (lesson.searchTags.includes(term)) score += 5;
        if (lesson.searchBody.includes(term)) score += 2;
      }
      return { ...lesson, score };
    })
    .filter((lesson) => lesson.score > 0)
    .sort((a, b) => b.score - a.score || a.partNumber - b.partNumber)
    .slice(0, limit);
}
