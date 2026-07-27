import test from "node:test";
import assert from "node:assert/strict";
import { labIds, getLab } from "../app/labs/registry.js";
import * as inlineLabs from "../app/labs/inline.js";
import { createChartShell } from "../app/labs/two-d/chart-shell.js";
import { renderLesson } from "../app/render/lesson.js";

const { mountInlineLabs } = inlineLabs;

function makeInlineElement(id) {
  return {
    dataset: { inlineLab: id },
    innerHTML: "",
  };
}

function makeRoot(elements) {
  return {
    querySelectorAll(selector) {
      assert.equal(selector, "[data-inline-lab]");
      return elements;
    },
  };
}

function makeObserverHarness() {
  const state = {
    callback: null,
    options: null,
    observed: [],
    unobserved: [],
    disconnects: 0,
  };
  class Observer {
    constructor(callback, options) {
      state.callback = callback;
      state.options = options;
    }
    observe(element) {
      state.observed.push(element);
    }
    unobserve(element) {
      state.unobserved.push(element);
    }
    disconnect() {
      state.disconnects += 1;
    }
  }
  return { Observer, state };
}

function makeConfiguredHost({ context: contextOverride } = {}) {
  const listeners = new Map();
  const outputs = new Map();
  const readout = { innerHTML: "" };
  const description = { textContent: "" };
  const context = contextOverride === undefined ? {
    setTransform() {},
    setLineDash() {},
    scale() {},
    clearRect() {},
    fillRect() {},
    beginPath() {},
    moveTo() {},
    lineTo() {},
    rect() {},
    clip() {},
    arc() {},
    fill() {},
    save() {},
    restore() {},
    translate() {},
    rotate() {},
    fillText() {},
    stroke() {},
  } : contextOverride;
  const canvas = {
    clientWidth: 320,
    clientHeight: 210,
    getContext() { return context; },
  };
  const inputs = [
    { name: "ratio", value: "2" },
    { name: "stages", value: "2" },
  ].map((input) => ({
    ...input,
    attributes: new Map(),
    setAttribute(name, value) {
      this.attributes.set(name, String(value));
    },
    addEventListener(type, listener) {
      listeners.set(this, { type, listener });
    },
    removeEventListener(type, listener) {
      const registered = listeners.get(this);
      if (registered?.type === type && registered.listener === listener) listeners.delete(this);
    },
  }));
  const host = {
    innerHTML: "",
    querySelector(selector) {
      if (selector === "canvas") return canvas;
      if (selector === ".lab-readout") return readout;
      if (selector === ".lab-description") return description;
      const match = selector.match(/^\[data-output="(.+)"\]$/);
      if (match) {
        if (!outputs.has(match[1])) outputs.set(match[1], { textContent: "" });
        return outputs.get(match[1]);
      }
      return null;
    },
    querySelectorAll(selector) {
      return selector === "input" ? inputs : [];
    },
  };
  return { host, inputs, listeners, readout, description };
}

function makeChartHarness({ width = 400, height = 240, context = undefined } = {}) {
  const state = {
    fillRects: [],
    strokes: [],
    strokeRecords: [],
    texts: [],
    textRecords: [],
    transforms: [],
    arcs: [],
    observed: [],
    disconnects: 0,
    mediaAdds: 0,
    mediaRemoves: 0,
    frames: new Map(),
    cancelled: [],
    nextFrame: 1,
  };
  const drawingContext = context === undefined ? {
    _fillStyle: "",
    _strokeStyle: "",
    _lineDash: [],
    _path: [],
    set fillStyle(value) { this._fillStyle = value; },
    get fillStyle() { return this._fillStyle; },
    set strokeStyle(value) { this._strokeStyle = value; },
    get strokeStyle() { return this._strokeStyle; },
    set lineWidth(_value) {},
    set font(_value) {},
    set textAlign(_value) {},
    set textBaseline(_value) {},
    setLineDash(value) { this._lineDash = [...value]; },
    setTransform(...args) { state.transforms.push(args); },
    clearRect() {},
    fillRect(...args) { state.fillRects.push([this.fillStyle, ...args]); },
    beginPath() { this._path = []; },
    moveTo(...point) { this._path.push(["M", ...point]); },
    lineTo(...point) { this._path.push(["L", ...point]); },
    rect(...args) { this._path.push(["R", ...args]); },
    clip() {},
    arc(...args) {
      this._path.push(["A", ...args]);
      state.arcs.push(args);
    },
    fill() {},
    save() {},
    restore() {},
    translate() {},
    rotate() {},
    measureText(text) { return { width: String(text).length * 7 }; },
    stroke() {
      state.strokes.push(this.strokeStyle);
      state.strokeRecords.push({
        color: this.strokeStyle,
        dash: [...this._lineDash],
        path: this._path.map((item) => [...item]),
      });
    },
    fillText(text, ...position) {
      state.texts.push(String(text));
      state.textRecords.push({ text: String(text), position });
    },
  } : context;
  const canvas = {
    width: 0,
    height: 0,
    clientWidth: width,
    clientHeight: height,
    getContext(type) {
      assert.equal(type, "2d");
      return drawingContext;
    },
  };
  class ResizeObserver {
    constructor(callback) {
      this.callback = callback;
      state.resize = callback;
    }
    observe(target) {
      state.observed.push(target);
    }
    disconnect() {
      state.disconnects += 1;
    }
  }
  const media = {
    matches: false,
    addEventListener(type, listener) {
      assert.equal(type, "change");
      state.mediaAdds += 1;
      state.mediaListener = listener;
    },
    removeEventListener(type, listener) {
      assert.equal(type, "change");
      assert.equal(listener, state.mediaListener);
      state.mediaRemoves += 1;
    },
  };
  const environment = {
    devicePixelRatio: 2,
    ResizeObserver,
    matchMedia(query) {
      assert.equal(query, "(prefers-reduced-motion: reduce)");
      return media;
    },
    requestAnimationFrame(callback) {
      const id = state.nextFrame++;
      state.frames.set(id, callback);
      return id;
    },
    cancelAnimationFrame(id) {
      state.cancelled.push(id);
      state.frames.delete(id);
    },
  };
  return { canvas, context: drawingContext, environment, media, state };
}

