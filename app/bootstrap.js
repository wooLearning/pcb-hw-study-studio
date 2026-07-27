import { course, courseMeta } from "../course/manifest.js";
import { findLesson, flattenLessons, validateCourse } from "./content-schema.js";
import { createRouter, lessonRouteHref } from "./router.js";
import { buildSearchIndex, searchLessons } from "./search.js";
import { createStudyStore } from "./store.js";
import { createInlineLabRouteLifecycle } from "./labs/inline.js";
import { createCourseDrawerController } from "./mobile-drawer.js";
import { renderLesson, renderToolPage } from "./render/lesson.js";
import {
  handlePageOutlineClick,
  observePageOutline,
  renderPageOutline,
} from "./render/outline.js";
import { focusCoursePartToggle, renderCourseRail } from "./render/shell.js";
import { escapeHtml } from "./utils.js";

const errors = validateCourse(course);
if (errors.length) throw new Error(`Invalid course:\n${errors.join("\n")}`);

const lessons = flattenLessons(course);
const searchIndex = buildSearchIndex(lessons);
const store = createStudyStore();
const elements = {
  tree: document.querySelector("#course-tree"),
  stage: document.querySelector("#lesson-stage"),
  search: document.querySelector("#command-search"),
  searchInput: document.querySelector("#search-input"),
  searchResults: document.querySelector("#search-results"),
  shade: document.querySelector("#drawer-shade"),
  rail: document.querySelector("#course-rail"),
  courseToggle: document.querySelector("#course-toggle"),
  progress: document.querySelector("#progress-bar"),
  progressLabel: document.querySelector("#progress-label"),
  bookmark: document.querySelector("#bookmark-toggle"),
  outline: document.querySelector("#page-outline"),
  routeStatus: document.querySelector("#route-status"),
};
let currentLesson = null;
let outlineObserver = null;
const inlineLabRoute = createInlineLabRouteLifecycle();
const courseDrawer = createCourseDrawerController({
  body: document.body,
  rail: elements.rail,
  toggle: elements.courseToggle,
  shade: elements.shade,
  backgroundElements: [
    elements.stage,
    elements.outline,
    elements.search,
    document.querySelector(".skip-link"),
    document.querySelector(".studio-brand"),
    document.querySelector(".course-label"),
    document.querySelector(".global-actions"),
  ],
  documentRef: document,
  windowRef: window,
});

function updateProgress() {
  const state = store.getState();
  const done = state.completed.length;
  const percent = Math.round((done / lessons.length) * 100);
  elements.progress.style.width = `${percent}%`;
  elements.progressLabel.textContent = `${done} / ${lessons.length}`;
}

function updateRail() {
  const state = store.getState();
  elements.tree.innerHTML = renderCourseRail(course, {
    completed: state.completed,
    currentLessonId: currentLesson?.id,
    expandedParts: state.expandedParts,
  });
}

function closeDrawers() {
  courseDrawer.close({ restoreFocus: false });
}

