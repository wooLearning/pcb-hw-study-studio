import { escapeHtml } from "../utils.js";
import { lessonRouteHref } from "../router.js";

function createUniqueListId(partId, usedIds) {
  const safePartId = String(partId)
    .trim()
    .replace(/[^A-Za-z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "") || "item";
  const baseId = `part-${safePartId}-lessons`;
  let listId = baseId;
  let suffix = 2;
  while (usedIds.has(listId)) {
    listId = `${baseId}-${suffix}`;
    suffix += 1;
  }
  usedIds.add(listId);
  return listId;
}

export function focusCoursePartToggle(courseTree, partId) {
  const button = [...courseTree.querySelectorAll(".course-part__toggle")]
    .find((candidate) => candidate.dataset.partId === partId);
  if (!button) return false;
  button.focus();
  return true;
}

export function renderCourseRail(parts, state = {}) {
  const completed = new Set(state.completed ?? []);
  const usedIds = new Set();
  return parts.map((part) => {
    const done = part.lessons.filter((lesson) => completed.has(lesson.id)).length;
    const lessonLinks = part.lessons.map((lesson, index) => {
      const active = lesson.id === state.currentLessonId;
      const complete = completed.has(lesson.id);
      return `<li>
        <a class="course-lesson${active ? " is-active" : ""}${complete ? " is-complete" : ""}" href="${escapeHtml(lessonRouteHref(lesson.id))}"${active ? ' aria-current="page"' : ""}>
          <span class="course-lesson__index">${String(index + 1).padStart(2, "0")}</span>
          <span class="course-lesson__title">${escapeHtml(lesson.title)}</span>
          <span class="course-lesson__status" aria-label="${complete ? "완료" : "미완료"}">${complete ? "✓" : ""}</span>
        </a>
      </li>`;
    }).join("");

    const listId = createUniqueListId(part.id, usedIds);
    const expanded = state.expandedParts?.includes(part.id)
      || part.lessons.some((lesson) => lesson.id === state.currentLessonId);
    return `<section class="course-part">
      <button class="course-part__toggle" type="button" data-part-id="${escapeHtml(part.id)}" aria-expanded="${expanded}" aria-controls="${listId}">
        <span><small>PART ${String(part.number).padStart(2, "0")}</small><strong>${escapeHtml(part.title)}</strong></span>
        <span class="course-part__count">${done}/${part.lessons.length}</span>
      </button>
      <ol id="${listId}" class="course-part__lessons"${expanded ? "" : " hidden"}>${lessonLinks}</ol>
    </section>`;
  }).join("");
}