test("every lab exposes an independent mount and dispose lifecycle", () => {
  for (const id of labIds) {
    const first = getLab(id);
    const second = getLab(id);
    assert.notEqual(first, second, `${id} independent instance`);
    assert.equal(first.kind, id.endsWith("-3d") ? "three-d" : "two-d", `${id} kind`);
    assert.equal(typeof first.mount, "function", `${id} mount`);
    assert.equal(typeof first.dispose, "function", `${id} dispose`);
    assert.ok(first.title.length > 0, `${id} title`);
  }
});

test("getLab returns null for an unknown id", () => {
  assert.equal(getLab("missing-lab"), null);
  assert.equal(getLab(), null);
});

test("2d labs expose normalized labelled controls and complete text descriptions", () => {
  for (const id of labIds.filter((item) => !item.endsWith("-3d"))) {
    const lab = getLab(id);
    assert.ok(Array.isArray(lab.controls), `${id} controls array`);
    const values = Object.fromEntries(lab.controls.map((control) => [control.id, control.value]));

    for (const axis of ["x", "y"]) {
      assert.ok(lab.axes?.[axis]?.label, `${id} ${axis}-axis label`);
      assert.equal(typeof lab.axes[axis].unit, "string", `${id} ${axis}-axis unit`);
      assert.ok(Array.isArray(lab.axes[axis].domain), `${id} ${axis}-axis domain`);
      assert.equal(lab.axes[axis].domain.length, 2, `${id} ${axis}-axis bounds`);
      assert.ok(["linear", "log"].includes(lab.axes[axis].scale), `${id} ${axis}-axis scale`);
      assert.ok(lab.axes[axis].ticks.values.length >= 2, `${id} ${axis}-axis ticks`);
      assert.equal(typeof lab.axes[axis].ticks.format, "function", `${id} ${axis}-axis formatter`);
      assert.doesNotMatch(lab.axes[axis].unit, /^0\s*[–-]\s*1$/, `${id} ${axis}-axis has a real unit`);
    }
    assert.ok(lab.controls.length > 0, `${id} controls`);
    assert.equal(
      new Set(lab.controls.map((control) => control.id)).size,
      lab.controls.length,
      `${id} unique control ids`,
    );
    for (const control of lab.controls) {
      assert.equal(typeof control.id, "string", `${id} control id`);
      assert.ok(control.id.length > 0, `${id} non-empty control id`);
      assert.ok(control.label.length > 0, `${id}.${control.id} label`);
      assert.equal(typeof control.unit, "string", `${id}.${control.id} unit`);
      assert.equal(typeof control.min, "number", `${id}.${control.id} min`);
      assert.equal(typeof control.max, "number", `${id}.${control.id} max`);
      assert.equal(typeof control.step, "number", `${id}.${control.id} step`);
      assert.equal(typeof control.value, "number", `${id}.${control.id} value`);
      assert.ok(control.min < control.max, `${id}.${control.id} ordered range`);
      assert.ok(control.value >= control.min && control.value <= control.max, `${id}.${control.id} initial value`);
    }

    assert.equal(typeof lab.describe, "function", `${id} describe`);
    const description = lab.describe(values);
    assert.equal(typeof description, "string", `${id} description type`);
    assert.ok(description.length > 20, `${id} useful text description`);
    assert.match(description, /\d/, `${id} includes a numeric result`);
    assert.ok(description.includes(lab.axes.x.label), `${id} describes the x-axis`);
    assert.ok(description.includes(lab.axes.y.label), `${id} describes the y-axis`);
    for (const control of lab.controls) {
      assert.ok(description.includes(control.label), `${id} describes ${control.label}`);
      assert.ok(description.includes(String(control.value)), `${id} includes ${control.id} value`);
      if (control.unit) assert.ok(description.includes(control.unit), `${id} includes ${control.id} unit`);
    }
  }
});

test("every 2d control changes its physical primary series over the declared domain", () => {
  const physicalX = (axis, position) => {
    const [minimum, maximum] = axis.domain;
    return axis.scale === "log"
      ? Math.exp(Math.log(minimum) + position * (Math.log(maximum) - Math.log(minimum)))
      : minimum + position * (maximum - minimum);
  };
  const positions = [0.13, 0.31, 0.57, 0.83];

  for (const id of labIds.filter((item) => !item.endsWith("-3d"))) {
    const lab = getLab(id);
    assert.equal(typeof lab.chart, "function", `${id} chart model`);
    const defaults = Object.fromEntries(lab.controls.map((control) => [control.id, control.value]));
    assert.equal(lab.chart(defaults).axes, lab.axes, `${id} shares one axes source`);

    for (const control of lab.controls) {
      const low = { ...defaults, [control.id]: control.min };
      const high = { ...defaults, [control.id]: control.max };
      const lowSeries = lab.chart(low).series.find(({ role }) => role === "primary");
      const highSeries = lab.chart(high).series.find(({ role }) => role === "primary");
      const differences = positions.map((position) => {
        const x = physicalX(lab.axes.x, position);
        return Math.abs(lowSeries.sample(x) - highSeries.sample(x));
      });
      assert.ok(
        differences.some((difference) => Number.isFinite(difference) && difference > 1e-9),
        `${id}.${control.id} changes plotted data`,
      );
    }
  }
});

