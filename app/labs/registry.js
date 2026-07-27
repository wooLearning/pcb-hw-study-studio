import { aliasFrequency, capacitorImpedance, dbFromRatio, rcStep, reflectionCoefficient } from "./math.js";
import { clamp, escapeHtml, formatNumber } from "../utils.js";
import { createFieldEnergyLab } from "./three-d/field-energy-lab.js";
import { createProbeLoopLab } from "./three-d/probe-loop-lab.js";
import { createReturnPathLab } from "./three-d/return-path-lab.js";
import { createViaTransitionLab } from "./three-d/via-transition-lab.js";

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

function canvasPlot(canvas, plotter) {
  const ratio = Math.max(1, globalThis.devicePixelRatio ?? 1);
  const width = canvas.clientWidth || 320;
  const height = canvas.clientHeight || 210;
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Lab canvas requires a 2D context");
  ctx.scale(ratio, ratio);
  ctx.clearRect(0, 0, width, height);
  ctx.strokeStyle = "rgba(29, 29, 31, .12)";
  ctx.lineWidth = 1;
  for (let i = 1; i < 8; i += 1) {
    ctx.beginPath(); ctx.moveTo((width / 8) * i, 0); ctx.lineTo((width / 8) * i, height); ctx.stroke();
  }
  for (let i = 1; i < 5; i += 1) {
    ctx.beginPath(); ctx.moveTo(0, (height / 5) * i); ctx.lineTo(width, (height / 5) * i); ctx.stroke();
  }
  ctx.strokeStyle = "#0071e3";
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  for (let px = 0; px <= width; px += 2) {
    const x = px / width;
    const y = clamp(plotter(x), 0.02, 0.98);
    const py = height - y * height;
    if (px === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.stroke();
}

function mountConfiguredLab(config, host, id) {
  const values = Object.fromEntries(config.params.map(([key, , , , , initial]) => [key, initial]));
  const controls = config.params.map(([key, label, min, max, step, initial, unit]) => `<label class="lab-control">
    <span>${escapeHtml(label)} <output data-output="${key}">${initial} ${escapeHtml(unit)}</output></span>
    <input type="range" name="${key}" min="${min}" max="${max}" step="${step}" value="${initial}">
  </label>`).join("");

  host.innerHTML = `<section class="active-lab" data-lab-id="${escapeHtml(id)}">
    <header><small>${escapeHtml(config.eyebrow)}</small><h2>${escapeHtml(config.title)}</h2><p>${escapeHtml(config.intro)}</p></header>
    <div class="scope-frame"><div class="scope-label"><span>CH1</span><i>RUN</i></div><canvas aria-label="${escapeHtml(config.title)} 그래프"></canvas></div>
    <div class="lab-readout" aria-live="polite"></div>
    <form class="lab-controls">${controls}</form>
    <p class="lab-note"><strong>관찰:</strong> 한 변수만 움직이고 예측과 결과가 어긋나는 지점을 기록하세요.</p>
  </section>`;

  const canvas = host.querySelector("canvas");
  const readout = host.querySelector(".lab-readout");
  let frameId = null;
  let active = true;
  const update = () => {
    const reading = config.read(values);
    readout.innerHTML = `<span><small>${escapeHtml(reading[0])}</small><strong>${escapeHtml(reading[1])}</strong></span><span><small>${escapeHtml(reading[2])}</small><strong>${escapeHtml(reading[3])}</strong></span>`;
    canvasPlot(canvas, config.plot(values));
  };
  const listeners = [...host.querySelectorAll("input")].map((input) => {
    const onInput = () => {
      values[input.name] = Number(input.value);
      const unit = config.params.find(([key]) => key === input.name)[6];
      host.querySelector(`[data-output="${input.name}"]`).textContent = `${input.value} ${unit}`;
      if (typeof globalThis.requestAnimationFrame !== "function") {
        update();
        return;
      }
      if (frameId !== null) return;
      frameId = globalThis.requestAnimationFrame(() => {
        frameId = null;
        if (active) update();
      });
    };
    input.addEventListener("input", onInput);
    return [input, onInput];
  });

  const cleanup = () => {
    if (!active) return;
    active = false;
    listeners.forEach(([input, listener]) => input.removeEventListener("input", listener));
    if (frameId !== null) {
      globalThis.cancelAnimationFrame?.(frameId);
      frameId = null;
    }
  };

  try {
    update();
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

  let cleanup = () => {};
  return {
    title: config.title,
    kind: "two-d",
    mount(container) {
      const previousCleanup = cleanup;
      cleanup = () => {};
      previousCleanup();
      try {
        const nextCleanup = mountConfiguredLab(config, container, id);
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
