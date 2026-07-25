import { escapeHtml } from "../utils.js";
import { renderSegments } from "./segments.js";

const icons = {
  question: "?",
  answer: "→",
  intuition: "◌",
  principle: "∿",
  formula: "ƒ",
  pcb: "▦",
  measure: "⌁",
  failure: "!",
  checkpoint: "✓",
};

function markupBody(body, type) {
  const safe = escapeHtml(body)
    .replace(/([A-Za-zΑ-ωΔΣ∫∇∂λμωφθζ][A-Za-z0-9_′∞≈≳≪·/()^+\-=√π]*)/g, "<code>$1</code>");
  return type === "formula" ? `<div class="formula-line">${safe}</div>` : `<p>${safe}</p>`;
}

function sanitizeSlug(value) {
  return String(value ?? "")
    .trim()
    .replace(/[^A-Za-z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function blockSlug(block, index) {
  return sanitizeSlug(block.id)
    || sanitizeSlug(`${block.type ?? "block"}-${index + 1}`)
    || `block-${index + 1}`;
}

function uniqueBlockSlug(block, index, blocks) {
  const source = Array.isArray(blocks) ? blocks : [block];
  const used = new Set();
  let current = blockSlug(block, index);

  for (let position = 0; position <= index; position += 1) {
    const item = source[position] ?? (position === index ? block : {});
    const base = blockSlug(item, position);
    let candidate = base;
    let suffix = 2;
    while (used.has(candidate)) {
      candidate = `${base}-${suffix}`;
      suffix += 1;
    }
    used.add(candidate);
    if (position === index) current = candidate;
  }

  return current;
}

export function renderBlock(block, index = 0, blocks) {
  const sectionId = `section-${uniqueBlockSlug(block, index, blocks)}`;
  return `<section id="${sectionId}" class="lesson-block block-${escapeHtml(block.type)}" data-block="${escapeHtml(block.type)}" data-outline-title="${escapeHtml(block.title)}" style="--block-order:${index}">
    <header><span class="block-icon" aria-hidden="true">${icons[block.type] ?? "·"}</span><h2>${escapeHtml(block.title)}</h2></header>
    <div class="block-body">${block.segments?.length ? renderSegments(block.segments) : markupBody(block.body, block.type)}</div>
  </section>`;
}