test("2d model extrema remain finite and inside their declared physical y domains", () => {
  const valueAt = (axis, position) => {
    const [minimum, maximum] = axis.domain;
    return axis.scale === "log"
      ? Math.exp(Math.log(minimum) + position * (Math.log(maximum) - Math.log(minimum)))
      : minimum + position * (maximum - minimum);
  };

  for (const id of labIds.filter((item) => !item.endsWith("-3d"))) {
    const lab = getLab(id);
    let corners = [{}];
    for (const control of lab.controls) {
      corners = corners.flatMap((values) => [
        { ...values, [control.id]: control.min },
        { ...values, [control.id]: control.max },
      ]);
    }
    for (const values of corners) {
      const primary = lab.chart(values).series.find(({ role }) => role === "primary");
      for (let index = 0; index <= 200; index += 1) {
        const y = primary.sample(valueAt(lab.axes.x, index / 200));
        assert.ok(Number.isFinite(y), `${id} finite series sample`);
        assert.ok(
          y >= lab.axes.y.domain[0] - 1e-12 && y <= lab.axes.y.domain[1] + 1e-12,
          `${id} sample ${y} inside y domain`,
        );
      }
    }
  }
});

test("RC physical series preserves equal-time-constant invariance", () => {
  const lab = getLab("rc-transient");
  const first = lab.chart({ r: 10, c: 100 }).series.find(({ role }) => role === "primary");
  const second = lab.chart({ r: 20, c: 50 }).series.find(({ role }) => role === "primary");
  for (const timeMs of [0, 0.25, 1, 3, 5]) {
    assert.ok(Math.abs(first.sample(timeMs) - second.sample(timeMs)) < 1e-12);
  }
});

test("RLC natural response starts at the charged-capacitor voltage with zero initial slope", () => {
  const lab = getLab("rlc-response");
  const response = lab.chart({ l: 10, c: 25, r: 5 }).series.find(({ role }) => role === "primary");
  const deltaNs = 1e-5;
  assert.equal(response.sample(0), 1);
  assert.ok(Math.abs((response.sample(deltaNs) - response.sample(0)) / deltaNs) < 1e-3);
});

test("RLC readout names f0 and distinguishes under, critical, and overdamped behavior", () => {
  const lab = getLab("rlc-response");
  const under = lab.describe({ l: 10, c: 25, r: 0.5 });
  const criticalResistance = 2 * Math.sqrt((25e-9) / (100e-12));
  const critical = lab.describe({ l: 25, c: 100, r: criticalResistance });
  const over = lab.describe({ l: 1, c: 200, r: 50 });

  assert.match(under, /고유 주파수 f₀/);
  assert.match(under, /부족감쇠.*링잉 가능/);
  assert.match(critical, /임계감쇠.*비진동 경계/);
  assert.match(over, /과감쇠.*링잉 없음/);
  assert.doesNotMatch(over.split("기준:")[0], /공진 주파수|링잉 가능/);
});

test("alias chart produces exact DC, Nyquist, and folded physical frequencies", () => {
  const lab = getLab("aliasing");
  const primary = (values) => lab.chart(values).series.find(({ role }) => role === "primary");

  const dc = primary({ input: 100, sample: 100 });
  for (const timeUs of [0, 0.013, 0.071, 0.2]) {
    assert.equal(dc.sample(timeUs), 0);
  }

  const nyquist = primary({ input: 50, sample: 100 });
  assert.ok(Math.abs(nyquist.sample(0.005) - 1) < 1e-12);
  assert.match(lab.describe({ input: 50, sample: 100 }), /50 MHz/);

  const folded = primary({ input: 70, sample: 100 });
  assert.ok(Math.abs(folded.sample(1 / 120) - 1) < 1e-12);
  assert.match(lab.describe({ input: 70, sample: 100 }), /30 MHz/);
});

test("chart shell draws a DPR-aware white plot with axes, ticks, legend, and both series colors", () => {
  const { canvas, environment, state } = makeChartHarness();
  const shell = createChartShell({
    canvas,
    environment,
    axes: {
      x: {
        label: "정규화 시간",
        unit: "τ",
        domain: [0, 1],
        scale: "linear",
        ticks: { values: [0, 0.5, 1], format: String },
      },
      y: {
        label: "전압",
        unit: "V",
        domain: [0, 1],
        scale: "linear",
        ticks: { values: [0, 0.5, 1], format: String },
      },
    },
    series: [
      { label: "현재 설정", role: "primary", sample: (x) => x },
      { label: "기준 설정", role: "comparison", sample: (x) => 1 - x },
    ],
  });

  assert.equal(canvas.width, 800);
  assert.equal(canvas.height, 480);
  assert.ok(state.fillRects.some(([color]) => color === "#ffffff"));
  assert.ok(state.strokes.includes("#0071e3"), "Apple blue primary series");
  assert.ok(state.strokes.includes("#b76e00"), "amber comparison series");
  assert.ok(state.strokes.includes("#d8dde6"), "neutral gray grid");
  assert.ok(state.texts.includes("정규화 시간 (τ)"));
  assert.ok(state.texts.includes("전압 (V)"));
  assert.ok(state.texts.includes("현재 설정"));
  assert.ok(state.texts.includes("기준 설정"));
  assert.ok(state.texts.includes("0"));
  assert.ok(state.texts.includes("0.5"));
  assert.ok(state.texts.includes("1"));
  assert.deepEqual(state.observed, [canvas]);
  assert.equal(state.mediaAdds, 1);

  shell.dispose();
  assert.equal(state.disconnects, 1);
  assert.equal(state.mediaRemoves, 1);
});

