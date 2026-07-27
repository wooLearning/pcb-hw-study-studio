import { aliasFrequency, capacitorImpedance, dbFromRatio, rcStep, reflectionCoefficient } from "./math.js";
import { clamp, escapeHtml, formatNumber } from "../utils.js";
import { createFieldEnergyLab } from "./three-d/field-energy-lab.js";
import { createProbeLoopLab } from "./three-d/probe-loop-lab.js";
import { createReturnPathLab } from "./three-d/return-path-lab.js";
import { createViaTransitionLab } from "./three-d/via-transition-lab.js";
import { createChartShell } from "./two-d/chart-shell.js";

const configs = {
  "db-scale": {
    eyebrow: "RATIO ↔ dB",
    title: "비율을 dB 감각으로 바꾸기",
    intro: "한 단계의 진폭비와 직렬 단계 수를 바꾸며 곱셈이 dB 덧셈으로 바뀌는 것을 확인합니다.",
    params: [
      ["ratio", "단계당 진폭비", 0.1, 4, 0.05, 2, "×"],
      ["stages", "직렬 단계", 1, 6, 1, 2, "단"],
    ],
    read: ({ ratio, stages }) => [`총 진폭비`, `${formatNumber(ratio ** stages)}×`, `총 이득`, `${formatNumber(dbFromRatio(ratio) * stages, 2)} dB`],
    plot: ({ ratio }) => (x) => dbFromRatio(0.1 + x * Math.max(0.2, ratio * 1.8)) / 28 + 0.5,
  },
  "rc-transient": {
    eyebrow: "RC STEP RESPONSE",
    title: "시간상수와 충전 곡선",
    intro: "R과 C를 바꾸면 최종 전압이 아니라 도달 속도가 어떻게 변하는지 살펴봅니다.",
    params: [
      ["r", "저항", 1, 100, 1, 10, "kΩ"],
      ["c", "커패시턴스", 1, 1000, 1, 100, "nF"],
    ],
    read: ({ r, c }) => [`시간상수 τ`, `${formatNumber(r * c / 1000)} ms`, `5τ 정착`, `${formatNumber(r * c / 200)} ms`],
    plot: () => (x) => rcStep(x * 5, 1),
  },
  "rlc-response": {
    eyebrow: "RLC RINGING",
    title: "공진과 감쇠 조율",
    intro: "기생 L·C가 만드는 공진과 직렬 R이 링잉의 Q를 낮추는 과정을 봅니다.",
    params: [
      ["l", "인덕턴스", 1, 100, 1, 10, "nH"],
      ["c", "커패시턴스", 1, 200, 1, 25, "pF"],
      ["r", "감쇠 저항", 0.5, 50, 0.5, 5, "Ω"],
    ],
    read: ({ l, c, r }) => {
      const f = 1 / (2 * Math.PI * Math.sqrt(l * 1e-9 * c * 1e-12));
      const q = 2 * Math.PI * f * l * 1e-9 / r;
      return ["공진 주파수", `${formatNumber(f / 1e6)} MHz`, "Q 근사", formatNumber(q)];
    },
    plot: ({ r }) => (x) => 0.5 + 0.44 * Math.exp(-x * r / 12) * Math.sin(x * 42),
  },
  "harmonic-builder": {
    eyebrow: "FOURIER BUILDER",
    title: "고조파로 에지 만들기",
    intro: "홀수 고조파를 늘릴수록 사각파의 모서리와 대역폭 요구가 함께 커집니다.",
    params: [
      ["harmonics", "홀수 고조파 수", 1, 15, 1, 5, "개"],
      ["amplitude", "진폭", 0.2, 1.5, 0.1, 1, "V"],
    ],
    read: ({ harmonics }) => ["최고 차수", `${2 * harmonics - 1}차`, "상대 대역폭", `${2 * harmonics - 1}× f₀`],
    plot: ({ harmonics }) => (x) => {
      let y = 0;
      for (let n = 1; n <= harmonics; n += 1) y += Math.sin(2 * Math.PI * (2 * n - 1) * x) / (2 * n - 1);
      return 0.5 + y / Math.PI;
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
    read: ({ r, c }) => {
      const tau = r * 1e3 * c * 1e-12;
      return ["-3 dB 대역폭", `${formatNumber(1 / (2 * Math.PI * tau) / 1e6)} MHz`, "10–90% 상승", `${formatNumber(2.2 * tau * 1e9)} ns`];
    },
    plot: ({ r, c }) => {
      const relative = clamp((r * c) / 500, 0.08, 3);
      return (x) => rcStep(x * 6, relative);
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
    read: ({ z0, load }) => {
      const gamma = reflectionCoefficient(load, z0);
      return ["반사계수 Γ", formatNumber(gamma), "부하 첫 전압", `${formatNumber(1 + gamma)}·Vᵢ`];
    },
    plot: ({ z0, load }) => {
      const gamma = reflectionCoefficient(load, z0);
      return (x) => x < 0.28 ? 0.12 : x < 0.62 ? 0.5 : clamp(0.5 + gamma * 0.28, 0.05, 0.95);
    },
  },
  "crosstalk": {
    eyebrow: "COUPLING WINDOW",
    title: "결합과 에지 속도",
    intro: "상호 결합과 상승시간이 피해선의 주입 펄스를 어떻게 바꾸는지 봅니다.",
    params: [
      ["coupling", "결합률", 0.5, 15, 0.5, 4, "%"],
      ["rise", "공격선 상승시간", 0.2, 10, 0.1, 1, "ns"],
    ],
    read: ({ coupling, rise }) => ["피해 펄스 근사", `${formatNumber(coupling / rise, 2)} a.u.`, "우선 조치", coupling > 8 ? "간격·기준면 개선" : "평행 길이 확인"],
    plot: ({ coupling, rise }) => (x) => 0.5 + (coupling / 35) * Math.exp(-((x - 0.38) ** 2) / (0.002 + rise / 900)),
  },
  "pdn-target": {
    eyebrow: "TARGET IMPEDANCE",
    title: "허용 리플에서 PDN 목표 만들기",
    intro: "부하 전류 스텝과 허용 전압 변화가 전원망의 임피던스 상한을 정합니다.",
    params: [
      ["current", "전류 스텝", 0.1, 10, 0.1, 2, "A"],
      ["ripple", "허용 리플", 5, 150, 1, 50, "mV"],
    ],
    read: ({ current, ripple }) => ["목표 임피던스", `${formatNumber(ripple / current)} mΩ`, "1 V 기준 리플", `${formatNumber(ripple / 10)}%`],
    plot: ({ current, ripple }) => {
      const target = clamp(ripple / current / 100, 0.08, 0.85);
      return (x) => target + 0.08 * Math.sin(x * 18) + 0.16 * Math.exp(-((x - 0.65) ** 2) / 0.006);
    },
  },
  "capacitor-impedance": {
    eyebrow: "REAL CAPACITOR",
    title: "C·ESR·ESL 임피던스",
    intro: "용량과 연결 인덕턴스가 자기공진점과 고주파 임피던스를 바꿉니다.",
    params: [
      ["c", "커패시턴스", 10, 1000, 10, 100, "nF"],
      ["esl", "ESL", 0.2, 5, 0.1, 1, "nH"],
    ],
    read: ({ c, esl }) => {
      const f = 1 / (2 * Math.PI * Math.sqrt(c * 1e-9 * esl * 1e-9));
      const z = capacitorImpedance({ frequency: 100e6, capacitance: c * 1e-9, esr: 0.02, esl: esl * 1e-9 });
      return ["자기공진", `${formatNumber(f / 1e6)} MHz`, "100 MHz |Z|", `${formatNumber(z)} Ω`];
    },
    plot: ({ c, esl }) => {
      const center = clamp((Math.log10(c / esl) - 1) / 4, 0.18, 0.78);
      return (x) => clamp(0.15 + Math.abs(x - center) * 1.35, 0.08, 0.93);
    },
  },
  "common-mode": {
    eyebrow: "MODE CONVERSION",
    title: "작은 불균형, 큰 공통모드",
    intro: "두 선의 진폭 불균형이 차동 에너지 일부를 공통모드로 바꾸는 모습을 확인합니다.",
    params: [
      ["mismatch", "경로 불균형", 0, 20, 0.5, 3, "%"],
      ["differential", "차동 진폭", 0.2, 2, 0.1, 1, "V"],
    ],
    read: ({ mismatch, differential }) => ["공통모드 근사", `${formatNumber(differential * mismatch / 200 * 1000)} mV`, "대칭도", `${formatNumber(100 - mismatch)}%`],
    plot: ({ mismatch }) => (x) => 0.5 + (mismatch / 45) * Math.sin(x * Math.PI * 6),
  },
  "aliasing": {
    eyebrow: "SAMPLE FOLDING",
    title: "에일리어싱 관찰",
    intro: "입력과 샘플 주파수의 관계가 화면에 보이는 가짜 주파수를 만듭니다.",
    params: [
      ["input", "입력 주파수", 1, 200, 1, 70, "MHz"],
      ["sample", "샘플 주파수", 10, 250, 1, 100, "MS/s"],
    ],
    read: ({ input, sample }) => ["화면 alias", `${formatNumber(aliasFrequency(input, sample))} MHz`, "Nyquist", `${formatNumber(sample / 2)} MHz`],
    plot: ({ input, sample }) => {
      const alias = aliasFrequency(input, sample);
      return (x) => 0.5 + 0.4 * Math.sin(2 * Math.PI * clamp(alias / 8, 1, 12) * x);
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
    read: ({ evidence, variables }) => ["가설 분리도", `${formatNumber(evidence / variables, 1)}×`, "권장", variables > 1 ? "한 번에 한 변수" : "회귀 조건까지 기록"],
    plot: ({ evidence, variables }) => (x) => 0.82 - (evidence / 8) * x + (variables - 1) * 0.035 * Math.sin(x * 30),
  },
};

const chartAxes = Object.freeze({
  "db-scale": {
    x: { label: "정규화 진폭비 범위", unit: "0–1" },
    y: { label: "정규화 dB 응답", unit: "0–1" },
  },
  "rc-transient": {
    x: { label: "시간", unit: "0–5τ" },
    y: { label: "최종값 대비 전압", unit: "V/V∞" },
  },
  "rlc-response": {
    x: { label: "정규화 시간", unit: "0–1" },
    y: { label: "정규화 진폭", unit: "0–1" },
  },
  "harmonic-builder": {
    x: { label: "기본파 한 주기", unit: "cycle" },
    y: { label: "정규화 진폭", unit: "0–1" },
  },
  "probe-loading": {
    x: { label: "정규화 시간", unit: "0–1" },
    y: { label: "최종값 대비 전압", unit: "V/V∞" },
  },
  "reflection-line": {
    x: { label: "정규화 전파 시간", unit: "0–1" },
    y: { label: "입사파 대비 전압", unit: "V/Vᵢ" },
  },
  crosstalk: {
    x: { label: "정규화 시간", unit: "0–1" },
    y: { label: "정규화 피해선 응답", unit: "0–1" },
  },
  "pdn-target": {
    x: { label: "정규화 주파수", unit: "0–1" },
    y: { label: "정규화 임피던스", unit: "0–1" },
  },
  "capacitor-impedance": {
    x: { label: "로그 주파수 위치", unit: "0–1" },
    y: { label: "정규화 임피던스", unit: "0–1" },
  },
  "common-mode": {
    x: { label: "정규화 위상", unit: "0–1" },
    y: { label: "정규화 공통모드", unit: "0–1" },
  },
  aliasing: {
    x: { label: "정규화 관측 시간", unit: "0–1" },
    y: { label: "정규화 진폭", unit: "0–1" },
  },
  "debug-tree": {
    x: { label: "실험 진행", unit: "0–1" },
    y: { label: "정규화 불확실성", unit: "0–1" },
  },
});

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
  return Object.freeze({
    x: Object.freeze({ ...axes.x }),
    y: Object.freeze({ ...axes.y }),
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
  return `${config.title}. 파란 선은 현재 설정이고 주황 선은 처음의 기준 설정입니다. `
    + `가로축은 ${axes.x.label} (${axes.x.unit}), 세로축은 ${axes.y.label} (${axes.y.unit})입니다. `
    + `현재 설정: ${settings}. 현재: ${readoutText(config.read(values))} `
    + `기준: ${readoutText(config.read(reference))}`;
}

function chartSeries(config, values, reference) {
  return [
    { label: "현재 설정", sample: config.plot(values) },
    { label: "기준 설정", sample: config.plot(reference) },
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
      <figcaption>파란 선은 현재 조절값, 주황 선은 처음의 기준값입니다.</figcaption>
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
  const axes = normalizeAxes(chartAxes[id]);
  let cleanup = () => {};
  return {
    title: config.title,
    kind: "two-d",
    controls,
    axes,
    describe(values) {
      return describeConfiguredLab(config, values, axes);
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
