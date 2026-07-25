import { escapeHtml } from "../utils.js";

const renderItems = (tag, className, items) => {
  const attribute = className ? ` class="${className}"` : "";
  return `<${tag}${attribute}>${items.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</${tag}>`;
};

function renderSegment(segment) {
  if (segment === null || typeof segment !== "object" || Array.isArray(segment)) {
    throw new TypeError("segment must be an object");
  }

  switch (segment.kind) {
    case "paragraph":
      return `<p>${escapeHtml(segment.text)}</p>`;
    case "bullets":
      return renderItems("ul", "", segment.items);
    case "checklist":
      return renderItems("ol", "checklist", segment.items);
    case "equation":
      return `<figure class="equation" aria-label="${escapeHtml(segment.label)}"><code>${escapeHtml(segment.expression)}</code><figcaption>${escapeHtml(segment.label)}</figcaption></figure>`;
    case "figure": {
      const caption = segment.caption === undefined ? "" : `<figcaption>${escapeHtml(segment.caption)}</figcaption>`;
      return `<figure class="inline-figure"><img src="${escapeHtml(segment.src)}" alt="${escapeHtml(segment.alt)}" loading="lazy">${caption}</figure>`;
    }
    case "lab":
      return `<section class="inline-lab" data-inline-lab="${escapeHtml(segment.id)}" aria-label="${escapeHtml(segment.title)}"></section>`;
    case "note":
      return `<aside class="textbook-note" data-tone="${escapeHtml(segment.tone ?? "info")}"><strong>${escapeHtml(segment.title ?? "참고")}</strong><p>${escapeHtml(segment.text)}</p></aside>`;
    default:
      throw new TypeError(`unsupported segment kind: ${String(segment.kind)}`);
  }
}

export function renderSegments(segments) {
  if (!Array.isArray(segments) || segments.length === 0) {
    throw new TypeError("segments must be a non-empty array");
  }
  return segments.map(renderSegment).join("");
}