test("chart shell maps physical linear and logarithmic domains and formats their real ticks", () => {
  const { canvas, environment, state } = makeChartHarness();
  const sampledX = [];
  const shell = createChartShell({
    canvas,
    environment,
    axes: {
      x: {
        label: "주파수",
        unit: "kHz",
        domain: [1, 1000],
        scale: "log",
        ticks: { values: [1, 10, 100, 1000], format: (value) => `${value}` },
      },
      y: {
        label: "이득",
        unit: "dB",
        domain: [-10, 30],
        scale: "linear",
        ticks: { values: [-10, 0, 10, 20, 30], format: (value) => `${value}` },
      },
    },
    series: [{
      label: "현재 설정",
      role: "primary",
      sample: (x) => {
        sampledX.push(x);
        return 20;
      },
    }],
  });

  assert.equal(sampledX[0], 1);
  assert.ok(Math.abs(sampledX.at(-2) - 1000) < 1e-9);
  assert.ok(sampledX.slice(0, -1).some((value) => Math.abs(value - 10) < 0.2), "log sampling crosses a decade");
  assert.ok(state.texts.includes("주파수 (kHz)"));
  assert.ok(state.texts.includes("이득 (dB)"));
  for (const tick of ["-10", "10", "100", "1000", "30"]) {
    assert.ok(state.texts.includes(tick), `physical tick ${tick}`);
  }

  const primary = state.strokeRecords.find((record) => record.color === "#0071e3" && record.path.length > 100);
  const firstPoint = primary.path.find(([command]) => command === "M");
  const lastPoint = primary.path.findLast(([command]) => command === "L");
  assert.ok(Math.abs(firstPoint[1] - 56) < 1e-9, "domain minimum maps to plot left");
  assert.ok(Math.abs(lastPoint[1] - 382) < 1e-9, "domain maximum maps to plot right");
  assert.ok(Math.abs(firstPoint[2] - 84) < 1e-9, "20 dB maps within the physical -10…30 dB domain");

  shell.dispose();
});

test("RLC adaptive sampling preserves the fastest allowed waveform in actual drawn points", () => {
  const lab = getLab("rlc-response");
  const values = { l: 1, c: 1, r: 0.5 };
  const chart = lab.chart(values);
  const primaryModel = chart.series.find(({ role }) => role === "primary");
  const inductance = values.l * 1e-9;
  const capacitance = values.c * 1e-12;
  const alpha = values.r / (2 * inductance);
  const omega0 = 1 / Math.sqrt(inductance * capacitance);
  const dampedHz = Math.sqrt(omega0 ** 2 - alpha ** 2) / (2 * Math.PI);
  const cycles = dampedHz * 20e-9;

  assert.ok(primaryModel.sampling, "RLC primary exposes adaptive sampling metadata");
  assert.ok(primaryModel.sampling.minSegments >= Math.ceil(cycles * 16));
  assert.ok(primaryModel.sampling.minSegments >= Math.ceil(cycles * 24));
  assert.equal(primaryModel.sampling.maxSegments, 4096);

  const first = makeChartHarness({ width: 320, height: 240 });
  const firstShell = createChartShell({
    canvas: first.canvas,
    environment: first.environment,
    ...chart,
  });
  const primaryStroke = first.state.strokeRecords.find(
    (record) => record.color === "#0071e3" && record.path.length > 100,
  );
  const points = primaryStroke.path
    .filter(([command]) => command === "M" || command === "L")
    .map(([, x, y]) => ({ x, y }));
  const segmentCount = points.length - 1;
  assert.ok(segmentCount >= Math.ceil(cycles * 24), "at least 24 segments per damped cycle");
  assert.ok(segmentCount <= 4096, "sampling stays inside the performance cap");

  const modelYFromPixel = (pixelY) => {
    const normalized = 1 - (pixelY - 46) / 152;
    return -1 + normalized * 2;
  };
  let cursor = 0;
  let maximumError = 0;
  for (let index = 0; index <= 800; index += 1) {
    const timeNs = (20 * index) / 800;
    const pixelX = 56 + (246 * timeNs) / 20;
    while (cursor + 1 < points.length - 1 && points[cursor + 1].x < pixelX) cursor += 1;
    const left = points[cursor];
    const right = points[cursor + 1];
    const ratio = (pixelX - left.x) / (right.x - left.x);
    const drawnY = modelYFromPixel(left.y + ratio * (right.y - left.y));
    maximumError = Math.max(maximumError, Math.abs(drawnY - primaryModel.sample(timeNs)));
  }
  assert.ok(maximumError < 0.03, `polyline/model error ${maximumError}`);

  const second = makeChartHarness({ width: 320, height: 240 });
  const secondShell = createChartShell({
    canvas: second.canvas,
    environment: second.environment,
    ...lab.chart(values),
  });
  const secondPrimary = second.state.strokeRecords.find(
    (record) => record.color === "#0071e3" && record.path.length > 100,
  );
  assert.deepEqual(secondPrimary.path, primaryStroke.path, "drawn waveform is deterministic");

  firstShell.dispose();
  secondShell.dispose();
});

test("chart shell validates adaptive sampling metadata and enforces its safe cap", () => {
  const { canvas, environment, state } = makeChartHarness();
  assert.throws(
    () => createChartShell({
      canvas,
      environment,
      axes: {
        x: {
          label: "시간",
          unit: "ns",
          domain: [0, 1],
          scale: "linear",
          ticks: { values: [0, 1], format: String },
        },
        y: {
          label: "전압",
          unit: "V",
          domain: [0, 1],
          scale: "linear",
          ticks: { values: [0, 1], format: String },
        },
      },
      series: [{
        label: "현재",
        role: "primary",
        sample: (x) => x,
        sampling: { segmentsPerPixel: 1, minSegments: 64, maxSegments: 100000 },
      }],
    }),
    { name: "RangeError", message: "Chart sampling maxSegments must be between 32 and 8192" },
  );
  assert.equal(state.mediaAdds, 0);
});

