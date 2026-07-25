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

export function renderBlock(block, index) {
  return `<section class="lesson-block block-${escapeHtml(block.type)}" data-block="${escapeHtml(block.type)}" style="--block-order:${index}">
    <header><span class="block-icon" aria-hidden="true">${icons[block.type] ?? "·"}</span><h2>${escapeHtml(block.title)}</h2></header>
    <div class="block-body">${block.segments?.length ? renderSegments(block.segments) : markupBody(block.body, block.type)}</div>
  </section>`;
}
