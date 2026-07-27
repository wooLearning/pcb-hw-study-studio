import { aliasFrequency, capacitorImpedance, dbFromRatio, rcStep, reflectionCoefficient } from "./math.js";
import { escapeHtml, formatNumber } from "../utils.js";
import { createFieldEnergyLab } from "./three-d/field-energy-lab.js";
import { createProbeLoopLab } from "./three-d/probe-loop-lab.js";
import { createReturnPathLab } from "./three-d/return-path-lab.js";
import { createViaTransitionLab } from "./three-d/via-transition-lab.js";
import { createChartShell } from "./two-d/chart-shell.js";

const tick = (values, digits = 2) => ({
  values,
  format: (value) => formatNumber(value, digits),
});

const linearAxis = (label, unit, domain, values, digits = 2) => ({
  label,
  unit,
  domain,
  scale: "linear",
  ticks: tick(values, digits),
});

const logAxis = (label, unit, domain, values, digits = 3) => ({
  label,
  unit,
  domain,
  scale: "log",
  ticks: tick(values, digits),
});

function rlcCharacteristics({ l, c, r }) {
  const inductance = l * 1e-9;
  const capacitance = c * 1e-12;
  const omega0 = 1 / Math.sqrt(inductance * capacitance);
  const alpha = r / (2 * inductance);
  const underdamped = omega0 ** 2 - alpha ** 2;
  const criticalTolerance = omega0 ** 2 * 1e-12;
  const regime = underdamped > criticalTolerance
    ? "underdamped"
    : underdamped < -criticalTolerance
      ? "overdamped"
      : "critical";
  return {
    alpha,
    criticalTolerance,
    dampedHz: regime === "underdamped" ? Math.sqrt(underdamped) / (2 * Math.PI) : 0,
    omega0,
    regime,
    underdamped,
  };
}

function rlcNaturalResponse(values) {
  const {
    alpha,
    criticalTolerance,
    omega0,
    underdamped,
  } = rlcCharacteristics(values);
  if (underdamped > criticalTolerance) {
    const omegaD = Math.sqrt(underdamped);
    return (timeNs) => {
      const time = timeNs * 1e-9;
      return Math.exp(-alpha * time)
        * (Math.cos(omegaD * time) + (alpha / omegaD) * Math.sin(omegaD * time));
    };
  }
  if (Math.abs(underdamped) <= criticalTolerance) {
    return (timeNs) => {
      const time = timeNs * 1e-9;
      return Math.exp(-alpha * time) * (1 + alpha * time);
    };
  }
  const root = Math.sqrt(Math.max(0, alpha ** 2 - omega0 ** 2));
  const slowPole = -(omega0 ** 2) / (alpha + root);
  const fastPole = -(alpha + root);
  const denominator = slowPole - fastPole;
  const slowCoefficient = -fastPole / denominator;
  const fastCoefficient = slowPole / denominator;
  return (timeNs) => {
    const time = timeNs * 1e-9;
    return slowCoefficient * Math.exp(slowPole * time)
      + fastCoefficient * Math.exp(fastPole * time);
  };
}

function rlcSampling(values, axes) {
  const characteristics = rlcCharacteristics(values);
  const frequency = characteristics.regime === "underdamped"
    ? characteristics.dampedHz
    : characteristics.omega0 / (2 * Math.PI);
  const durationSeconds = (axes.x.domain[1] - axes.x.domain[0]) * 1e-9;
  return {
    segmentsPerPixel: 1.25,
    minSegments: Math.min(4096, Math.max(64, Math.ceil(frequency * durationSeconds * 24))),
    maxSegments: 4096,
  };
}

function reflectionBounce({ z0, load }) {
  const loadGamma = reflectionCoefficient(load, z0);
  const sourceGamma = reflectionCoefficient(50, z0);
  return (delayUnits) => {
    if (delayUnits < 1) return 0;
    const arrivals = Math.floor((delayUnits - 1) / 2);
    const loopGain = loadGamma * sourceGamma;
    let sum = 0;
    let term = 1;
    for (let index = 0; index <= arrivals; index += 1) {
      sum += term;
      term *= loopGain;
    }
    return (1 + loadGamma) * sum;
  };
}

