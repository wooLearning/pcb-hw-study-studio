import { escapeHtml } from "../utils.js";

const isText = (value) => typeof value === "string" && value.trim().length > 0;

const requireText = (segment, field) => {
  if (!isText(segment[field])) {
    throw new TypeError(`${segment.kind} ${field} must be a non-empty string`);
  }
};

function assertSegment(segment) {
  if (segment === null || typeof segment !== "object" || Array.isArray(segment)) {
    throw new TypeError("segment must be an object");
  }

  switch (segment.kind) {
    case "paragraph":
      requireText(segment, "text");
      return;
    case "bullets":
    case "checklist":
      if (!Array.isArray(segment.items) || segment.items.length === 0 || !segment.items.every(isText)) {
        throw new TypeError(`${segment.kind} items must be a non-empty array of strings`);
      }
      return;
    case "equation":
      requireText(segment, "expression");
      requireText(segment, "label");
      return;
    case "figure":
      requireText(segment, "src");
      requireText(segment, "alt");
      if (segment.caption !== undefined) requireText(segment, "caption");
      return;
    case "lab":
      requireText(segment, "id");
      requireText(segment, "title");
      return;
    case "note":
      requireText(segment, "text");
      if (segment.title !== undefined) requireText(segment, "title");
      if (segment.tone !== undefined) requireText(segment, "tone");
      return;
    default:
      throw new TypeError(`unsupported segment kind: ${String(segment.kind)}`);
  }
}

function assertSegments(segments) {
  if (!Array.isArray(segments) || segments.length === 0) {
    throw new TypeError("segments must be a non-empty array");
  }
  segments.forEach(assertSegment);
}

const renderItems = (tag, className, items) => {
  const attribute = className ? ` class="${className}"` : "";
  return `<${tag}${attribute}>${items.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</${tag}>`;
};

function renderSegment(segment) {
  switch (segment.kind) {
    case "paragraph":
      return `<p>${escapeHtml(segment.text)}</p>`;
    case "bullets":
      return renderItems("ul", "", segment.items);
    case "checklist":
      return renderItems("ol", "checklist", segment.items);
    case "equation":
      return `<figure class="equation" aria-label="${escapeHtml(segment.label)}"><code>${escapeHtml(segment.expression)}</code><figcaption>${escapeHtml(segment.label)}</figcaption></figure>`;
    case "figure":
      return `<figure class="inline-figure"><img src="${escapeHtml(segment.src)}" alt="${escapeHtml(segment.alt)}" loading="lazy"><figcaption>${escapeHtml(segment.caption ?? "")}</figcaption></figure>`;
    case "lab":
      return `<section class="inline-lab" data-inline-lab="${escapeHtml(segment.id)}" aria-label="${escapeHtml(segment.title)}"></section>`;
    case "note":
      return `<aside class="textbook-note" data-tone="${escapeHtml(segment.tone ?? "info")}"><strong>${escapeHtml(segment.title ?? "참고")}</strong><p>${escapeHtml(segment.text)}</p></aside>`;
  }
}

export function renderSegments(segments) {
  assertSegments(segments);
  return segments.map(renderSegment).join("");
}

export function segmentsToText(segments) {
  assertSegments(segments);
  return segments.map((segment) => {
    switch (segment.kind) {
      case "paragraph":
        return segment.text;
      case "bullets":
      case "checklist":
        return segment.items.join(" ");
      case "equation":
        return `${segment.expression} ${segment.label}`;
      case "note":
        return `${segment.title ?? "참고"} ${segment.text}`;
      case "figure":
        return [segment.alt, segment.caption].filter(Boolean).join(" ");
      case "lab":
        return segment.title;
    }
  }).join(" ");
}
