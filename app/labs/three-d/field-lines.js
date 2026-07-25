const FIELD_STYLES = Object.freeze({
  E: Object.freeze({
    color: "#2563eb",
    pattern: "solid",
    width: 2,
    arrow: "end",
  }),
  H: Object.freeze({
    color: "#d97706",
    pattern: "dashed",
    width: 2,
    arrow: "forward",
  }),
});
const MAX_LEARNING_MODEL_SPAN_M = 10;
const MAX_COORDINATE_MAGNITUDE_M = 10;

function deepFreeze(value) {
  if (value === null || typeof value !== "object" || Object.isFrozen(value)) return value;
  for (const key of Reflect.ownKeys(value)) deepFreeze(value[key]);
  return Object.freeze(value);
}

function positionM(x, y, z) {
  return { x, y, z };
}

function fieldPoint(x, y, z) {
  return { positionM: positionM(x, y, z) };
}

function requireOptions(options, functionName) {
  if (options === null || typeof options !== "object" || Array.isArray(options)) {
    throw new TypeError(`${functionName} options must be an object`);
  }
}

function requirePositiveFinite(value, name) {
  if (!Number.isFinite(value) || value <= 0) {
    throw new TypeError(`${name} must be a positive finite number`);
  }
}

function requireFinite(value, name) {
  if (!Number.isFinite(value)) {
    throw new TypeError(`${name} must be a finite number`);
  }
}

function requireIntegerRange(value, name, minimum, maximum) {
  if (!Number.isInteger(value) || value < minimum || value > maximum) {
    throw new TypeError(`${name} must be an integer from ${minimum} to ${maximum}`);
  }
}

function copyPosition(value, name) {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    throw new TypeError(`${name} must be an {x, y, z} object`);
  }
  for (const axis of ["x", "y", "z"]) {
    requireFinite(value[axis], `${name}.${axis}`);
    if (Math.abs(value[axis]) > MAX_COORDINATE_MAGNITUDE_M) {
      throw new TypeError(
        `${name}.${axis} exceeds the supported ±10 m learning-model range`,
      );
    }
  }
  return positionM(value.x, value.y, value.z);
}

function validateFieldDimensions(dimensions) {
  if (dimensions === null || typeof dimensions !== "object" || Array.isArray(dimensions)) {
    throw new TypeError("dimensions must be an object");
  }
  for (const name of [
    "lengthM",
    "widthM",
    "traceWidthM",
    "traceThicknessM",
  ]) {
    requirePositiveFinite(dimensions[name], name);
    if (dimensions[name] > MAX_LEARNING_MODEL_SPAN_M) {
      throw new TypeError(
        `${name} exceeds the supported 10 m learning-model range`,
      );
    }
  }
  for (const name of ["traceSurfaceYM", "referenceSurfaceYM"]) {
    requireFinite(dimensions[name], name);
    if (Math.abs(dimensions[name]) > MAX_COORDINATE_MAGNITUDE_M) {
      throw new TypeError(
        `${name} exceeds the supported ±10 m learning-model range`,
      );
    }
  }
  if (dimensions.traceSurfaceYM === dimensions.referenceSurfaceYM) {
    throw new TypeError("traceSurfaceYM and referenceSurfaceYM must differ");
  }
  if (dimensions.traceWidthM > dimensions.widthM) {
    throw new TypeError("traceWidthM must not exceed widthM");
  }
  requireIntegerRange(dimensions.samples, "samples", 8, 256);
  const originM = copyPosition(dimensions.originM, "originM");
  const currentCenterM = copyPosition(dimensions.currentCenterM, "currentCenterM");
  const awayFromReference = Math.sign(
    dimensions.traceSurfaceYM - dimensions.referenceSurfaceYM,
  );
  const expectedCurrentCenterYM = dimensions.traceSurfaceYM
    + awayFromReference * dimensions.traceThicknessM / 2;
  const alignmentTolerance = Number.EPSILON * Math.max(
    1,
    Math.abs(expectedCurrentCenterYM),
    Math.abs(currentCenterM.y),
  ) * 8;
  if (Math.abs(currentCenterM.y - expectedCurrentCenterYM) > alignmentTolerance) {
    throw new TypeError("currentCenterM.y must align with the trace center");
  }

  return {
    lengthM: dimensions.lengthM,
    widthM: dimensions.widthM,
    traceWidthM: dimensions.traceWidthM,
    traceSurfaceYM: dimensions.traceSurfaceYM,
    referenceSurfaceYM: dimensions.referenceSurfaceYM,
    traceThicknessM: dimensions.traceThicknessM,
    originM,
    currentCenterM,
    samples: dimensions.samples,
  };
}

