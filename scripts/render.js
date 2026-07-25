const escapeHtml = (value = "") =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");

const slugify = (value, index) =>
  `${value ?? "section"}-${index + 1}`
    .normalize("NFKC")
    .toLocaleLowerCase("ko")
    .replace(/[^a-z0-9가-힣]+/g, "-")
    .replace(/^-|-$/g, "");

function renderHero(block, sectionId) {
  return `<section class="lesson-block hero-block" id="${sectionId}">
    <span class="overline">${escapeHtml(block.kicker)}</span>
    <h2>${escapeHtml(block.title)}</h2>
    <p>${escapeHtml(block.text)}</p>
    <div class="hero-stats">
      ${(block.stats ?? [])
        .map(([value, label]) => `<div><strong>${escapeHtml(value)}</strong><span>${escapeHtml(label)}</span></div>`)
        .join("")}
    </div>
  </section>`;
}

function renderConceptGrid(block, sectionId) {
  return `<section class="lesson-block" id="${sectionId}">
    <h2>${escapeHtml(block.title)}</h2>
    <div class="concept-grid">
      ${block.items
        .map(
          (item) => `<article class="concept-card tone-${escapeHtml(item.tone)}">
            <span>${escapeHtml(item.label)}</span>
            <h3>${escapeHtml(item.title)}</h3>
            <p>${escapeHtml(item.text)}</p>
          </article>`,
        )
        .join("")}
    </div>
  </section>`;
}

function renderFlow(block, sectionId) {
  return `<section class="lesson-block" id="${sectionId}">
    <h2>${escapeHtml(block.title)}</h2>
    <div class="flow-list">
      ${block.steps
        .map(
          ([index, title, text]) => `<div class="flow-item">
            <span class="flow-index">${escapeHtml(index)}</span>
            <div class="flow-copy"><strong>${escapeHtml(title)}</strong><span>${escapeHtml(text)}</span></div>
          </div>`,
        )
        .join("")}
    </div>
  </section>`;
}

function renderCallout(block, sectionId) {
  return `<aside class="lesson-block callout callout-${escapeHtml(block.tone)}" id="${sectionId}">
    <span class="block-label">${escapeHtml(block.label)}</span>
    <h2>${escapeHtml(block.title)}</h2>
    <p>${escapeHtml(block.text)}</p>
  </aside>`;
}

function renderKey(block, sectionId) {
  return `<section class="lesson-block key-block" id="${sectionId}">
    <span class="block-label">ONE SENTENCE</span>
    <h2>${escapeHtml(block.title)}</h2>
    <p>${escapeHtml(block.text)}</p>
  </section>`;
}

function renderFormula(block, sectionId) {
  return `<section class="lesson-block formula-card" id="${sectionId}">
    <div class="formula-head"><h2>${escapeHtml(block.title)}</h2></div>
    <div class="formula-body">
      <div class="formula-expression">${escapeHtml(block.expression)}</div>
      <p class="formula-meaning">${escapeHtml(block.meaning)}</p>
    </div>
    <dl class="formula-vars">
      ${block.variables
        .map(([name, meaning]) => `<div><dt>${escapeHtml(name)}</dt><dd>${escapeHtml(meaning)}</dd></div>`)
        .join("")}
    </dl>
  </section>`;
}

function renderCompare(block, sectionId) {
  const card = (side) => `<article class="compare-card">
    <h3>${escapeHtml(side.label)}</h3>
    <ul>${side.items.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>
  </article>`;
  return `<section class="lesson-block" id="${sectionId}">
    <h2>${escapeHtml(block.title)}</h2>
    <div class="compare-grid">${card(block.left)}${card(block.right)}</div>
  </section>`;
}

function renderTable(block, sectionId) {
  return `<section class="lesson-block" id="${sectionId}">
    <h2>${escapeHtml(block.title)}</h2>
    <div class="data-table-wrap">
      <table class="data-table">
        <thead><tr>${block.columns.map((column) => `<th scope="col">${escapeHtml(column)}</th>`).join("")}</tr></thead>
        <tbody>${block.rows
          .map((row) => `<tr>${row.map((cell) => `<td>${escapeHtml(cell)}</td>`).join("")}</tr>`)
          .join("")}</tbody>
      </table>
    </div>
  </section>`;
}

function renderQuiz(block, sectionId) {
  return `<section class="lesson-block" id="${sectionId}">
    <details class="quiz-card">
      <summary>${escapeHtml(block.question)}</summary>
      <div class="quiz-content">
        <p class="quiz-hint"><strong>생각의 실마리:</strong> ${escapeHtml(block.hint)}</p>
        <p class="quiz-answer"><strong>해설:</strong> ${escapeHtml(block.answer)}</p>
      </div>
    </details>
  </section>`;
}

function renderFigure(block, sectionId) {
  return `<section class="lesson-block" id="${sectionId}">
    <h2>${escapeHtml(block.title)}</h2>
    <figure class="figure-card">
      <div class="figure-stage"><img src="${escapeHtml(block.src)}" alt="${escapeHtml(block.alt)}"></div>
      <figcaption>${escapeHtml(block.caption)}</figcaption>
    </figure>
  </section>`;
}

function renderProse(block, sectionId) {
  return `<section class="lesson-block" id="${sectionId}">
    <h2>${escapeHtml(block.title)}</h2>
    ${block.html}
  </section>`;
}

