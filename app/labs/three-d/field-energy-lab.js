import { createFieldLoops } from "./field-lines.js";
import { createPcbStack } from "./pcb-geometry.js";
import { createSpatialLab } from "./spatial-lab.js";
import {
  addArrow,
  addBox,
  addLine,
  buildLearningScene,
} from "./spatial-scene.js";

const DISCLAIMER = "평균 Poynting 벡터와 순간 E×H의 차이를 설명하는 정성적 학습 모델: cos(상대 위상) 경향만 표시하며 무효 에너지의 시간 왕복을 푼 정량 필드 솔버 또는 정량 해석 결과가 아닙니다.";
const FALLBACK = Object.freeze({
  src: "assets/lab-fallbacks/field-energy.png",
  alt: "마이크로스트립의 전기장 E, 자기장 H, 유전체를 따라 진행하는 Poynting 벡터 S",
  explanation: "E는 신호선에서 기준면으로 향하고, H는 +x 전류 둘레를 오른손 법칙으로 감싸며, S=E×H는 유전체 공간을 따라 부하 방향으로 진행합니다.",
});
const DEFAULT_STATE = Object.freeze({
  phaseDeg: 0,
  showE: true,
  showH: true,
  showPoynting: true,
});

function fieldDimensions(stack) {
  return {
    lengthM: stack.dimensions.lengthM,
    widthM: stack.dimensions.widthM,
    traceWidthM: stack.dimensions.traceWidthM,
    traceThicknessM: stack.dimensions.copperThicknessM,
    traceSurfaceYM:
      stack.trace.geometry.centerM.y - stack.trace.geometry.sizeM.y / 2,
    referenceSurfaceYM:
      stack.referencePlane.geometry.centerM.y
      + stack.referencePlane.geometry.sizeM.y / 2,
    originM: stack.coordinateSystem.originM,
    currentCenterM: stack.trace.geometry.centerM,
    samples: 24,
  };
}

function normalizedState(state = {}) {
  const phaseDeg = Number(state.phaseDeg ?? DEFAULT_STATE.phaseDeg);
  if (!Number.isFinite(phaseDeg) || phaseDeg < -180 || phaseDeg > 180) {
    throw new TypeError("phaseDeg must be finite and between -180 and 180");
  }
  return {
    phaseDeg,
    showE: state.showE ?? DEFAULT_STATE.showE,
    showH: state.showH ?? DEFAULT_STATE.showH,
    showPoynting: state.showPoynting ?? DEFAULT_STATE.showPoynting,
  };
}

export function createFieldEnergyModel(state = DEFAULT_STATE) {
  const normalized = normalizedState(state);
  const stack = createPcbStack();
  const dimensions = fieldDimensions(stack);
  const phaseMagnitude = Math.abs(normalized.phaseDeg);
  const rawPowerFactor = Math.cos((normalized.phaseDeg * Math.PI) / 180);
  const averagePowerFactor = Math.abs(rawPowerFactor) < 1e-12
    ? 0
    : rawPowerFactor;
  const averageMagnitude = Math.abs(averagePowerFactor);
  const averageDirection = averagePowerFactor > 0
    ? "+x"
    : averagePowerFactor < 0 ? "-x" : "zero-average";
  const percent = Math.round(averageMagnitude * 100);
  let caption;
  let readout;
  if (averageDirection === "zero-average") {
    caption = `상대 위상 ${normalized.phaseDeg}°에서 평균 실전력은 0입니다. 순간 E×H는 0으로 고정되는 것이 아니며 무효 에너지가 소스와 장 사이를 왕복할 수 있습니다.`;
    readout = "평균 실전력 0% · 순간 무효 에너지 왕복 가능";
  } else if (averageDirection === "-x") {
    caption = `상대 위상 ${normalized.phaseDeg}°에서 평균 에너지 흐름은 -x 역방향이며 크기는 동상 기준 ${percent}%입니다. 순간 E×H의 시간 변화는 이 정성적 장면에 포함하지 않습니다.`;
    readout = `평균 에너지 흐름 -x · 동상 기준 ${percent}%`;
  } else {
    caption = phaseMagnitude < 5
      ? "전압과 전류가 동상이면 평균 에너지 흐름은 유전체를 따라 +x 진행 방향으로 실전력을 운반합니다."
      : `전압–전류 위상차 ${normalized.phaseDeg}°에서 평균 에너지 흐름은 +x이며 크기는 동상 기준 ${percent}%로 감소합니다. 순간 에너지 흐름 E×H와 무효 에너지 왕복은 별도의 시간 함수입니다.`;
    readout = `평균 에너지 흐름 +x · 동상 기준 ${percent}%`;
  }
  return {
    modelKind: "정성적 학습 모델",
    disclaimer: DISCLAIMER,
    stack,
    phaseDeg: normalized.phaseDeg,
    layers: {
      e: Boolean(normalized.showE),
      h: Boolean(normalized.showH),
      poynting: Boolean(normalized.showPoynting),
    },
    eField: {
      ...createFieldLoops({ kind: "E", count: 7, dimensions }),
      direction: { from: "signal-trace", to: "reference-plane" },
    },
    hField: {
      ...createFieldLoops({ kind: "H", count: 5, dimensions }),
      direction: {
        axis: "+x",
        sense: "right-hand-rule-around-conventional-current",
      },
    },
    poynting: {
      relationship: "S=E×H",
      direction: averageDirection,
      medium: "dielectric",
      averageMagnitude,
    },
    averagePowerFactor,
    realPowerTendency: averagePowerFactor,
    readout,
    caption,
  };
}

