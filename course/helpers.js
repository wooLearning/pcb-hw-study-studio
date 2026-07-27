const isStructuredBlock = (value) => (
  value !== null
  && typeof value === "object"
  && !Array.isArray(value)
);

const cloneAndDeepFreeze = (value) => {
  if (Array.isArray(value)) {
    return Object.freeze(value.map((entry) => cloneAndDeepFreeze(entry)));
  }
  if (value !== null && typeof value === "object") {
    return Object.freeze(Object.fromEntries(
      Object.entries(value).map(([key, entry]) => [key, cloneAndDeepFreeze(entry)]),
    ));
  }
  return value;
};

const paragraph = (text, extra = {}) => ({ kind: "paragraph", text, ...extra });
const bullets = (items) => ({ kind: "bullets", items });
const equation = (expression, label) => ({ kind: "equation", expression, label });
const withVisibleBody = (body, segments) => [
  paragraph(body),
  ...segments.filter((segment) =>
    !(segment.kind === "paragraph" && segment.text === body)),
];

export const narrative = (body, ...texts) => ({
  body,
  segments: withVisibleBody(body, texts.map((text) => paragraph(text))),
});

export const formulaBlock = ({ body, expression, label, conditions, notes }) => ({
  body,
  conditions,
  segments: withVisibleBody(body, [
    equation(expression, label),
    ...(conditions.length > 0
      ? [bullets(conditions.map((condition) => `성립 조건 — ${condition}`))]
      : []),
    ...notes.map((text) => paragraph(text)),
  ]),
});

export const pcbBlock = (body, items) => ({
  body,
  segments: [paragraph(body), bullets(items)],
});

export const measurementBlock = (
  body,
  { connection, settings, observation, uncertainty },
) => ({
  body,
  segments: withVisibleBody(body, [
    paragraph(connection, { measurementRole: "connection" }),
    paragraph(settings, { measurementRole: "settings" }),
    paragraph(observation, { measurementRole: "observation" }),
    paragraph(uncertainty, { measurementRole: "uncertainty" }),
  ]),
});

export const failureBlock = (body, items) => ({
  body,
  segments: [paragraph(body), bullets(items)],
});

export const checkpointBlock = (body, { concept, calculation, judgment }) => ({
  body,
  segments: withVisibleBody(body, [
    paragraph(`개념 — ${concept}`),
    paragraph(`계산 — ${calculation}`),
    paragraph(`판단 — ${judgment}`),
  ]),
});

export const block = (type, title, content, extra = {}) => ({
  type,
  title,
  ...(isStructuredBlock(content) ? content : { body: content }),
  ...(extra ?? {}),
});

export function lesson(id, title, summary, blocks, options = {}) {
  return {
    id,
    title,
    summary,
    duration: options.duration ?? 18,
    tags: options.tags ?? [],
    lab: options.lab ?? null,
    diagram: options.diagram ?? null,
    blocks,
    ...(options.learningObjectives === undefined
      ? {}
      : { learningObjectives: cloneAndDeepFreeze(options.learningObjectives) }),
    ...(options.sources === undefined
      ? {}
      : { sources: cloneAndDeepFreeze(options.sources) }),
    ...(options.safety === undefined
      ? {}
      : { safety: cloneAndDeepFreeze(options.safety) }),
  };
}

export function part(number, id, title, subtitle, lessons, accent) {
  return { number, id, title, subtitle, lessons, accent };
}

export function coreBlocks({ question, answer, intuition, principle, formula, pcb, measure, failure, checkpoint }) {
  return [
    block("question", "먼저 던질 질문", question),
    block("answer", "한 문장으로 답하면", answer),
    block("intuition", "머릿속 그림", intuition),
    block("principle", "물리 원리", principle),
    block("formula", "수식과 성립 조건", formula),
    block("pcb", "PCB에서 보이는 모습", pcb),
    block("measure", "측정으로 확인하기", measure),
    block("failure", "실패 렌즈", failure),
    block("checkpoint", "스스로 확인", checkpoint),
  ];
}

export function conceptLesson(config) {
  return lesson(
    config.id,
    config.title,
    config.summary,
    coreBlocks(config),
    {
      duration: config.duration,
      tags: config.tags,
      lab: config.lab,
      diagram: config.diagram,
      learningObjectives: config.learningObjectives,
      sources: config.sources,
      safety: config.safety,
    },
  );
}
