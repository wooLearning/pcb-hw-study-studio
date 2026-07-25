const COLORS = Object.freeze({
  trace: "#d97706",
  dielectric: "#dbeafe",
  referencePlane: "#4f46e5",
  clearance: "#ffffff",
});

function deepFreeze(value) {
  if (value === null || typeof value !== "object" || Object.isFrozen(value)) return value;
  for (const key of Reflect.ownKeys(value)) deepFreeze(value[key]);
  return Object.freeze(value);
}

function positionM(x, y, z) {
  return { x, y, z };
}

function boxPrimitive({ id, role, color, centerM, sizeM }) {
  return {
    id,
    role,
    unit: "m",
    color,
    geometry: {
      kind: "box",
      centerM,
      sizeM,
    },
  };
}

function cylinderPrimitive({
  id,
  role,
  color,
  centerM,
  diameterM,
  heightM,
  axis = "y",
}) {
  return {
    id,
    role,
    unit: "m",
    color,
    geometry: {
      kind: "cylinder",
      centerM,
      diameterM,
      heightM,
      axis,
    },
  };
}

function validateOptions(options) {
  if (options === null || typeof options !== "object" || Array.isArray(options)) {
    throw new TypeError("createPcbStack options must be an object");
  }
  for (const name of ["splitPlane", "viaTransition"]) {
    if (options[name] !== undefined && typeof options[name] !== "boolean") {
      throw new TypeError(`${name} must be a boolean`);
    }
  }
}