function renderSources(block, sectionId) {
  return `<section class="lesson-block" id="${sectionId}">
    <h2>${escapeHtml(block.title)}</h2>
    <div class="source-list">
      ${block.items
        .map(
          (item) => `<a class="source-card" href="${escapeHtml(item.url)}" target="_blank" rel="noreferrer noopener">
            <span class="source-arrow" aria-hidden="true">↗</span>
            <strong>${escapeHtml(item.label)}</strong>
            <span>${escapeHtml(item.note)}</span>
          </a>`,
        )
        .join("")}
    </div>
  </section>`;
}

function renderCalculator(block, sectionId) {
  return `<section class="lesson-block calculator-card" id="${sectionId}" data-calculator="${escapeHtml(block.calculator)}">
    <div class="calculator-intro">
      <span class="block-label">TRY IT</span>
      <h2>${escapeHtml(block.title)}</h2>
      <p>${escapeHtml(block.description)}</p>
    </div>
    <form class="calculator-form">
      <div class="calculator-fields">
        ${block.fields
          .map(
            (field) => `<label>
              <span>${escapeHtml(field.label)}</span>
              <span class="input-with-unit">
                <input type="number" name="${escapeHtml(field.name)}" value="${escapeHtml(field.value)}" step="${escapeHtml(field.step ?? "any")}" min="${escapeHtml(field.min ?? 0.000001)}" inputmode="decimal">
                <small>${escapeHtml(field.unit)}</small>
              </span>
            </label>`,
          )
          .join("")}
      </div>
      <button type="submit">계산하기</button>
    </form>
    <output class="calculator-result" aria-live="polite">
      <strong>값을 입력해 직접 확인해보세요.</strong>
      <span>${escapeHtml(block.initialNote ?? "계산 결과와 적용 조건이 여기에 표시됩니다.")}</span>
    </output>
  </section>`;
}

const blockRenderers = {
  hero: renderHero,
  "concept-grid": renderConceptGrid,
  flow: renderFlow,
  callout: renderCallout,
  key: renderKey,
  formula: renderFormula,
  compare: renderCompare,
  table: renderTable,
  quiz: renderQuiz,
  figure: renderFigure,
  prose: renderProse,
  sources: renderSources,
  calculator: renderCalculator,
};

export function getPageSections(chapter) {
  return chapter.blocks
    .map((block, index) => ({
      id: slugify(block.title ?? block.question ?? block.type, index),
      title: block.title ?? (block.type === "quiz" ? "복습 문제" : null),
    }))
    .filter((section) => section.title);
}

export function renderPageToc(chapter) {
  return getPageSections(chapter)
    .map((section) => `<a href="#section:${section.id}">${escapeHtml(section.title)}</a>`)
    .join("");
}

export function renderChapter(chapter, { previous, next, isRead }) {
  const sections = getPageSections(chapter);
  const blocks = chapter.blocks
    .map((block, index) => {
      const renderer = blockRenderers[block.type];
      if (!renderer) throw new Error(`unknown block type: ${block.type}`);
      return renderer(block, sections[index]?.id ?? slugify(block.type, index));
    })
    .join("");

  const previousLink = previous
    ? `<a class="page-link" href="#${escapeHtml(previous.id)}"><small>← 이전 장</small><strong>${escapeHtml(previous.title)}</strong></a>`
    : "<span></span>";
  const nextLink = next
    ? `<a class="page-link page-link-next" href="#${escapeHtml(next.id)}"><small>다음 장 →</small><strong>${escapeHtml(next.title)}</strong></a>`
    : "<span></span>";

  return `<article data-chapter-id="${escapeHtml(chapter.id)}">
    <header class="chapter-header">
      <div class="chapter-kicker">PART ${String(chapter.partNumber).padStart(2, "0")} · CHAPTER ${String(chapter.chapterNumber).padStart(2, "0")}</div>
      <h1>${escapeHtml(chapter.title)}</h1>
      <p class="chapter-lead">${escapeHtml(chapter.summary)}</p>
      <div class="chapter-meta">
        ${chapter.duration ? `<span class="meta-pill">${escapeHtml(chapter.duration)}</span>` : ""}
        ${chapter.level ? `<span class="meta-pill">${escapeHtml(chapter.level)}</span>` : ""}
        <span class="meta-pill">${escapeHtml(chapter.partTitle)}</span>
      </div>
    </header>
    ${blocks}
    <div class="chapter-actions">
      <button class="complete-button" type="button" data-action="toggle-read" aria-pressed="${isRead}">
        <span aria-hidden="true">${isRead ? "✓" : "○"}</span>
        ${isRead ? "학습 완료됨" : "학습 완료로 표시"}
      </button>
    </div>
    <nav class="chapter-pagination" aria-label="장 이동">${previousLink}${nextLink}</nav>
  </article>`;
}

export function renderNavigation(parts, readIds = new Set()) {
  return parts
    .map(
      (part) => `<details class="nav-part" open>
        <summary>
          <span class="part-number">${escapeHtml(part.number ?? "")}</span>
          <span class="nav-part-title">${escapeHtml(part.title)}</span>
        </summary>
        <div class="nav-chapters">
          ${part.chapters
            .map(
              (chapter) =>
                `<a href="#${escapeHtml(chapter.id)}" data-chapter-link="${escapeHtml(chapter.id)}" data-read="${readIds.has(chapter.id)}">${escapeHtml(chapter.title)}</a>`,
            )
            .join("")}
        </div>
      </details>`,
    )
    .join("");
}
