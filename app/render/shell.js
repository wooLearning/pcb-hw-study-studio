import { escapeHtml } from "../utils.js";

export function renderCourseRail(parts, state = {}) {
  const completed = new Set(state.completed ?? []);
  return parts.map((part) => {
    const done = part.lessons.filter((lesson) => completed.has(lesson.id)).length;
    const lessonLinks = part.lessons.map((lesson, index) => {
      const active = lesson.id === state.currentLessonId;
      const complete = completed.has(lesson.id);
      return `<li>
        <a class="rail-lesson${active ? " is-active" : ""}${complete ? " is-complete" : ""}" href="#/lesson/${escapeHtml(lesson.id)}"${active ? ' aria-current="page"' : ""}>
          <span class="lesson-index">${String(index + 1).padStart(2, "0")}</span>
          <span>${escapeHtml(lesson.title)}</span>
          <i aria-hidden="true">${complete ? "✓" : ""}</i>
        </a>
      </li>`;
    }).join("");

    return `<section class="rail-part" data-accent="${escapeHtml(part.accent)}">
      <button class="part-toggle" type="button" aria-expanded="${part.lessons.some((lesson) => lesson.id === state.currentLessonId)}">
        <span><small>PART ${String(part.number).padStart(2, "0")}</small><strong>${escapeHtml(part.title)}</strong></span>
        <span class="part-count">${done}/${part.lessons.length}</span>
      </button>
      <ol class="part-lessons">${lessonLinks}</ol>
    </section>`;
  }).join("");
}
