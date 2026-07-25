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

function deepFreeze(value) {
  if (value === null || typeof value !== "object" || Object.isFrozen(value)) return value;
  for (const key of Reflect.ownKeys(value)) deepFreeze(value[key]);
  return Object.freeze(value);
}

function point(x, y, z) {
  return { x, y, z };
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

function requireIntegerRange(value, name, minimum, maximum) {
  if (!Number.isInteger(value) || value < minimum || value > maximum) {
    throw new TypeError(`${name} must be an integer from ${minimum} to ${maximum}`);
  }
}

function electricLines(count, dimensions) {
  const { widthM, heightM, samples } = dimensions;
  return Array.from({ length: count }, (_, lineIndex) => {
    const offset = count === 1 ? 0 : (lineIndex / (count - 1)) * 2 - 1;
    const points = Array.from({ length: samples }, (__, sampleIndex) => {
      const progress = sampleIndex / (samples - 1);
      const fan = progress * progress;
      const z = offset * widthM * (0.06 + 0.39 * fan);
      return point(0, heightM * (0.5 - progress), z);
    });
    return {
      id: `e-field-${lineIndex + 1}`,
      closed: false,
      points,
    };
  });
}

function magneticLines(count, dimensions) {
  const { lengthM, widthM, heightM, samples } = dimensions;
  return Array.from({ length: count }, (_, lineIndex) => {
    const progress = count === 1 ? 0.5 : lineIndex / (count - 1);
    const x = lengthM * (progress - 0.5) * 0.8;
    const radiusY = heightM * 0.72;
    const radiusZ = Math.min(widthM * 0.2, heightM * 1.6);
    const points = Array.from({ length: samples }, (__, sampleIndex) => {
      const angle = (sampleIndex / samples) * Math.PI * 2;
      return point(x, Math.cos(angle) * radiusY, Math.sin(angle) * radiusZ);
    });
    points.push({ ...points[0] });
    return {
      id: `h-field-${lineIndex + 1}`,
      closed: true,
      points,
    };
  });
}

export function createFieldLoops(options) {
  requireOptions(options, "createFieldLoops");
  const { kind, count, dimensions } = options;
  if (kind !== "E" && kind !== "H") {
    throw new TypeError('kind must be either "E" or "H"');
  }
  requireIntegerRange(count, "count", 1, 64);
  if (dimensions === null || typeof dimensions !== "object" || Array.isArray(dimensions)) {
    throw new TypeError("dimensions must be an object");
  }
  for (const name of ["lengthM", "widthM", "heightM"]) {
    requirePositiveFinite(dimensions[name], name);
  }
  requireIntegerRange(dimensions.samples, "samples", 8, 256);

  const isElectric = kind === "E";
  return deepFreeze({
    kind: "field-lines",
    fieldKind: kind,
    modelKind: "정성적 학습 모델",
    label: `정성적 학습 모델 · ${kind}장`,
    disclaimer: "이 장 경로는 방향과 공간 관계를 설명하는 정성적 학습 모델이며 Maxwell 방정식의 정량 해석 결과가 아닙니다.",
    unit: "m",
    coordinateSystem: {
      x: "signal-propagation",
      y: "stack-height",
      z: "transverse-width",
      handedness: "right-handed",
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
  const unnormalized = Array.from({ length: sampleCount }, (_, index) => {
    const normalizedPosition = (index - halfSamples) / halfSamples;
    const positionM = normalizedPosition * widthM * 0.5;
    const normalizedDistance = normalizedPosition * concentration * 0.5;
    const weight = Math.exp(-0.5 * normalizedDistance ** 2);
    return { normalizedPosition, positionM, weight };
  });
  const weightSum = unnormalized.reduce((sum, entry) => sum + entry.weight, 0);
  const points = unnormalized.map(({ positionM, weight }) => ({
    positionM,
    weight: weight / weightSum,
  }));
  const normalizedVariance = unnormalized.reduce((sum, entry) => {
    const weight = entry.weight / weightSum;
    const normalizedHalfPosition = entry.normalizedPosition * 0.5;
    return sum + weight * normalizedHalfPosition ** 2;
  }, 0);
  const spread = Math.sqrt(normalizedVariance) * widthM;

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
  });
}