export function createPcbStack(options = {}) {
  validateOptions(options);
  const {
    splitPlane = false,
    viaTransition = false,
  } = options;

  const lengthM = 0.04;
  const widthM = 0.024;
  const dielectricHeightM = 0.0016;
  const lowerDielectricHeightM = 0.0016;
  const copperThicknessM = 0.000035;
  const traceWidthM = 0.001;
  const referenceCenterYM = 0;
  const referenceTopYM = referenceCenterYM + copperThicknessM / 2;
  const referenceBottomYM = referenceCenterYM - copperThicknessM / 2;
  const topTraceCenterYM = referenceTopYM + dielectricHeightM + copperThicknessM / 2;
  const bottomTraceCenterYM =
    referenceBottomYM - lowerDielectricHeightM - copperThicknessM / 2;
  const viaCenterXM = lengthM * 0.18;
  const boardMinimumXM = -lengthM / 2;
  const boardMaximumXM = lengthM / 2;
  const sourceTraceMinimumXM = boardMinimumXM;
  const sourceTraceMaximumXM = viaTransition ? viaCenterXM : boardMaximumXM;
  const sourceTraceLengthM = sourceTraceMaximumXM - sourceTraceMinimumXM;

  const trace = boxPrimitive({
    id: viaTransition ? "source-signal-trace" : "signal-trace",
    role: viaTransition ? "source-signal-trace" : "signal-trace",
    color: COLORS.trace,
    centerM: positionM(
      (sourceTraceMinimumXM + sourceTraceMaximumXM) / 2,
      topTraceCenterYM,
      0,
    ),
    sizeM: positionM(sourceTraceLengthM, copperThicknessM, traceWidthM),
  });
  const dielectric = boxPrimitive({
    id: "dielectric",
    role: "dielectric",
    color: COLORS.dielectric,
    centerM: positionM(
      0,
      referenceTopYM + dielectricHeightM / 2,
      0,
    ),
    sizeM: positionM(lengthM, dielectricHeightM, widthM),
  });
  const referencePlane = boxPrimitive({
    id: "reference-plane",
    role: "reference-plane",
    color: COLORS.referencePlane,
    centerM: positionM(0, referenceCenterYM, 0),
    sizeM: positionM(lengthM, copperThicknessM, widthM),
  });
  referencePlane.enabled = !splitPlane;
  referencePlane.subtractivePrimitiveIds = [];

  const lowerDielectric = viaTransition
    ? boxPrimitive({
        id: "lower-dielectric",
        role: "lower-dielectric",
        color: COLORS.dielectric,
        centerM: positionM(
          0,
          referenceBottomYM - lowerDielectricHeightM / 2,
          0,
        ),
        sizeM: positionM(lengthM, lowerDielectricHeightM, widthM),
      })
    : null;
  const destinationTrace = viaTransition
    ? boxPrimitive({
        id: "destination-signal-trace",
        role: "destination-signal-trace",
        color: COLORS.trace,
        centerM: positionM(
          (viaCenterXM + boardMaximumXM) / 2,
          bottomTraceCenterYM,
          0,
        ),
        sizeM: positionM(
          boardMaximumXM - viaCenterXM,
          copperThicknessM,
          traceWidthM,
        ),
      })
    : null;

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
          widthM: splitGapM,
        },
        children: [
          boxPrimitive({
            id: "reference-plane-left",
            role: "reference-plane-left",
            color: COLORS.referencePlane,
            centerM: positionM(-splitCenterOffsetM, referenceCenterYM, 0),
            sizeM: positionM(splitHalfLengthM, copperThicknessM, widthM),
          }),
          boxPrimitive({
            id: "reference-plane-right",
            role: "reference-plane-right",
            color: COLORS.referencePlane,
            centerM: positionM(splitCenterOffsetM, referenceCenterYM, 0),
            sizeM: positionM(splitHalfLengthM, copperThicknessM, widthM),
          }),
        ],
      }
    : null;

  const viaBarrelDiameterM = 0.0004;
  const viaPadDiameterM = 0.0009;
  const antipadDiameterM = 0.0014;
  const antipad = viaTransition
    ? {
        ...cylinderPrimitive({
          id: "reference-plane-via-antipad",
          role: "reference-plane-antipad",
          color: COLORS.clearance,
          centerM: positionM(viaCenterXM, referenceCenterYM, 0),
          diameterM: antipadDiameterM,
          heightM: copperThicknessM * 1.5,
        }),
        operation: "subtract",
        targetIds: splitPlane
          ? ["reference-plane-right"]
          : ["reference-plane"],
        clearanceM: (antipadDiameterM - viaPadDiameterM) / 2,
      }
    : null;

  if (antipad) {
    if (splitPlane) {
      splitPlaneGroup.children[1].subtractivePrimitiveIds = [antipad.id];
    } else {
      referencePlane.subtractivePrimitiveIds = [antipad.id];
    }
  }

  const viaBarrel = viaTransition
    ? cylinderPrimitive({
        id: "signal-via-barrel",
        role: "signal-via-barrel",
        color: COLORS.trace,
        centerM: positionM(
          viaCenterXM,
          (topTraceCenterYM + bottomTraceCenterYM) / 2,
          0,
        ),
        diameterM: viaBarrelDiameterM,
        heightM: topTraceCenterYM - bottomTraceCenterYM,
      })
    : null;
  const topPad = viaTransition
    ? cylinderPrimitive({
        id: "signal-via-top-pad",
        role: "signal-via-top-pad",
        color: COLORS.trace,
        centerM: positionM(viaCenterXM, topTraceCenterYM, 0),
        diameterM: viaPadDiameterM,
        heightM: copperThicknessM,
      })
    : null;
  const bottomPad = viaTransition
    ? cylinderPrimitive({
        id: "signal-via-bottom-pad",
        role: "signal-via-bottom-pad",
        color: COLORS.trace,
        centerM: positionM(viaCenterXM, bottomTraceCenterYM, 0),
        diameterM: viaPadDiameterM,
        heightM: copperThicknessM,
      })
    : null;
  const currentPath = viaTransition
    ? {
        id: "signal-via-current-path",
        role: "continuous-signal-current-path",
        unit: "m",
        direction: "source-to-destination",
        junctionM: positionM(viaCenterXM, referenceCenterYM, 0),
        steps: [
          { order: 1, primitiveId: trace.id, role: trace.role },
          { order: 2, primitiveId: topPad.id, role: topPad.role },
          { order: 3, primitiveId: viaBarrel.id, role: viaBarrel.role },
          { order: 4, primitiveId: bottomPad.id, role: bottomPad.role },
          {
            order: 5,
            primitiveId: destinationTrace.id,
            role: destinationTrace.role,
          },
        ],
      }
    : null;
  const viaTransitionGroup = viaTransition
    ? {
        id: "signal-via-transition",
        role: "signal-via-transition",
        unit: "m",
        color: COLORS.trace,
        sourceLayerId: trace.id,
        destinationLayerId: destinationTrace.id,
        antipad,
        currentPath,
        children: [viaBarrel, topPad, bottomPad],
      }
    : null;

  return deepFreeze({
    kind: "pcb-stack",
    modelKind: "정성적 학습 모델",
    label: "정성적 학습 모델 · PCB 적층 구조",
    disclaimer: "이 형상은 개념 관계를 설명하는 정성적 학습 모델이며 Maxwell 방정식·재료·경계조건을 푼 정량 해석 결과가 아닙니다.",
    unit: "m",
    unitContract: "모든 좌표와 M 접미사 치수는 변환 없이 미터 단위입니다.",
    coordinateSystem: {
      unit: "m",
      handedness: "right-handed",
      originM: positionM(0, referenceCenterYM, 0),
      axes: {
        x: { role: "signal-propagation", positive: "+x" },
        y: { role: "stack-height", positive: "top-layer" },
        z: { role: "transverse-width", positive: "+z" },
      },
    },
    dimensions: {
      lengthM,
      widthM,
      dielectricHeightM,
      copperThicknessM,
      traceWidthM,
      ...(viaTransition ? { lowerDielectricHeightM } : {}),
    },
    layerOrder: viaTransition
      ? [
          trace.id,
          dielectric.id,
          referencePlane.id,
          lowerDielectric.id,
          destinationTrace.id,
        ]
      : [
          trace.id,
          dielectric.id,
          referencePlane.id,
        ],
    trace,
    dielectric,
    referencePlane,
    lowerDielectric,
    destinationTrace,
    splitPlane: splitPlaneGroup,
    viaTransition: viaTransitionGroup,
    currentPath,
    subtractivePrimitives: antipad ? [antipad] : [],
  });
}