const configs = {
  "db-scale": {
    eyebrow: "RATIO ↔ dB",
    title: "비율을 dB 감각으로 바꾸기",
    intro: "한 단계의 진폭비와 직렬 단계 수를 바꾸며 곱셈이 dB 덧셈으로 바뀌는 것을 확인합니다.",
    params: [
      ["ratio", "단계당 진폭비", 0.1, 4, 0.05, 2, "×"],
      ["stages", "직렬 단계", 1, 6, 1, 2, "단"],
    ],
    axes: {
      x: linearAxis("직렬 단계", "단", [0, 6], [0, 1, 2, 3, 4, 5, 6], 0),
      y: linearAxis("누적 이득", "dB", [-120, 75], [-120, -80, -40, 0, 40, 75], 0),
    },
    read: ({ ratio, stages }) => [`총 진폭비`, `${formatNumber(ratio ** stages)}×`, `총 이득`, `${formatNumber(dbFromRatio(ratio) * stages, 2)} dB`],
    plot: ({ ratio, stages }) => (stage) => dbFromRatio(ratio) * Math.min(stage, stages),
  },
  "rc-transient": {
    eyebrow: "RC STEP RESPONSE",
    title: "시간상수와 충전 곡선",
    intro: "R과 C를 바꾸면 최종 전압이 아니라 도달 속도가 어떻게 변하는지 살펴봅니다.",
    params: [
      ["r", "저항", 1, 100, 1, 10, "kΩ"],
      ["c", "커패시턴스", 1, 1000, 1, 100, "nF"],
    ],
    axes: {
      x: linearAxis("시간", "ms", [0, 5], [0, 1, 2, 3, 4, 5], 0),
      y: linearAxis("최종값 대비 전압", "V/V∞", [0, 1], [0, 0.25, 0.5, 0.75, 1], 2),
    },
    read: ({ r, c }) => [`시간상수 τ`, `${formatNumber(r * c / 1000)} ms`, `5τ 정착`, `${formatNumber(r * c / 200)} ms`],
    plot: ({ r, c }) => {
      const tauMs = r * c / 1000;
      return (timeMs) => rcStep(timeMs, tauMs);
    },
  },
  "rlc-response": {
    eyebrow: "RLC NATURAL RESPONSE",
    title: "RLC 고유응답과 감쇠 조율",
    intro: "L·C가 정하는 고유 주파수와 직렬 R이 정하는 부족·임계·과감쇠 상태를 구분합니다.",
    params: [
      ["l", "인덕턴스", 1, 100, 1, 10, "nH"],
      ["c", "커패시턴스", 1, 200, 1, 25, "pF"],
      ["r", "감쇠 저항", 0.5, 50, 0.5, 5, "Ω"],
    ],
    axes: {
      x: linearAxis("시간", "ns", [0, 20], [0, 5, 10, 15, 20], 0),
      y: linearAxis("정규화 자연응답", "V/V₀", [-1, 1], [-1, -0.5, 0, 0.5, 1], 1),
    },
    read: ({ l, c, r }) => {
      const characteristics = rlcCharacteristics({ l, c, r });
      const regime = {
        underdamped: "부족감쇠 — 링잉 가능",
        critical: "임계감쇠 — 비진동 경계",
        overdamped: "과감쇠 — 링잉 없음",
      }[characteristics.regime];
      return [
        "고유 주파수 f₀",
        `${formatNumber(characteristics.omega0 / (2 * Math.PI * 1e6))} MHz`,
        "감쇠 상태",
        regime,
      ];
    },
    plot: rlcNaturalResponse,
    sampling: rlcSampling,
  },
  "harmonic-builder": {
    eyebrow: "FOURIER BUILDER",
    title: "고조파로 에지 만들기",
    intro: "홀수 고조파를 늘릴수록 사각파의 모서리와 대역폭 요구가 함께 커집니다.",
    params: [
      ["harmonics", "홀수 고조파 수", 1, 15, 1, 5, "개"],
      ["amplitude", "진폭", 0.2, 1.5, 0.1, 1, "V"],
    ],
    axes: {
      x: linearAxis("기본파 위상", "cycle", [0, 1], [0, 0.25, 0.5, 0.75, 1], 2),
      y: linearAxis("합성 전압", "V", [-2, 2], [-2, -1, 0, 1, 2], 1),
    },
    read: ({ harmonics }) => ["최고 차수", `${2 * harmonics - 1}차`, "상대 대역폭", `${2 * harmonics - 1}× f₀`],
    plot: ({ harmonics, amplitude }) => (cycle) => {
      let y = 0;
      for (let n = 1; n <= harmonics; n += 1) {
        y += Math.sin(2 * Math.PI * (2 * n - 1) * cycle) / (2 * n - 1);
      }
      return amplitude * (4 / Math.PI) * y;
    },
  },
  "probe-loading": {
    eyebrow: "PROBE LOADING",
    title: "프로브가 바꾸는 에지",
    intro: "소스 저항과 프로브 입력 C가 만든 숨은 저역통과 필터를 계산합니다.",
    params: [
      ["r", "소스 저항", 0.1, 100, 0.1, 10, "kΩ"],
      ["c", "프로브 C", 1, 100, 1, 12, "pF"],
    ],
    axes: {
      x: linearAxis("시간", "ns", [0, 500], [0, 100, 200, 300, 400, 500], 0),
      y: linearAxis("최종값 대비 전압", "V/V∞", [0, 1], [0, 0.25, 0.5, 0.75, 1], 2),
    },
    read: ({ r, c }) => {
      const tau = r * 1e3 * c * 1e-12;
      return ["-3 dB 대역폭", `${formatNumber(1 / (2 * Math.PI * tau) / 1e6)} MHz`, "10–90% 상승", `${formatNumber(2.2 * tau * 1e9)} ns`];
    },
    plot: ({ r, c }) => {
      const tauNs = r * c;
      return (timeNs) => rcStep(timeNs, tauNs);
    },
  },
  "reflection-line": {
    eyebrow: "T-LINE REFLECTION",
    title: "임피던스 경계와 반사",
    intro: "Z₀와 부하를 바꾸며 반사계수, 첫 도착 전압, 왕복 계단을 확인합니다.",
    params: [
      ["z0", "선로 Z₀", 30, 120, 1, 50, "Ω"],
      ["load", "부하 ZL", 0, 200, 1, 100, "Ω"],
    ],
    axes: {
      x: linearAxis("전파 지연", "Td", [0, 6], [0, 1, 2, 3, 4, 5, 6], 0),
      y: linearAxis("부하 전압", "V/Vᵢ", [0, 2.25], [0, 0.5, 1, 1.5, 2, 2.25], 2),
    },
    read: ({ z0, load }) => {
      const gamma = reflectionCoefficient(load, z0);
      return ["반사계수 Γ", formatNumber(gamma), "부하 첫 전압", `${formatNumber(1 + gamma)}·Vᵢ`];
    },
    plot: reflectionBounce,
  },
  "crosstalk": {
    eyebrow: "COUPLING WINDOW",
    title: "결합과 에지 속도",
    intro: "상호 결합과 상승시간이 피해선의 주입 펄스를 어떻게 바꾸는지 봅니다.",
    params: [
      ["coupling", "결합률", 0.5, 15, 0.5, 4, "%"],
      ["rise", "공격선 상승시간", 0.2, 10, 0.1, 1, "ns"],
    ],
    axes: {
      x: linearAxis("시간", "ns", [0, 20], [0, 5, 10, 15, 20], 0),
      y: linearAxis("피해 펄스 근사", "a.u.", [0, 80], [0, 20, 40, 60, 80], 0),
    },
    read: ({ coupling, rise }) => ["피해 펄스 근사", `${formatNumber(coupling / rise, 2)} a.u.`, "우선 조치", coupling > 8 ? "간격·기준면 개선" : "평행 길이 확인"],
    plot: ({ coupling, rise }) => {
      const peak = coupling / rise;
      const centerNs = 6;
      const widthNs = Math.max(0.2, rise);
      return (timeNs) => peak * Math.exp(-((timeNs - centerNs) ** 2) / (2 * widthNs ** 2));
    },
  },
  "pdn-target": {
    eyebrow: "TARGET IMPEDANCE",
    title: "허용 리플에서 PDN 목표 만들기",
    intro: "부하 전류 스텝과 허용 전압 변화가 전원망의 임피던스 상한을 정합니다.",
    params: [
      ["current", "전류 스텝", 0.1, 10, 0.1, 2, "A"],
      ["ripple", "허용 리플", 5, 150, 1, 50, "mV"],
    ],
    axes: {
      x: logAxis("주파수", "MHz", [0.01, 1000], [0.01, 0.1, 1, 10, 100, 1000], 2),
      y: logAxis("목표 임피던스", "mΩ", [0.1, 2000], [0.1, 1, 10, 100, 1000], 1),
    },
    read: ({ current, ripple }) => ["목표 임피던스", `${formatNumber(ripple / current)} mΩ`, "1 V 기준 리플", `${formatNumber(ripple / 10)}%`],
    plot: ({ current, ripple }) => () => ripple / current,
  },
  "capacitor-impedance": {
    eyebrow: "REAL CAPACITOR",
    title: "C·ESR·ESL 임피던스",
    intro: "용량과 연결 인덕턴스가 자기공진점과 고주파 임피던스를 바꿉니다.",
    params: [
      ["c", "커패시턴스", 10, 1000, 10, 100, "nF"],
      ["esl", "ESL", 0.2, 5, 0.1, 1, "nH"],
    ],
    axes: {
      x: logAxis("주파수", "MHz", [0.01, 10000], [0.01, 0.1, 1, 10, 100, 1000, 10000], 2),
      y: logAxis("|Z|", "Ω", [0.001, 10000], [0.001, 0.01, 0.1, 1, 10, 100, 1000, 10000], 3),
    },
    read: ({ c, esl }) => {
      const f = 1 / (2 * Math.PI * Math.sqrt(c * 1e-9 * esl * 1e-9));
      const z = capacitorImpedance({ frequency: 100e6, capacitance: c * 1e-9, esr: 0.02, esl: esl * 1e-9 });
      return ["자기공진", `${formatNumber(f / 1e6)} MHz`, "100 MHz |Z|", `${formatNumber(z)} Ω`];
    },
    plot: ({ c, esl }) => (frequencyMhz) => capacitorImpedance({
      frequency: frequencyMhz * 1e6,
      capacitance: c * 1e-9,
      esr: 0.02,
      esl: esl * 1e-9,
    }),
  },
  "common-mode": {
    eyebrow: "MODE CONVERSION",
    title: "작은 불균형, 큰 공통모드",
    intro: "두 선의 진폭 불균형이 차동 에너지 일부를 공통모드로 바꾸는 모습을 확인합니다.",
    params: [
      ["mismatch", "경로 불균형", 0, 20, 0.5, 3, "%"],
      ["differential", "차동 진폭", 0.2, 2, 0.1, 1, "V"],
    ],
    axes: {
      x: linearAxis("차동 위상", "cycle", [0, 1], [0, 0.25, 0.5, 0.75, 1], 2),
      y: linearAxis("공통모드 전압", "mV", [-220, 220], [-200, -100, 0, 100, 200], 0),
    },
    read: ({ mismatch, differential }) => ["공통모드 근사", `${formatNumber(differential * mismatch / 200 * 1000)} mV`, "대칭도", `${formatNumber(100 - mismatch)}%`],
    plot: ({ mismatch, differential }) => {
      const commonModeMv = differential * mismatch / 200 * 1000;
      return (cycle) => commonModeMv * Math.sin(2 * Math.PI * cycle);
    },
  },
  "aliasing": {
    eyebrow: "SAMPLE FOLDING",
    title: "에일리어싱 관찰",
    intro: "입력과 샘플 주파수의 관계가 화면에 보이는 가짜 주파수를 만듭니다.",
    params: [
      ["input", "입력 주파수", 1, 200, 1, 70, "MHz"],
      ["sample", "샘플 주파수", 10, 250, 1, 100, "MS/s"],
    ],
    axes: {
      x: linearAxis("관측 시간", "µs", [0, 0.2], [0, 0.05, 0.1, 0.15, 0.2], 2),
      y: linearAxis("표시 진폭", "V", [-1, 1], [-1, -0.5, 0, 0.5, 1], 1),
    },
    read: ({ input, sample }) => ["화면 alias", `${formatNumber(aliasFrequency(input, sample))} MHz`, "Nyquist", `${formatNumber(sample / 2)} MHz`],
    plot: ({ input, sample }) => {
      const alias = aliasFrequency(input, sample);
      if (alias === 0) return () => 0;
      return (timeUs) => Math.sin(2 * Math.PI * alias * timeUs);
    },
  },
  "debug-tree": {
    eyebrow: "HYPOTHESIS LOOP",
    title: "가설을 줄이는 실험",
    intro: "관측 증거의 수를 늘리며 넓은 추측을 구별 가능한 가설로 좁혀 봅니다.",
    params: [
      ["evidence", "독립 증거", 1, 6, 1, 2, "개"],
      ["variables", "동시 변경 변수", 1, 5, 1, 1, "개"],
    ],
    axes: {
      x: linearAxis("실험 단계", "회", [0, 6], [0, 1, 2, 3, 4, 5, 6], 0),
      y: linearAxis("남은 가설 공간", "ratio", [0, 1], [0, 0.25, 0.5, 0.75, 1], 2),
    },
    read: ({ evidence, variables }) => ["가설 분리도", `${formatNumber(evidence / variables, 1)}×`, "권장", variables > 1 ? "한 번에 한 변수" : "회귀 조건까지 기록"],
    plot: ({ evidence, variables }) => (step) => Math.exp(-(evidence / variables) * step),
  },
};