test("chart shell accepts omitted sampling defaults but rejects non-plain sampling metadata", () => {
  const axes = {
    x: {
      label: "시간",
      unit: "ns",
      domain: [0, 1],
      scale: "linear",
      ticks: { values: [0, 1], format: String },
    },
    y: {
      label: "전압",
      unit: "V",
      domain: [0, 1],
      scale: "linear",
      ticks: { values: [0, 1], format: String },
    },
  };
  const defaults = makeChartHarness();
  const shell = createChartShell({
    canvas: defaults.canvas,
    environment: defaults.environment,
    axes,
    series: [{ label: "현재", role: "primary", sample: (x) => x }],
  });
  shell.dispose();

  for (const invalid of [null, [], 1, "sampling", () => {}]) {
    const harness = makeChartHarness();
    assert.throws(
      () => createChartShell({
        canvas: harness.canvas,
        environment: harness.environment,
        axes,
        series: [{
          label: "현재",
          role: "primary",
          sample: (x) => x,
          sampling: invalid,
        }],
      }),
      { name: "TypeError", message: "Chart sampling must be a plain object" },
    );
    assert.equal(harness.state.mediaAdds, 0);
  }
});

test("narrow logarithmic axes decimate labels without losing aligned endpoint grid lines", () => {
  const axes = {
    x: {
      label: "주파수",
      unit: "MHz",
      domain: [0.001, 1000],
      scale: "log",
      ticks: {
        values: [0.001, 0.01, 0.1, 1, 10, 100, 1000],
        format: String,
      },
    },
    y: {
      label: "임피던스",
      unit: "Ω",
      domain: [0.01, 100],
      scale: "log",
      ticks: { values: [0.01, 1, 100], format: String },
    },
  };
  const series = [{
    label: "현재",
    role: "primary",
    sample: () => 1,
    sampling: { segmentsPerPixel: 1, minSegments: 64, maxSegments: 4096 },
  }];
  const narrow = makeChartHarness({ width: 320, height: 240 });
  const narrowShell = createChartShell({
    canvas: narrow.canvas,
    environment: narrow.environment,
    axes,
    series,
  });
  const narrowLabels = narrow.state.textRecords.filter(({ position }) => position[1] === 205);
  assert.equal(narrowLabels[0].text, "0.001");
  assert.equal(narrowLabels.at(-1).text, "1000");
  assert.ok(narrowLabels.length < axes.x.ticks.values.length);
  for (let index = 1; index < narrowLabels.length; index += 1) {
    const previous = narrowLabels[index - 1];
    const current = narrowLabels[index];
    const previousRight = previous.position[0] + previous.text.length * 3.5;
    const currentLeft = current.position[0] - current.text.length * 3.5;
    assert.ok(currentLeft - previousRight >= 10, "narrow labels do not overlap");
  }
  const verticalGridX = narrow.state.strokeRecords
    .filter(({ color, path }) => (
      color === "#d8dde6"
      && path.length === 2
      && path[0][2] === 46
      && path[1][2] === 198
    ))
    .map(({ path }) => path[0][1]);
  assert.deepEqual(verticalGridX, narrowLabels.map(({ position }) => position[0]));

  const wide = makeChartHarness({ width: 800, height: 240 });
  const wideShell = createChartShell({
    canvas: wide.canvas,
    environment: wide.environment,
    axes,
    series,
  });
  const wideLabels = wide.state.textRecords.filter(({ position }) => position[1] === 205);
  assert.deepEqual(wideLabels.map(({ text }) => text), axes.x.ticks.values.map(String));

  narrowShell.dispose();
  wideShell.dispose();
});

test("chart shell rejects invalid log domains before acquiring lifecycle resources", () => {
  const { canvas, environment, state } = makeChartHarness();
  assert.throws(
    () => createChartShell({
      canvas,
      environment,
      axes: {
        x: {
          label: "주파수",
          unit: "Hz",
          domain: [0, 1000],
          scale: "log",
          ticks: { values: [1, 10, 100, 1000], format: String },
        },
        y: {
          label: "임피던스",
          unit: "Ω",
          domain: [0.01, 100],
          scale: "log",
          ticks: { values: [0.01, 1, 100], format: String },
        },
      },
      series: [{ label: "현재", role: "primary", sample: () => 1 }],
    }),
    { name: "RangeError", message: "Log axis domain must be positive" },
  );
  assert.equal(state.mediaAdds, 0);
  assert.deepEqual(state.observed, []);
});

test("comparison is dashed underneath a solid marked primary in plot and legend", () => {
  const { canvas, environment, state } = makeChartHarness();
  const axes = {
    x: {
      label: "시간",
      unit: "ns",
      domain: [0, 10],
      scale: "linear",
      ticks: { values: [0, 5, 10], format: String },
    },
    y: {
      label: "전압",
      unit: "V",
      domain: [0, 1],
      scale: "linear",
      ticks: { values: [0, 0.5, 1], format: String },
    },
  };
  const shell = createChartShell({
    canvas,
    environment,
    axes,
    series: [
      { label: "현재 설정", role: "primary", sample: () => 0.5 },
      { label: "기준 설정", role: "comparison", sample: () => 0.5 },
    ],
  });

  const dataStrokes = state.strokeRecords.filter((record) => record.path.length > 100);
  assert.deepEqual(dataStrokes.map(({ color }) => color), ["#b76e00", "#0071e3"]);
  assert.ok(dataStrokes[0].dash.length > 0, "comparison curve is dashed");
  assert.deepEqual(dataStrokes[1].dash, [], "primary curve is solid");
  assert.ok(state.arcs.length >= 1, "primary curve has a non-color marker");

  const legendStrokes = state.strokeRecords.filter(
    (record) => record.path.some(([command, , y]) => command === "M" && y === 19),
  );
  assert.deepEqual(legendStrokes.map(({ color }) => color), ["#b76e00", "#0071e3"]);
  assert.ok(legendStrokes[0].dash.length > 0, "comparison legend is dashed");
  assert.deepEqual(legendStrokes[1].dash, [], "primary legend is solid");

  shell.dispose();
});