function addPcb(THREE, group, colors) {
  addBox(THREE, group, {
    size: [38, 0.8, 22],
    position: [0, 0, 0],
    color: colors.plane,
    opacity: 0.64,
  });
  addBox(THREE, group, {
    size: [38, 1.8, 22],
    position: [0, 1.3, 0],
    color: colors.dielectric,
    opacity: 0.28,
  });
  addBox(THREE, group, {
    size: [34, 0.45, 1.15],
    position: [0, 2.4, 0],
    color: colors.copper,
  });
}

function populateFieldEnergy({ THREE, groups, model, colors }) {
  addPcb(THREE, groups.board, colors);
  for (const line of model.eField.lines) {
    addLine(
      THREE,
      groups.e,
      line.points.map(({ positionM }) => [
        positionM.x * 850,
        positionM.y * 1000,
        positionM.z * 850,
      ]),
      colors.blue,
    );
  }
  for (const line of model.hField.lines) {
    addLine(
      THREE,
      groups.h,
      line.points.map(({ positionM }) => [
        positionM.x * 850,
        positionM.y * 1000,
        positionM.z * 850,
      ]),
      colors.amber,
      { dashed: true },
    );
  }
  const directionX = Math.sign(model.averagePowerFactor);
  const magnitude = Math.abs(model.averagePowerFactor);
  if (directionX !== 0 && model.layers.poynting) {
    for (const x of [-12, -4, 4]) {
      const arrow = addArrow(THREE, groups.poynting, {
        origin: [directionX > 0 ? x : x + 7 * magnitude, 1.1, 5.2],
        direction: [directionX, 0, 0],
        length: 7 * magnitude,
        color: colors.green,
      });
      arrow.name = "average-poynting-vector";
      arrow.userData.directionX = directionX;
      arrow.userData.relativeMagnitude = magnitude;
    }
  }
  groups.poynting.userData.directionX = directionX;
  groups.poynting.userData.averageMagnitude = magnitude;
  groups.e.visible = model.layers.e;
  groups.h.visible = model.layers.h;
  groups.poynting.visible = model.layers.poynting && magnitude > 0;
}

async function loadVendoredThree() {
  return import("../../../vendor/three.module.min.js");
}

export function buildFieldEnergyScene(
  shell,
  model,
  { loadThree = loadVendoredThree } = {},
) {
  return buildLearningScene({
    shell,
    model,
    rootName: "field-energy-learning-model",
    groupNames: {
      board: "field-energy-pcb",
      e: "field-energy-e-field",
      h: "field-energy-h-field",
      poynting: "field-energy-poynting",
    },
    populate: populateFieldEnergy,
    loadThree,
  });
}

const config = Object.freeze({
  id: "field-energy-3d",
  className: "field-energy-lab",
  eyebrow: "FIELD ENERGY · 3D",
  title: "E×H와 유전체를 통한 에너지 전달",
  intro: "전압·전류의 위상 관계를 바꾸며 전기장, 자기장, Poynting 벡터의 상대 방향을 함께 봅니다.",
  sceneLabel: "마이크로스트립 E장, H장, Poynting 벡터 3D 보기",
  sceneDescription: "E는 트레이스에서 기준면으로, H는 +x 전류 둘레로, S는 유전체 속 +x 방향으로 표시됩니다.",
  view: { position: [35, 24, 42], target: [0, 1, 0], fov: 36, near: 0.1, far: 400 },
  fallback: FALLBACK,
  disclaimer: DISCLAIMER,
  defaultState: () => ({ ...DEFAULT_STATE }),
  createModel: createFieldEnergyModel,
  buildScene: buildFieldEnergyScene,
  applyAction: (_action, state) => ({ ...state }),
  controls: Object.freeze([
    Object.freeze({
      id: "phase",
      type: "range",
      label: "전압–전류 상대 위상",
      stateKey: "phaseDeg",
      min: -180,
      max: 180,
      step: 5,
      value: 0,
      format: (value) => `${value}°`,
    }),
    Object.freeze({ id: "show-e", type: "checkbox", label: "E장", stateKey: "showE", value: true }),
    Object.freeze({ id: "show-h", type: "checkbox", label: "H장", stateKey: "showH", value: true }),
    Object.freeze({ id: "show-s", type: "checkbox", label: "S 벡터", stateKey: "showPoynting", value: true }),
    Object.freeze({ id: "reset-view", type: "button", label: "시점 초기화" }),
  ]),
  directLabels: Object.freeze([
    Object.freeze({ className: "is-e", text: "E: 신호선 → 기준면" }),
    Object.freeze({ className: "is-h", text: "H: +x 전류 둘레" }),
    Object.freeze({ className: "is-s", text: "S=E×H → +x" }),
  ]),
  legend: Object.freeze([
    Object.freeze({ className: "is-e", text: "전기장 E" }),
    Object.freeze({ className: "is-h", text: "자기장 H" }),
    Object.freeze({ className: "is-s", text: "Poynting S" }),
  ]),
});

export function createFieldEnergyLab(dependencies = {}) {
  return createSpatialLab(config, dependencies);
}