const threeDLabFactories = Object.freeze({
  "return-path-3d": createReturnPathLab,
  "field-energy-3d": createFieldEnergyLab,
  "via-transition-3d": createViaTransitionLab,
  "probe-loop-3d": createProbeLoopLab,
});

export const labIds = Object.freeze([
  ...Object.keys(configs),
  ...Object.keys(threeDLabFactories),
]);

function normalizeControls(params) {
  return Object.freeze(params.map(([id, label, min, max, step, value, unit]) => Object.freeze({
    id,
    label,
    unit,
    min,
    max,
    step,
    value,
  })));
}

function normalizeAxes(axes) {
  const freezeAxis = (axis) => Object.freeze({
    ...axis,
    domain: Object.freeze([...axis.domain]),
    ticks: Object.freeze({
      ...axis.ticks,
      values: Object.freeze([...axis.ticks.values]),
    }),
  });
  return Object.freeze({
    x: freezeAxis(axes.x),
    y: freezeAxis(axes.y),
  });
}

function defaultValues(controls) {
  return Object.fromEntries(controls.map(({ id, value }) => [id, value]));
}

function readoutText(reading) {
  return `${reading[0]} ${reading[1]}. ${reading[2]} ${reading[3]}.`;
}

function describeConfiguredLab(config, values, axes) {
  const controls = normalizeControls(config.params);
  const reference = defaultValues(controls);
  const settings = controls
    .map(({ id, label, unit }) => `${label} ${values[id]} ${unit}`.trim())
    .join(", ");
  return `${config.title}. 파란 선은 실선과 점으로 표시한 현재 설정이고 `
    + `주황 선은 점선으로 표시한 처음의 기준 설정입니다. `
    + `가로축은 ${axes.x.label} (${axes.x.unit}), 세로축은 ${axes.y.label} (${axes.y.unit})입니다. `
    + `현재 설정: ${settings}. 현재: ${readoutText(config.read(values))} `
    + `기준: ${readoutText(config.read(reference))}`;
}