test("chart shell coalesces resize work, honors reduced motion, and isolates instance cleanup", () => {
  const first = makeChartHarness();
  const second = makeChartHarness({ width: 300, height: 180 });
  const config = {
    axes: {
      x: {
        label: "시간",
        unit: "s",
        domain: [0, 1],
        scale: "linear",
        ticks: { values: [0, 0.5, 1], format: String },
      },
      y: {
        label: "전압",
        unit: "V",
        domain: [0, 1],
        scale: "linear",
        ticks: { values: [0, 0.5, 1], format: String },
      },
    },
    series: [{ label: "현재 설정", role: "primary", sample: (x) => x }],
  };
  const firstShell = createChartShell({ canvas: first.canvas, environment: first.environment, ...config });
  const secondShell = createChartShell({ canvas: second.canvas, environment: second.environment, ...config });

  first.canvas.clientWidth = 500;
  first.canvas.clientHeight = 260;
  first.state.resize();
  firstShell.update({ series: [{ label: "현재 설정", role: "primary", sample: (x) => x ** 2 }] });
  assert.equal(first.state.frames.size, 1, "resize and update share one animation frame");
  assert.equal(second.state.frames.size, 0, "second instance is independent");

  first.state.mediaListener({ matches: true });
  assert.deepEqual(first.state.cancelled, [1]);
  assert.equal(first.state.frames.size, 0);
  assert.equal(first.canvas.width, 1000);
  assert.equal(first.canvas.height, 520);

  first.state.resize();
  assert.equal(first.state.frames.size, 0, "reduced motion redraws without queued animation");
  firstShell.dispose();
  first.state.resize();
  assert.equal(first.state.frames.size, 0, "disposed observer callback cannot queue work");
  assert.equal(first.state.disconnects, 1);
  assert.equal(second.state.disconnects, 0);

  secondShell.dispose();
  assert.equal(second.state.disconnects, 1);
});

test("chart shell initialization transaction releases every acquired resource on failure", async (t) => {
  const axes = {
    x: {
      label: "시간",
      unit: "ns",
      domain: [0, 10],
      scale: "linear",
      ticks: { values: [0, 5, 10], format: String },
    },
    y: {
      label: "전압",
      unit: "V",
      domain: [0, 1],
      scale: "linear",
      ticks: { values: [0, 0.5, 1], format: String },
    },
  };

  for (const stage of ["media-add", "resize-constructor", "resize-observe", "render"]) {
    await t.test(stage, () => {
      const harness = makeChartHarness();
      if (stage === "media-add") {
        harness.media.addEventListener = (_type, listener) => {
          harness.state.mediaAdds += 1;
          harness.state.mediaListener = listener;
          throw new Error(stage);
        };
      } else if (stage === "resize-constructor") {
        harness.environment.ResizeObserver = class {
          constructor() {
            throw new Error(stage);
          }
        };
      } else if (stage === "resize-observe") {
        harness.environment.ResizeObserver = class {
          observe() {
            throw new Error(stage);
          }
          disconnect() {
            harness.state.disconnects += 1;
          }
        };
      } else {
        harness.context.fillRect = () => {
          throw new Error(stage);
        };
      }

      assert.throws(
        () => createChartShell({
          canvas: harness.canvas,
          environment: harness.environment,
          axes,
          series: [{ label: "현재", role: "primary", sample: (x) => x / 10 }],
        }),
        { message: stage },
      );
      assert.equal(harness.state.mediaAdds, 1);
      assert.equal(harness.state.mediaRemoves, 1, `${stage} media listener rollback`);
      assert.equal(harness.state.frames.size, 0, `${stage} RAF rollback`);
      if (!["media-add", "resize-constructor"].includes(stage)) {
        assert.equal(harness.state.disconnects, 1, `${stage} observer rollback`);
      }
    });
  }
});

test("configured chart controls use unique connected ids, live numeric output, and a canvas-independent description", () => {
  const first = makeConfiguredHost();
  const second = makeConfiguredHost();
  const firstLab = getLab("db-scale");
  const secondLab = getLab("db-scale");

  firstLab.mount(first.host);
  secondLab.mount(second.host);

  const firstControlId = first.host.innerHTML.match(/<input[^>]+id="([^"]+)"[^>]+name="ratio"/)?.[1];
  const secondControlId = second.host.innerHTML.match(/<input[^>]+id="([^"]+)"[^>]+name="ratio"/)?.[1];
  assert.ok(firstControlId);
  assert.ok(secondControlId);
  assert.notEqual(firstControlId, secondControlId);
  assert.match(first.host.innerHTML, new RegExp(`<label[^>]+for="${firstControlId}"`));
  assert.match(first.host.innerHTML, new RegExp(`<output[^>]+for="${firstControlId}"`));
  assert.match(first.host.innerHTML, /<canvas[^>]+role="img"[^>]+aria-describedby=/);
  assert.doesNotMatch(first.host.innerHTML, /CH1|RUN|scope-label/);
  assert.equal((first.host.innerHTML.match(/aria-live="polite"/g) ?? []).length, 1);

  assert.match(first.description.textContent, /파란 선/);
  assert.match(first.description.textContent, /주황 선/);
  assert.match(first.description.textContent, /실선.*점/);
  assert.match(first.description.textContent, /점선/);
  assert.match(first.description.textContent, /12\.04 dB/);
  assert.equal(first.inputs[0].attributes.get("aria-valuetext"), "2 ×");
  first.inputs[0].value = "3";
  first.listeners.get(first.inputs[0]).listener();
  assert.equal(first.inputs[0].attributes.get("aria-valuetext"), "3 ×");

  firstLab.dispose();
  secondLab.dispose();
});

