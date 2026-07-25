import { course, courseMeta } from "../course/manifest.js";
import { findLesson, flattenLessons, validateCourse } from "./content-schema.js";
import { createRouter } from "./router.js";
import { buildSearchIndex, searchLessons } from "./search.js";
import { createStudyStore } from "./store.js";
import { renderLesson, renderToolPage } from "./render/lesson.js";
import { renderCourseRail } from "./render/shell.js";
import { mountLab } from "./labs/registry.js";
import { escapeHtml } from "./utils.js";

const errors = validateCourse(course);
if (errors.length) throw new Error(`Invalid course:\n${errors.join("\n")}`);

const lessons = flattenLessons(course);
const searchIndex = buildSearchIndex(lessons);
const store = createStudyStore();
const elements = {
  tree: document.querySelector("#course-tree"),
  stage: document.querySelector("#lesson-stage"),
  dock: document.querySelector("#lab-dock"),
  labStage: document.querySelector("#lab-stage"),
  search: document.querySelector("#command-search"),
  searchInput: document.querySelector("#search-input"),
  searchResults: document.querySelector("#search-results"),
  shade: document.querySelector("#drawer-shade"),
  rail: document.querySelector("#course-rail"),
  progress: document.querySelector("#progress-bar"),
  progressLabel: document.querySelector("#progress-label"),
  topProgress: document.querySelector("#top-progress"),
  bookmark: document.querySelector("#bookmark-toggle"),
  routeStatus: document.querySelector("#route-status"),
};
let currentLesson = null;

function updateProgress() {
  const state = store.getState();
  const done = state.completed.length;
  const percent = Math.round((done / lessons.length) * 100);
  elements.progress.style.width = `${percent}%`;
  elements.progressLabel.textContent = `${done} / ${lessons.length}`;
  elements.topProgress.textContent = `${percent}%`;
}

function updateRail() {
  elements.tree.innerHTML = renderCourseRail(course, {
    completed: store.getState().completed,
    currentLessonId: currentLesson?.id,
  });
  elements.tree.querySelectorAll(".part-toggle").forEach((button) => button.addEventListener("click", () => {
    const expanded = button.getAttribute("aria-expanded") === "true";
    button.setAttribute("aria-expanded", String(!expanded));
  }));
}

function closeDrawers() {
  document.body.classList.remove("course-open", "lab-open");
  elements.shade.hidden = true;
  document.querySelector("#course-toggle")?.setAttribute("aria-expanded", "false");
}

function openLab(id) {
  mountLab(id, elements.labStage);
  document.body.classList.add("lab-open");
  elements.shade.hidden = false;
  elements.dock.scrollTop = 0;
}

function renderRoute(route) {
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
  elements.bookmark.setAttribute("aria-pressed", String(store.isBookmarked(lesson.id)));
  elements.bookmark.textContent = store.isBookmarked(lesson.id) ? "★" : "☆";
  document.title = `${lesson.title} — ${courseMeta.title}`;
  updateRail();
  updateProgress();

  elements.stage.querySelector("#complete-lesson")?.addEventListener("click", () => {
    store.toggleComplete(lesson.id);
    renderRoute({ kind: "lesson", id: lesson.id });
  });
  elements.stage.querySelector("[data-lab]")?.addEventListener("click", (event) => openLab(event.currentTarget.dataset.lab));
  elements.routeStatus.textContent = `${lesson.title} Lesson을 열었습니다.`;
  elements.stage.focus({ preventScroll: true });
  globalThis.scrollTo?.({ top: 0, behavior: "instant" });
  closeDrawers();
}

function openSearch() {
  elements.search.showModal();
  elements.searchInput.value = "";
  elements.searchResults.innerHTML = `<p class="search-empty">찾고 싶은 현상, 공식, 영문 용어를 입력하세요.</p>`;
  elements.searchInput.focus();
}

function showSearchResults() {
  const results = searchLessons(searchIndex, elements.searchInput.value);
  elements.searchResults.innerHTML = results.length
    ? results.map((lesson) => `<a href="#/lesson/${escapeHtml(lesson.id)}">
        <small>PART ${String(lesson.partNumber).padStart(2, "0")} · ${escapeHtml(lesson.partTitle)}</small>
        <strong>${escapeHtml(lesson.title)}</strong>
        <span>${escapeHtml(lesson.summary)}</span>
      </a>`).join("")
    : `<p class="search-empty">일치하는 Lesson이 없습니다. 더 짧은 핵심어로 시도해 보세요.</p>`;
  elements.searchResults.querySelectorAll("a").forEach((link) => link.addEventListener("click", () => elements.search.close()));
}

document.documentElement.dataset.theme = store.getState().theme;
document.querySelector("#theme-toggle").addEventListener("click", () => {
  const theme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  document.documentElement.dataset.theme = theme;
  store.setTheme(theme);
});
document.querySelector("#search-open").addEventListener("click", openSearch);
elements.searchInput.addEventListener("input", showSearchResults);
elements.bookmark.addEventListener("click", () => {
  if (!currentLesson) return;
  store.toggleBookmark(currentLesson.id);
  elements.bookmark.setAttribute("aria-pressed", String(store.isBookmarked(currentLesson.id)));
  elements.bookmark.textContent = store.isBookmarked(currentLesson.id) ? "★" : "☆";
});
document.querySelector("#course-toggle").addEventListener("click", (event) => {
  const open = !document.body.classList.contains("course-open");
  document.body.classList.toggle("course-open", open);
  elements.shade.hidden = !open;
  event.currentTarget.setAttribute("aria-expanded", String(open));
});
document.querySelector("#lab-close").addEventListener("click", closeDrawers);
elements.shade.addEventListener("click", closeDrawers);
document.addEventListener("keydown", (event) => {
  if (event.key === "/" && !/input|textarea/i.test(document.activeElement.tagName)) {
    event.preventDefault();
    openSearch();
  }
  if (event.key === "Escape") closeDrawers();
});

updateProgress();
createRouter(renderRoute).start();
