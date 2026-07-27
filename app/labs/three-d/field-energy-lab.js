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
  alt: "상대 위상 0° 기준 마이크로스트립 E, H, Poynting 벡터 정적 그림",
  explanation: "상대 위상 0° 기준 정적 그림입니다. E는 신호선에서 기준면으로 향하고, H는 +x 전류 둘레를 오른손 법칙으로 감싸며, S=E×H는 유전체 공간을 따라 부하 방향으로 진행합니다.",
});
const DEFAULT_STATE = Object.freeze({
  phaseDeg: 0,
  showE: true,
  showH: true,
  showPoynting: true,
});
const METERS_TO_SCENE_UNITS = 1000;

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
  const instantReference = "t=0에서 E가 양의 최댓값인 대표 순간";
  const instantHDescription = averageDirection === "zero-average"
    ? "H(t=0)=0"
    : averageDirection === "+x"
      ? `H(t=0)는 +x 전류 기준 정방향 ${percent}%`
      : `H(t=0)는 -x 전류 기준 역방향 ${percent}%`;
  const averageDescription = averageDirection === "zero-average"
    ? "평균 ⟨S⟩=0"
    : `평균 ⟨S⟩는 ${averageDirection} 방향 ${percent}%`;
  let caption;
  let readout;
  if (averageDirection === "zero-average") {
    caption = `상대 위상 ${normalized.phaseDeg}°에서 평균 실전력은 0입니다. ${instantReference}에는 ${instantHDescription}이고 순간 E×H도 0이지만, 다른 순간에는 무효 에너지가 소스와 장 사이를 왕복할 수 있습니다.`;
    readout = "평균 실전력 0% · 순간 무효 에너지 왕복 가능";
  } else if (averageDirection === "-x") {
    caption = `상대 위상 ${normalized.phaseDeg}°에서 평균 에너지 흐름은 -x 역방향이며 크기는 동상 기준 ${percent}%입니다. ${instantReference}에 ${instantHDescription}이므로 보이는 순간 에너지 흐름 E(t=0)×H(t=0)도 -x입니다.`;
    readout = `평균 에너지 흐름 -x · 동상 기준 ${percent}%`;
  } else {
    caption = phaseMagnitude < 5
      ? `전압과 전류가 동상이면 평균 에너지 흐름은 유전체를 따라 +x 진행 방향으로 실전력을 운반합니다. ${instantReference}에 E(t=0)와 H(t=0)가 정방향이므로 보이는 E×H도 +x입니다.`
      : `전압–전류 위상차 ${normalized.phaseDeg}°에서 평균 에너지 흐름은 +x이고 동상 기준 ${percent}%입니다. ${instantReference}에 ${instantHDescription}이므로 보이는 순간 에너지 흐름 E(t=0)×H(t=0)도 +x입니다.`;
    readout = `평균 에너지 흐름 +x · 동상 기준 ${percent}%`;
  }
  const sceneDescription = `상대 위상 ${normalized.phaseDeg}°. ${instantReference}: E(t=0)는 신호선에서 기준면으로 향하고, ${instantHDescription}입니다. ${averageDescription}입니다.`;
  return {
    modelKind: "정성적 학습 모델",
    disclaimer: DISCLAIMER,
    stack,
    phaseDeg: normalized.phaseDeg,
    instantaneous: {
      reference: instantReference,
      tSeconds: 0,
      eFactor: 1,
      hFactor: averagePowerFactor,
      poyntingFactor: averagePowerFactor,
    },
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
    sceneDescription,
    readout,
    caption,
  };
}

function scenePosition(positionM) {
  return [
    positionM.x * METERS_TO_SCENE_UNITS,
    positionM.y * METERS_TO_SCENE_UNITS,
    positionM.z * METERS_TO_SCENE_UNITS,
  ];
}

function sceneSize(sizeM) {
  return [
    sizeM.x * METERS_TO_SCENE_UNITS,
    sizeM.y * METERS_TO_SCENE_UNITS,
    sizeM.z * METERS_TO_SCENE_UNITS,
  ];
}

function addPcb(THREE, group, model, colors) {
  const primitives = [
    [model.stack.referencePlane, "field-energy-reference-plane", colors.plane, 0.64],
    [model.stack.dielectric, "field-energy-dielectric", colors.dielectric, 0.28],
    [model.stack.trace, "field-energy-trace", colors.copper, 1],
  ];
  for (const [primitive, name, color, opacity] of primitives) {
    const mesh = addBox(THREE, group, {
      size: sceneSize(primitive.geometry.sizeM),
      position: scenePosition(primitive.geometry.centerM),
      color,
      opacity,
      name,
    });
    mesh.userData.learningRole = primitive.role;
    mesh.userData.metersToSceneUnits = METERS_TO_SCENE_UNITS;
  }
}

function addDirectionMarker(
  THREE,
  group,
  points,
  color,
  name,
  userData,
  instantaneousFactor = 1,
) {
  const index = Math.max(0, Math.floor((points.length - 1) * 0.55));
  const from = new THREE.Vector3(...points[index]);
  const to = new THREE.Vector3(...points[Math.min(points.length - 1, index + 1)]);
  const direction = to.clone().sub(from);
  const segmentLength = direction.length();
  if (segmentLength === 0) return null;
  const instantaneousMagnitude = Math.abs(instantaneousFactor);
  const instantaneousSign = Math.sign(instantaneousFactor);
  if (instantaneousSign < 0) direction.negate();
  const marker = addArrow(THREE, group, {
    origin: from.toArray(),
    direction: direction.normalize().toArray(),
    length: Math.max(
      0.01,
      Math.min(0.9, segmentLength * 3) * instantaneousMagnitude,
    ),
    color,
  });
  marker.name = name;
  marker.visible = instantaneousMagnitude > 0;
  Object.assign(marker.userData, userData, {
    instantaneousSign,
    instantaneousMagnitude,
  });
  return marker;
}