function chartSeries(config, values, reference) {
  const samplingFor = (seriesValues) => config.sampling?.(seriesValues, config.axes) ?? {
    segmentsPerPixel: 1.25,
    minSegments: 64,
    maxSegments: 4096,
  };
  return [
    {
      label: "현재 설정",
      role: "primary",
      sample: config.plot(values),
      sampling: samplingFor(values),
    },
    {
      label: "기준 설정",
      role: "comparison",
      sample: config.plot(reference),
      sampling: samplingFor(reference),
    },
  ];
}

let configuredLabSequence = 0;

function mountConfiguredLab(config, host, id, controlDefinitions, axes) {
  configuredLabSequence += 1;
  const instanceId = `${id}-lab-${configuredLabSequence}`;
  const values = defaultValues(controlDefinitions);
  const reference = defaultValues(controlDefinitions);
  const descriptionId = `${instanceId}-description`;
  const controls = controlDefinitions.map(({ id: key, label, min, max, step, value, unit }) => {
    const inputId = `${instanceId}-${key}`;
    const outputId = `${inputId}-output`;
    const valueText = `${value} ${unit}`.trim();
    return `<label class="lab-control" for="${escapeHtml(inputId)}">
      <span>${escapeHtml(label)} <output id="${escapeHtml(outputId)}" for="${escapeHtml(inputId)}" data-output="${escapeHtml(key)}">${escapeHtml(valueText)}</output></span>
      <input type="range" id="${escapeHtml(inputId)}" name="${escapeHtml(key)}" min="${min}" max="${max}" step="${step}" value="${value}" aria-describedby="${escapeHtml(outputId)}" aria-valuetext="${escapeHtml(valueText)}">
    </label>`;
  }).join("");

  host.innerHTML = `<section class="active-lab" data-lab-id="${escapeHtml(id)}">
    <header><small>${escapeHtml(config.eyebrow)}</small><h2>${escapeHtml(config.title)}</h2><p>${escapeHtml(config.intro)}</p></header>
    <figure class="scope-frame chart-frame">
      <canvas role="img" aria-label="${escapeHtml(config.title)} 비교 그래프" aria-describedby="${escapeHtml(descriptionId)}"></canvas>
      <figcaption>파란 실선과 점은 현재 조절값, 주황 점선은 처음의 기준값입니다.</figcaption>
    </figure>
    <div class="lab-readout" aria-live="polite"></div>
    <p class="lab-description" id="${escapeHtml(descriptionId)}"></p>
    <form class="lab-controls">${controls}</form>
    <p class="lab-note"><strong>관찰:</strong> 한 변수만 움직이고 예측과 결과가 어긋나는 지점을 기록하세요.</p>
  </section>`;

  const canvas = host.querySelector("canvas");
  const readout = host.querySelector(".lab-readout");
  const description = host.querySelector(".lab-description");
  let active = true;
  let chart = null;
  const updateText = () => {
    const reading = config.read(values);
    readout.innerHTML = `<span><small>${escapeHtml(reading[0])}</small><strong>${escapeHtml(reading[1])}</strong></span><span><small>${escapeHtml(reading[2])}</small><strong>${escapeHtml(reading[3])}</strong></span>`;
    description.textContent = describeConfiguredLab(config, values, axes);
  };
  const listeners = [];

  const cleanup = () => {
    if (!active) return;
    active = false;
    listeners.forEach(([input, listener]) => input.removeEventListener("input", listener));
    chart?.dispose();
    chart = null;
  };

  try {
    chart = createChartShell({
      canvas,
      axes,
      series: chartSeries(config, values, reference),
    });
    updateText();
    for (const input of host.querySelectorAll("input")) {
      const definition = controlDefinitions.find(({ id: key }) => key === input.name);
      const output = host.querySelector(`[data-output="${input.name}"]`);
      const setValueText = () => {
        const valueText = `${input.value} ${definition.unit}`.trim();
        output.textContent = valueText;
        input.setAttribute("aria-valuetext", valueText);
      };
      setValueText();
      const onInput = () => {
        values[input.name] = Number(input.value);
        setValueText();
        updateText();
        chart.update({
          series: chartSeries(config, values, reference),
        });
      };
      input.addEventListener("input", onInput);
      listeners.push([input, onInput]);
    }
    return cleanup;
  } catch (error) {
    cleanup();
    throw error;
  }
}

export function getLab(id) {
  const threeDFactory = threeDLabFactories[id];
  if (threeDFactory) return threeDFactory();

  const config = configs[id];
  if (!config) return null;

  const controls = normalizeControls(config.params);
  const axes = normalizeAxes(config.axes);
  const reference = defaultValues(controls);
  let cleanup = () => {};
  return {
    title: config.title,
    kind: "two-d",
    controls,
    axes,
    describe(values) {
      return describeConfiguredLab(config, values, axes);
    },
    chart(values) {
      return {
        axes,
        series: chartSeries(config, values, reference),
      };
    },
    mount(container) {
      const previousCleanup = cleanup;
      cleanup = () => {};
      previousCleanup();
      try {
        const nextCleanup = mountConfiguredLab(config, container, id, controls, axes);
        cleanup = nextCleanup;
        return nextCleanup;
      } catch (error) {
        cleanup = () => {};
        throw error;
      }
    },
    dispose() {
      const currentCleanup = cleanup;
      cleanup = () => {};
      currentCleanup();
    },
  };
}
