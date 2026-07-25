import { escapeHtml } from "../utils.js";

function isSafeSectionId(value) {
  return typeof value === "string" && /^[A-Za-z0-9_-]+$/.test(value);
}

export function renderPageOutline(sections, activeId) {
  if (!Array.isArray(sections)) return "";

  const usedIds = new Set();
  const safeSections = sections
    .filter((section) => section && typeof section === "object")
    .filter((section) => {
      if (!isSafeSectionId(section.id) || usedIds.has(section.id)) return false;
      usedIds.add(section.id);
      return true;
    })
    .map((section) => {
      return { id: section.id, title: String(section.title ?? "") };
    });

  if (!safeSections.length) return "";

  const currentId = safeSections.find(({ id }) => id === activeId)?.id
    ?? safeSections[0].id;

  return `<div class="page-outline__inner">
    <strong>이 페이지에서</strong>
    <ol>${safeSections.map((section) => `<li><a href="#${escapeHtml(section.id)}" data-outline-target="${escapeHtml(section.id)}"${section.id === currentId ? ' aria-current="location"' : ""}>${escapeHtml(section.title)}</a></li>`).join("")}</ol>
  </div>`;
}

export function setActiveOutlineLink(outline, activeId) {
  if (!outline || !activeId) return false;

  const links = [...outline.querySelectorAll("a[data-outline-target]")];
  const target = links.find((link) => link.dataset.outlineTarget === activeId);
  if (!target) return false;

  links.forEach((link) => link.removeAttribute("aria-current"));
  target.setAttribute("aria-current", "location");
  return true;
}

export function selectActiveOutlineSection(sections, anchorTop = 76) {
  if (!Array.isArray(sections) || !sections.length) return null;

  let lastPassed = null;
  let nearestUpcoming = null;

  for (const section of sections) {
    const rect = section.getBoundingClientRect();
    if (rect.top <= anchorTop && rect.bottom > anchorTop) return section;
    if (rect.top <= anchorTop) {
      lastPassed = section;
    } else if (!nearestUpcoming) {
      nearestUpcoming = section;
    }
  }

  return lastPassed ?? nearestUpcoming ?? sections[0];
}

export function observePageOutline(outline, sections, environment = globalThis) {
  const Observer = environment.IntersectionObserver;
  if (
    typeof Observer !== "function"
    || !outline
    || !Array.isArray(sections)
    || !sections.length
  ) {
    return null;
  }

  const anchorTop = 76;
  const updateActiveSection = () => {
    const activeSection = selectActiveOutlineSection(sections, anchorTop);
    if (activeSection) setActiveOutlineLink(outline, activeSection.id);
  };
  const observer = new Observer(updateActiveSection, {
    rootMargin: `-${anchorTop}px 0px -65% 0px`,
    threshold: [0, 0.1, 0.5, 1],
  });
  const requestFrame = environment.requestAnimationFrame?.bind(environment);
  const cancelFrame = environment.cancelAnimationFrame?.bind(environment);
  const canListen = typeof environment.addEventListener === "function";
  let frameId = null;
  let disconnected = false;

  const scheduleUpdate = () => {
    if (disconnected || frameId !== null) return;
    if (!requestFrame) {
      updateActiveSection();
      return;
    }
    frameId = requestFrame(() => {
      frameId = null;
      if (!disconnected) updateActiveSection();
    });
  };

  sections.forEach((section) => observer.observe(section));
  if (canListen) {
    environment.addEventListener("scroll", scheduleUpdate, { passive: true });
    environment.addEventListener("resize", scheduleUpdate);
  }

  return {
    disconnect() {
      if (disconnected) return;
      disconnected = true;
      observer.disconnect();
      if (frameId !== null) cancelFrame?.(frameId);
      frameId = null;
      if (canListen) {
        environment.removeEventListener("scroll", scheduleUpdate);
        environment.removeEventListener("resize", scheduleUpdate);
      }
    },
  };
}

export function handlePageOutlineClick(event, stage, prefersReducedMotion) {
  const link = event.target?.closest?.("a[data-outline-target]");
  if (!link) return false;
  event.preventDefault();
  if (
    (event.button != null && event.button !== 0)
    || event.metaKey
    || event.ctrlKey
    || event.shiftKey
    || event.altKey
  ) {
    return false;
  }

  const targetId = link.dataset.outlineTarget;
  if (!isSafeSectionId(targetId) || !stage) return false;

  const target = [...stage.querySelectorAll("[id][data-outline-title]")]
    .find((section) => section.id === targetId);
  if (!target) return false;

  const reduceMotion = prefersReducedMotion
    ?? globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    ?? false;
  target.scrollIntoView({
    behavior: reduceMotion ? "auto" : "smooth",
    block: "start",
  });
  return true;
}