test("configured lab cleanup removes listeners, cancels RAF, and is idempotent", () => {
  const originalRequest = globalThis.requestAnimationFrame;
  const originalCancel = globalThis.cancelAnimationFrame;
  const frames = [];
  const cancelled = [];
  globalThis.requestAnimationFrame = (callback) => {
    frames.push(callback);
    return frames.length;
  };
  globalThis.cancelAnimationFrame = (id) => cancelled.push(id);
  try {
    const { host, inputs, listeners } = makeConfiguredHost();
    const lab = getLab("db-scale");

    lab.dispose();
    const cleanup = lab.mount(host);
    assert.equal(typeof cleanup, "function");
    assert.equal(listeners.size, 2);

    listeners.get(inputs[0]).listener();
    assert.equal(frames.length, 1);
    lab.dispose();
    lab.dispose();
    cleanup();

    assert.equal(listeners.size, 0);
    assert.deepEqual(cancelled, [1]);
  } finally {
    globalThis.requestAnimationFrame = originalRequest;
    globalThis.cancelAnimationFrame = originalCancel;
  }
});

test("configured lab rolls back listeners and pending RAF when initialization fails", () => {
  const originalRequest = globalThis.requestAnimationFrame;
  const originalCancel = globalThis.cancelAnimationFrame;
  const frames = [];
  const cancelled = [];
  globalThis.requestAnimationFrame = (callback) => {
    frames.push(callback);
    return frames.length;
  };
  globalThis.cancelAnimationFrame = (id) => cancelled.push(id);
  try {
    const first = makeConfiguredHost();
    const failing = makeConfiguredHost({ context: null });
    const recovered = makeConfiguredHost();
    const lab = getLab("db-scale");

    lab.mount(first.host);
    first.listeners.get(first.inputs[0]).listener();
    assert.throws(
      () => lab.mount(failing.host),
      { message: "Chart canvas requires a 2D context" },
    );

    assert.equal(first.listeners.size, 0);
    assert.equal(failing.listeners.size, 0);
    assert.deepEqual(cancelled, [1]);
    assert.doesNotThrow(() => lab.dispose());

    lab.mount(recovered.host);
    assert.equal(recovered.listeners.size, 2);
    lab.dispose();
    assert.equal(recovered.listeners.size, 0);
  } finally {
    globalThis.requestAnimationFrame = originalRequest;
    globalThis.cancelAnimationFrame = originalCancel;
  }
});

test("simultaneous configured lab instances keep controls and disposal independent", () => {
  const originalRequest = globalThis.requestAnimationFrame;
  const originalCancel = globalThis.cancelAnimationFrame;
  const frames = [];
  globalThis.requestAnimationFrame = (callback) => {
    frames.push(callback);
    return frames.length;
  };
  globalThis.cancelAnimationFrame = () => {};
  try {
    const first = makeConfiguredHost();
    const second = makeConfiguredHost();
    const firstLab = getLab("db-scale");
    const secondLab = getLab("db-scale");
    firstLab.mount(first.host);
    secondLab.mount(second.host);
    const secondInitial = second.readout.innerHTML;

    first.inputs[0].value = "3";
    first.listeners.get(first.inputs[0]).listener();
    frames.shift()();
    assert.match(first.readout.innerHTML, />9×</);
    assert.equal(second.readout.innerHTML, secondInitial);

    firstLab.dispose();
    assert.equal(first.listeners.size, 0);
    assert.equal(second.listeners.size, 2);
    second.inputs[0].value = "4";
    second.listeners.get(second.inputs[0]).listener();
    frames.shift()();
    assert.match(second.readout.innerHTML, />16×</);

    secondLab.dispose();
    assert.equal(second.listeners.size, 0);
  } finally {
    globalThis.requestAnimationFrame = originalRequest;
    globalThis.cancelAnimationFrame = originalCancel;
  }
});

test("inline labs mount lazily exactly once and unobserve after intersection", () => {
  const first = makeInlineElement("db-scale");
  const second = makeInlineElement("rc-transient");
  const root = makeRoot([first, second]);
  const { Observer, state } = makeObserverHarness();
  const mounts = [];
  const disposals = [];
  const cleanup = mountInlineLabs(root, {
    IntersectionObserver: Observer,
    getLab(id) {
      return {
        title: id,
        kind: "two-d",
        mount(element) { mounts.push([id, element]); },
        dispose() { disposals.push(id); },
      };
    },
  });

  assert.equal(state.options.rootMargin, "400px 0px");
  assert.deepEqual(state.observed, [first, second]);
  state.callback([{ target: first, isIntersecting: false }, { target: second, isIntersecting: true }]);
  state.callback([{ target: second, isIntersecting: true }]);

  assert.deepEqual(mounts, [["rc-transient", second]]);
  assert.deepEqual(state.unobserved, [second]);

  cleanup();
  cleanup();
  assert.deepEqual(disposals, ["rc-transient"]);
  assert.equal(state.disconnects, 1);
});

test("a throwing lookup is isolated so sibling observer entries still mount", () => {
  const failed = makeInlineElement("throws");
  const sibling = makeInlineElement("db-scale");
  const { Observer, state } = makeObserverHarness();
  const mounts = [];
  const cleanup = mountInlineLabs(makeRoot([failed, sibling]), {
    IntersectionObserver: Observer,
    getLab(id) {
      if (id === "throws") throw new Error("lookup failed");
      return {
        title: id,
        kind: "two-d",
        mount() { mounts.push(id); },
        dispose() {},
      };
    },
  });

  assert.doesNotThrow(() => state.callback([
    { target: failed, isIntersecting: true },
    { target: sibling, isIntersecting: true },
  ]));
  assert.match(failed.innerHTML, /role="status"/);
  assert.deepEqual(mounts, ["db-scale"]);
  assert.deepEqual(state.unobserved, [failed, sibling]);

  cleanup();
  cleanup();
  state.callback([{ target: sibling, isIntersecting: true }]);
  assert.deepEqual(mounts, ["db-scale"]);
});