function setGroupOpacity(group, opacity) {
  group.traverse((object) => {
    const materials = Array.isArray(object.material)
      ? object.material
      : [object.material];
    for (const material of materials) {
      if (!material) continue;
      material.opacity = opacity;
      material.transparent = opacity < 1;
      material.needsUpdate = true;
    }
  });
}

function populateFieldEnergy({ THREE, groups, model, colors }) {
  addPcb(THREE, groups.board, model, colors);
  for (const line of model.eField.lines) {
    const points = line.points.map(({ positionM }) => scenePosition(positionM));
    const object = addLine(
      THREE,
      groups.e,
      points,
      colors.blue,
    );
    object.name = "e-field-line";
    addDirectionMarker(
      THREE,
      groups.e,
      points,
      colors.blue,
      "e-direction-marker",
      { from: "signal-trace", to: "reference-plane" },
      model.instantaneous.eFactor,
    );
  }
  for (const line of model.hField.lines) {
    const points = line.points.map(({ positionM }) => scenePosition(positionM));
    const object = addLine(
      THREE,
      groups.h,
      points,
      colors.amber,
      { dashed: true },
    );
    object.name = "h-field-line";
    addDirectionMarker(
      THREE,
      groups.h,
      points,
      colors.amber,
      "h-direction-marker",
      {
        currentAxis: "+x",
        sense: "positive-rotation-about-x",
      },
      model.instantaneous.hFactor,
    );
  }
  const directionX = Math.sign(model.averagePowerFactor);
  const magnitude = Math.abs(model.averagePowerFactor);
  const { lengthM, widthM, traceSurfaceYM, referenceSurfaceYM } =
    model.eField.dimensions;
  const arrowLength = lengthM * METERS_TO_SCENE_UNITS * 0.175 * magnitude;
  const arrowY = (
    (traceSurfaceYM + referenceSurfaceYM) / 2
  ) * METERS_TO_SCENE_UNITS;
  const arrowZ = widthM * METERS_TO_SCENE_UNITS * 0.24;
  const originsX = [-0.3, -0.1, 0.1].map(
    (factor) => factor * lengthM * METERS_TO_SCENE_UNITS,
  );
  if (directionX !== 0 && model.layers.poynting) {
    for (const x of originsX) {
      const arrow = addArrow(THREE, groups.poynting, {
        origin: [
          directionX > 0 ? x : x + arrowLength,
          arrowY,
          arrowZ,
        ],
        direction: [directionX, 0, 0],
        length: arrowLength,
        color: colors.green,
      });
      arrow.name = "average-poynting-vector";
      arrow.userData.directionX = directionX;
      arrow.userData.relativeMagnitude = magnitude;
    }
  }
  groups.poynting.userData.directionX = directionX;
  groups.poynting.userData.averageMagnitude = magnitude;
  const hIntensity = Math.abs(model.instantaneous.hFactor);
  groups.h.userData.instantaneousFactor = model.instantaneous.hFactor;
  groups.h.userData.instantaneousIntensity = hIntensity;
  setGroupOpacity(groups.h, hIntensity);
  groups.e.visible = model.layers.e;
  groups.h.visible = model.layers.h && hIntensity > 1e-12;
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
  sceneDescription: (model) => model.sceneDescription,
  view: { position: [35, 24, 42], target: [0, 1, 0], fov: 36, near: 0.1, far: 400 },
  fallback: FALLBACK,
  disclaimer: DISCLAIMER,
  defaultState: () => ({ ...DEFAULT_STATE }),
  createModel: createFieldEnergyModel,
  buildScene: buildFieldEnergyScene,
  applyAction: (_action, state) => ({ ...state }),
  updateDirectLabels(labels, model) {
    const electric = labels.get("e");
    const magnetic = labels.get("h");
    const average = labels.get("average-s");
    const percent = Math.round(model.poynting.averageMagnitude * 100);
    if (electric) {
      electric.textContent = "E(t=0): 신호선 → 기준면";
    }
    if (magnetic) {
      magnetic.textContent = model.instantaneous.hFactor === 0
        ? "H(t=0)=0"
        : model.instantaneous.hFactor > 0
          ? `H(t=0): 정방향 (${percent}%)`
          : `H(t=0): 역방향 (${percent}%)`;
    }
    if (!average) return;
    average.textContent = model.poynting.direction === "zero-average"
      ? "평균 ⟨S⟩=0"
      : `평균 ⟨S⟩ → ${model.poynting.direction} (${percent}%)`;
  },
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
    Object.freeze({ id: "e", className: "is-e", text: "E(t=0): 신호선 → 기준면" }),
    Object.freeze({ id: "h", className: "is-h", text: "H(t=0): 정방향 (100%)" }),
    Object.freeze({ id: "average-s", className: "is-s", text: "평균 ⟨S⟩ → +x (100%)" }),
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
