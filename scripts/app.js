import { foundationParts } from "../content/foundations.js";
import { electromagneticsPcbParts } from "../content/electromagnetics-pcb.js";
import { integrityEmcParts } from "../content/integrity-emc.js";
import { measurementDebugParts } from "../content/measurement-debug.js";
import { referenceParts } from "../content/references.js";
import {
  createSearchIndex,
  flattenChapters,
  getChapterNeighbors,
  validateParts,
} from "./content-model.js";
import { createProgressStore, readStoredTheme, storeTheme } from "./progress.js";
import { renderChapter, renderNavigation, renderPageToc } from "./render.js";
import { searchChapters } from "./search.js";
import { calculateBlock } from "./calculators.js";

const parts = validateParts([
  ...foundationParts,
  ...electromagneticsPcbParts,
  ...integrityEmcParts,
  ...measurementDebugParts,
  ...referenceParts,
]);
const chapters = flattenChapters(parts);
const chapterById = new Map(chapters.map((chapter) => [chapter.id, chapter]));
const searchIndex = createSearchIndex(chapters);
const progress = createProgressStore();

const elements = {
  view: document.querySelector("#chapter-view"),
  navTree: document.querySelector("#nav-tree"),
  pageToc: document.querySelector("#page-toc"),
  progressLabel: document.querySelector("#progress-label"),
  progressBar: document.querySelector("#progress-bar"),
  readingProgress: document.querySelector("#reading-progress"),
  routeStatus: document.querySelector("#route-status"),
  themeToggle: document.querySelector("#theme-toggle"),
  navToggle: document.querySelector("#nav-toggle"),
  backdrop: document.querySelector("#drawer-backdrop"),
  searchDialog: document.querySelector("#search-dialog"),
  searchOpen: document.querySelector("#search-open"),
  searchInput: document.querySelector("#search-input"),
  searchHint: document.querySelector("#search-hint"),
  searchResults: document.querySelector("#search-results"),
};

let activeChapterId = null;

function routeChapterId() {
  const candidate = decodeURIComponent(location.hash.slice(1));
  return chapterById.has(candidate) ? candidate : chapters[0].id;
}

function updateProgress() {
  const percentage = progress.percentage(chapters.length);
  elements.progressLabel.textContent = `${percentage}%`;
  elements.progressBar.style.width = `${percentage}%`;
  elements.navTree
    .querySelectorAll("[data-chapter-link]")
    .forEach((link) => (link.dataset.read = String(progress.isRead(link.dataset.chapterLink))));
}

function updateNavigationState(chapterId) {
  elements.navTree.querySelectorAll("[data-chapter-link]").forEach((link) => {
    if (link.dataset.chapterLink === chapterId) {
      link.setAttribute("aria-current", "page");
      link.closest("details").open = true;
      link.scrollIntoView({ block: "nearest" });
    } else {
      link.removeAttribute("aria-current");
    }
  });
}

function closeMobileNavigation() {
  document.body.dataset.navOpen = "false";
  elements.navToggle.setAttribute("aria-expanded", "false");
  elements.navToggle.setAttribute("aria-label", "목차 열기");
  elements.backdrop.hidden = true;
}

function renderRoute({ focus = false } = {}) {
  const chapterId = routeChapterId();
  const chapter = chapterById.get(chapterId);
  const neighbors = getChapterNeighbors(chapters, chapterId);

  activeChapterId = chapterId;
  elements.view.innerHTML = renderChapter(chapter, {
    ...neighbors,
    isRead: progress.isRead(chapterId),
  });
  elements.pageToc.innerHTML = renderPageToc(chapter);
  updateNavigationState(chapterId);
  updateProgress();
  elements.routeStatus.textContent = `${chapter.title} 장을 열었습니다.`;
  document.title = `${chapter.title} · PCB HW Study Guide`;
  closeMobileNavigation();
  window.scrollTo({ top: 0, behavior: "instant" });
  if (focus) elements.view.focus({ preventScroll: true });
}

