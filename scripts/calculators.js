function requirePositive(value, label) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric) || numeric <= 0) {
    throw new RangeError(`${label} 값은 0보다 큰 양수여야 합니다.`);
  }
  return numeric;
}

export function calculateRcCutoff(resistanceOhm, capacitanceFarad) {
  const resistance = requirePositive(resistanceOhm, "저항");
  const capacitance = requirePositive(capacitanceFarad, "커패시턴스");
  return 1 / (2 * Math.PI * resistance * capacitance);
}

export function calculateReflection(loadOhm, characteristicOhm) {
  const load = requirePositive(loadOhm, "부하 임피던스");
  const characteristic = requirePositive(characteristicOhm, "특성 임피던스");
  const coefficient = (load - characteristic) / (load + characteristic);
  return {
    coefficient,
    loadVoltageRatio: 1 + coefficient,
  };
}

export function calculateScopeRiseTime(bandwidthHz) {
  return 0.35 / requirePositive(bandwidthHz, "대역폭");
}

const engineeringPrefixes = [
  [1e9, "G"],
  [1e6, "M"],
  [1e3, "k"],
  [1, ""],
  [1e-3, "m"],
  [1e-6, "µ"],
  [1e-9, "n"],
  [1e-12, "p"],
];

export function formatEngineering(value, unit = "") {
  if (!Number.isFinite(value)) return "계산 불가";
  const magnitude = Math.abs(value);
  const [scale, prefix] =
    engineeringPrefixes.find(([candidate]) => magnitude >= candidate) ??
    engineeringPrefixes.at(-1);
  return `${(value / scale).toFixed(2)} ${prefix}${unit}`.trim();
}

export function calculateBlock(type, values) {
  if (type === "rc-cutoff") {
    const frequency = calculateRcCutoff(values.resistance * 1e3, values.capacitance * 1e-9);
    return {
      value: formatEngineering(frequency, "Hz"),
      note: "R은 kΩ, C는 nF로 입력했습니다. 이상적인 1차 RC의 −3 dB 지점입니다.",
    };
  }
  if (type === "reflection") {
    const result = calculateReflection(values.load, values.characteristic);
    return {
      value: `Γ = ${result.coefficient.toFixed(3)}`,
      note: `입사파를 1로 두면 부하의 최초 전압은 ${result.loadVoltageRatio.toFixed(3)}배입니다.`,
    };
  }
  if (type === "scope-rise-time") {
    const riseTime = calculateScopeRiseTime(values.bandwidth * 1e6);
    return {
      value: formatEngineering(riseTime, "s"),
      note: "가우시안·단일극 응답의 0.35/BW 근사입니다. 실제 프로브와 신호 상승시간은 추가로 합성됩니다.",
    };
  }
  throw new Error(`알 수 없는 계산기: ${type}`);
}
