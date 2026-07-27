const isStructuredBlock = (value) => (
  value !== null
  && typeof value === "object"
  && !Array.isArray(value)
);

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
      : { learningObjectives: options.learningObjectives }),
    ...(options.sources === undefined ? {} : { sources: options.sources }),
    ...(options.safety === undefined ? {} : { safety: options.safety }),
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
