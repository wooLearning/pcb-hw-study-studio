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
    scale() {},
    clearRect() {},
    fillRect() {},
    beginPath() {},
    moveTo() {},
    lineTo() {},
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
    texts: [],
    transforms: [],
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
    set fillStyle(value) { this._fillStyle = value; },
    get fillStyle() { return this._fillStyle; },
    set strokeStyle(value) { this._strokeStyle = value; },
    get strokeStyle() { return this._strokeStyle; },
    set lineWidth(_value) {},
    set font(_value) {},
    set textAlign(_value) {},
    set textBaseline(_value) {},
    setTransform(...args) { state.transforms.push(args); },
    clearRect() {},
    fillRect(...args) { state.fillRects.push([this.fillStyle, ...args]); },
    beginPath() {},
    moveTo() {},
    lineTo() {},
    arc() {},
    fill() {},
    save() {},
    restore() {},
    translate() {},
    rotate() {},
    stroke() { state.strokes.push(this.strokeStyle); },
    fillText(text) { state.texts.push(String(text)); },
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

test("chart shell draws a DPR-aware white plot with axes, ticks, legend, and both series colors", () => {
  const { canvas, environment, state } = makeChartHarness();
  const shell = createChartShell({
    canvas,
    environment,
    axes: {
      x: { label: "정규화 시간", unit: "τ" },
      y: { label: "전압", unit: "V" },
    },
    series: [
      { label: "현재 설정", sample: (x) => x },
      { label: "기준 설정", sample: (x) => 1 - x },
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

test("chart shell coalesces resize work, honors reduced motion, and isolates instance cleanup", () => {
  const first = makeChartHarness();
  const second = makeChartHarness({ width: 300, height: 180 });
  const config = {
    axes: {
      x: { label: "시간", unit: "s" },
      y: { label: "전압", unit: "V" },
    },
    series: [{ label: "현재 설정", sample: (x) => x }],
  };
  const firstShell = createChartShell({ canvas: first.canvas, environment: first.environment, ...config });
  const secondShell = createChartShell({ canvas: second.canvas, environment: second.environment, ...config });

  first.canvas.clientWidth = 500;
  first.canvas.clientHeight = 260;
  first.state.resize();
  firstShell.update({ series: [{ label: "현재 설정", sample: (x) => x ** 2 }] });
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