function electricLines(count, dimensions) {
  const {
    widthM,
    traceWidthM,
    traceSurfaceYM,
    referenceSurfaceYM,
    currentCenterM,
    samples,
  } = dimensions;
  return Array.from({ length: count }, (_, lineIndex) => {
    const offset = count === 1 ? 0 : (lineIndex / (count - 1)) * 2 - 1;
    const startZM = currentCenterM.z + offset * traceWidthM * 0.45;
    const endZM = currentCenterM.z + offset * widthM * 0.45;
    const points = Array.from({ length: samples }, (__, sampleIndex) => {
      const progress = sampleIndex / (samples - 1);
      const fan = progress * progress;
      const y = sampleIndex === 0
        ? traceSurfaceYM
        : sampleIndex === samples - 1
          ? referenceSurfaceYM
          : traceSurfaceYM + (referenceSurfaceYM - traceSurfaceYM) * progress;
      const z = startZM + (endZM - startZM) * fan;
      return fieldPoint(currentCenterM.x, y, z);
    });
    return {
      id: `e-field-${lineIndex + 1}`,
      closed: false,
      startSurface: "signal-trace",
      endSurface: "reference-plane",
      points,
    };
  });
}

function magneticLines(count, dimensions) {
  const {
    lengthM,
    widthM,
    traceWidthM,
    traceThicknessM,
    traceSurfaceYM,
    referenceSurfaceYM,
    currentCenterM,
    samples,
  } = dimensions;
  const signalReferenceGapM = Math.abs(traceSurfaceYM - referenceSurfaceYM);
  const radiusYM = Math.max(traceThicknessM, signalReferenceGapM * 0.35);
  const radiusZM = Math.min(
    widthM * 0.2,
    Math.max(traceWidthM * 0.8, signalReferenceGapM * 0.6),
  );

  return Array.from({ length: count }, (_, lineIndex) => {
    const progress = count === 1 ? 0.5 : lineIndex / (count - 1);
    const centerM = positionM(
      currentCenterM.x + lengthM * (progress - 0.5) * 0.8,
      currentCenterM.y,
      currentCenterM.z,
    );
    const points = Array.from({ length: samples }, (__, sampleIndex) => {
      const angle = (sampleIndex / samples) * Math.PI * 2;
      return fieldPoint(
        centerM.x,
        centerM.y + Math.cos(angle) * radiusYM,
        centerM.z + Math.sin(angle) * radiusZM,
      );
    });
    points.push(fieldPoint(
      points[0].positionM.x,
      points[0].positionM.y,
      points[0].positionM.z,
    ));
    return {
      id: `h-field-${lineIndex + 1}`,
      closed: true,
      centerM,
      points,
    };
  });
}

