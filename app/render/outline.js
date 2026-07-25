import { escapeHtml } from "../utils.js";

function sanitizeSectionId(value) {
  return String(value ?? "")
    .trim()
    .replace(/[^A-Za-z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function renderPageOutline(sections, activeId) {
  if (!Array.isArray(sections)) return "";

  const usedIds = new Set();
  const safeSections = sections
    .filter((section) => section && typeof section === "object")
    .map((section) => ({
      baseId: sanitizeSectionId(section.id),
      title: String(section.title ?? ""),
    }))
    .filter((section) => section.baseId)
    .map((section) => {
      let id = section.baseId;
      let suffix = 2;
      while (usedIds.has(id)) {
        id = `${section.baseId}-${suffix}`;
        suffix += 1;
      }
      usedIds.add(id);
      return { id, title: section.title };
    });

  if (!safeSections.length) return "";

  const requestedActiveId = sanitizeSectionId(activeId);
  const currentId = safeSections.find(({ id }) => id === requestedActiveId)?.id
    ?? safeSections[0].id;

  return `<div class="page-outline__inner">
    <strong>이 페이지에서</strong>
    <ol>${safeSections.map((section) => `<li><a href="#${escapeHtml(section.id)}"${section.id === currentId ? ' aria-current="location"' : ""}>${escapeHtml(section.title)}</a></li>`).join("")}</ol>
  </div>`;
}

export function setActiveOutlineLink(outline, activeId) {
  if (!outline || !activeId) return false;

  const links = [...outline.querySelectorAll('a[href^="#"]')];
  const target = links.find((link) => link.hash === `#${activeId}`);
  if (!target) return false;

  links.forEach((link) => link.removeAttribute("aria-current"));
  target.setAttribute("aria-current", "location");
  return true;
}

export function observePageOutline(outline, sections) {
  if (
    typeof globalThis.IntersectionObserver !== "function"
    || !outline
    || !Array.isArray(sections)
    || !sections.length
  ) {
    return null;
  }

  const anchorTop = 76;
  const visibleSections = new Map();
  const observer = new globalThis.IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        visibleSections.set(entry.target, {
          top: entry.boundingClientRect.top,
          ratio: entry.intersectionRatio,
        });
      } else {
        visibleSections.delete(entry.target);
      }
    });

    const visible = [...visibleSections.entries()]
      .sort(([, a], [, b]) =>
        Math.abs(a.top - anchorTop) - Math.abs(b.top - anchorTop)
        || b.ratio - a.ratio);

    let activeSection = visible[0]?.[0];
    if (!activeSection) {
      activeSection = sections[0];
      for (const section of sections) {
        if (section.getBoundingClientRect().top > anchorTop) break;
        activeSection = section;
      }
    }

    setActiveOutlineLink(outline, activeSection.id);
  }, {
    rootMargin: `-${anchorTop}px 0px -65% 0px`,
    threshold: [0, 0.1, 0.5, 1],
  });

  sections.forEach((section) => observer.observe(section));
  return observer;
}
