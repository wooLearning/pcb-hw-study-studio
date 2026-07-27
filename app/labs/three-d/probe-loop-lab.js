import { createSpatialLab } from "./spatial-lab.js";
import {
  addArrow,
  addBox,
  addCylinder,
  addLine,
  buildLearningScene,
} from "./spatial-scene.js";

const DISCLAIMER = "정성적 학습 모델: 프로브 루프의 결합 경향을 비교하는 개념도이며, 실제 프로브 전달함수·공진·유도전압을 계산하는 정량 해석 결과가 아닙니다.";
const SAFETY = "측정 전 벤치 스코프의 보호접지 경로와 각 입력의 대지 공통모드·과도·CAT 정격을 확인하세요. 고전압 또는 mains는 적합한 정격의 차동 프로브와 승인된 절차가 필요한 별도 작업입니다.";
const FALLBACK = Object.freeze({
  src: "assets/lab-fallbacks/probe-loop.png",
  alt: "짧은 스프링 접지와 긴 악어클립 접지가 만드는 오실로스코프 측정 루프 비교",
  explanation: "프로브 팁과 접지 접점 사이의 루프가 커질수록 시간변화 자속이 더 쉽게 결합합니다. 짧은 spring ground는 이 루프 면적을 줄입니다.",
});
const DEFAULT_STATE = Object.freeze({
  groundLeadLengthMm: 5,
  riseTimeNs: 5,
});
const BOARD = Object.freeze({
  halfLengthMm: 16,
  halfWidthMm: 11.5,
});
const FIXED_CONTACTS = Object.freeze({
  tip: Object.freeze({
    role: "probe-tip",
    positionMm: Object.freeze({ x: -2, y: 1, z: 0 }),
  }),
  ground: Object.freeze({
    role: "ground-contact",
    positionMm: Object.freeze({ x: 2, y: 1, z: 0 }),
  }),
});
const LEAD_SAMPLES = 97;
const DISPLAY_MAPPING = Object.freeze({
  minBulge: 2.7,
  maxBulge: 22,
  saturationRate: 2.2,
});

function normalizedState(state = {}) {
  const groundLeadLengthMm = Number(
    state.groundLeadLengthMm ?? DEFAULT_STATE.groundLeadLengthMm,
  );
  const riseTimeNs = Number(state.riseTimeNs ?? DEFAULT_STATE.riseTimeNs);
  if (
    !Number.isFinite(groundLeadLengthMm)
    || groundLeadLengthMm < 5
    || groundLeadLengthMm > 150
  ) {
    throw new TypeError("groundLeadLengthMm must be finite and between 5 and 150");
  }
  if (!Number.isFinite(riseTimeNs) || riseTimeNs < 0.2 || riseTimeNs > 20) {
    throw new TypeError("riseTimeNs must be finite and between 0.2 and 20");
  }
  return { groundLeadLengthMm, riseTimeNs };
}

function quadraticPoint(start, control, end, progress) {
  const inverse = 1 - progress;
  return {
    x: inverse ** 2 * start.x
      + 2 * inverse * progress * control.x
      + progress ** 2 * end.x,
    y: inverse ** 2 * start.y
      + 2 * inverse * progress * control.y
      + progress ** 2 * end.y,
    z: inverse ** 2 * start.z
      + 2 * inverse * progress * control.z
      + progress ** 2 * end.z,
  };
}

function leadPathForBulge(bulgeMm) {
  const start = FIXED_CONTACTS.tip.positionMm;
  const end = FIXED_CONTACTS.ground.positionMm;
  const control = {
    x: (start.x + end.x) / 2,
    y: start.y + bulgeMm,
    z: 0,
  };
  return Array.from({ length: LEAD_SAMPLES }, (_, index) => (
    quadraticPoint(start, control, end, index / (LEAD_SAMPLES - 1))
  ));
}

function measurePath(points) {
  let lengthMm = 0;
  let areaMm2 = 0;
  const baselineY = FIXED_CONTACTS.tip.positionMm.y;
  for (let index = 1; index < points.length; index += 1) {
    const from = points[index - 1];
    const to = points[index];
    lengthMm += Math.hypot(to.x - from.x, to.y - from.y, to.z - from.z);
    areaMm2 += (
      ((from.y - baselineY) + (to.y - baselineY)) / 2
    ) * (to.x - from.x);
  }
  return { lengthMm, areaMm2: Math.abs(areaMm2) };
}

