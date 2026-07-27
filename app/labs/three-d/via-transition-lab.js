import { createPcbStack } from "./pcb-geometry.js";
import { createSpatialLab } from "./spatial-lab.js";
import {
  addArrow,
  addBox,
  addCylinder,
  addLine,
  buildLearningScene,
} from "./spatial-scene.js";

const DISCLAIMER = "정성적 학습 모델: 비아 간 거리와 귀환 루프의 경향을 비교하는 개념도이며, 실제 임피던스·S-parameter를 계산하는 정량 해석 결과가 아닙니다.";
const FALLBACK = Object.freeze({
  src: "assets/lab-fallbacks/via-transition.png",
  alt: "안티패드가 있는 신호 비아와 기준면을 연결하는 인접 리턴 비아의 3D 구조",
  explanation: "신호 비아는 안티패드로 기준면과 절연되고 신호층끼리만 연결합니다. 별도의 리턴 비아는 위·아래 기준면을 연결하여 귀환 전류의 층 전환을 돕습니다.",
});
const DEFAULT_STATE = Object.freeze({ returnViaDistanceMm: 1 });
const VIA_SCENE_GEOMETRY = Object.freeze({
  halfWidthMm: 11,
  returnViaRadiusMm: 0.46,
  edgeClearanceMm: 1.5,
  minimumDistanceMm: 0.5,
  distanceStepMm: 0.5,
});
const MAX_RETURN_VIA_DISTANCE_MM = Math.floor(
  (
    VIA_SCENE_GEOMETRY.halfWidthMm
    - VIA_SCENE_GEOMETRY.returnViaRadiusMm
    - VIA_SCENE_GEOMETRY.edgeClearanceMm
  ) / VIA_SCENE_GEOMETRY.distanceStepMm,
) * VIA_SCENE_GEOMETRY.distanceStepMm;

function normalizedState(state = {}) {
  const returnViaDistanceMm = Number(
    state.returnViaDistanceMm ?? DEFAULT_STATE.returnViaDistanceMm,
  );
  if (
    !Number.isFinite(returnViaDistanceMm)
    || returnViaDistanceMm < VIA_SCENE_GEOMETRY.minimumDistanceMm
    || returnViaDistanceMm > MAX_RETURN_VIA_DISTANCE_MM
  ) {
    throw new TypeError(
      `returnViaDistanceMm must be finite and between 0.5 and ${MAX_RETURN_VIA_DISTANCE_MM}`,
    );
  }
  return { returnViaDistanceMm };
}

export function createViaTransitionModel(state = DEFAULT_STATE) {
  const { returnViaDistanceMm } = normalizedState(state);
  const stack = createPcbStack({ viaTransition: true });
  const signalAntipad = stack.viaTransition.antipad;
  const loopAreaTendency = 1 + returnViaDistanceMm / 2;
  const discontinuityTendency = 1 + (returnViaDistanceMm / 2) ** 1.25;
  return {
    modelKind: "정성적 학습 모델",
    disclaimer: DISCLAIMER,
    stack,
    returnViaDistanceMm,
    geometry: {
      halfWidthMm: VIA_SCENE_GEOMETRY.halfWidthMm,
      edgeClearanceMm: VIA_SCENE_GEOMETRY.edgeClearanceMm,
      maxReturnViaDistanceMm: MAX_RETURN_VIA_DISTANCE_MM,
    },
    signalVia: {
      connection: "signal-layers-only",
      planeConnection: false,
      positionMm: { x: 4, z: 0 },
      antipads: [
        { plane: "upper-reference", clearanceMm: signalAntipad.clearanceM * 1000 },
        { plane: "lower-reference", clearanceMm: signalAntipad.clearanceM * 1000 },
      ],
    },
    returnVia: {
      connection: "reference-planes",
      planeConnection: true,
      positionMm: { x: 4, z: returnViaDistanceMm },
      radiusMm: VIA_SCENE_GEOMETRY.returnViaRadiusMm,
      aabbMm: {
        minZ: returnViaDistanceMm - VIA_SCENE_GEOMETRY.returnViaRadiusMm,
        maxZ: returnViaDistanceMm + VIA_SCENE_GEOMETRY.returnViaRadiusMm,
      },
    },
    loopAreaTendency,
    discontinuityTendency,
    readout: `리턴 비아 거리 ${returnViaDistanceMm} mm · 루프 경향 ${loopAreaTendency.toFixed(1)}×`,
    caption: `신호 비아에서 리턴 비아까지 ${returnViaDistanceMm} mm입니다. 리턴 비아가 멀어질수록 귀환 루프 면적과 기준면 전환 불연속의 경향이 함께 증가합니다.`,
  };
}

