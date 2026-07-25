const COLORS = Object.freeze({
  trace: "#d97706",
  dielectric: "#dbeafe",
  referencePlane: "#4f46e5",
});

function deepFreeze(value) {
  if (value === null || typeof value !== "object" || Object.isFrozen(value)) return value;
  for (const key of Reflect.ownKeys(value)) deepFreeze(value[key]);
  return Object.freeze(value);
}

function boxPrimitive({ id, role, color, center, size }) {
  return {
    id,
    role,
    unit: "m",
    color,
    geometry: {
      kind: "box",
      center,
      size,
    },
  };
}

function cylinderPrimitive({ id, role, color, center, radius, height, axis = "y" }) {
  return {
    id,
    role,
    unit: "m",
    color,
    geometry: {
      kind: "cylinder",
      center,
      radius,
      height,
      axis,
    },
  };
}

export function createPcbStack(options = {}) {
  if (options === null || typeof options !== "object" || Array.isArray(options)) {
    throw new TypeError("createPcbStack options must be an object");
  }
  const { splitPlane = false, viaTransition = false } = options;
  if (typeof splitPlane !== "boolean") {
    throw new TypeError("splitPlane must be a boolean");
  }
  if (typeof viaTransition !== "boolean") {
    throw new TypeError("viaTransition must be a boolean");
  }

  const lengthM = 0.04;
  const widthM = 0.024;
  const dielectricHeightM = 0.0016;
  const copperThicknessM = 0.000035;
  const traceWidthM = 0.001;

  const referencePlane = boxPrimitive({
    id: "reference-plane",
    role: "reference-plane",
    color: COLORS.referencePlane,
    center: [0, -dielectricHeightM / 2 - copperThicknessM / 2, 0],
    size: [lengthM, copperThicknessM, widthM],
  });
  referencePlane.enabled = !splitPlane;

  const splitGapM = 0.0012;
  const splitHalfLengthM = (lengthM - splitGapM) / 2;
  const splitCenterOffsetM = (splitHalfLengthM + splitGapM) / 2;
  const splitPlaneGroup = splitPlane
    ? {
        id: "split-reference-plane",
        role: "reference-plane-discontinuity",
        unit: "m",
        color: COLORS.referencePlane,
        gap: {
          axis: "x",
          unit: "m",
          value: splitGapM,
        },
        children: [
          boxPrimitive({
            id: "reference-plane-left",
            role: "reference-plane-left",
            color: COLORS.referencePlane,
            center: [-splitCenterOffsetM, referencePlane.geometry.center[1], 0],
            size: [splitHalfLengthM, copperThicknessM, widthM],
          }),
          boxPrimitive({
            id: "reference-plane-right",
            role: "reference-plane-right",
            color: COLORS.referencePlane,
            center: [splitCenterOffsetM, referencePlane.geometry.center[1], 0],
            size: [splitHalfLengthM, copperThicknessM, widthM],
          }),
        ],
      }
    : null;

  const viaCenterX = lengthM * 0.18;
  const viaRadiusM = 0.0002;
  const padRadiusM = 0.00045;
  const viaTransitionGroup = viaTransition
    ? {
        id: "signal-via-transition",
        role: "signal-via-transition",
        unit: "m",
        color: COLORS.trace,
        children: [
          cylinderPrimitive({
            id: "signal-via-barrel",
            role: "signal-via-barrel",
            color: COLORS.trace,
            center: [viaCenterX, 0, 0],
            radius: viaRadiusM,
            height: dielectricHeightM + copperThicknessM * 2,
          }),
          cylinderPrimitive({
            id: "signal-via-top-pad",
            role: "signal-via-top-pad",
            color: COLORS.trace,
            center: [viaCenterX, dielectricHeightM / 2 + copperThicknessM / 2, 0],
            radius: padRadiusM,
            height: copperThicknessM,
          }),
          cylinderPrimitive({
            id: "signal-via-bottom-pad",
            role: "signal-via-bottom-pad",
            color: COLORS.trace,
            center: [viaCenterX, -dielectricHeightM / 2 - copperThicknessM / 2, 0],
            radius: padRadiusM,
            height: copperThicknessM,
          }),
        ],
      }
    : null;

  return deepFreeze({
    kind: "pcb-stack",
    modelKind: "정성적 학습 모델",
    label: "정성적 학습 모델 · PCB 적층 구조",
    disclaimer: "이 형상은 개념 관계를 설명하는 정성적 학습 모델이며 Maxwell 방정식·재료·경계조건을 푼 정량 해석 결과가 아닙니다.",
    unit: "m",
    coordinateSystem: {
      x: "signal-propagation",
      y: "stack-height",
      z: "transverse-width",
      handedness: "right-handed",
    },
    dimensions: {
      unit: "m",
      length: lengthM,
      width: widthM,
      dielectricHeight: dielectricHeightM,
      copperThickness: copperThicknessM,
      traceWidth: traceWidthM,
    },
    trace: boxPrimitive({
      id: "signal-trace",
      role: "signal-trace",
      color: COLORS.trace,
      center: [0, dielectricHeightM / 2 + copperThicknessM / 2, 0],
      size: [lengthM, copperThicknessM, traceWidthM],
    }),
    dielectric: boxPrimitive({
      id: "dielectric",
      role: "dielectric",
      color: COLORS.dielectric,
      center: [0, 0, 0],
      size: [lengthM, dielectricHeightM, widthM],
    }),
    referencePlane,
    splitPlane: splitPlaneGroup,
    viaTransition: viaTransitionGroup,
  });
}