function createLeadPath(targetLengthMm) {
  let lower = 0;
  let upper = targetLengthMm;
  for (let iteration = 0; iteration < 64; iteration += 1) {
    const middle = (lower + upper) / 2;
    const length = measurePath(leadPathForBulge(middle)).lengthMm;
    if (length < targetLengthMm) lower = middle;
    else upper = middle;
  }
  const bulgeMm = (lower + upper) / 2;
  const points = leadPathForBulge(bulgeMm);
  const measurement = measurePath(points);
  return { points, bulgeMm, ...measurement };
}

function createDisplayGeometry(physicalLead, groundLeadLengthMm) {
  const normalizedLength = (
    (groundLeadLengthMm - 5) / (150 - 5)
  );
  const saturation = (
    (1 - Math.exp(-DISPLAY_MAPPING.saturationRate * normalizedLength))
    / (1 - Math.exp(-DISPLAY_MAPPING.saturationRate))
  );
  const displayBulge = DISPLAY_MAPPING.minBulge
    + (DISPLAY_MAPPING.maxBulge - DISPLAY_MAPPING.minBulge) * saturation;
  const displayScale = displayBulge / physicalLead.bulgeMm;
  return {
    displayMapping: "normalized-saturating-bulge",
    displayPath: leadPathForBulge(displayBulge),
    displayBulge,
    displayScale,
    displayNotice: `표시 형상 축척: 수직 벌어짐을 물리 모델의 ${(
      displayScale * 100
    ).toFixed(0)}%로 정규화했습니다. 길이·루프 면적·오차 수치는 물리 모델 기준입니다.`,
  };
}

function formatRelativeErrorTendency(value) {
  if (value === 0) return "0";
  if (value > 0 && value < 1) {
    const rounded = Number(value.toFixed(1));
    return rounded === 0 ? "<0.1" : rounded.toFixed(1);
  }
  return value.toFixed(0);
}

export function createProbeLoopModel(state = DEFAULT_STATE) {
  const normalized = normalizedState(state);
  const lead = createLeadPath(normalized.groundLeadLengthMm);
  const display = createDisplayGeometry(
    lead,
    normalized.groundLeadLengthMm,
  );
  const loopAreaMm2 = lead.areaMm2;
  const inducedErrorTendency = loopAreaMm2 / normalized.riseTimeNs;
  const shortSpring = normalized.groundLeadLengthMm <= 5;
  return {
    modelKind: "정성적 학습 모델",
    disclaimer: DISCLAIMER,
    safety: SAFETY,
    ...normalized,
    preset: shortSpring ? "short-spring" : "flying-lead",
    board: { ...BOARD },
    contacts: {
      tip: {
        role: FIXED_CONTACTS.tip.role,
        positionMm: { ...FIXED_CONTACTS.tip.positionMm },
      },
      ground: {
        role: FIXED_CONTACTS.ground.role,
        positionMm: { ...FIXED_CONTACTS.ground.positionMm },
      },
    },
    physicalPathMm: lead.points,
    leadPathMm: lead.points,
    leadPathLengthMm: lead.lengthMm,
    leadBulgeMm: lead.bulgeMm,
    physicalLoopAreaMm2: loopAreaMm2,
    ...display,
    loopAreaMm2,
    inducedErrorTendency,
    readout: `물리 모델 측정 루프 ${loopAreaMm2.toFixed(0)} mm² · 상대 유도 오차 경향 ${formatRelativeErrorTendency(inducedErrorTendency)}`,
    caption: `접지 리드 ${normalized.groundLeadLengthMm} mm, 상승시간 ${normalized.riseTimeNs} ns입니다. 루프 면적이 크고 빠른 에지일수록 측정 루프의 유도 오차 경향이 증가합니다. ${display.displayNotice}`,
  };
}