function populateVia({ THREE, groups, model, colors }) {
  const signalX = model.signalVia.positionMm.x;
  const addReferencePlane = (y) => {
    const shape = new THREE.Shape();
    shape.moveTo(-16, -11);
    shape.lineTo(16, -11);
    shape.lineTo(16, 11);
    shape.lineTo(-16, 11);
    shape.closePath();
    const antipad = new THREE.Path();
    antipad.absarc(signalX, 0, 1.1, 0, Math.PI * 2, false);
    shape.holes.push(antipad);
    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth: 0.65,
      bevelEnabled: false,
      curveSegments: 32,
    });
    geometry.rotateX(Math.PI / 2);
    const plane = new THREE.Mesh(
      geometry,
      new THREE.MeshStandardMaterial({
        color: colors.plane,
        transparent: true,
        opacity: 0.68,
        roughness: 0.72,
        metalness: 0.16,
        side: THREE.DoubleSide,
      }),
    );
    plane.position.y = y + 0.325;
    plane.name = "reference-plane-with-signal-antipad";
    plane.userData.antipadRadiusMm = 1.1;
    plane.userData.signalViaRadiusMm = 0.42;
    plane.userData.signalPlaneConnection = false;
    groups.board.add(plane);
  };
  addReferencePlane(2.2);
  addReferencePlane(-2.2);
  addBox(THREE, groups.board, {
    size: [32, 3.7, 22],
    position: [0, 0, 0],
    color: colors.dielectric,
    opacity: 0.24,
  });
  addBox(THREE, groups.board, {
    size: [20, 0.35, 1],
    position: [-6, 3.05, 0],
    color: colors.copper,
  });
  addBox(THREE, groups.board, {
    size: [12, 0.35, 1],
    position: [10, -3.05, 0],
    color: colors.copper,
  });

  addCylinder(THREE, groups.signal, {
    radius: 0.42,
    height: 6.1,
    position: [signalX, 0, 0],
    color: colors.copper,
    name: "signal-via-barrel",
  });
  addArrow(THREE, groups.signal, {
    origin: [-12, 3.35, 0],
    direction: [1, 0, 0],
    length: 11,
    color: colors.blue,
  });

  const returnZ = model.returnViaDistanceMm;
  addCylinder(THREE, groups.returnPath, {
    radius: model.returnVia.radiusMm,
    height: 4.8,
    position: [signalX, 0, returnZ],
    color: colors.green,
    name: "reference-connected-return-via",
  });
  addLine(
    THREE,
    groups.returnPath,
    [
      [signalX, -2.55, 0],
      [signalX, -2.55, returnZ],
      [signalX, 2.55, returnZ],
      [signalX, 2.55, 0],
    ],
    colors.amber,
  );
  const returnArrow = addArrow(THREE, groups.returnPath, {
    origin: [signalX, -2.1, returnZ],
    direction: [0, 1, 0],
    length: 4.2,
    color: colors.amber,
  });
  returnArrow.name = "return-via-current-arrow";
  returnArrow.userData.direction = "lower-to-upper";
}

async function loadVendoredThree() {
  return import("../../../vendor/three.module.min.js");
}

export function buildViaTransitionScene(
  shell,
  model,
  { loadThree = loadVendoredThree } = {},
) {
  return buildLearningScene({
    shell,
    model,
    rootName: "via-transition-learning-model",
    groupNames: {
      board: "via-transition-board",
      signal: "via-transition-signal-path",
      returnPath: "via-transition-return-path",
    },
    populate: populateVia,
    loadThree,
  });
}

const config = Object.freeze({
  id: "via-transition-3d",
  className: "via-transition-lab",
  eyebrow: "VIA TRANSITION · 3D",
  title: "신호 비아와 리턴 비아의 층 전환",
  intro: "신호 비아의 안티패드와 별도의 기준면 연결 리턴 비아를 구분하고, 둘 사이 거리를 바꿔 봅니다.",
  sceneLabel: "신호 비아, 안티패드, 리턴 비아 3D 보기",
  sceneDescription: "신호 비아는 기준면과 절연되고, 녹색 리턴 비아는 위·아래 기준면을 연결합니다.",
  view: { position: [30, 24, 36], target: [1, 0, 2], fov: 38, near: 0.1, far: 300 },
  fallback: FALLBACK,
  disclaimer: DISCLAIMER,
  defaultState: () => ({ ...DEFAULT_STATE }),
  createModel: createViaTransitionModel,
  buildScene: buildViaTransitionScene,
  applyAction: (_action, state) => ({ ...state }),
  controls: Object.freeze([
    Object.freeze({
      id: "return-via-distance",
      type: "range",
      label: "리턴 비아 거리",
      stateKey: "returnViaDistanceMm",
      min: 0.5,
      max: MAX_RETURN_VIA_DISTANCE_MM,
      step: 0.5,
      value: 1,
      format: (value) => `${value} mm`,
    }),
    Object.freeze({ id: "reset-view", type: "button", label: "시점 초기화" }),
  ]),
  directLabels: Object.freeze([
    Object.freeze({ className: "is-signal", text: "신호 비아 · 평면과 절연" }),
    Object.freeze({ className: "is-return", text: "리턴 비아 · 기준면 연결" }),
  ]),
  legend: Object.freeze([
    Object.freeze({ className: "is-signal", text: "신호 전류 경로" }),
    Object.freeze({ className: "is-return", text: "귀환 전류 경로" }),
    Object.freeze({ className: "is-antipad", text: "안티패드" }),
  ]),
});

export function createViaTransitionLab(dependencies = {}) {
  return createSpatialLab(config, dependencies);
}