export function createFieldLoops(options) {
  requireOptions(options, "createFieldLoops");
  const { kind, count } = options;
  if (kind !== "E" && kind !== "H") {
    throw new TypeError('kind must be either "E" or "H"');
  }
  requireIntegerRange(count, "count", 1, 64);
  const dimensions = validateFieldDimensions(options.dimensions);
  const isElectric = kind === "E";

  return deepFreeze({
    kind: "field-lines",
    fieldKind: kind,
    modelKind: "정성적 학습 모델",
    label: `정성적 학습 모델 · ${kind}장`,
    disclaimer: "이 장 경로는 방향과 공간 관계를 설명하는 정성적 학습 모델이며 Maxwell 방정식의 정량 해석 결과가 아닙니다.",
    unit: "m",
    unitContract: "모든 좌표 객체의 positionM/originM/centerM과 M 접미사 치수는 변환 없이 미터 단위입니다.",
    coordinateSystem: {
      unit: "m",
      handedness: "right-handed",
      originM: { ...dimensions.originM },
      axes: {
        x: { role: "signal-propagation", positive: "+x" },
        y: { role: "stack-height", positive: "top-layer" },
        z: { role: "transverse-width", positive: "+z" },
      },
    },
    currentAxis: {
      originM: { ...dimensions.currentCenterM },
      direction: { x: 1, y: 0, z: 0 },
    },
    dimensions: {
      ...dimensions,
      originM: { ...dimensions.originM },
      currentCenterM: { ...dimensions.currentCenterM },
    },
    direction: isElectric
      ? {
          from: "signal-trace",
          to: "reference-plane",
          sense: "conventional-electric-field",
          assumption: "signal-trace-positive-relative-to-reference",
        }
      : {
          rule: "right-hand",
          currentAxis: "+x",
          sense: "positive-rotation-about-x",
          assumption: "conventional-current-flows-along-+x",
        },
    lineStyle: { ...FIELD_STYLES[kind] },
    legend: isElectric
      ? {
          symbol: "E",
          label: "전기장 E",
          description: "신호 도체에서 기준면을 향하는 전기장 경로",
        }
      : {
          symbol: "H",
          label: "자기장 H",
          description: "+x 전류를 감싸는 오른손 법칙 방향의 자기장 고리",
        },
    lines: isElectric
      ? electricLines(count, dimensions)
      : magneticLines(count, dimensions),
  });
}

export function createReturnCurrentProfile(options) {
  requireOptions(options, "createReturnCurrentProfile");
  const {
    frequencyHz,
    widthM,
    sampleCount = 41,
  } = options;
  requirePositiveFinite(frequencyHz, "frequencyHz");
  requirePositiveFinite(widthM, "widthM");
  if (
    !Number.isInteger(sampleCount)
    || sampleCount < 3
    || sampleCount > 401
    || sampleCount % 2 === 0
  ) {
    throw new TypeError("sampleCount must be an odd integer from 3 to 401");
  }

  const halfSamples = (sampleCount - 1) / 2;
  const frequencyFactor = Math.log10(1 + frequencyHz / 1e6);
  const concentration = 2.5 + frequencyFactor * 0.7;
  const spread = widthM / concentration;
  const unnormalized = Array.from({ length: sampleCount }, (_, index) => {
    const normalizedPosition = (index - halfSamples) / halfSamples;
    const position = normalizedPosition * widthM * 0.5;
    const normalizedDistance = normalizedPosition * concentration * 0.5;
    const weight = Math.exp(-0.5 * normalizedDistance ** 2);
    return { positionM: position, weight };
  });
  const weightSum = unnormalized.reduce((sum, entry) => sum + entry.weight, 0);
  const points = unnormalized.map(({ positionM: position, weight }) => ({
    positionM: position,
    weight: weight / weightSum,
  }));

  return deepFreeze({
    kind: "return-current-profile",
    modelKind: "정성적 학습 모델",
    label: "정성적 학습 모델 · 기준면 리턴 전류 분포",
    disclaimer: "개념 비교용 정성적 학습 모델이며 Maxwell 방정식의 정량 해석 결과가 아닙니다.",
    unit: {
      position: "m",
      frequency: "Hz",
      weight: "normalized",
    },
    frequencyHz,
    widthM,
    points,
    spread,
    spreadDefinition: "nominal-gaussian-sigma",
  });
}
