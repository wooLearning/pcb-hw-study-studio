import test from "node:test";
import assert from "node:assert/strict";
import { labIds, getLab } from "../app/labs/registry.js";
import * as inlineLabs from "../app/labs/inline.js";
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
  const context = contextOverride === undefined ? {
    scale() {},
    clearRect() {},
    beginPath() {},
    moveTo() {},
    lineTo() {},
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
  return { host, inputs, listeners, readout };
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
      { message: "Lab canvas requires a 2D context" },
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