function showSearchResults(query) {
  const results = searchChapters(searchIndex, query).slice(0, 12);
  elements.searchHint.hidden = query.trim().length > 0;

  if (!query.trim()) {
    elements.searchResults.innerHTML = "";
    return;
  }
  if (!results.length) {
    elements.searchResults.innerHTML =
      '<p class="search-empty">일치하는 개념이 없습니다. 더 짧은 단어 또는 영문 용어로 검색해보세요.</p>';
    return;
  }

  elements.searchResults.innerHTML = results
    .map(
      (result) => `<a class="search-result" href="#${result.id}">
        <small>${result.partTitle}</small>
        <strong>${result.title}</strong>
        <span>${result.summary}</span>
      </a>`,
    )
    .join("");
}

function openSearch() {
  if (!elements.searchDialog.open) elements.searchDialog.showModal();
  elements.searchInput.focus();
}

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  elements.themeToggle.setAttribute("aria-label", theme === "dark" ? "라이트 테마로 전환" : "다크 테마로 전환");
  document.querySelector('meta[name="theme-color"]').content = theme === "dark" ? "#102021" : "#0a5c62";
}

elements.navTree.innerHTML = renderNavigation(parts, progress.getReadIds());
applyTheme(
  readStoredTheme() ??
    (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"),
);

elements.view.addEventListener("click", (event) => {
  const button = event.target.closest('[data-action="toggle-read"]');
  if (!button) return;
  const isRead = progress.toggle(activeChapterId);
  button.setAttribute("aria-pressed", String(isRead));
  button.innerHTML = `<span aria-hidden="true">${isRead ? "✓" : "○"}</span>${isRead ? "학습 완료됨" : "학습 완료로 표시"}`;
  updateProgress();
});

elements.view.addEventListener("submit", (event) => {
  const form = event.target.closest(".calculator-form");
  if (!form) return;
  event.preventDefault();
  const card = form.closest("[data-calculator]");
  const output = card.querySelector(".calculator-result");
  const values = Object.fromEntries(
    [...new FormData(form).entries()].map(([name, value]) => [name, Number(value)]),
  );

  try {
    const result = calculateBlock(card.dataset.calculator, values);
    output.dataset.state = "success";
    output.innerHTML = `<strong>${result.value}</strong><span>${result.note}</span>`;
  } catch (error) {
    output.dataset.state = "error";
    output.innerHTML = `<strong>입력값을 확인하세요.</strong><span>${error.message}</span>`;
  }
});

elements.pageToc.addEventListener("click", (event) => {
  const link = event.target.closest('a[href^="#section:"]');
  if (!link) return;
  event.preventDefault();
  const section = document.getElementById(link.hash.replace("#section:", ""));
  section?.scrollIntoView({ behavior: "smooth", block: "start" });
});

elements.themeToggle.addEventListener("click", () => {
  const theme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  applyTheme(theme);
  storeTheme(theme);
});

elements.navToggle.addEventListener("click", () => {
  const next = document.body.dataset.navOpen !== "true";
  document.body.dataset.navOpen = String(next);
  elements.navToggle.setAttribute("aria-expanded", String(next));
  elements.navToggle.setAttribute("aria-label", next ? "목차 닫기" : "목차 열기");
  elements.backdrop.hidden = !next;
});

elements.backdrop.addEventListener("click", closeMobileNavigation);
elements.searchOpen.addEventListener("click", openSearch);
elements.searchInput.addEventListener("input", () => showSearchResults(elements.searchInput.value));
elements.searchResults.addEventListener("click", () => elements.searchDialog.close());

window.addEventListener("keydown", (event) => {
  const editable = event.target.matches("input, textarea, [contenteditable]");
  if (event.key === "/" && !editable) {
    event.preventDefault();
    openSearch();
  }
});

window.addEventListener("hashchange", () => renderRoute({ focus: true }));
window.addEventListener(
  "scroll",
  () => {
    const root = document.documentElement;
    const available = root.scrollHeight - root.clientHeight;
    elements.readingProgress.style.width = `${available > 0 ? (root.scrollTop / available) * 100 : 0}%`;
  },
  { passive: true },
);

if (!location.hash || !chapterById.has(routeChapterId())) {
  history.replaceState(null, "", `#${chapters[0].id}`);
}
renderRoute();