function populateProbe({ THREE, groups, model, colors }) {
  addBox(THREE, groups.board, {
    size: [model.board.halfLengthMm * 2, 0.75, model.board.halfWidthMm * 2],
    position: [0, 0, 0],
    color: colors.dielectric,
    opacity: 0.58,
  });
  addBox(THREE, groups.board, {
    size: [22, 0.32, 1.1],
    position: [0, 0.62, 0],
    color: colors.copper,
  });
  addBox(THREE, groups.board, {
    size: [22, 0.18, 8],
    position: [0, -0.52, 0],
    color: colors.plane,
    opacity: 0.7,
  });
  for (const contact of Object.values(model.contacts)) {
    addCylinder(THREE, groups.contacts, {
      radius: 0.72,
      height: 0.5,
      position: [
        contact.positionMm.x,
        contact.positionMm.y,
        contact.positionMm.z,
      ],
      color: contact.role === "probe-tip" ? colors.blue : colors.green,
      name: contact.role,
    });
  }
  addArrow(THREE, groups.contacts, {
    origin: [-12, 1.2, 0],
    direction: [1, 0, 0],
    length: 6,
    color: colors.blue,
  });

  const lead = addLine(
    THREE,
    groups.loop,
    model.displayPath.map(({ x, y, z }) => [x, y, z]),
    colors.red,
  );
  lead.name = "probe-ground-lead";
  lead.userData.pathLengthMm = model.leadPathLengthMm;
  lead.userData.displayScale = model.displayScale;
  addLine(
    THREE,
    groups.loop,
    [
      [
        model.contacts.ground.positionMm.x,
        model.contacts.ground.positionMm.y,
        model.contacts.ground.positionMm.z,
      ],
      [
        model.contacts.tip.positionMm.x,
        model.contacts.tip.positionMm.y,
        model.contacts.tip.positionMm.z,
      ],
    ],
    colors.plane,
    { dashed: true },
  ).name = "probe-loop-board-return";
  const markerIndex = Math.floor(model.displayPath.length / 2);
  const markerFrom = model.displayPath[markerIndex];
  const markerTo = model.displayPath[markerIndex + 1];
  addArrow(THREE, groups.loop, {
    origin: [markerFrom.x, markerFrom.y, markerFrom.z],
    direction: [
      markerTo.x - markerFrom.x,
      markerTo.y - markerFrom.y,
      markerTo.z - markerFrom.z,
    ],
    length: 1.3,
    color: colors.red,
  });
}

async function loadVendoredThree() {
  return import("../../../vendor/three.module.min.js");
}

export function buildProbeLoopScene(
  shell,
  model,
  { loadThree = loadVendoredThree } = {},
) {
  return buildLearningScene({
    shell,
    model,
    rootName: "probe-loop-learning-model",
    groupNames: {
      board: "probe-loop-board",
      contacts: "probe-loop-contacts",
      loop: "probe-loop-measurement-loop",
    },
    populate: populateProbe,
    loadThree,
  });
}

const config = Object.freeze({
  id: "probe-loop-3d",
  className: "probe-loop-lab",
  eyebrow: "PROBE LOOP · 3D",
  title: "프로브 접지 루프와 유도 오차",
  intro: "접지 리드 길이와 상승시간을 바꾸며 프로브 팁–접지 접점 사이 측정 루프를 확인합니다.",
  sceneLabel: "오실로스코프 프로브 팁, 접지 접점, 측정 루프 3D 보기",
  sceneDescription: "파란 점은 프로브 팁, 녹색 점은 접지 접점, 빨간 선은 측정 루프입니다.",
  view: { position: [30, 22, 38], target: [1, 2, 0], fov: 38, near: 0.1, far: 300 },
  fallback: FALLBACK,
  disclaimer: DISCLAIMER,
  notice: SAFETY,
  defaultState: () => ({ ...DEFAULT_STATE }),
  createModel: createProbeLoopModel,
  buildScene: buildProbeLoopScene,
  applyAction: (action, state) => (
    action === "short-spring"
      ? { ...state, groundLeadLengthMm: 5, riseTimeNs: 5 }
      : { ...state }
  ),
  controls: Object.freeze([
    Object.freeze({
      id: "ground-lead",
      type: "range",
      label: "접지 리드 길이",
      stateKey: "groundLeadLengthMm",
      min: 5,
      max: 150,
      step: 5,
      value: 5,
      format: (value) => `${value} mm`,
    }),
    Object.freeze({
      id: "rise-time",
      type: "range",
      label: "에지 상승시간",
      stateKey: "riseTimeNs",
      min: 0.2,
      max: 20,
      step: 0.2,
      value: 5,
      format: (value) => `${value} ns`,
    }),
    Object.freeze({
      id: "short-spring",
      type: "button",
      label: "짧은 spring ground",
      ariaLabel: "짧은 스프링 접지 프리셋으로 초기화",
      action: "short-spring",
    }),
    Object.freeze({ id: "reset-view", type: "button", label: "시점 초기화" }),
  ]),
  directLabels: Object.freeze([
    Object.freeze({ className: "is-tip", text: "프로브 팁" }),
    Object.freeze({ className: "is-loop", text: "측정 루프" }),
    Object.freeze({ className: "is-ground", text: "접지 접점" }),
  ]),
  legend: Object.freeze([
    Object.freeze({ className: "is-tip", text: "프로브 팁" }),
    Object.freeze({ className: "is-ground", text: "접지 접점" }),
    Object.freeze({ className: "is-loop", text: "자속 결합 루프" }),
  ]),
});

export function createProbeLoopLab(dependencies = {}) {
  return createSpatialLab(config, dependencies);
}
