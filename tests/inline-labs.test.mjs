import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { labIds, getLab } from "../app/labs/registry.js";
import { mountInlineLabs } from "../app/labs/inline.js";
import { renderLesson } from "../app/render/lesson.js";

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

function makeConfiguredHost() {
  const listeners = new Map();
  const outputs = new Map();
  const readout = { innerHTML: "" };
  const context = {
    scale() {},
    clearRect() {},
    beginPath() {},
    moveTo() {},
    lineTo() {},
    stroke() {},
  };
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
  return { host, inputs, listeners };
}

test("every lab exposes an independent mount and dispose lifecycle", () => {
  for (const id of labIds) {
    const first = getLab(id);
    const second = getLab(id);
    assert.notEqual(first, second, `${id} independent instance`);
    assert.equal(first.kind, "two-d", `${id} kind`);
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

test("bootstrap cleans the previous inline lab lifecycle before every route and remounts lessons", async () => {
  const source = await readFile(new URL("../app/bootstrap.js", import.meta.url), "utf8");
  assert.match(source, /import\s+\{\s*mountInlineLabs\s*\}\s+from\s+["']\.\/labs\/inline\.js["']/);
  assert.match(source, /function renderRoute\(route\)\s*\{\s*inlineLabsCleanup\(\);\s*inlineLabsCleanup\s*=\s*\(\)\s*=>\s*\{\};/);
  assert.match(source, /inlineLabsCleanup\s*=\s*mountInlineLabs\(elements\.stage\)/);
});