function renderRoute(route) {
  closeDrawers();
  inlineLabRoute.clear();
  outlineObserver?.disconnect();
  outlineObserver = null;
  elements.outline.innerHTML = "";

  if (route.kind === "invalid") {
    currentLesson = null;
    elements.stage.innerHTML = `<article class="tool-page">
      <header><p class="lesson-kicker">INVALID ROUTE</p>
      <h1>Lesson 주소를 열 수 없습니다</h1>
      <p>주소의 문자 인코딩을 확인해 주세요.</p></header>
    </article>`;
    updateRail();
    elements.routeStatus.textContent = "잘못된 Lesson 주소입니다.";
    elements.stage.focus({ preventScroll: true });
    return;
  }

  if (route.kind === "tools") {
    currentLesson = null;
    elements.stage.innerHTML = renderToolPage(route.id, lessons);
    updateRail();
    elements.routeStatus.textContent = `${route.id} 도구 페이지`;
    elements.stage.focus({ preventScroll: true });
    return;
  }

  const lesson = findLesson(course, route.id) ?? lessons[0];
  const index = lessons.findIndex((item) => item.id === lesson.id);
  const partData = course.find((part) => part.id === lesson.partId);
  currentLesson = lesson;
  store.setLastLesson(lesson.id);
  elements.stage.innerHTML = renderLesson(lesson, {
    part: partData,
    previous: lessons[index - 1] ?? null,
    next: lessons[index + 1] ?? null,
    completed: store.isComplete(lesson.id),
  });
  inlineLabRoute.mount(elements.stage);
  const sectionElements = [...elements.stage.querySelectorAll("[id][data-outline-title]")];
  const sections = sectionElements.map((section) => ({
    id: section.id,
    title: section.dataset.outlineTitle,
  }));
  elements.outline.innerHTML = renderPageOutline(sections);
  outlineObserver = observePageOutline(elements.outline, sectionElements);
  elements.bookmark.setAttribute("aria-pressed", String(store.isBookmarked(lesson.id)));
  elements.bookmark.textContent = store.isBookmarked(lesson.id) ? "★" : "☆";
  document.title = `${lesson.title} — ${courseMeta.title}`;
  updateRail();
  updateProgress();

  elements.stage.querySelector("#complete-lesson")?.addEventListener("click", () => {
    store.toggleComplete(lesson.id);
    renderRoute({ kind: "lesson", id: lesson.id });
  });
  elements.routeStatus.textContent = `${lesson.title} Lesson을 열었습니다.`;
  elements.stage.focus({ preventScroll: true });
  globalThis.scrollTo?.({ top: 0, behavior: "instant" });
}

function openSearch() {
  closeDrawers();
  elements.search.showModal();
  elements.searchInput.value = "";
  elements.searchResults.innerHTML = `<p class="search-empty">찾고 싶은 현상, 공식, 영문 용어를 입력하세요.</p>`;
  elements.searchInput.focus();
}

function showSearchResults() {
  const results = searchLessons(searchIndex, elements.searchInput.value);
  elements.searchResults.innerHTML = results.length
    ? results.map((lesson) => `<a href="${escapeHtml(lessonRouteHref(lesson.id))}">
        <small>PART ${String(lesson.partNumber).padStart(2, "0")} · ${escapeHtml(lesson.partTitle)}</small>
        <strong>${escapeHtml(lesson.title)}</strong>
        <span>${escapeHtml(lesson.summary)}</span>
      </a>`).join("")
    : `<p class="search-empty">일치하는 Lesson이 없습니다. 더 짧은 핵심어로 시도해 보세요.</p>`;
  elements.searchResults.querySelectorAll("a").forEach((link) => link.addEventListener("click", () => elements.search.close()));
}

document.querySelector("#search-open").addEventListener("click", openSearch);
elements.searchInput.addEventListener("input", showSearchResults);
elements.outline.addEventListener("click", (event) => {
  handlePageOutlineClick(event, elements.stage);
});
elements.outline.addEventListener("auxclick", (event) => {
  handlePageOutlineClick(event, elements.stage);
});
elements.tree.addEventListener("click", (event) => {
  const button = event.target.closest(".course-part__toggle");
  if (!button || !elements.tree.contains(button)) return;
  const partId = button.dataset.partId;
  store.toggleExpandedPart(partId);
  updateRail();
  focusCoursePartToggle(elements.tree, partId);
});
elements.bookmark.addEventListener("click", () => {
  if (!currentLesson) return;
  store.toggleBookmark(currentLesson.id);
  elements.bookmark.setAttribute("aria-pressed", String(store.isBookmarked(currentLesson.id)));
  elements.bookmark.textContent = store.isBookmarked(currentLesson.id) ? "★" : "☆";
});
elements.courseToggle.addEventListener("click", (event) => {
  courseDrawer.toggle(event.currentTarget);
});
elements.shade.addEventListener("click", () => courseDrawer.close());
document.addEventListener("keydown", (event) => {
  if (courseDrawer.handleKeydown(event)) return;
  if (event.key === "/" && !/input|textarea/i.test(document.activeElement.tagName)) {
    event.preventDefault();
    openSearch();
  }
});

updateProgress();
createRouter(renderRoute).start();