test("a throwing mount disposes its partial lab and does not abort observer siblings", () => {
  const failed = makeInlineElement("broken");
  const sibling = makeInlineElement("db-scale");
  const { Observer, state } = makeObserverHarness();
  const mounts = [];
  const disposals = [];
  const cleanup = mountInlineLabs(makeRoot([failed, sibling]), {
    IntersectionObserver: Observer,
    getLab(id) {
      return {
        title: id,
        kind: "two-d",
        mount() {
          if (id === "broken") throw new Error("mount failed");
          mounts.push(id);
        },
        dispose() { disposals.push(id); },
      };
    },
  });

  assert.doesNotThrow(() => state.callback([
    { target: failed, isIntersecting: true },
    { target: sibling, isIntersecting: true },
  ]));
  assert.match(failed.innerHTML, /class="lab-error"/);
  assert.deepEqual(mounts, ["db-scale"]);
  assert.deepEqual(disposals, ["broken"]);
  assert.deepEqual(state.unobserved, [failed, sibling]);

  cleanup();
  cleanup();
  assert.deepEqual(disposals, ["broken", "db-scale"]);
});

test("unknown and missing lab ids render an accessible error and cannot mount after cleanup", () => {
  const unknown = makeInlineElement("not-registered");
  const missing = makeInlineElement("");
  const pending = makeInlineElement("db-scale");
  const root = makeRoot([unknown, missing, pending]);
  const { Observer, state } = makeObserverHarness();
  const mounts = [];
  const cleanup = mountInlineLabs(root, {
    IntersectionObserver: Observer,
    getLab(id) {
      if (id !== "db-scale") return null;
      return {
        title: id,
        kind: "two-d",
        mount() { mounts.push(id); },
        dispose() {},
      };
    },
  });

  state.callback([
    { target: unknown, isIntersecting: true },
    { target: missing, isIntersecting: true },
  ]);
  assert.match(unknown.innerHTML, /class="lab-error"/);
  assert.match(unknown.innerHTML, /role="status"/);
  assert.match(missing.innerHTML, /불러올 수 없습니다/);

  cleanup();
  state.callback([{ target: pending, isIntersecting: true }]);
  assert.deepEqual(mounts, []);
  assert.equal(state.disconnects, 1);
});

test("inline labs mount immediately when IntersectionObserver is unavailable", () => {
  const element = makeInlineElement("db-scale");
  let mounts = 0;
  let disposals = 0;
  const cleanup = mountInlineLabs(makeRoot([element]), {
    IntersectionObserver: undefined,
    getLab() {
      return {
        title: "dB",
        kind: "two-d",
        mount() { mounts += 1; },
        dispose() { disposals += 1; },
      };
    },
  });

  assert.equal(mounts, 1);
  cleanup();
  assert.equal(disposals, 1);
});

test("immediate mounting isolates a failed target and continues with its sibling", () => {
  const failed = makeInlineElement("broken");
  const sibling = makeInlineElement("db-scale");
  const mounts = [];
  const disposals = [];
  const cleanup = mountInlineLabs(makeRoot([failed, sibling]), {
    IntersectionObserver: undefined,
    getLab(id) {
      return {
        title: id,
        kind: "two-d",
        mount() {
          if (id === "broken") throw new Error("mount failed");
          mounts.push(id);
        },
        dispose() { disposals.push(id); },
      };
    },
  });

  assert.match(failed.innerHTML, /role="status"/);
  assert.deepEqual(mounts, ["db-scale"]);
  assert.deepEqual(disposals, ["broken"]);
  cleanup();
  assert.deepEqual(disposals, ["broken", "db-scale"]);
});

test("legacy lesson lab renders inline and is omitted when the same structured lab exists", () => {
  const context = {
    part: { number: 1, title: "기초" },
    previous: null,
    next: null,
    completed: false,
  };
  const legacy = {
    id: "legacy",
    title: "레거시",
    summary: "요약",
    lab: "db-scale",
    blocks: [{ type: "question", title: "질문", body: "본문" }],
  };
  const inline = {
    ...legacy,
    blocks: [{
      type: "question",
      title: "질문",
      body: "본문",
      segments: [{ kind: "lab", id: "db-scale", title: "구조화 Lab" }],
    }],
  };

  const legacyHtml = renderLesson(legacy, context);
  const inlineHtml = renderLesson(inline, context);
  assert.match(legacyHtml, /class="inline-lab" data-inline-lab="db-scale"/);
  assert.doesNotMatch(legacyHtml, /data-lab=/);
  assert.equal((inlineHtml.match(/data-inline-lab="db-scale"/g) ?? []).length, 1);
});

test("route lab lifecycle cleans before mounting and recovers from cleanup errors", () => {
  assert.equal(typeof inlineLabs.createInlineLabRouteLifecycle, "function");
  const events = [];
  const lifecycle = inlineLabs.createInlineLabRouteLifecycle((root) => {
    events.push(`mount:${root}`);
    return () => {
      events.push(`cleanup:${root}`);
      if (root === "first") throw new Error("cleanup failed");
    };
  });

  lifecycle.mount("first");
  lifecycle.mount("second");
  lifecycle.mount("third");
  lifecycle.clear();
  lifecycle.clear();

  assert.deepEqual(events, [
    "mount:first",
    "cleanup:first",
    "mount:second",
    "cleanup:second",
    "mount:third",
    "cleanup:third",
  ]);
});
