import { escapeHtml } from "../utils.js";
import { lessonRouteHref } from "../router.js";
import { renderBlock } from "./blocks.js";
import { segmentsToText } from "./segments.js";

const blockText = (block) => block.segments?.length ? segmentsToText(block.segments) : block.body;

function hasInlineLab(lesson, labId) {
  return lesson.blocks.some((block) =>
    block.segments?.some((segment) => segment.kind === "lab" && segment.id === labId));
}

function renderManifestDiagrams(lesson) {
  const renderedSources = new Set(lesson.diagram ? [lesson.diagram] : []);
  return (lesson.visuals ?? [])
    .filter((visual) => {
      if (visual.kind !== "diagram" || renderedSources.has(visual.src)) return false;
      renderedSources.add(visual.src);
      return true;
    })
    .map((visual) => `<figure class="lesson-figure lesson-figure--manifest">
    <img src="${escapeHtml(visual.src)}" alt="${escapeHtml(visual.alt)}" loading="lazy">
    <figcaption>${escapeHtml(visual.caption)}</figcaption>
  </figure>`)
    .join("");
}

export function renderLesson(lesson, context) {
  const tags = (lesson.tags ?? []).map((tag) => `<span>${escapeHtml(tag)}</span>`).join("");
  const diagram = lesson.diagram ? `<figure class="lesson-figure">
    <img src="${escapeHtml(lesson.diagram)}" alt="${escapeHtml(lesson.title)} 핵심 구조 다이어그램" loading="lazy">
    <figcaption>구조를 따라가며 전압·전류·장·귀환 경로를 함께 읽어 보세요.</figcaption>
  </figure>` : "";
  const manifestDiagrams = renderManifestDiagrams(lesson);
  const lab = lesson.lab && !hasInlineLab(lesson, lesson.lab)
    ? `<section class="inline-lab" data-inline-lab="${escapeHtml(lesson.lab)}" aria-label="${escapeHtml(lesson.title)} 인터랙티브 실험"></section>`
    : "";

  return `<article class="lesson-page" data-lesson="${escapeHtml(lesson.id)}">
    <header class="lesson-hero">
      <div class="lesson-path"><span>PART ${String(context.part.number).padStart(2, "0")}</span><i></i><span>${escapeHtml(context.part.title)}</span></div>
      <p class="lesson-kicker">LESSON ${String(lesson.lessonNumber ?? 1).padStart(2, "0")} · ${lesson.duration ?? 18} MIN</p>
      <h1>${escapeHtml(lesson.title)}</h1>
      <p class="lesson-summary">${escapeHtml(lesson.summary)}</p>
      <div class="lesson-tags">${tags}</div>
    </header>
    ${diagram}
    ${manifestDiagrams}
    <div class="lesson-blocks">${lesson.blocks.map(renderBlock).join("")}</div>
    ${lab}
    <section class="completion-card">
      <div><small>LEARNING LOG</small><strong>${context.completed ? "학습 완료로 기록됨" : "이 Lesson을 이해했나요?"}</strong></div>
      <button class="${context.completed ? "is-done" : ""}" id="complete-lesson" type="button">${context.completed ? "✓ 완료됨" : "완료 표시"}</button>
    </section>
    <nav class="lesson-nav" aria-label="Lesson 이동">
      ${context.previous ? `<a class="prev" href="${escapeHtml(lessonRouteHref(context.previous.id))}"><small>이전</small><strong>← ${escapeHtml(context.previous.title)}</strong></a>` : "<span></span>"}
      ${context.next ? `<a class="next" href="${escapeHtml(lessonRouteHref(context.next.id))}"><small>다음</small><strong>${escapeHtml(context.next.title)} →</strong></a>` : "<span></span>"}
    </nav>
  </article>`;
}

export function renderToolPage(id, lessons) {
  const title = id === "glossary" ? "핵심 용어 사전" : id === "references" ? "검증 출처와 더 읽을 거리" : "공식 포켓북";
  const body = id === "formulas"
    ? lessons.flatMap((lesson) => lesson.blocks.filter((block) => block.type === "formula").map((block) => `<li><a href="${escapeHtml(lessonRouteHref(lesson.id))}"><strong>${escapeHtml(lesson.title)}</strong><span>${escapeHtml(blockText(block))}</span></a></li>`)).join("")
    : id === "glossary"
      ? lessons.flatMap((lesson) => (lesson.tags ?? []).map((tag) => ({ tag, lesson }))).sort((a, b) => a.tag.localeCompare(b.tag, "ko")).map(({ tag, lesson }) => `<li><a href="${escapeHtml(lessonRouteHref(lesson.id))}"><strong>${escapeHtml(tag)}</strong><span>${escapeHtml(lesson.title)} — ${escapeHtml(lesson.summary)}</span></a></li>`).join("")
      : `<li><div><strong>공식·1차 자료 중심</strong><span>핵심 정의와 측정법은 표준기관, 원 규격, 계측기·반도체 제조사의 원리 문서로 교차 확인했습니다. 실제 제품 설계에서는 해당 부품의 최신 데이터시트와 적용 표준이 우선합니다.</span></div></li>
         <li><a href="https://www.nist.gov/pml/owm/si-units" target="_blank" rel="noreferrer"><strong>NIST — SI Units</strong><span>단위·차원·측정의 기준</span></a></li>
         <li><a href="https://www.nxp.com/docs/en/user-guide/UM10204.pdf" target="_blank" rel="noreferrer"><strong>NXP UM10204</strong><span>I²C 전기·타이밍 규격과 0.8473·RC 상승시간 유도</span></a></li>
         <li><a href="https://www.tek.com/en/documents/whitepaper/abcs-probes-primer" target="_blank" rel="noreferrer"><strong>Tektronix — ABCs of Probes</strong><span>대역폭·상승시간·프로브 부하·보호접지 안전</span></a></li>
         <li><a href="https://www.ti.com/lit/an/sprace6/sprace6.pdf" target="_blank" rel="noreferrer"><strong>Texas Instruments — Dynamic Analysis of PCB PDN</strong><span>목표 임피던스, ESR·ESL, 디커플링 배치</span></a></li>
         <li><a href="https://www.ti.com/lit/pdf/spra953" target="_blank" rel="noreferrer"><strong>Texas Instruments — Semiconductor Thermal Metrics</strong><span>θJA와 ΨJT·ΨJB의 올바른 해석</span></a></li>
         <li><a href="https://www.iec.ch/emc" target="_blank" rel="noreferrer"><strong>IEC — EMC</strong><span>전자파 적합성 표준 체계의 출발점</span></a></li>`;
  return `<article class="tool-page"><header><p class="lesson-kicker">REFERENCE DECK</p><h1>${title}</h1><p>공부 중 빠르게 돌아오기 위한 압축 인덱스입니다. 항목을 누르면 원리 설명 Lesson으로 이동합니다.</p></header><ul>${body}</ul></article>`;
}
