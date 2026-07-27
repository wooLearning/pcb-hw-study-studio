import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { getLab, labIds } from "../app/labs/registry.js";

class FakeNode {
  constructor(tagName, ownerDocument) {
    this.tagName = tagName.toUpperCase();
    this.ownerDocument = ownerDocument;
    this.children = [];
    this.attributes = new Map();
    this.className = "";
    this.textContent = "";
    this.hidden = false;
    this.clientWidth = 640;
    this.clientHeight = 360;
    this.listeners = new Map();
  }

  append(...nodes) {
    this.children.push(...nodes);
    for (const node of nodes) node.parentNode = this;
  }

  replaceChildren(...nodes) {
    this.children = [];
    this.append(...nodes);
  }

  remove() {
    if (!this.parentNode) return;
    this.parentNode.children = this.parentNode.children.filter((node) => node !== this);
    this.parentNode = null;
    this.onRemove?.();
  }

  setAttribute(name, value) {
    this.attributes.set(name, String(value));
  }

  getAttribute(name) {
    return this.attributes.get(name) ?? null;
  }

  addEventListener(type, listener) {
    const listeners = this.listeners.get(type) ?? new Set();
    listeners.add(listener);
    this.listeners.set(type, listeners);
  }

  removeEventListener(type, listener) {
    this.listeners.get(type)?.delete(listener);
  }

  dispatchEvent(event) {
    for (const listener of this.listeners.get(event.type) ?? []) listener(event);
  }

  listenerCount(type) {
    return this.listeners.get(type)?.size ?? 0;
  }

  getBoundingClientRect() {
    return { width: this.clientWidth, height: this.clientHeight };
  }

  querySelector(selector) {
    if (selector === "img") {
      return this.children.find((child) => child.tagName === "IMG")
        ?? this.children.flatMap((child) => child.children).find((child) => child.tagName === "IMG")
        ?? null;
    }
    return null;
  }
}

function createFakeDocument({ webGL = false, contextFactory } = {}) {
  const listeners = new Map();
  const documentRef = {
    hidden: false,
    createdCanvases: 0,
    contextRequests: [],
    createElement(tagName) {
      const node = new FakeNode(tagName, this);
      if (tagName === "canvas") {
        this.createdCanvases += 1;
        node.getContext = (kind) => {
          this.contextRequests.push(kind);
          if (!webGL) return null;
          return contextFactory?.(kind) ?? {};
        };
      }
      return node;
    },
    addEventListener(type, listener) {
      const entries = listeners.get(type) ?? new Set();
      entries.add(listener);
      listeners.set(type, entries);
    },
    removeEventListener(type, listener) {
      listeners.get(type)?.delete(listener);
    },
    dispatch(type) {
      for (const listener of listeners.get(type) ?? []) listener({ type });
    },
    listenerCount(type) {
      return listeners.get(type)?.size ?? 0;
    },
  };
  return documentRef;
}

function walk(node) {
  return [node, ...node.children.flatMap(walk)];
}

function createLifecycleHarness({ failAt = "" } = {}) {
  const calls = {
    events: [],
    lostProbeContexts: 0,
    renderers: [],
    resizeObservers: [],
    intersectionObservers: [],
    sceneResources: { geometry: 0, material: 0, texture: 0 },
  };
  const context = {
    getExtension(name) {
      if (name !== "WEBGL_lose_context") return null;
      return {
        loseContext() {
          calls.lostProbeContexts += 1;
        },
      };
    },
  };
  const documentRef = createFakeDocument({
    webGL: true,
    contextFactory: () => context,
  });
  const originalCreateElement = documentRef.createElement.bind(documentRef);
  let domFailurePending = failAt === "dom";
  documentRef.createElement = (tagName) => {
    if (domFailurePending && tagName === "section") {
      domFailurePending = false;
      throw new Error("DOM allocation failed");
    }
    const node = originalCreateElement(tagName);
    if (tagName === "section") {
      node.onRemove = () => calls.events.push("root-remove");
    }
    return node;
  };
  if (failAt === "listener") {
    const originalAddEventListener = documentRef.addEventListener.bind(documentRef);
    let listenerFailurePending = true;
    documentRef.addEventListener = (type, listener) => {
      if (listenerFailurePending && type === "visibilitychange") {
        listenerFailurePending = false;
        throw new Error("listener registration failed");
      }
      originalAddEventListener(type, listener);
    };
  }
  const originalRemoveEventListener = documentRef.removeEventListener.bind(documentRef);
  documentRef.removeEventListener = (type, listener) => {
    calls.events.push(`listener-remove:${type}`);
    originalRemoveEventListener(type, listener);
  };
  const container = new FakeNode("div", documentRef);

  class Scene {
    constructor() {
      if (failAt === "scene") throw new Error("scene construction failed");
      const texture = {
        isTexture: true,
        dispose() {
          calls.sceneResources.texture += 1;
          calls.events.push("texture-dispose");
        },
      };
      this.items = [{
        geometry: {
          dispose() {
            calls.sceneResources.geometry += 1;
            calls.events.push("geometry-dispose");
          },
        },
        material: {
          map: texture,
          dispose() {
            calls.sceneResources.material += 1;
            calls.events.push("material-dispose");
          },
        },
      }];
    }

    traverse(callback) {
      for (const item of this.items) callback(item);
    }
  }

  class PerspectiveCamera {
    constructor() {
      if (failAt === "camera") throw new Error("camera construction failed");
      this.position = { set() {} };
      this.aspect = 1;
    }

    lookAt() {}

    updateProjectionMatrix() {}
  }

  class WebGLRenderer {
    constructor() {
      if (failAt === "renderer") throw new Error("renderer construction failed");
      this.domElement = documentRef.createElement("canvas");
      this.sizes = [];
      this.renderCount = 0;
      this.disposeCount = 0;
      this.forceContextLossCount = 0;
      calls.renderers.push(this);
    }

    setPixelRatio(value) {
      this.pixelRatio = value;
    }

    setSize(width, height) {
      if (failAt === "resize") throw new Error("renderer resize failed");
      this.sizes.push([width, height]);
    }

    render() {
      if (failAt === "render") throw new Error("renderer render failed");
      this.renderCount += 1;
    }

    dispose() {
      this.disposeCount += 1;
      calls.events.push("renderer-dispose");
    }

    forceContextLoss() {
      this.forceContextLossCount += 1;
      calls.events.push("renderer-force-context-loss");
    }
  }

  class ResizeObserver {
    constructor(callback) {
      if (failAt === "resize-constructor") throw new Error("resize observer construction failed");
      this.callback = callback;
      this.disconnectCount = 0;
      calls.resizeObservers.push(this);
    }

    observe(target) {
      this.target = target;
      if (failAt === "resize-observe") throw new Error("resize observation failed");
    }

    trigger() {
      this.callback([{ target: this.target, contentRect: this.target.getBoundingClientRect() }]);
    }

    disconnect() {
      this.disconnectCount += 1;
      calls.events.push("resize-disconnect");
    }
  }

  class IntersectionObserver {
    constructor(callback) {
      if (failAt === "intersection-constructor") {
        throw new Error("intersection observer construction failed");
      }
      this.callback = callback;
      this.disconnectCount = 0;
      calls.intersectionObservers.push(this);
    }

    observe(target) {
      this.target = target;
      if (failAt === "intersection-observe") throw new Error("intersection observation failed");
    }

    trigger(isIntersecting) {
      this.callback([{
        target: this.target,
        isIntersecting,
        intersectionRatio: isIntersecting ? 1 : 0,
      }]);
    }

    disconnect() {
      this.disconnectCount += 1;
      calls.events.push("intersection-disconnect");
    }
  }

  const motionListeners = new Set();
  const motionQuery = {
    matches: failAt === "initial-reduced-motion",
    addEventListener(type, listener) {
      if (type === "change") motionListeners.add(listener);
    },
    removeEventListener(type, listener) {
      if (type === "change") motionListeners.delete(listener);
    },
    trigger(matches) {
      this.matches = matches;
      for (const listener of motionListeners) listener({ matches });
    },
    listenerCount() {
      return motionListeners.size;
    },
  };
  const pendingFrames = new Map();
  const cancelledFrames = [];
  let nextFrameId = 1;
  const windowRef = {
    devicePixelRatio: 3,
    requestAnimationFrame(callback) {
      const id = nextFrameId++;
      pendingFrames.set(id, callback);
      return id;
    },
    cancelAnimationFrame(id) {
      pendingFrames.delete(id);
      cancelledFrames.push(id);
      calls.events.push("frame-cancel");
    },
    matchMedia() {
      return motionQuery;
    },
  };

  return {
    calls,
    documentRef,
    container,
    three: { Scene, PerspectiveCamera, WebGLRenderer },
    environment: {
      document: documentRef,
      window: windowRef,
      ResizeObserver,
      IntersectionObserver,
    },
    motionQuery,
    pendingFrames,
    cancelledFrames,
  };
}

test("3d scene shell supports pause, resize, and disposal", async () => {
  const source = await readFile(new URL("../app/labs/three-d/scene-shell.js", import.meta.url), "utf8");
  assert.match(source, /visibilitychange/);
  assert.match(source, /ResizeObserver/);
  assert.match(source, /IntersectionObserver/);
  assert.match(source, /cancelAnimationFrame/);
  assert.match(source, /renderer\.dispose\(\)/);
  assert.match(source, /devicePixelRatio,\s*2/);
  assert.match(source, /prefers-reduced-motion/);
  assert.match(source, /aria-describedby/);
  assert.match(source, /["']keydown["']/);
  assert.match(source, /["']pointerdown["']/);
});

test("WebGL capability probes release their context and cache per document", async () => {
  const { supportsWebGL } = await import("../app/labs/three-d/scene-shell.js");
  let probeCount = 0;
  let lossCount = 0;
  const context = {
    getExtension(name) {
      assert.equal(name, "WEBGL_lose_context");
      return {
        loseContext() {
          lossCount += 1;
        },
      };
    },
  };
  const documentRef = createFakeDocument({
    webGL: true,
    contextFactory(kind) {
      probeCount += 1;
      assert.equal(kind, "webgl2");
      return context;
    },
  });

  assert.equal(supportsWebGL(documentRef), true);
  assert.equal(supportsWebGL(documentRef), true);
  assert.equal(probeCount, 1);
  assert.equal(lossCount, 1);
  assert.equal(documentRef.createdCanvases, 1);
});

test("3d scene shell loads only the local vendored Three.js module", async () => {
  const source = await readFile(new URL("../app/labs/three-d/scene-shell.js", import.meta.url), "utf8");
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");

  assert.match(source, /import\(["']\.\.\/\.\.\/\.\.\/vendor\/three\.module\.min\.js["']\)/);
  assert.doesNotMatch(source, /https?:\/\/|cdn|unpkg|jsdelivr/i);
  assert.match(html, /href="styles\/three-d\.css"/);
});

test("static fallback renders an image and a visible accessible explanation", async () => {
  const { renderStaticFallback } = await import("../app/labs/three-d/static-fallback.js");
  const documentRef = createFakeDocument();
  const container = new FakeNode("div", documentRef);

  const fallback = renderStaticFallback(container, {
    src: "assets/lab-fallbacks/return-path.png",
    alt: "연속 기준면과 분할 기준면의 리턴 전류 경로 비교",
    explanation: "파란 화살표는 신호 전류, 주황 화살표는 기준면의 리턴 전류를 나타냅니다.",
  });

  const nodes = walk(container);
  const figure = nodes.find((node) => node.tagName === "FIGURE");
  const image = nodes.find((node) => node.tagName === "IMG");
  const explanation = nodes.find((node) => node.className === "three-d-fallback__explanation");

  assert.equal(fallback.kind, "fallback");
  assert.equal(figure?.getAttribute("role"), "group");
  assert.equal(image?.getAttribute("src"), "assets/lab-fallbacks/return-path.png");
  assert.equal(image?.getAttribute("alt"), "연속 기준면과 분할 기준면의 리턴 전류 경로 비교");
  assert.equal(explanation?.textContent, "파란 화살표는 신호 전류, 주황 화살표는 기준면의 리턴 전류를 나타냅니다.");
  assert.equal(figure?.getAttribute("aria-describedby"), explanation?.getAttribute("id"));

  fallback.dispose();
  assert.equal(container.children.length, 0);
});

test("fallback image failure reveals an accessible retry and disposes its listeners", async () => {
  const { renderStaticFallback } = await import("../app/labs/three-d/static-fallback.js");
  const documentRef = createFakeDocument();
  const container = new FakeNode("div", documentRef);
  const source = "assets/lab-fallbacks/return-path.png";

  const fallback = renderStaticFallback(container, {
    src: source,
    alt: "리턴 경로 정적 비교",
    explanation: "3D 장면 대신 전류 경로를 정적 그림으로 설명합니다.",
  });
  const nodes = walk(container);
  const image = nodes.find((node) => node.tagName === "IMG");
  const errorState = nodes.find((node) => node.className === "three-d-fallback__error");
  const retry = nodes.find((node) => node.className === "three-d-fallback__retry");

  assert.ok(image);
  assert.ok(errorState);
  assert.ok(retry);
  assert.equal(errorState.getAttribute("role"), "alert");
  assert.equal(errorState.hidden, true);
  assert.equal(image.listenerCount("error"), 1);
  assert.equal(image.listenerCount("load"), 1);
  assert.equal(retry.listenerCount("click"), 1);

  image.dispatchEvent({ type: "error" });
  assert.equal(image.hidden, true);
  assert.equal(errorState.hidden, false);
  assert.match(errorState.textContent, /불러오지 못했습니다/);

  retry.dispatchEvent({ type: "click" });
  assert.equal(image.hidden, false);
  assert.equal(errorState.hidden, true);
  assert.equal(image.getAttribute("src"), source);

  fallback.dispose();
  assert.equal(image.listenerCount("error"), 0);
  assert.equal(image.listenerCount("load"), 0);
  assert.equal(retry.listenerCount("click"), 0);
  assert.equal(container.children.length, 0);
});

test("scene factory uses the fallback without importing Three when WebGL is unavailable", async () => {
  const { createSceneShell } = await import("../app/labs/three-d/scene-shell.js");
  const documentRef = createFakeDocument({ webGL: false });
  const container = new FakeNode("div", documentRef);
  let importCount = 0;

  const shell = await createSceneShell(container, {
    loadThree: async () => {
      importCount += 1;
      return {};
    },
    fallback: {
      src: "assets/lab-fallbacks/return-path.png",
      alt: "리턴 경로 정적 비교",
      explanation: "WebGL을 사용할 수 없어 같은 개념을 정적 그림으로 표시합니다.",
    },
  });

  assert.equal(shell.kind, "fallback");
  assert.equal(importCount, 0);
  assert.ok(walk(container).some((node) => node.className === "three-d-fallback"));
});

test("scene factory falls back when renderer construction fails", async () => {
  const { createSceneShell } = await import("../app/labs/three-d/scene-shell.js");
  const documentRef = createFakeDocument({ webGL: true });
  const container = new FakeNode("div", documentRef);

  const shell = await createSceneShell(container, {
    loadThree: async () => ({
      WebGLRenderer: class {
        constructor() {
          throw new Error("GPU allocation failed");
        }
      },
    }),
    fallback: {
      src: "assets/lab-fallbacks/return-path.png",
      alt: "리턴 경로 정적 비교",
      explanation: "3D renderer를 만들 수 없어 정적 그림으로 전환했습니다.",
    },
  });

  assert.equal(shell.kind, "fallback");
  assert.ok(walk(container).some((node) => node.className === "three-d-fallback"));
});

test("scene initialization rolls every acquired resource back before fallback", async (context) => {
  const { createSceneShell } = await import("../app/labs/three-d/scene-shell.js");
  for (const failAt of [
    "scene",
    "camera",
    "dom",
    "listener",
    "resize-constructor",
    "resize-observe",
    "intersection-constructor",
    "intersection-observe",
    "resize",
    "render",
  ]) {
    await context.test(failAt, async () => {
      const harness = createLifecycleHarness({ failAt });
      const shell = await createSceneShell(harness.container, {
        loadThree: async () => harness.three,
        environment: harness.environment,
        autoStart: true,
        fallback: {
          alt: `${failAt} fallback`,
          explanation: "부분 초기화를 정리한 뒤 정적 설명으로 전환했습니다.",
        },
      });

      assert.equal(shell.kind, "fallback");
      assert.equal(harness.documentRef.listenerCount("visibilitychange"), 0);
      assert.equal(harness.motionQuery.listenerCount(), 0);
      assert.equal(harness.pendingFrames.size, 0);
      assert.ok(walk(harness.container).some((node) => node.className === "three-d-fallback"));

      const renderer = harness.calls.renderers[0];
      if (renderer) {
        assert.equal(renderer.disposeCount, 1, `${failAt}: renderer dispose`);
        assert.equal(renderer.forceContextLossCount, 1, `${failAt}: renderer context loss`);
      }
      assert.ok(
        harness.calls.resizeObservers.every((observer) => observer.disconnectCount === 1),
        `${failAt}: resize observer rollback`,
      );
      assert.ok(
        harness.calls.intersectionObservers.every((observer) => observer.disconnectCount === 1),
        `${failAt}: intersection observer rollback`,
      );
    });
  }
});

test("late initialization failure unwinds observers, listeners, DOM, scene, then renderer", async () => {
  const { createSceneShell } = await import("../app/labs/three-d/scene-shell.js");
  const harness = createLifecycleHarness({ failAt: "render" });

  const shell = await createSceneShell(harness.container, {
    loadThree: async () => harness.three,
    environment: harness.environment,
    fallback: {
      alt: "렌더 실패 fallback",
      explanation: "모든 부분 자원을 해제한 뒤 정적 설명으로 전환했습니다.",
    },
  });

  assert.equal(shell.kind, "fallback");
  const events = harness.calls.events;
  const indexOfPrefix = (prefix) => events.findIndex((event) => event.startsWith(prefix));
  const intersection = indexOfPrefix("intersection-disconnect");
  const resize = indexOfPrefix("resize-disconnect");
  const listener = indexOfPrefix("listener-remove");
  const root = indexOfPrefix("root-remove");
  const texture = indexOfPrefix("texture-dispose");
  const renderer = indexOfPrefix("renderer-dispose");

  for (const [name, index] of Object.entries({
    intersection,
    resize,
    listener,
    root,
    texture,
    renderer,
  })) {
    assert.notEqual(index, -1, `${name} cleanup missing: ${events.join(", ")}`);
  }
  assert.ok(intersection < resize, events.join(", "));
  assert.ok(resize < listener, events.join(", "));
  assert.ok(listener < root, events.join(", "));
  assert.ok(root < texture, events.join(", "));
  assert.ok(texture < renderer, events.join(", "));
});

test("animation lifecycle responds deterministically to visibility, intersection, motion, and resize", async () => {
  const { createSceneShell } = await import("../app/labs/three-d/scene-shell.js");
  const harness = createLifecycleHarness();
  const shell = await createSceneShell(harness.container, {
    loadThree: async () => harness.three,
    environment: harness.environment,
    autoStart: true,
  });
  const renderer = harness.calls.renderers[0];
  const resizeObserver = harness.calls.resizeObservers[0];
  const intersectionObserver = harness.calls.intersectionObservers[0];
  const viewport = walk(harness.container).find((node) => node.className === "three-d-viewport");
  const description = walk(harness.container)
    .find((node) => node.className === "three-d-description");

  assert.equal(shell.kind, "three-d");
  const describedIds = viewport.getAttribute("aria-describedby").split(/\s+/);
  const fallbackDescription = walk(harness.container)
    .find((node) => node.className === "three-d-text-fallback");
  assert.deepEqual(
    new Set(describedIds),
    new Set([description.getAttribute("id"), fallbackDescription.getAttribute("id")]),
  );
  shell.setDescription("상대 위상에 맞춘 동적 장면 설명");
  assert.equal(description.textContent, "상대 위상에 맞춘 동적 장면 설명");
  assert.equal(harness.pendingFrames.size, 1);
  assert.equal(harness.documentRef.listenerCount("visibilitychange"), 1);
  assert.equal(harness.motionQuery.listenerCount(), 1);

  harness.documentRef.hidden = true;
  harness.documentRef.dispatch("visibilitychange");
  assert.equal(harness.pendingFrames.size, 0);

  harness.documentRef.hidden = false;
  harness.documentRef.dispatch("visibilitychange");
  assert.equal(harness.pendingFrames.size, 1);

  intersectionObserver.trigger(false);
  assert.equal(harness.pendingFrames.size, 0);
  intersectionObserver.trigger(true);
  assert.equal(harness.pendingFrames.size, 1);

  harness.motionQuery.trigger(true);
  assert.equal(harness.pendingFrames.size, 0);
  harness.motionQuery.trigger(false);
  assert.equal(harness.pendingFrames.size, 1);

  viewport.clientWidth = 800;
  viewport.clientHeight = 400;
  resizeObserver.trigger();
  assert.deepEqual(renderer.sizes.at(-1), [800, 400]);
  assert.equal(shell.camera.aspect, 2);

  shell.dispose();
  assert.equal(harness.pendingFrames.size, 0);
  assert.equal(resizeObserver.disconnectCount, 1);
  assert.equal(intersectionObserver.disconnectCount, 1);
  assert.equal(harness.documentRef.listenerCount("visibilitychange"), 0);
  assert.equal(harness.motionQuery.listenerCount(), 0);
});

test("scene lifecycle stays isolated across multiple instances", async () => {
  const { createSceneShell } = await import("../app/labs/three-d/scene-shell.js");
  const harness = createLifecycleHarness();
  const secondContainer = new FakeNode("div", harness.documentRef);
  const options = {
    loadThree: async () => harness.three,
    environment: harness.environment,
    autoStart: true,
  };

  const first = await createSceneShell(harness.container, options);
  const second = await createSceneShell(secondContainer, options);
  const firstDescription = walk(harness.container)
    .find((node) => node.className === "three-d-description");
  const secondDescription = walk(secondContainer)
    .find((node) => node.className === "three-d-description");

  assert.match(firstDescription.getAttribute("id"), /^three-d-description-\d+$/);
  assert.match(secondDescription.getAttribute("id"), /^three-d-description-\d+$/);
  assert.notEqual(firstDescription.getAttribute("id"), secondDescription.getAttribute("id"));
  assert.equal(harness.documentRef.listenerCount("visibilitychange"), 2);
  assert.equal(harness.pendingFrames.size, 2);

  first.dispose();
  assert.equal(harness.calls.renderers[0].disposeCount, 1);
  assert.equal(harness.calls.renderers[1].disposeCount, 0);
  assert.equal(harness.documentRef.listenerCount("visibilitychange"), 1);
  assert.equal(harness.pendingFrames.size, 1);

  second.controls.rotateBy(0.1);
  assert.ok(harness.calls.renderers[1].renderCount > 1);
  second.dispose();
  assert.equal(harness.documentRef.listenerCount("visibilitychange"), 0);
  assert.equal(harness.pendingFrames.size, 0);
});

test("scene controls expose deterministic view state without callback feedback", async () => {
  const { createSceneShell } = await import("../app/labs/three-d/scene-shell.js");
  const harness = createLifecycleHarness();
  const changes = [];
  const shell = await createSceneShell(harness.container, {
    loadThree: async () => harness.three,
    environment: harness.environment,
    onViewChange(viewState) {
      changes.push(viewState);
    },
  });
  const initial = shell.controls.getViewState();

  shell.controls.rotateBy(0.22, -0.08);
  shell.controls.zoomBy(-0.18);
  const changed = shell.controls.getViewState();
  assert.notDeepEqual(changed, initial);
  assert.equal(changes.length, 2);
  assert.deepEqual(changes.at(-1), changed);

  shell.controls.setViewState(initial);
  assert.deepEqual(shell.controls.getViewState(), initial);
  assert.equal(changes.length, 2, "peer synchronization must not emit feedback");

  shell.controls.setViewState(changed, { notify: true });
  assert.equal(changes.length, 3);
  assert.deepEqual(changes.at(-1), changed);
  shell.dispose();
});

test("dispose releases scene resources and every lifecycle subscription", async () => {
  const { createSceneShell } = await import("../app/labs/three-d/scene-shell.js");
  const documentRef = createFakeDocument({ webGL: true });
  const container = new FakeNode("div", documentRef);
  const calls = {
    cancelFrame: [],
    geometry: 0,
    material: 0,
    texture: 0,
    renderer: 0,
    pixelRatio: [],
    resizeDisconnect: 0,
    intersectionDisconnect: 0,
  };

  class Scene {
    constructor() {
      this.items = [];
    }

    traverse(callback) {
      for (const item of this.items) callback(item);
    }
  }

  class PerspectiveCamera {
    constructor() {
      this.position = { set() {} };
      this.aspect = 1;
    }

    lookAt() {}

    updateProjectionMatrix() {}
  }

  class WebGLRenderer {
    constructor() {
      this.domElement = documentRef.createElement("canvas");
    }

    setPixelRatio(value) {
      calls.pixelRatio.push(value);
    }

    setSize() {}

    render() {}

    dispose() {
      calls.renderer += 1;
    }
  }

  class ResizeObserver {
    constructor(callback) {
      this.callback = callback;
    }

    observe() {}

    disconnect() {
      calls.resizeDisconnect += 1;
    }
  }

  class IntersectionObserver {
    constructor(callback) {
      this.callback = callback;
    }

    observe() {}

    disconnect() {
      calls.intersectionDisconnect += 1;
    }
  }

  const windowRef = {
    devicePixelRatio: 4,
    requestAnimationFrame(callback) {
      this.lastFrame = callback;
      return 41;
    },
    cancelAnimationFrame(id) {
      calls.cancelFrame.push(id);
    },
    matchMedia() {
      return {
        matches: false,
        addEventListener() {},
        removeEventListener() {},
      };
    },
  };

  const shell = await createSceneShell(container, {
    loadThree: async () => ({ Scene, PerspectiveCamera, WebGLRenderer }),
    environment: { document: documentRef, window: windowRef, ResizeObserver, IntersectionObserver },
    autoStart: true,
  });

  const texture = { isTexture: true, dispose: () => { calls.texture += 1; } };
  shell.scene.items.push({
    geometry: { dispose: () => { calls.geometry += 1; } },
    material: { map: texture, dispose: () => { calls.material += 1; } },
  });

  assert.equal(documentRef.listenerCount("visibilitychange"), 1);
  shell.dispose();
  shell.dispose();

  assert.deepEqual(calls, {
    cancelFrame: [41],
    geometry: 1,
    material: 1,
    texture: 1,
    renderer: 1,
    pixelRatio: [2],
    resizeDisconnect: 1,
    intersectionDisconnect: 1,
  });
  assert.equal(documentRef.listenerCount("visibilitychange"), 0);
  assert.equal(container.children.length, 0);
});

test("3d styles stay bright and expose focus, mobile, and reduced-motion states", async () => {
  const css = await readFile(new URL("../styles/three-d.css", import.meta.url), "utf8");

  assert.match(css, /\.three-d-shell\s*\{[^}]*background:\s*var\(--surface\)/s);
  assert.match(css, /\.three-d-control:focus-visible\s*\{[^}]*outline:/s);
  assert.match(css, /@media\s*\(max-width:\s*520px\)/);
  assert.match(css, /@media\s*\(prefers-reduced-motion:\s*reduce\)/);
  assert.doesNotMatch(css, /#[0-3][0-9a-f]{5}|neon|glow|scanline|repeating-linear-gradient/i);
});

test("print hides 3d interaction chrome while preserving static explanations", async () => {
  const css = await readFile(new URL("../styles/print.css", import.meta.url), "utf8");
  const source = await readFile(new URL("../app/labs/three-d/scene-shell.js", import.meta.url), "utf8");

  assert.match(
    css,
    /\.global-bar,[\s\S]*?\.three-d-controls[\s\S]*?\{[^}]*display:\s*none\s*!important;/,
  );
  assert.doesNotMatch(css, /\.three-d-fallback\s*\{[^}]*display:\s*none/s);
  assert.doesNotMatch(css, /\.three-d-description\s*\{[^}]*display:\s*none/s);
  assert.doesNotMatch(source, /Math\.random/);
});

test("pcb stack exposes named learning primitives with explicit units, colors, and roles", async () => {
  const { createPcbStack } = await import("../app/labs/three-d/pcb-geometry.js");
  const stack = createPcbStack({ splitPlane: false, viaTransition: false });

  assert.equal(stack.kind, "pcb-stack");
  assert.match(`${stack.modelKind} ${stack.label}`, /정성적 학습 모델/);
  assert.equal(stack.unit, "m");
  assert.deepEqual(
    [stack.trace.role, stack.dielectric.role, stack.referencePlane.role],
    ["signal-trace", "dielectric", "reference-plane"],
  );
  for (const primitive of [stack.trace, stack.dielectric, stack.referencePlane]) {
    assert.equal(primitive.unit, "m");
    assert.match(primitive.color, /^#[0-9a-f]{6}$/i);
    assert.equal(primitive.geometry.kind, "box");
    assert.deepEqual(Object.keys(primitive.geometry.centerM), ["x", "y", "z"]);
    assert.deepEqual(Object.keys(primitive.geometry.sizeM), ["x", "y", "z"]);
    assert.ok(Object.values(primitive.geometry.centerM).every(Number.isFinite));
    assert.ok(
      Object.values(primitive.geometry.sizeM)
        .every((value) => Number.isFinite(value) && value > 0),
    );
  }
  assert.equal(stack.splitPlane, null);
  assert.equal(stack.viaTransition, null);
});

test("base pcb stack omits every via-only lower signal layer and path", async () => {
  const { createPcbStack } = await import("../app/labs/three-d/pcb-geometry.js");
  const stack = createPcbStack({ splitPlane: false, viaTransition: false });

  assert.equal(stack.trace.id, "signal-trace");
  assert.equal(stack.lowerDielectric, null);
  assert.equal(stack.destinationTrace, null);
  assert.equal(stack.currentPath, null);
  assert.deepEqual(stack.layerOrder, [
    "signal-trace",
    "dielectric",
    "reference-plane",
  ]);
  assert.deepEqual(stack.referencePlane.subtractivePrimitiveIds, []);
  assert.deepEqual(stack.subtractivePrimitives, []);
});

test("pcb stack adds explicit split-plane and via-transition groups only when requested", async () => {
  const { createPcbStack } = await import("../app/labs/three-d/pcb-geometry.js");
  const stack = createPcbStack({ splitPlane: true, viaTransition: true });

  assert.equal(stack.referencePlane.enabled, false);
  assert.equal(stack.splitPlane.role, "reference-plane-discontinuity");
  assert.equal(stack.splitPlane.unit, "m");
  assert.equal(stack.splitPlane.gap.axis, "x");
  assert.ok(stack.splitPlane.gap.widthM > 0);
  assert.deepEqual(
    stack.splitPlane.children.map((part) => part.role),
    ["reference-plane-left", "reference-plane-right"],
  );
  assert.ok(stack.splitPlane.children.every((part) => part.unit === "m"));

  assert.equal(stack.viaTransition.role, "signal-via-transition");
  assert.equal(stack.viaTransition.unit, "m");
  assert.deepEqual(
    stack.viaTransition.children.map((part) => part.role),
    ["signal-via-barrel", "signal-via-top-pad", "signal-via-bottom-pad"],
  );
  assert.ok(stack.viaTransition.children.every((part) => /^#[0-9a-f]{6}$/i.test(part.color)));
  assert.ok(stack.viaTransition.children.every((part) => part.unit === "m"));
  assert.equal(stack.lowerDielectric.role, "lower-dielectric");
  assert.equal(stack.destinationTrace.role, "destination-signal-trace");
  assert.deepEqual(stack.layerOrder, [
    "source-signal-trace",
    "dielectric",
    "reference-plane",
    "lower-dielectric",
    "destination-signal-trace",
  ]);
});

function primitiveAxisRangeM(primitive, axis) {
  const { geometry } = primitive;
  const center = geometry.centerM[axis];
  let extent;
  if (geometry.kind === "box") {
    extent = geometry.sizeM[axis] / 2;
  } else if (geometry.kind === "cylinder") {
    extent = geometry.axis === axis ? geometry.heightM / 2 : geometry.diameterM / 2;
  } else {
    throw new TypeError(`unsupported test geometry: ${geometry.kind}`);
  }
  return { minimum: center - extent, maximum: center + extent };
}

function rangesOverlap(first, second) {
  return first.minimum < second.maximum && second.minimum < first.maximum;
}

test("via transition exposes one ordered signal path without parallel trace stubs", async () => {
  const { createPcbStack } = await import("../app/labs/three-d/pcb-geometry.js");
  const stack = createPcbStack({ splitPlane: false, viaTransition: true });
  const byRole = new Map(stack.viaTransition.children.map((part) => [part.role, part]));
  const topPad = byRole.get("signal-via-top-pad");
  const barrel = byRole.get("signal-via-barrel");
  const bottomPad = byRole.get("signal-via-bottom-pad");
  const sourceX = primitiveAxisRangeM(stack.trace, "x");
  const destinationX = primitiveAxisRangeM(stack.destinationTrace, "x");
  const topPadX = primitiveAxisRangeM(topPad, "x");
  const bottomPadX = primitiveAxisRangeM(bottomPad, "x");
  const viaXM = barrel.geometry.centerM.x;

  assert.equal(stack.trace.id, "source-signal-trace");
  assert.equal(sourceX.minimum, -stack.dimensions.lengthM / 2);
  assert.ok(Math.abs(sourceX.maximum - viaXM) < 1e-15);
  assert.ok(Math.abs(destinationX.minimum - viaXM) < 1e-15);
  assert.equal(destinationX.maximum, stack.dimensions.lengthM / 2);
  assert.ok(Math.abs(sourceX.maximum - destinationX.minimum) < 1e-15);
  assert.equal(rangesOverlap(sourceX, destinationX), false);
  assert.equal(rangesOverlap(sourceX, topPadX), true);
  assert.equal(rangesOverlap(destinationX, bottomPadX), true);
  assert.equal(topPad.geometry.centerM.x, viaXM);
  assert.equal(bottomPad.geometry.centerM.x, viaXM);

  assert.deepEqual(
    stack.currentPath.steps.map((step) => step.primitiveId),
    [
      "source-signal-trace",
      "signal-via-top-pad",
      "signal-via-barrel",
      "signal-via-bottom-pad",
      "destination-signal-trace",
    ],
  );
  assert.deepEqual(
    stack.currentPath.steps.map((step) => step.order),
    [1, 2, 3, 4, 5],
  );
  assert.strictEqual(stack.viaTransition.currentPath, stack.currentPath);
  assert.equal(stack.currentPath.junctionM.x, viaXM);
  assert.equal(stack.currentPath.direction, "source-to-destination");
});

test("via transition clears the reference plane and lands on an isolated signal layer", async () => {
  const { createPcbStack } = await import("../app/labs/three-d/pcb-geometry.js");
  const stack = createPcbStack({ splitPlane: false, viaTransition: true });
  const planeY = primitiveAxisRangeM(stack.referencePlane, "y");
  const byRole = new Map(stack.viaTransition.children.map((part) => [part.role, part]));
  const barrel = byRole.get("signal-via-barrel");
  const topPad = byRole.get("signal-via-top-pad");
  const bottomPad = byRole.get("signal-via-bottom-pad");
  const antipad = stack.viaTransition.antipad;

  for (const signalPrimitive of [
    stack.trace,
    topPad,
    bottomPad,
    stack.destinationTrace,
  ]) {
    assert.equal(
      rangesOverlap(primitiveAxisRangeM(signalPrimitive, "y"), planeY),
      false,
      `${signalPrimitive.role} must not overlap the reference-plane copper`,
    );
  }
  assert.equal(
    rangesOverlap(primitiveAxisRangeM(barrel, "y"), planeY),
    true,
    "the plated barrel intentionally crosses the plane layer",
  );
  assert.equal(antipad.operation, "subtract");
  assert.deepEqual(antipad.targetIds, ["reference-plane"]);
  assert.equal(antipad.geometry.kind, "cylinder");
  assert.equal(antipad.geometry.axis, "y");
  assert.equal(antipad.geometry.centerM.x, barrel.geometry.centerM.x);
  assert.equal(antipad.geometry.centerM.z, barrel.geometry.centerM.z);
  assert.ok(antipad.geometry.diameterM > barrel.geometry.diameterM);
  assert.ok(antipad.geometry.diameterM > topPad.geometry.diameterM);
  assert.ok(antipad.clearanceM >= 0.0002);
  assert.equal(
    antipad.geometry.diameterM,
    topPad.geometry.diameterM + antipad.clearanceM * 2,
  );
  const antipadY = primitiveAxisRangeM(antipad, "y");
  assert.ok(antipadY.minimum <= planeY.minimum);
  assert.ok(antipadY.maximum >= planeY.maximum);
  assert.deepEqual(stack.referencePlane.subtractivePrimitiveIds, [antipad.id]);
});

function alignedFieldDimensions(overrides = {}) {
  return {
    lengthM: 0.04,
    widthM: 0.024,
    traceWidthM: 0.001,
    traceSurfaceYM: 0.0016175,
    referenceSurfaceYM: 0.0000175,
    traceThicknessM: 0.000035,
    originM: { x: 0, y: 0, z: 0 },
    currentCenterM: { x: 0.002, y: 0.001635, z: -0.0004 },
    samples: 24,
    ...overrides,
  };
}

test("field primitives distinguish electric paths from magnetic right-hand-rule loops", async () => {
  const { createFieldLoops } = await import("../app/labs/three-d/field-lines.js");
  const dimensions = alignedFieldDimensions();
  const electric = createFieldLoops({ kind: "E", count: 3, dimensions });
  const magnetic = createFieldLoops({ kind: "H", count: 3, dimensions });

  assert.match(`${electric.modelKind} ${electric.label}`, /정성적 학습 모델/);
  assert.equal(electric.fieldKind, "E");
  assert.equal(electric.lines.length, 3);
  assert.equal(electric.direction.from, "signal-trace");
  assert.equal(electric.direction.to, "reference-plane");
  assert.equal(electric.lineStyle.pattern, "solid");
  assert.match(electric.legend.description, /신호 도체.*기준면/);
  assert.ok(electric.lines.every((line) => line.closed === false));
  assert.ok(electric.lines.every((line) => (
    line.points.at(0).positionM.y > line.points.at(-1).positionM.y
  )));

  assert.equal(magnetic.fieldKind, "H");
  assert.equal(magnetic.lines.length, 3);
  assert.equal(magnetic.direction.rule, "right-hand");
  assert.equal(magnetic.direction.currentAxis, "+x");
  assert.equal(magnetic.lineStyle.pattern, "dashed");
  assert.notEqual(magnetic.lineStyle.color, electric.lineStyle.color);
  assert.match(magnetic.legend.description, /오른손/);
  assert.ok(magnetic.lines.every((line) => line.closed === true));
  assert.ok(magnetic.lines.every((line) => (
    line.points.at(0).positionM.x === line.points.at(-1).positionM.x
    && line.points.at(0).positionM.y === line.points.at(-1).positionM.y
    && line.points.at(0).positionM.z === line.points.at(-1).positionM.z
  )));
});

test("field paths align with the declared PCB trace, reference surface, and current axis", async () => {
  const { createPcbStack } = await import("../app/labs/three-d/pcb-geometry.js");
  const { createFieldLoops } = await import("../app/labs/three-d/field-lines.js");
  const stack = createPcbStack();
  const dimensions = alignedFieldDimensions({
    lengthM: stack.dimensions.lengthM,
    widthM: stack.dimensions.widthM,
    traceWidthM: stack.dimensions.traceWidthM,
    traceSurfaceYM:
      stack.trace.geometry.centerM.y - stack.trace.geometry.sizeM.y / 2,
    referenceSurfaceYM:
      stack.referencePlane.geometry.centerM.y
      + stack.referencePlane.geometry.sizeM.y / 2,
    traceThicknessM: stack.dimensions.copperThicknessM,
    originM: stack.coordinateSystem.originM,
    currentCenterM: stack.trace.geometry.centerM,
  });
  const electric = createFieldLoops({ kind: "E", count: 5, dimensions });
  const magnetic = createFieldLoops({ kind: "H", count: 3, dimensions });
  const traceMinimumZ = dimensions.currentCenterM.z - dimensions.traceWidthM / 2;
  const traceMaximumZ = dimensions.currentCenterM.z + dimensions.traceWidthM / 2;

  assert.deepEqual(electric.coordinateSystem.originM, dimensions.originM);
  assert.deepEqual(electric.currentAxis.originM, dimensions.currentCenterM);
  assert.deepEqual(electric.currentAxis.direction, { x: 1, y: 0, z: 0 });
  for (const line of electric.lines) {
    const start = line.points.at(0).positionM;
    const end = line.points.at(-1).positionM;
    assert.equal(start.y, dimensions.traceSurfaceYM);
    assert.equal(end.y, dimensions.referenceSurfaceYM);
    assert.equal(start.x, dimensions.currentCenterM.x);
    assert.ok(start.z >= traceMinimumZ && start.z <= traceMaximumZ);
  }

  assert.deepEqual(magnetic.currentAxis.originM, dimensions.currentCenterM);
  for (const line of magnetic.lines) {
    assert.equal(line.centerM.y, dimensions.currentCenterM.y);
    assert.equal(line.centerM.z, dimensions.currentCenterM.z);
    assert.ok(line.points.every(({ positionM }) => positionM.x === line.centerM.x));
    assert.equal(line.points[0].positionM.y > line.centerM.y, true);
    assert.equal(line.points[0].positionM.z, line.centerM.z);
    assert.equal(line.points[1].positionM.z > line.centerM.z, true);
  }
});

test("return-current profile is normalized, symmetric, finite, and narrows with frequency", async () => {
  const { createReturnCurrentProfile } = await import("../app/labs/three-d/field-lines.js");
  const low = createReturnCurrentProfile({
    frequencyHz: 1e6,
    widthM: 1e-3,
    sampleCount: 41,
  });
  const high = createReturnCurrentProfile({
    frequencyHz: 1e9,
    widthM: 1e-3,
    sampleCount: 41,
  });

  for (const profile of [low, high]) {
    assert.equal(profile.modelKind, "정성적 학습 모델");
    assert.match(profile.label, /정성적 학습 모델/);
    assert.equal(profile.unit.position, "m");
    assert.equal(profile.unit.frequency, "Hz");
    assert.ok(Math.abs(
      profile.points.reduce((sum, pointValue) => sum + pointValue.weight, 0) - 1,
    ) < 1e-12);
    assert.ok(profile.points.every(({ positionM, weight }) => (
      Number.isFinite(positionM) && Number.isFinite(weight) && weight >= 0
    )));
    for (let index = 0; index < profile.points.length; index += 1) {
      const mirror = profile.points.at(-(index + 1));
      assert.ok(Math.abs(profile.points[index].positionM + mirror.positionM) < 1e-15);
      assert.ok(Math.abs(profile.points[index].weight - mirror.weight) < 1e-15);
    }
  }
  assert.ok(high.spread < low.spread);
  assert.equal(high.points.length, low.points.length);
});

test("return-current spread is an analytical model parameter independent of sampling density", async () => {
  const { createReturnCurrentProfile } = await import("../app/labs/three-d/field-lines.js");
  const sparse = createReturnCurrentProfile({
    frequencyHz: 100e6,
    widthM: 1e-3,
    sampleCount: 3,
  });
  const dense = createReturnCurrentProfile({
    frequencyHz: 100e6,
    widthM: 1e-3,
    sampleCount: 401,
  });

  assert.equal(sparse.spread, dense.spread);
  assert.equal(sparse.spreadDefinition, "nominal-gaussian-sigma");
  assert.equal(dense.spreadDefinition, "nominal-gaussian-sigma");
  assert.equal(sparse.points.length, 3);
  assert.equal(dense.points.length, 401);
});

test("pcb stack rejects non-boolean topology flags with stable errors", async () => {
  const { createPcbStack } = await import("../app/labs/three-d/pcb-geometry.js");

  assert.throws(
    () => createPcbStack(null),
    { name: "TypeError", message: "createPcbStack options must be an object" },
  );
  assert.throws(
    () => createPcbStack({ splitPlane: "yes" }),
    { name: "TypeError", message: "splitPlane must be a boolean" },
  );
  assert.throws(
    () => createPcbStack({ viaTransition: 1 }),
    { name: "TypeError", message: "viaTransition must be a boolean" },
  );
});

test("field geometry rejects impractical finite extremes and keeps supported points finite", async () => {
  const { createFieldLoops } = await import("../app/labs/three-d/field-lines.js");
  const dimensions = alignedFieldDimensions();

  for (const field of [
    "lengthM",
    "widthM",
    "traceWidthM",
    "traceThicknessM",
  ]) {
    assert.throws(
      () => createFieldLoops({
        kind: "E",
        count: 3,
        dimensions: { ...dimensions, [field]: Number.MAX_VALUE },
      }),
      {
        name: "TypeError",
        message: `${field} exceeds the supported 10 m learning-model range`,
      },
    );
  }
  for (const [field, axis] of [
    ["originM", "x"],
    ["currentCenterM", "z"],
  ]) {
    assert.throws(
      () => createFieldLoops({
        kind: "H",
        count: 3,
        dimensions: {
          ...dimensions,
          [field]: { ...dimensions[field], [axis]: Number.MAX_VALUE },
        },
      }),
      {
        name: "TypeError",
        message: `${field}.${axis} exceeds the supported ±10 m learning-model range`,
      },
    );
  }
  assert.throws(
    () => createFieldLoops({
      kind: "E",
      count: 3,
      dimensions: {
        ...dimensions,
        traceSurfaceYM: Number.MAX_VALUE,
      },
    }),
    {
      name: "TypeError",
      message: "traceSurfaceYM exceeds the supported ±10 m learning-model range",
    },
  );

  const supported = alignedFieldDimensions({
    lengthM: 10,
    widthM: 10,
    traceWidthM: 1,
    traceThicknessM: 0.1,
    traceSurfaceYM: 5,
    referenceSurfaceYM: -5,
    currentCenterM: { x: 9, y: 5.05, z: -9 },
    originM: { x: -9, y: 9, z: 9 },
    samples: 256,
  });
  for (const kind of ["E", "H"]) {
    const model = createFieldLoops({ kind, count: 64, dimensions: supported });
    assert.ok(model.lines.every((line) => line.points.every(({ positionM }) => (
      Object.values(positionM).every(Number.isFinite)
    ))));
  }
});

test("field loop inputs are bounded and reject unsupported field kinds and dimensions", async () => {
  const { createFieldLoops } = await import("../app/labs/three-d/field-lines.js");
  const dimensions = alignedFieldDimensions();

  assert.throws(
    () => createFieldLoops({ kind: "B", count: 3, dimensions }),
    { name: "TypeError", message: 'kind must be either "E" or "H"' },
  );
  for (const count of [0, 2.5, 65, Number.NaN]) {
    assert.throws(
      () => createFieldLoops({ kind: "E", count, dimensions }),
      { name: "TypeError", message: "count must be an integer from 1 to 64" },
    );
  }
  for (const [field, value] of [
    ["lengthM", 0],
    ["widthM", -1],
    ["traceWidthM", Number.POSITIVE_INFINITY],
    ["traceThicknessM", 0],
  ]) {
    assert.throws(
      () => createFieldLoops({
        kind: "H",
        count: 3,
        dimensions: { ...dimensions, [field]: value },
      }),
      { name: "TypeError", message: `${field} must be a positive finite number` },
    );
  }
  for (const field of [
    "traceSurfaceYM",
    "referenceSurfaceYM",
  ]) {
    assert.throws(
      () => createFieldLoops({
        kind: "H",
        count: 3,
        dimensions: { ...dimensions, [field]: Number.NaN },
      }),
      { name: "TypeError", message: `${field} must be a finite number` },
    );
  }
  assert.throws(
    () => createFieldLoops({
      kind: "H",
      count: 3,
      dimensions: {
        ...dimensions,
        referenceSurfaceYM: dimensions.traceSurfaceYM,
      },
    }),
    { name: "TypeError", message: "traceSurfaceYM and referenceSurfaceYM must differ" },
  );
  assert.throws(
    () => createFieldLoops({
      kind: "H",
      count: 3,
      dimensions: {
        ...dimensions,
        traceWidthM: dimensions.widthM * 2,
      },
    }),
    { name: "TypeError", message: "traceWidthM must not exceed widthM" },
  );
  for (const field of ["originM", "currentCenterM"]) {
    assert.throws(
      () => createFieldLoops({
        kind: "H",
        count: 3,
        dimensions: {
          ...dimensions,
          [field]: { x: 0, y: Number.NaN, z: 0 },
        },
      }),
      { name: "TypeError", message: `${field}.y must be a finite number` },
    );
  }
  assert.throws(
    () => createFieldLoops({
      kind: "H",
      count: 3,
      dimensions: {
        ...dimensions,
        currentCenterM: {
          ...dimensions.currentCenterM,
          y: dimensions.traceSurfaceYM,
        },
      },
    }),
    {
      name: "TypeError",
      message: "currentCenterM.y must align with the trace center",
    },
  );
  for (const samples of [7, 24.5, 257]) {
    assert.throws(
      () => createFieldLoops({
        kind: "H",
        count: 3,
        dimensions: { ...dimensions, samples },
      }),
      { name: "TypeError", message: "samples must be an integer from 8 to 256" },
    );
  }
});

test("return-current inputs reject non-physical and unsafe sampling values", async () => {
  const { createReturnCurrentProfile } = await import("../app/labs/three-d/field-lines.js");

  for (const frequencyHz of [0, -1, Number.NaN, Number.POSITIVE_INFINITY]) {
    assert.throws(
      () => createReturnCurrentProfile({ frequencyHz, widthM: 1e-3 }),
      { name: "TypeError", message: "frequencyHz must be a positive finite number" },
    );
  }
  for (const widthM of [0, -1, Number.NaN, Number.POSITIVE_INFINITY]) {
    assert.throws(
      () => createReturnCurrentProfile({ frequencyHz: 1e6, widthM }),
      { name: "TypeError", message: "widthM must be a positive finite number" },
    );
  }
  for (const sampleCount of [2, 4, 40.5, 403]) {
    assert.throws(
      () => createReturnCurrentProfile({ frequencyHz: 1e6, widthM: 1e-3, sampleCount }),
      { name: "TypeError", message: "sampleCount must be an odd integer from 3 to 401" },
    );
  }
});

test("learning geometry is deterministic, deeply immutable, and independent per call", async () => {
  const { createPcbStack } = await import("../app/labs/three-d/pcb-geometry.js");
  const {
    createFieldLoops,
    createReturnCurrentProfile,
  } = await import("../app/labs/three-d/field-lines.js");
  const dimensions = alignedFieldDimensions();

  const firstStack = createPcbStack({ splitPlane: true, viaTransition: true });
  const secondStack = createPcbStack({ splitPlane: true, viaTransition: true });
  assert.deepEqual(firstStack, secondStack);
  assert.notStrictEqual(firstStack, secondStack);
  assert.notStrictEqual(firstStack.trace.geometry.centerM, secondStack.trace.geometry.centerM);
  assert.ok(Object.isFrozen(firstStack));
  assert.ok(Object.isFrozen(firstStack.trace.geometry.centerM));
  assert.ok(Object.isFrozen(firstStack.splitPlane.children));
  assert.throws(() => {
    firstStack.trace.geometry.centerM.x = 99;
  }, TypeError);

  const firstLoops = createFieldLoops({ kind: "H", count: 4, dimensions });
  const secondLoops = createFieldLoops({ kind: "H", count: 4, dimensions });
  assert.deepEqual(firstLoops, secondLoops);
  assert.notStrictEqual(firstLoops.lines, secondLoops.lines);
  assert.ok(Object.isFrozen(firstLoops.lines));
  assert.ok(Object.isFrozen(firstLoops.lines[0].points[0].positionM));
  assert.throws(() => {
    firstLoops.lines[0].points[0].positionM.x = 99;
  }, TypeError);

  const firstProfile = createReturnCurrentProfile({
    frequencyHz: 100e6,
    widthM: 1e-3,
  });
  const secondProfile = createReturnCurrentProfile({
    frequencyHz: 100e6,
    widthM: 1e-3,
  });
  assert.deepEqual(firstProfile, secondProfile);
  assert.notStrictEqual(firstProfile.points, secondProfile.points);
  assert.ok(Object.isFrozen(firstProfile.points));
  assert.ok(Object.isFrozen(firstProfile.points[0]));
  assert.throws(() => {
    firstProfile.points[0].weight = 0;
  }, TypeError);
});

test("return-current profile remains finite across accepted finite numeric extremes", async () => {
  const { createReturnCurrentProfile } = await import("../app/labs/three-d/field-lines.js");

  for (const widthM of [Number.MIN_VALUE, Number.MAX_VALUE]) {
    const profile = createReturnCurrentProfile({
      frequencyHz: Number.MAX_VALUE,
      widthM,
      sampleCount: 3,
    });
    assert.ok(Number.isFinite(profile.spread));
    assert.ok(profile.points.every(({ positionM, weight }) => (
      Number.isFinite(positionM) && Number.isFinite(weight)
    )));
    assert.ok(Math.abs(
      profile.points.reduce((sum, entry) => sum + entry.weight, 0) - 1,
    ) < 1e-12);
  }
});

test("geometry metadata states coordinate and excitation assumptions without solver claims", async () => {
  const { createPcbStack } = await import("../app/labs/three-d/pcb-geometry.js");
  const { createFieldLoops } = await import("../app/labs/three-d/field-lines.js");
  const stack = createPcbStack();
  const dimensions = alignedFieldDimensions();
  const electric = createFieldLoops({ kind: "E", count: 2, dimensions });
  const magnetic = createFieldLoops({ kind: "H", count: 2, dimensions });

  assert.equal(stack.coordinateSystem.axes.x.role, "signal-propagation");
  assert.equal(stack.coordinateSystem.axes.y.role, "stack-height");
  assert.equal(stack.coordinateSystem.axes.z.role, "transverse-width");
  assert.deepEqual(stack.coordinateSystem.originM, { x: 0, y: 0, z: 0 });
  assert.equal(stack.dimensions.lengthM, 0.04);
  for (const model of [stack, electric, magnetic]) {
    assert.match(model.disclaimer, /정성적 학습 모델/);
    assert.match(model.disclaimer, /정량 해석.*아닙니다/);
  }
  assert.equal(
    electric.direction.assumption,
    "signal-trace-positive-relative-to-reference",
  );
  assert.equal(magnetic.direction.assumption, "conventional-current-flows-along-+x");
  assert.equal(magnetic.direction.sense, "positive-rotation-about-x");
});

test("return path lab declares controls, explanation, and fallback", () => {
  const lab = getLab("return-path-3d");

  assert.equal(lab.kind, "three-d");
  assert.deepEqual(lab.controls.map((control) => control.id), [
    "frequency",
    "show-e",
    "show-h",
    "show-current",
    "reset-view",
  ]);
  assert.match(lab.fallback.src, /return-path-continuous-vs-split\.png$/);
  assert.match(lab.fallback.alt, /연속 기준면.*분할 기준면/);
  assert.match(lab.fallback.explanation, /귀환|리턴/);
  assert.match(lab.disclaimer, /정성적 학습 모델/);
  assert.ok(labIds.includes("return-path-3d"));
});

test("return path lab instances keep independent lifecycle state", () => {
  const first = getLab("return-path-3d");
  const second = getLab("return-path-3d");

  assert.notStrictEqual(first, second);
  assert.equal(typeof first.mount, "function");
  assert.equal(typeof first.dispose, "function");
  assert.equal(typeof first.describe, "function");
  first.dispose();
  second.dispose();
});

test("return path model narrows continuous return current and explains split-plane detour", async () => {
  const { createReturnPathModel } = await import("../app/labs/three-d/return-path-lab.js");
  const low = createReturnPathModel({
    frequencyHz: 1e6,
    showE: true,
    showH: true,
    showCurrent: true,
  });
  const high = createReturnPathModel({
    frequencyHz: 1e10,
    showE: false,
    showH: true,
    showCurrent: true,
  });

  assert.ok(high.continuous.returnProfile.spread < low.continuous.returnProfile.spread);
  assert.ok(high.split.loopAreaFactor > high.continuous.loopAreaFactor);
  assert.equal(high.layers.e, false);
  assert.equal(high.layers.h, true);
  assert.equal(high.layers.current, true);
  assert.match(high.caption, /10 GHz/);
  assert.match(high.caption, /신호 바로 아래/);
  assert.match(high.caption, /분할.*우회.*루프 면적/);
  assert.match(high.disclaimer, /정성적 학습 모델/);
});

test("split-plane field endpoints and return path terminate on copper instead of crossing the slot", async () => {
  const { createReturnPathModel } = await import("../app/labs/three-d/return-path-lab.js");
  const model = createReturnPathModel({ frequencyHz: 1e9 });
  const gapHalf = model.split.stack.splitPlane.gap.widthM / 2;
  const splitEndpoints = model.split.eField.lines.map(
    (line) => line.points.at(-1).positionM,
  );

  assert.ok(splitEndpoints.every(({ x }) => Math.abs(x) > gapHalf));
  assert.ok(model.continuous.eField.lines.every(
    (line) => line.points.at(-1).positionM.x === 0,
  ));
  assert.ok(model.split.returnDetourM.some(
    ({ z }) => Math.abs(z) >= model.split.stack.dimensions.widthM * 0.35,
  ));
  assert.equal(model.split.returnDirection, "-x");
});

test("split return path stays on copper and crosses only beyond the finite slot end", async () => {
  const { createReturnPathModel } = await import("../app/labs/three-d/return-path-lab.js");
  const model = createReturnPathModel({ frequencyHz: 1e9 });
  const geometry = model.split.referenceGeometry;
  const { gapHalfM, startZM, endZM } = geometry.slot;
  const { halfLengthM, halfWidthM } = geometry.extents;

  assert.equal(geometry.topology, "partial-slot");
  assert.ok(geometry.primitives.some(({ role }) => role === "slot-end-bridge"));
  for (const point of model.split.returnDetourM) {
    assert.ok(Math.abs(point.x) <= halfLengthM);
    assert.ok(Math.abs(point.z) <= halfWidthM);
  }
  for (let index = 1; index < model.split.returnDetourM.length; index += 1) {
    const from = model.split.returnDetourM[index - 1];
    const to = model.split.returnDetourM[index];
    for (let sample = 0; sample <= 100; sample += 1) {
      const progress = sample / 100;
      const x = from.x + (to.x - from.x) * progress;
      const z = from.z + (to.z - from.z) * progress;
      const insideOpenSlot = Math.abs(x) < gapHalfM && z >= startZM && z <= endZM;
      assert.equal(insideOpenSlot, false, `return path crossed open slot at ${x}, ${z}`);
    }
  }
  assert.match(model.caption, /슬롯.*끝.*우회.*루프 면적/);
  const source = await readFile(
    new URL("../app/labs/three-d/return-path-lab.js", import.meta.url),
    "utf8",
  );
  assert.match(source, /LineCurve3/);
  assert.doesNotMatch(source, /CatmullRomCurve3/);
});

test("return path lab source isolates viewport failures and guards async disposal races", async () => {
  const source = await readFile(
    new URL("../app/labs/three-d/return-path-lab.js", import.meta.url),
    "utf8",
  );

  assert.match(source, /Promise\.allSettled/);
  assert.match(source, /epoch/);
  assert.match(source, /disposed/);
  assert.match(source, /continuous/);
  assert.match(source, /split/);
  assert.match(source, /createSceneShell/);
  assert.match(source, /createPcbStack/);
  assert.match(source, /createFieldLoops/);
  assert.match(source, /createReturnCurrentProfile/);
  assert.doesNotMatch(source, /https?:\/\/|cdn|unpkg|jsdelivr/i);
});

test("return path lesson embeds the 3d comparison as a structured segment", async () => {
  const { part06 } = await import("../course/part-06-fields.js");
  const lesson = part06.lessons.find(({ id }) => id === "return-path");
  const segments = lesson.blocks.flatMap((block) => block.segments ?? []);
  const matching = segments.filter(
    (segment) => segment.kind === "lab" && segment.id === "return-path-3d",
  );

  assert.equal(matching.length, 1);
  assert.equal(matching[0].title, "연속 기준면과 분할된 기준면 비교");
});

test("return path lab control state updates both view models, caption, and reset", async () => {
  const { createReturnPathLab } = await import("../app/labs/three-d/return-path-lab.js");
  const documentRef = createFakeDocument();
  const container = new FakeNode("div", documentRef);
  const resets = [];
  const updates = [];
  const lab = createReturnPathLab({
    createShell: async () => ({
      kind: "three-d",
      controls: {
        resetView() {
          resets.push("reset");
        },
      },
      renderOnce() {},
      dispose() {},
    }),
    buildScene: async (_shell, model) => ({
      update(next) {
        updates.push({ topology: model.topology, model: next });
      },
      dispose() {},
    }),
  });

  await lab.mount(container);
  const nodes = walk(container);
  const frequency = nodes.find(
    (node) => node.getAttribute("data-control-id") === "frequency",
  );
  const showE = nodes.find(
    (node) => node.getAttribute("data-control-id") === "show-e",
  );
  const showCurrent = nodes.find(
    (node) => node.getAttribute("data-control-id") === "show-current",
  );
  const reset = nodes.find(
    (node) => node.getAttribute("data-control-id") === "reset-view",
  );
  const output = nodes.find((node) => node.tagName === "OUTPUT");
  const caption = nodes.find((node) => node.className === "return-path-caption");
  const directLabels = nodes.filter(
    (node) => node.className === "return-path-direct-labels",
  );

  assert.equal(frequency.getAttribute("aria-valuetext"), "100 MHz");
  assert.equal(output.textContent, "100 MHz");
  frequency.value = "6";
  frequency.dispatchEvent({ type: "input", target: frequency, currentTarget: frequency });
  assert.equal(frequency.getAttribute("aria-valuetext"), "1 MHz");
  assert.equal(output.textContent, "1 MHz");
  frequency.value = "10";
  frequency.dispatchEvent({ type: "input", target: frequency, currentTarget: frequency });
  assert.equal(frequency.getAttribute("aria-valuetext"), "10 GHz");
  assert.equal(output.textContent, "10 GHz");
  showE.checked = false;
  showE.dispatchEvent({ type: "change", target: showE, currentTarget: showE });
  showCurrent.checked = false;
  showCurrent.dispatchEvent({
    type: "change",
    target: showCurrent,
    currentTarget: showCurrent,
  });
  reset.dispatchEvent({ type: "click", target: reset, currentTarget: reset });

  assert.match(caption.textContent, /10 GHz/);
  assert.equal(updates.at(-1).model.layers.e, false);
  assert.equal(updates.at(-1).model.layers.current, false);
  assert.equal(directLabels.length, 2);
  assert.ok(directLabels.every((node) => node.hidden));
  assert.ok(directLabels.every((node) => node.getAttribute("aria-hidden") === "true"));
  assert.deepEqual(
    [...new Set(updates.slice(-2).map(({ topology }) => topology))].sort(),
    ["continuous", "split"],
  );
  assert.equal(resets.length, 2);
  lab.dispose();
});

test("return path lab remount resets UI state and stale cleanup cannot dispose the new mount", async () => {
  const { createReturnPathLab } = await import("../app/labs/three-d/return-path-lab.js");
  const documentRef = createFakeDocument();
  const container = new FakeNode("div", documentRef);
  let shellDisposals = 0;
  const lab = createReturnPathLab({
    createShell: async () => ({
      kind: "fallback",
      controls: {},
      dispose() {
        shellDisposals += 1;
      },
    }),
  });

  const firstCleanup = await lab.mount(container);
  let nodes = walk(container);
  const firstFrequency = nodes.find(
    (node) => node.getAttribute("data-control-id") === "frequency",
  );
  const firstCurrent = nodes.find(
    (node) => node.getAttribute("data-control-id") === "show-current",
  );
  firstFrequency.value = "10";
  firstFrequency.dispatchEvent({
    type: "input",
    target: firstFrequency,
    currentTarget: firstFrequency,
  });
  firstCurrent.checked = false;
  firstCurrent.dispatchEvent({
    type: "change",
    target: firstCurrent,
    currentTarget: firstCurrent,
  });

  const secondCleanup = await lab.mount(container);
  nodes = walk(container);
  const secondFrequency = nodes.find(
    (node) => node.getAttribute("data-control-id") === "frequency",
  );
  const secondOutput = nodes.find((node) => node.tagName === "OUTPUT");
  const secondCaption = nodes.find(
    (node) => node.className === "return-path-caption",
  );
  const secondDirectLabels = nodes.filter(
    (node) => node.className === "return-path-direct-labels",
  );

  assert.equal(secondFrequency.value, "8");
  assert.equal(secondFrequency.getAttribute("aria-valuetext"), "100 MHz");
  assert.equal(secondOutput.textContent, "100 MHz");
  assert.match(secondCaption.textContent, /100 MHz/);
  assert.ok(secondDirectLabels.every((node) => !node.hidden));

  const childBeforeStaleCleanup = container.children[0];
  firstCleanup();
  assert.strictEqual(container.children[0], childBeforeStaleCleanup);
  assert.equal(container.children.length, 1);

  secondCleanup();
  assert.equal(container.children.length, 0);
  assert.equal(shellDisposals, 4);
});

test("return path comparison synchronizes rotate, zoom, and reset view state", async () => {
  const { createReturnPathLab } = await import("../app/labs/three-d/return-path-lab.js");
  const documentRef = createFakeDocument();
  const container = new FakeNode("div", documentRef);
  const shells = [];
  const initial = { azimuth: 0.4, polar: 1.1, distance: 12 };
  const createShell = async (_host, options) => {
    let viewState = { ...initial };
    const shell = {
      kind: "three-d",
      controls: {
        rotateBy(azimuthDelta, polarDelta = 0) {
          viewState = {
            ...viewState,
            azimuth: viewState.azimuth + azimuthDelta,
            polar: viewState.polar + polarDelta,
          };
          options.onViewChange?.({ ...viewState });
        },
        zoomBy(amount) {
          viewState = {
            ...viewState,
            distance: viewState.distance * Math.exp(amount),
          };
          options.onViewChange?.({ ...viewState });
        },
        resetView() {
          viewState = { ...initial };
          options.onViewChange?.({ ...viewState });
        },
        getViewState() {
          return { ...viewState };
        },
        setViewState(next, { notify = false } = {}) {
          viewState = { ...next };
          if (notify) options.onViewChange?.({ ...viewState });
        },
      },
      renderOnce() {},
      dispose() {},
    };
    shells.push(shell);
    return shell;
  };
  const lab = createReturnPathLab({
    createShell,
    buildScene: async () => ({ update() {}, dispose() {} }),
  });

  await lab.mount(container);
  shells[0].controls.rotateBy(0.3, -0.12);
  shells[0].controls.zoomBy(-0.25);
  assert.deepEqual(
    shells[1].controls.getViewState(),
    shells[0].controls.getViewState(),
  );

  shells[1].controls.resetView();
  assert.deepEqual(shells[0].controls.getViewState(), initial);
  assert.deepEqual(shells[1].controls.getViewState(), initial);
  lab.dispose();
});

test("return path lab disposes late scene shells after route teardown", async () => {
  const { createReturnPathLab } = await import("../app/labs/three-d/return-path-lab.js");
  const documentRef = createFakeDocument();
  const container = new FakeNode("div", documentRef);
  const pending = [];
  let shellDisposals = 0;
  let buildCount = 0;
  const lab = createReturnPathLab({
    createShell: () => new Promise((resolve) => pending.push(resolve)),
    buildScene: async () => {
      buildCount += 1;
      return { update() {}, dispose() {} };
    },
  });

  const mounting = lab.mount(container);
  lab.dispose();
  for (const resolve of pending) {
    resolve({
      kind: "three-d",
      controls: {},
      renderOnce() {},
      dispose() {
        shellDisposals += 1;
      },
    });
  }
  await mounting;

  assert.equal(shellDisposals, 2);
  assert.equal(buildCount, 0);
  assert.equal(container.children.length, 0);
});

test("return path lab does not resurrect fallbacks after a late scene-build failure", async () => {
  const { createReturnPathLab } = await import("../app/labs/three-d/return-path-lab.js");
  const documentRef = createFakeDocument();
  const container = new FakeNode("div", documentRef);
  const pendingBuilds = [];
  let fallbackCount = 0;
  const lab = createReturnPathLab({
    createShell: async () => ({
      kind: "three-d",
      controls: {},
      renderOnce() {},
      dispose() {},
    }),
    buildScene: () => new Promise((resolve, reject) => {
      pendingBuilds.push({ resolve, reject });
    }),
    renderFallback: () => {
      fallbackCount += 1;
      return { dispose() {} };
    },
  });

  const mounting = lab.mount(container);
  while (pendingBuilds.length < 2) await Promise.resolve();
  lab.dispose();
  for (const pending of pendingBuilds) pending.reject(new Error("late scene failure"));
  await mounting;

  assert.equal(fallbackCount, 0);
  assert.equal(container.children.length, 0);
});

test("return path viewports isolate a failed shell from its successful sibling", async () => {
  const { createReturnPathLab } = await import("../app/labs/three-d/return-path-lab.js");
  const documentRef = createFakeDocument();
  const container = new FakeNode("div", documentRef);
  let shellCount = 0;
  let builtCount = 0;
  let fallbackCount = 0;
  let fallbackDisposeCount = 0;
  const lab = createReturnPathLab({
    createShell: async () => {
      shellCount += 1;
      if (shellCount === 1) throw new Error("continuous renderer failed");
      return {
        kind: "three-d",
        controls: {},
        renderOnce() {},
        dispose() {},
      };
    },
    buildScene: async () => {
      builtCount += 1;
      return { update() {}, dispose() {} };
    },
    renderFallback: () => {
      fallbackCount += 1;
      return {
        dispose() {
          fallbackDisposeCount += 1;
        },
      };
    },
  });

  await lab.mount(container);
  assert.equal(shellCount, 2);
  assert.equal(builtCount, 1);
  assert.equal(fallbackCount, 1);

  lab.dispose();
  assert.equal(fallbackDisposeCount, 1);
});

test("return path controls provide touch targets, focus states, and mobile stacking", async () => {
  const css = await readFile(new URL("../styles/three-d.css", import.meta.url), "utf8");
  const printCss = await readFile(new URL("../styles/print.css", import.meta.url), "utf8");

  assert.match(css, /\.return-path-controls/);
  assert.match(css, /\.return-path-reset[\s\S]*min-height:\s*44px/);
  assert.match(css, /\.return-path-toggle[\s\S]*min-height:\s*44px/);
  assert.match(css, /\.return-path-(?:reset|controls)[\s\S]*:focus-visible/);
  assert.match(css, /@media\s*\(max-width:\s*520px\)[\s\S]*\.return-path-comparison[\s\S]*grid-template-columns:\s*1fr/);
  assert.match(
    printCss,
    /\.return-path-controls[\s\S]*?\{[^}]*display:\s*none\s*!important;/,
  );
});

test("vendored Three return-path scene updates groups and restores the original scene on dispose", async () => {
  const THREE = await import("../vendor/three.module.min.js");
  const {
    buildReturnPathScene,
    createReturnPathModel,
  } = await import("../app/labs/three-d/return-path-lab.js");
  const scene = new THREE.Scene();
  const sentinel = new THREE.Group();
  sentinel.name = "pre-existing-scene-content";
  scene.add(sentinel);
  const shell = {
    kind: "three-d",
    scene,
    renderOnce() {},
  };
  const initialModel = createReturnPathModel({
    frequencyHz: 1e6,
    showE: true,
    showH: true,
    showCurrent: true,
  });
  const controller = await buildReturnPathScene(shell, initialModel.continuous, {
    loadThree: async () => THREE,
  });
  const root = scene.getObjectByName("return-path-learning-model");
  const electric = scene.getObjectByName("return-path-e-field");
  const magnetic = scene.getObjectByName("return-path-h-field");
  const current = scene.getObjectByName("return-path-current");
  const firstCurrentChildren = [...current.children];

  assert.ok(root);
  assert.equal(electric.visible, true);
  assert.equal(magnetic.visible, true);
  assert.equal(current.visible, true);
  assert.ok(firstCurrentChildren.length > 1);

  controller.update(createReturnPathModel({
    frequencyHz: 1e10,
    showE: false,
    showH: false,
    showCurrent: false,
  }).continuous);
  assert.equal(electric.visible, false);
  assert.equal(magnetic.visible, false);
  assert.equal(current.visible, false);
  assert.ok(firstCurrentChildren.every((child) => child.parent === null));
  assert.ok(current.children.length > 1);

  controller.dispose();
  assert.deepEqual(scene.children, [sentinel]);
  assert.equal(scene.background, null);
  assert.equal(electric.children.length, 0);
  assert.equal(magnetic.children.length, 0);
  assert.equal(current.children.length, 0);
  controller.update(initialModel.continuous);
  assert.equal(current.children.length, 0, "disposed controller must ignore late updates");
});

test("the curriculum includes four spatial 3d labs with exact local fallbacks", () => {
  const expected = new Map([
    ["return-path-3d", "assets/lab-fallbacks/return-path-continuous-vs-split.png"],
    ["field-energy-3d", "assets/lab-fallbacks/field-energy.png"],
    ["via-transition-3d", "assets/lab-fallbacks/via-transition.png"],
    ["probe-loop-3d", "assets/lab-fallbacks/probe-loop.png"],
  ]);

  for (const [id, fallback] of expected) {
    const lab = getLab(id);
    assert.equal(lab.kind, "three-d", id);
    assert.equal(lab.fallback?.src, fallback, `${id} fallback`);
    assert.equal(typeof lab.mount, "function", `${id} mount`);
    assert.equal(typeof lab.dispose, "function", `${id} dispose`);
    assert.match(lab.disclaimer, /정성적 학습 모델/, `${id} disclaimer`);
    assert.ok(labIds.includes(id), `${id} registry`);
  }
});

test("field energy model keeps E, H, and E cross H physically oriented", async () => {
  const { createFieldEnergyModel } = await import(
    "../app/labs/three-d/field-energy-lab.js"
  );
  const forward = createFieldEnergyModel({
    phaseDeg: 0,
    showE: true,
    showH: true,
    showPoynting: true,
  });
  const offset = createFieldEnergyModel({
    phaseDeg: 70,
    showE: false,
    showH: true,
    showPoynting: false,
  });

  assert.equal(forward.eField.direction.from, "signal-trace");
  assert.equal(forward.eField.direction.to, "reference-plane");
  assert.equal(forward.hField.direction.axis, "+x");
  assert.equal(forward.poynting.direction, "+x");
  assert.equal(forward.poynting.relationship, "S=E×H");
  assert.equal(forward.layers.e, true);
  assert.equal(offset.layers.e, false);
  assert.equal(offset.layers.poynting, false);
  assert.ok(forward.realPowerTendency > offset.realPowerTendency);
  assert.match(forward.caption, /동상.*진행.*실전력/);
  assert.match(offset.caption, /위상차.*순간.*에너지 흐름/);
  assert.doesNotMatch(forward.caption, /정량.*해석 결과/);
  assert.match(forward.disclaimer, /정성적 학습 모델/);
  assert.match(forward.disclaimer, /정량.*솔버|정량.*해석/);
});

test("field energy average Poynting factor follows cosine through reversal", async () => {
  const {
    createFieldEnergyModel,
    buildFieldEnergyScene,
  } = await import("../app/labs/three-d/field-energy-lab.js");
  const THREE = await import("../vendor/three.module.min.js");
  const aligned = createFieldEnergyModel({ phaseDeg: 0 });
  const quadrature = createFieldEnergyModel({ phaseDeg: 90 });
  const reversed = createFieldEnergyModel({ phaseDeg: 180 });

  assert.ok(Math.abs(aligned.averagePowerFactor - 1) < 1e-12);
  assert.ok(Math.abs(quadrature.averagePowerFactor) < 1e-12);
  assert.ok(Math.abs(reversed.averagePowerFactor + 1) < 1e-12);
  assert.equal(aligned.poynting.direction, "+x");
  assert.equal(quadrature.poynting.direction, "zero-average");
  assert.equal(reversed.poynting.direction, "-x");
  assert.match(aligned.caption, /평균 에너지 흐름.*\+x/);
  assert.match(quadrature.caption, /평균 실전력.*0.*순간.*무효/);
  assert.match(reversed.caption, /평균 에너지 흐름.*-x.*역방향/);
  assert.match(reversed.disclaimer, /평균.*순간.*정성적/);

  const scene = new THREE.Scene();
  const shell = { kind: "three-d", scene, renderOnce() {} };
  const controller = await buildFieldEnergyScene(shell, aligned, {
    loadThree: async () => THREE,
  });
  const vectors = scene.getObjectByName("field-energy-poynting");
  assert.equal(vectors.visible, true);
  assert.equal(vectors.userData.directionX, 1);
  assert.equal(vectors.userData.averageMagnitude, 1);
  assert.equal(
    vectors.children.filter(({ name }) => name === "average-poynting-vector").length,
    3,
  );

  controller.update(quadrature);
  assert.equal(vectors.visible, false);
  assert.equal(vectors.userData.directionX, 0);
  assert.equal(vectors.userData.averageMagnitude, 0);
  assert.equal(vectors.children.length, 0);

  controller.update(reversed);
  assert.equal(vectors.visible, true);
  assert.equal(vectors.userData.directionX, -1);
  assert.equal(vectors.userData.averageMagnitude, 1);
  assert.ok(vectors.children.every(
    ({ userData }) => userData.directionX === -1,
  ));
  controller.dispose();
});

test("field energy scene shares one PCB coordinate transform with E and H geometry", async () => {
  const THREE = await import("../vendor/three.module.min.js");
  const {
    buildFieldEnergyScene,
    createFieldEnergyModel,
  } = await import("../app/labs/three-d/field-energy-lab.js");
  const model = createFieldEnergyModel();
  const scene = new THREE.Scene();
  const shell = { kind: "three-d", scene, renderOnce() {} };
  const controller = await buildFieldEnergyScene(shell, model, {
    loadThree: async () => THREE,
  });
  const trace = scene.getObjectByName("field-energy-trace");
  const plane = scene.getObjectByName("field-energy-reference-plane");
  const electric = scene.getObjectByName("field-energy-e-field");
  const magnetic = scene.getObjectByName("field-energy-h-field");
  const traceBounds = new THREE.Box3().setFromObject(trace);
  const planeBounds = new THREE.Box3().setFromObject(plane);
  const scale = trace.userData.metersToSceneUnits;
  const firstE = electric.children.find(({ name }) => name === "e-field-line");
  const firstH = magnetic.children.find(({ name }) => name === "h-field-line");
  firstH.geometry.computeBoundingBox();
  const hCenter = new THREE.Vector3();
  firstH.geometry.boundingBox.getCenter(hCenter);
  const ePositions = firstE.geometry.getAttribute("position");

  assert.equal(scale, plane.userData.metersToSceneUnits);
  assert.ok(Math.abs(
    traceBounds.min.y - model.eField.dimensions.traceSurfaceYM * scale,
  ) < 1e-6);
  assert.ok(Math.abs(
    planeBounds.max.y - model.eField.dimensions.referenceSurfaceYM * scale,
  ) < 1e-6);
  assert.ok(Math.abs(
    ePositions.getY(0) - traceBounds.min.y,
  ) < 1e-6);
  assert.ok(Math.abs(
    ePositions.getY(ePositions.count - 1) - planeBounds.max.y,
  ) < 1e-6);
  assert.ok(Math.abs(
    hCenter.y - model.hField.currentAxis.originM.y * scale,
  ) < 1e-6);
  assert.ok(Math.abs(
    hCenter.z - model.hField.currentAxis.originM.z * scale,
  ) < 1e-6);
  controller.dispose();
});

test("field scene exposes E and H direction markers and synchronizes the average S label", async () => {
  const THREE = await import("../vendor/three.module.min.js");
  const {
    buildFieldEnergyScene,
    createFieldEnergyLab,
    createFieldEnergyModel,
  } = await import("../app/labs/three-d/field-energy-lab.js");
  const model = createFieldEnergyModel();
  const scene = new THREE.Scene();
  const shell = { kind: "three-d", scene, renderOnce() {} };
  const controller = await buildFieldEnergyScene(shell, model, {
    loadThree: async () => THREE,
  });
  const eMarkers = [];
  const hMarkers = [];
  scene.traverse((object) => {
    if (object.name === "e-direction-marker") eMarkers.push(object);
    if (object.name === "h-direction-marker") hMarkers.push(object);
  });
  assert.equal(eMarkers.length, model.eField.lines.length);
  assert.equal(hMarkers.length, model.hField.lines.length);
  assert.ok(eMarkers.every(
    ({ userData }) => userData.from === "signal-trace"
      && userData.to === "reference-plane",
  ));
  assert.ok(hMarkers.every(
    ({ userData }) => userData.currentAxis === "+x"
      && userData.sense === "positive-rotation-about-x",
  ));
  const markerDirection = (marker) => (
    new THREE.Vector3(0, 1, 0).applyQuaternion(marker.quaternion).normalize()
  );
  const markerIndex = Math.max(
    0,
    Math.floor((model.eField.lines[0].points.length - 1) * 0.55),
  );
  const expectedE = new THREE.Vector3(
    ...Object.values(model.eField.lines[0].points[markerIndex + 1].positionM),
  ).sub(new THREE.Vector3(
    ...Object.values(model.eField.lines[0].points[markerIndex].positionM),
  )).normalize();
  assert.ok(markerDirection(eMarkers[0]).dot(expectedE) > 0.999);
  const hCenter = new THREE.Vector3(
    ...Object.values(model.hField.lines[0].centerM),
  ).multiplyScalar(1000);
  const radial = hMarkers[0].position.clone().sub(hCenter).normalize();
  assert.ok(radial.clone().cross(markerDirection(hMarkers[0])).x > 0.95);

  const documentRef = createFakeDocument();
  const container = new FakeNode("div", documentRef);
  const descriptions = [];
  const lab = createFieldEnergyLab({
    createShell: async (_host, options) => ({
      kind: "fallback",
      controls: {},
      setDescription(value) {
        descriptions.push(value);
      },
      dispose() {},
    }),
  });
  await lab.mount(container);
  const nodes = () => walk(container);
  const phase = nodes().find(
    (node) => node.getAttribute("data-control-id") === "phase",
  );
  const eLabel = () => nodes().find((node) => node.className === "is-e");
  const hLabel = () => nodes().find((node) => node.className === "is-h");
  const sLabel = () => nodes().find((node) => node.className === "is-s");
  assert.match(eLabel().textContent, /^E\(t=0\)/);
  assert.match(hLabel().textContent, /^H\(t=0\).*정방향/);
  assert.equal(sLabel().textContent, "평균 ⟨S⟩ → +x (100%)");
  phase.value = "90";
  phase.dispatchEvent({ type: "input", target: phase, currentTarget: phase });
  assert.equal(hLabel().textContent, "H(t=0)=0");
  assert.equal(sLabel().textContent, "평균 ⟨S⟩=0");
  assert.doesNotMatch(sLabel().textContent, /[+-]x/);
  phase.value = "-90";
  phase.dispatchEvent({ type: "input", target: phase, currentTarget: phase });
  assert.equal(hLabel().textContent, "H(t=0)=0");
  assert.equal(sLabel().textContent, "평균 ⟨S⟩=0");
  phase.value = "180";
  phase.dispatchEvent({ type: "input", target: phase, currentTarget: phase });
  assert.match(hLabel().textContent, /^H\(t=0\).*역방향/);
  assert.equal(sLabel().textContent, "평균 ⟨S⟩ → -x (100%)");
  assert.ok(descriptions.some((value) => /t=0.*H\(t=0\)=0.*평균.*0/.test(value)));
  assert.match(descriptions.at(-1), /t=0.*H.*역방향.*평균.*-x/);
  lab.dispose();
  controller.dispose();
});

test("field phase drives actual t=0 H and average S vectors consistently", async () => {
  const THREE = await import("../vendor/three.module.min.js");
  const {
    buildFieldEnergyScene,
    createFieldEnergyModel,
  } = await import("../app/labs/three-d/field-energy-lab.js");
  const markerDirection = (marker) => (
    new THREE.Vector3(0, 1, 0).applyQuaternion(marker.quaternion).normalize()
  );
  const cases = [
    { phaseDeg: 0, sign: 1, magnitude: 1 },
    { phaseDeg: 60, sign: 1, magnitude: 0.5 },
    { phaseDeg: 90, sign: 0, magnitude: 0 },
    { phaseDeg: 120, sign: -1, magnitude: 0.5 },
    { phaseDeg: 180, sign: -1, magnitude: 1 },
  ];

  for (const expected of cases) {
    const model = createFieldEnergyModel({ phaseDeg: expected.phaseDeg });
    const scene = new THREE.Scene();
    const shell = { kind: "three-d", scene, renderOnce() {} };
    const controller = await buildFieldEnergyScene(shell, model, {
      loadThree: async () => THREE,
    });
    const eMarker = scene.getObjectByName("e-direction-marker");
    const hMarker = scene.getObjectByName("h-direction-marker");
    const hGroup = scene.getObjectByName("field-energy-h-field");
    const hLine = hGroup.children.find(({ name }) => name === "h-field-line");
    const poyntingGroup = scene.getObjectByName("field-energy-poynting");
    const sArrow = scene.getObjectByName("average-poynting-vector");

    assert.equal(eMarker.userData.instantaneousSign, 1);
    assert.equal(eMarker.userData.instantaneousMagnitude, 1);
    assert.equal(hMarker.userData.instantaneousSign, expected.sign);
    assert.ok(
      Math.abs(hMarker.userData.instantaneousMagnitude - expected.magnitude) < 1e-12,
    );
    assert.equal(hMarker.visible, expected.sign !== 0);
    assert.equal(hGroup.visible, expected.sign !== 0);
    assert.ok(
      Math.abs(hGroup.userData.instantaneousIntensity - expected.magnitude) < 1e-12,
    );
    assert.ok(Math.abs(hLine.material.opacity - expected.magnitude) < 1e-12);
    assert.equal(poyntingGroup.visible, expected.sign !== 0);
    if (expected.sign === 0) {
      assert.equal(sArrow, undefined);
    } else {
      const cross = markerDirection(eMarker).cross(markerDirection(hMarker));
      const sDirection = markerDirection(sArrow);
      assert.ok(Math.sign(cross.x) === expected.sign);
      assert.ok(Math.sign(sDirection.x) === expected.sign);
      assert.ok(cross.normalize().dot(sDirection) > 0.999);
      assert.ok(
        Math.abs(sArrow.userData.relativeMagnitude - expected.magnitude) < 1e-12,
      );
    }
    assert.equal(model.instantaneous.tSeconds, 0);
    assert.ok(
      Math.abs(
        model.instantaneous.hFactor - expected.sign * expected.magnitude
      ) < 1e-12,
    );
    assert.match(model.sceneDescription, new RegExp(`${expected.phaseDeg}°`));

    controller.update(createFieldEnergyModel({
      phaseDeg: expected.phaseDeg,
      showH: false,
    }));
    assert.equal(hGroup.visible, false);
    controller.dispose();
  }
});

test("field production fallback keeps its 0 degree picture context while phase summary updates", async () => {
  const { createFieldEnergyLab } = await import(
    "../app/labs/three-d/field-energy-lab.js"
  );
  const documentRef = createFakeDocument({ webGL: false });
  const container = new FakeNode("div", documentRef);
  const lab = createFieldEnergyLab();
  await lab.mount(container);
  const nodes = () => walk(container);
  const image = nodes().find((node) => node.tagName === "IMG");
  const explanation = () => nodes().find(
    (node) => node.className === "three-d-fallback__explanation",
  );
  const phase = nodes().find(
    (node) => node.getAttribute("data-control-id") === "phase",
  );

  assert.match(image.getAttribute("alt"), /0° 기준.*정적 그림/);
  assert.match(explanation().textContent, /0° 기준.*정적 그림/);
  phase.value = "120";
  phase.dispatchEvent({ type: "input", target: phase, currentTarget: phase });
  assert.match(explanation().textContent, /0° 기준.*정적 그림/);
  assert.match(explanation().textContent, /상대 위상 120°.*H.*역방향.*평균.*-x/);
  assert.equal(image.listenerCount("error"), 1);
  assert.equal(image.listenerCount("load"), 1);

  lab.dispose();
  assert.equal(image.listenerCount("error"), 0);
  assert.equal(image.listenerCount("load"), 0);
  assert.equal(container.children.length, 0);
});

test("via transition model separates signal antipads from reference-connected return via", async () => {
  const { createViaTransitionModel } = await import(
    "../app/labs/three-d/via-transition-lab.js"
  );
  const near = createViaTransitionModel({ returnViaDistanceMm: 0.5 });
  const far = createViaTransitionModel({ returnViaDistanceMm: 9 });

  assert.equal(near.signalVia.connection, "signal-layers-only");
  assert.equal(near.signalVia.planeConnection, false);
  assert.ok(near.signalVia.antipads.length >= 2);
  assert.ok(near.signalVia.antipads.every(({ clearanceMm }) => clearanceMm > 0));
  assert.equal(near.returnVia.connection, "reference-planes");
  assert.equal(near.returnVia.planeConnection, true);
  assert.ok(far.loopAreaTendency > near.loopAreaTendency);
  assert.ok(far.discontinuityTendency > near.discontinuityTendency);
  assert.match(far.caption, /9 mm.*리턴 비아.*루프 면적.*불연속/);
  assert.match(far.disclaimer, /정성적 학습 모델/);
});

test("every accepted return-via position keeps its copper and clearance inside the board", async () => {
  const { createViaTransitionModel } = await import(
    "../app/labs/three-d/via-transition-lab.js"
  );
  const lab = getLab("via-transition-3d");
  const distance = lab.controls.find(({ id }) => id === "return-via-distance");
  assert.equal(distance.max, 9);
  for (let value = distance.min; value <= distance.max; value += distance.step) {
    const model = createViaTransitionModel({ returnViaDistanceMm: value });
    const { aabbMm, radiusMm } = model.returnVia;
    const { halfWidthMm, edgeClearanceMm } = model.geometry;
    assert.ok(aabbMm.minZ >= -halfWidthMm + edgeClearanceMm);
    assert.ok(aabbMm.maxZ <= halfWidthMm - edgeClearanceMm);
    assert.ok(
      Math.abs(model.returnVia.positionMm.z) + radiusMm + edgeClearanceMm
        <= halfWidthMm,
    );
  }
  assert.throws(
    () => createViaTransitionModel({ returnViaDistanceMm: 9.5 }),
    /between 0\.5 and 9/,
  );
});

test("via distance aria maximum and readout match the bounded geometry", async () => {
  const { createViaTransitionLab } = await import(
    "../app/labs/three-d/via-transition-lab.js"
  );
  const documentRef = createFakeDocument();
  const container = new FakeNode("div", documentRef);
  const lab = createViaTransitionLab({
    createShell: async () => ({
      kind: "fallback",
      controls: {},
      dispose() {},
    }),
  });
  await lab.mount(container);
  const nodes = walk(container);
  const range = nodes.find(
    (node) => node.getAttribute("data-control-id") === "return-via-distance",
  );
  const readout = nodes.find((node) => node.className === "spatial-lab-readout");
  assert.equal(range.getAttribute("max"), "9");
  range.value = "9";
  range.dispatchEvent({ type: "input", target: range, currentTarget: range });
  assert.equal(range.getAttribute("aria-valuetext"), "9 mm");
  assert.match(readout.textContent, /9 mm/);
  lab.dispose();
});

test("probe loop model grows induced-error tendency with lead length and faster edges", async () => {
  const { createProbeLoopModel } = await import(
    "../app/labs/three-d/probe-loop-lab.js"
  );
  const spring = createProbeLoopModel({ groundLeadLengthMm: 5, riseTimeNs: 5 });
  const longLead = createProbeLoopModel({ groundLeadLengthMm: 120, riseTimeNs: 5 });
  const fastEdge = createProbeLoopModel({ groundLeadLengthMm: 120, riseTimeNs: 0.5 });

  assert.equal(spring.contacts.tip.role, "probe-tip");
  assert.equal(spring.contacts.ground.role, "ground-contact");
  assert.ok(longLead.loopAreaMm2 > spring.loopAreaMm2);
  assert.ok(longLead.inducedErrorTendency > spring.inducedErrorTendency);
  assert.ok(fastEdge.inducedErrorTendency > longLead.inducedErrorTendency);
  assert.equal(spring.preset, "short-spring");
  assert.match(fastEdge.caption, /빠른 에지.*유도 오차/);
  assert.match(fastEdge.safety, /보호접지|대지 공통모드/);
  assert.doesNotMatch(fastEdge.safety, /접지를 제거|스코프를 띄/);
});

test("probe lead length changes its arc while board contacts remain fixed", async () => {
  const THREE = await import("../vendor/three.module.min.js");
  const {
    buildProbeLoopScene,
    createProbeLoopModel,
  } = await import("../app/labs/three-d/probe-loop-lab.js");
  const short = createProbeLoopModel({ groundLeadLengthMm: 5, riseTimeNs: 5 });
  const long = createProbeLoopModel({ groundLeadLengthMm: 150, riseTimeNs: 5 });

  assert.deepEqual(short.contacts, long.contacts);
  assert.deepEqual(short.physicalPathMm[0], short.contacts.tip.positionMm);
  assert.deepEqual(short.physicalPathMm.at(-1), short.contacts.ground.positionMm);
  assert.deepEqual(long.physicalPathMm[0], long.contacts.tip.positionMm);
  assert.deepEqual(long.physicalPathMm.at(-1), long.contacts.ground.positionMm);
  assert.deepEqual(short.displayPath[0], short.contacts.tip.positionMm);
  assert.deepEqual(short.displayPath.at(-1), short.contacts.ground.positionMm);
  assert.deepEqual(long.displayPath[0], long.contacts.tip.positionMm);
  assert.deepEqual(long.displayPath.at(-1), long.contacts.ground.positionMm);
  assert.ok(Math.abs(short.leadPathLengthMm - 5) < 0.02);
  assert.ok(Math.abs(long.leadPathLengthMm - 150) < 0.2);
  assert.ok(long.leadBulgeMm > short.leadBulgeMm);
  assert.ok(long.displayBulge > short.displayBulge);
  assert.ok(long.loopAreaMm2 > short.loopAreaMm2);
  assert.ok(long.inducedErrorTendency > short.inducedErrorTendency);
  assert.ok(long.displayScale > 0 && long.displayScale < 1);
  assert.equal(long.displayMapping, "normalized-saturating-bulge");
  assert.match(long.displayNotice, /표시 형상 축척.*물리 모델/);
  for (const contact of Object.values(short.contacts)) {
    assert.ok(Math.abs(contact.positionMm.x) <= short.board.halfLengthMm);
    assert.ok(Math.abs(contact.positionMm.z) <= short.board.halfWidthMm);
  }

  const scene = new THREE.Scene();
  const shell = { kind: "three-d", scene, renderOnce() {} };
  const controller = await buildProbeLoopScene(shell, long, {
    loadThree: async () => THREE,
  });
  const lead = scene.getObjectByName("probe-ground-lead");
  const positions = lead.geometry.getAttribute("position");
  const first = long.displayPath[0];
  const last = long.displayPath.at(-1);
  assert.deepEqual(
    [positions.getX(0), positions.getY(0), positions.getZ(0)],
    [first.x, first.y, first.z],
  );
  assert.deepEqual(
    [
      positions.getX(positions.count - 1),
      positions.getY(positions.count - 1),
      positions.getZ(positions.count - 1),
    ],
    [last.x, last.y, last.z],
  );
  controller.dispose();
});

test("probe display mapping stays framed while physical length and area remain truthful", async () => {
  const THREE = await import("../vendor/three.module.min.js");
  const { createProbeLoopModel } = await import(
    "../app/labs/three-d/probe-loop-lab.js"
  );
  const camera = new THREE.PerspectiveCamera(38, 16 / 9, 0.1, 300);
  camera.position.set(30, 22, 38);
  camera.lookAt(1, 2, 0);
  camera.updateMatrixWorld();
  camera.updateProjectionMatrix();
  const lengths = [5, 50, 100, 150];
  const models = lengths.map((groundLeadLengthMm) => (
    createProbeLoopModel({ groundLeadLengthMm, riseTimeNs: 5 })
  ));

  for (const [index, model] of models.entries()) {
    assert.ok(Math.abs(model.leadPathLengthMm - lengths[index]) < 0.2);
    assert.deepEqual(model.displayPath[0], model.contacts.tip.positionMm);
    assert.deepEqual(model.displayPath.at(-1), model.contacts.ground.positionMm);
    const projected = [
      ...model.displayPath,
      { x: -model.board.halfLengthMm, y: 0, z: -model.board.halfWidthMm },
      { x: -model.board.halfLengthMm, y: 0, z: model.board.halfWidthMm },
      { x: model.board.halfLengthMm, y: 0, z: -model.board.halfWidthMm },
      { x: model.board.halfLengthMm, y: 0, z: model.board.halfWidthMm },
    ].map(({ x, y, z }) => new THREE.Vector3(x, y, z).project(camera));
    assert.ok(projected.every(
      ({ x, y, z }) => Math.abs(x) <= 1 && Math.abs(y) <= 1 && Math.abs(z) <= 1,
    ));
    if (index > 0) {
      assert.ok(model.displayBulge > models[index - 1].displayBulge);
      assert.ok(model.loopAreaMm2 > models[index - 1].loopAreaMm2);
    }
  }
});

test("probe relative error formatter preserves positive values below one", async () => {
  const { createProbeLoopModel } = await import(
    "../app/labs/three-d/probe-loop-lab.js"
  );
  const model = createProbeLoopModel({
    groundLeadLengthMm: 5,
    riseTimeNs: 20,
  });
  assert.ok(model.inducedErrorTendency > 0 && model.inducedErrorTendency < 1);
  assert.match(model.readout, /상대 유도 오차 경향 0\.2(?:\D|$)/);
  assert.doesNotMatch(model.readout, /상대 유도 오차 경향 0$/);
});

test("each new spatial lab is embedded once in the conceptually matching lesson", async () => {
  const { part06 } = await import("../course/part-06-fields.js");
  const { part07 } = await import("../course/part-07-pcb.js");
  const { part11 } = await import("../course/part-11-measurement.js");
  const placements = [
    [part06, "energy-flow", "field-energy-3d"],
    [part07, "vias-discontinuities", "via-transition-3d"],
    [part11, "probe-grounding", "probe-loop-3d"],
  ];

  for (const [part, lessonId, labId] of placements) {
    const all = part.lessons.flatMap(
      (lesson) => lesson.blocks.flatMap((block) => (
        (block.segments ?? []).map((segment) => ({ lesson, segment }))
      )),
    ).filter(({ segment }) => segment.kind === "lab" && segment.id === labId);
    assert.equal(all.length, 1, labId);
    assert.equal(all[0].lesson.id, lessonId, labId);
    assert.ok(all[0].segment.title.length > 5, labId);
  }
});

test("new spatial labs expose accessible controls and reset defaults on remount", async () => {
  const factories = await Promise.all([
    import("../app/labs/three-d/field-energy-lab.js").then(
      ({ createFieldEnergyLab }) => createFieldEnergyLab,
    ),
    import("../app/labs/three-d/via-transition-lab.js").then(
      ({ createViaTransitionLab }) => createViaTransitionLab,
    ),
    import("../app/labs/three-d/probe-loop-lab.js").then(
      ({ createProbeLoopLab }) => createProbeLoopLab,
    ),
  ]);

  for (const createLab of factories) {
    const documentRef = createFakeDocument();
    const container = new FakeNode("div", documentRef);
    let shellDisposals = 0;
    const lab = createLab({
      createShell: async () => ({
        kind: "fallback",
        controls: { resetView() {} },
        dispose() {
          shellDisposals += 1;
        },
      }),
    });
    const firstCleanup = await lab.mount(container);
    const firstNodes = walk(container);
    const range = firstNodes.find(
      (node) => node.getAttribute("type") === "range",
    );
    const defaultValue = range.value;
    assert.ok(range.getAttribute("aria-valuetext"));
    range.value = range.getAttribute("max");
    range.dispatchEvent({ type: "input", target: range, currentTarget: range });
    assert.ok(range.getAttribute("aria-valuetext"));

    const secondCleanup = await lab.mount(container);
    const secondRange = walk(container).find(
      (node) => node.getAttribute("type") === "range",
    );
    assert.equal(secondRange.value, defaultValue);
    const currentRoot = container.children[0];
    firstCleanup();
    assert.strictEqual(container.children[0], currentRoot);
    secondCleanup();
    assert.equal(container.children.length, 0);
    assert.ok(shellDisposals >= 2);
  }
});

test("new spatial lab async lifecycle disposes late shells without resurrecting content", async () => {
  const { createFieldEnergyLab } = await import(
    "../app/labs/three-d/field-energy-lab.js"
  );
  const documentRef = createFakeDocument();
  const container = new FakeNode("div", documentRef);
  const pending = [];
  let disposedShells = 0;
  let builtScenes = 0;
  const lab = createFieldEnergyLab({
    createShell: () => new Promise((resolve) => pending.push(resolve)),
    buildScene: async () => {
      builtScenes += 1;
      return { update() {}, dispose() {} };
    },
  });

  const mounting = lab.mount(container);
  lab.dispose();
  for (const resolve of pending) {
    resolve({
      kind: "three-d",
      controls: {},
      renderOnce() {},
      dispose() {
        disposedShells += 1;
      },
    });
  }
  await mounting;
  assert.equal(disposedShells, 1);
  assert.equal(builtScenes, 0);
  assert.equal(container.children.length, 0);
});

test("spatial remount owns async resources locally when scene builds finish out of order", async () => {
  const { createFieldEnergyLab } = await import(
    "../app/labs/three-d/field-energy-lab.js"
  );
  for (const staleOutcome of ["resolve", "reject"]) {
    const documentRef = createFakeDocument();
    const container = new FakeNode("div", documentRef);
    const shells = [];
    const pendingBuilds = [];
    const controllers = [];
    const fallbackHosts = [];
    const lab = createFieldEnergyLab({
      createShell: async () => {
        const shell = {
          kind: "three-d",
          controls: {},
          disposed: 0,
          renderOnce() {},
          dispose() {
            this.disposed += 1;
          },
        };
        shells.push(shell);
        return shell;
      },
      buildScene: (shell) => new Promise((resolve, reject) => {
        pendingBuilds.push({ shell, resolve, reject });
      }),
      renderFallback: (host) => {
        fallbackHosts.push(host);
        return { dispose() {} };
      },
    });

    const firstMount = lab.mount(container);
    while (pendingBuilds.length < 1) await Promise.resolve();
    const secondMount = lab.mount(container);
    while (pendingBuilds.length < 2) await Promise.resolve();
    const currentController = {
      disposed: 0,
      updates: 0,
      update() {
        this.updates += 1;
      },
      dispose() {
        this.disposed += 1;
      },
    };
    controllers.push(currentController);
    pendingBuilds[1].resolve(currentController);
    await secondMount;
    const currentRoot = container.children[0];

    if (staleOutcome === "resolve") {
      const staleController = {
        disposed: 0,
        update() {},
        dispose() {
          this.disposed += 1;
        },
      };
      controllers.push(staleController);
      pendingBuilds[0].resolve(staleController);
    } else {
      pendingBuilds[0].reject(new Error("stale scene failed"));
    }
    await firstMount;

    assert.strictEqual(container.children[0], currentRoot, staleOutcome);
    assert.equal(shells[1].disposed, 0, staleOutcome);
    assert.equal(currentController.disposed, 0, staleOutcome);
    assert.ok(currentController.updates >= 1, staleOutcome);
    assert.equal(shells[0].disposed, 1, staleOutcome);
    if (staleOutcome === "resolve") {
      assert.equal(controllers[1].disposed, 1, staleOutcome);
    }
    assert.equal(fallbackHosts.length, 0, staleOutcome);
    lab.dispose();
    assert.equal(shells[1].disposed, 1, staleOutcome);
    assert.equal(currentController.disposed, 1, staleOutcome);
  }
});

test("new spatial lab scene failures fall back independently across instances", async () => {
  const { createViaTransitionLab } = await import(
    "../app/labs/three-d/via-transition-lab.js"
  );
  const documentRef = createFakeDocument();
  const firstContainer = new FakeNode("div", documentRef);
  const secondContainer = new FakeNode("div", documentRef);
  let shellCount = 0;
  let fallbackCount = 0;
  const createLab = () => createViaTransitionLab({
    createShell: async () => {
      shellCount += 1;
      if (shellCount === 1) throw new Error("first renderer failed");
      return {
        kind: "three-d",
        controls: {},
        renderOnce() {},
        dispose() {},
      };
    },
    buildScene: async () => ({ update() {}, dispose() {} }),
    renderFallback: () => {
      fallbackCount += 1;
      return { dispose() {} };
    },
  });
  const first = createLab();
  const second = createLab();

  await Promise.all([first.mount(firstContainer), second.mount(secondContainer)]);
  assert.equal(fallbackCount, 1);
  assert.ok(firstContainer.children.length > 0);
  assert.ok(secondContainer.children.length > 0);
  first.dispose();
  second.dispose();
});

test("spatial direct labels survive scene-shell and fallback host replacement", async () => {
  const { createFieldEnergyLab } = await import(
    "../app/labs/three-d/field-energy-lab.js"
  );
  for (const kind of ["three-d", "fallback"]) {
    const documentRef = createFakeDocument();
    const container = new FakeNode("div", documentRef);
    const lab = createFieldEnergyLab({
      createShell: async (host) => {
        host.replaceChildren(new FakeNode("div", documentRef));
        return {
          kind,
          controls: {},
          renderOnce() {},
          dispose() {},
        };
      },
      buildScene: async () => ({ update() {}, dispose() {} }),
    });
    await lab.mount(container);
    const labels = walk(container).find(
      (node) => node.className === "spatial-lab-labels",
    );
    assert.ok(labels, kind);
    assert.equal(labels.children.length, 3, kind);
    lab.dispose();
  }
});

test("vendored Three via scene cuts signal antipads instead of drawing a plane short", async () => {
  const THREE = await import("../vendor/three.module.min.js");
  const {
    buildViaTransitionScene,
    createViaTransitionModel,
  } = await import("../app/labs/three-d/via-transition-lab.js");
  const scene = new THREE.Scene();
  const shell = { kind: "three-d", scene, renderOnce() {} };
  const controller = await buildViaTransitionScene(
    shell,
    createViaTransitionModel({ returnViaDistanceMm: 2 }),
    { loadThree: async () => THREE },
  );
  const antipadPlanes = [];
  scene.traverse((object) => {
    if (object.name === "reference-plane-with-signal-antipad") {
      antipadPlanes.push(object);
    }
  });

  assert.equal(antipadPlanes.length, 2);
  assert.ok(antipadPlanes.every(
    ({ geometry }) => geometry.type === "ExtrudeGeometry",
  ));
  assert.ok(antipadPlanes.every(
    ({ userData }) => userData.antipadRadiusMm > userData.signalViaRadiusMm,
  ));
  assert.ok(antipadPlanes.every(
    ({ userData }) => userData.signalPlaneConnection === false,
  ));
  controller.dispose();
});

test("vendored Three via scene drives return current from lower to upper plane", async () => {
  const THREE = await import("../vendor/three.module.min.js");
  const {
    buildViaTransitionScene,
    createViaTransitionModel,
  } = await import("../app/labs/three-d/via-transition-lab.js");
  const scene = new THREE.Scene();
  const shell = { kind: "three-d", scene, renderOnce() {} };
  const controller = await buildViaTransitionScene(
    shell,
    createViaTransitionModel({ returnViaDistanceMm: 2 }),
    { loadThree: async () => THREE },
  );
  const arrow = scene.getObjectByName("return-via-current-arrow");
  const direction = new THREE.Vector3(0, 1, 0).applyQuaternion(arrow.quaternion);

  assert.ok(direction.y > 0.999);
  assert.ok(Math.abs(direction.x) < 1e-9);
  assert.ok(Math.abs(direction.z) < 1e-9);
  assert.equal(arrow.userData.direction, "lower-to-upper");
  controller.dispose();
});

test("vendored Three spatial scenes toggle named groups and restore scene state", async () => {
  const THREE = await import("../vendor/three.module.min.js");
  const cases = [
    {
      module: "../app/labs/three-d/field-energy-lab.js",
      builder: "buildFieldEnergyScene",
      model: "createFieldEnergyModel",
      root: "field-energy-learning-model",
      toggle: "field-energy-e-field",
      initial: { showE: true },
      next: { showE: false },
    },
    {
      module: "../app/labs/three-d/via-transition-lab.js",
      builder: "buildViaTransitionScene",
      model: "createViaTransitionModel",
      root: "via-transition-learning-model",
      toggle: "via-transition-return-path",
      initial: { returnViaDistanceMm: 1 },
      next: { returnViaDistanceMm: 9 },
    },
    {
      module: "../app/labs/three-d/probe-loop-lab.js",
      builder: "buildProbeLoopScene",
      model: "createProbeLoopModel",
      root: "probe-loop-learning-model",
      toggle: "probe-loop-measurement-loop",
      initial: { groundLeadLengthMm: 5, riseTimeNs: 5 },
      next: { groundLeadLengthMm: 100, riseTimeNs: 0.5 },
    },
  ];

  for (const item of cases) {
    const module = await import(item.module);
    const scene = new THREE.Scene();
    const sentinel = new THREE.Group();
    scene.background = new THREE.Color(0x123456);
    const originalBackground = scene.background;
    scene.add(sentinel);
    const shell = { kind: "three-d", scene, renderOnce() {} };
    const controller = await module[item.builder](
      shell,
      module[item.model](item.initial),
      { loadThree: async () => THREE },
    );
    const root = scene.getObjectByName(item.root);
    const toggle = scene.getObjectByName(item.toggle);
    assert.ok(root, item.root);
    assert.ok(toggle, item.toggle);
    const oldChildren = [...toggle.children];
    controller.update(module[item.model](item.next));
    assert.ok(oldChildren.every((child) => child.parent === null), item.root);
    assert.ok(toggle.children.length > 0, item.root);
    controller.dispose();
    assert.deepEqual(scene.children, [sentinel], item.root);
    assert.strictEqual(scene.background, originalBackground, item.root);
    controller.update(module[item.model](item.initial));
    assert.equal(root.children.length, 0, item.root);
  }
});

test("new spatial lab styling keeps controls touch sized and honors reduced motion", async () => {
  const css = await readFile(new URL("../styles/three-d.css", import.meta.url), "utf8");
  assert.match(css, /\.spatial-lab-control[\s\S]*min-height:\s*44px/);
  assert.match(css, /\.spatial-lab-reset[\s\S]*min-height:\s*44px/);
  assert.match(css, /\.spatial-lab-controls[\s\S]*:focus-visible/);
  assert.match(
    css,
    /@media\s*\(prefers-reduced-motion:\s*reduce\)[\s\S]*\.spatial-lab/,
  );
  assert.match(
    css,
    /\.spatial-lab-control input\[type="range"\][\s\S]*min-height:\s*44px[\s\S]*height:\s*44px/,
  );
});

test("spatial labs expose one concise polite live region", async () => {
  const factories = await Promise.all([
    import("../app/labs/three-d/field-energy-lab.js").then(
      ({ createFieldEnergyLab }) => createFieldEnergyLab,
    ),
    import("../app/labs/three-d/via-transition-lab.js").then(
      ({ createViaTransitionLab }) => createViaTransitionLab,
    ),
    import("../app/labs/three-d/probe-loop-lab.js").then(
      ({ createProbeLoopLab }) => createProbeLoopLab,
    ),
  ]);
  for (const createLab of factories) {
    const documentRef = createFakeDocument();
    const container = new FakeNode("div", documentRef);
    const lab = createLab({
      createShell: async () => ({
        kind: "fallback",
        controls: {},
        dispose() {},
      }),
    });
    await lab.mount(container);
    const nodes = walk(container);
    const live = nodes.filter(
      (node) => node.getAttribute("aria-live") === "polite",
    );
    const readout = nodes.find(
      (node) => node.className === "spatial-lab-readout",
    );
    assert.equal(live.length, 1);
    assert.equal(live[0].className, "spatial-lab-caption");
    assert.equal(readout.getAttribute("aria-live"), null);
    lab.dispose();
  }
});

test("probe measurement safety note stays visible but outside live regions", async () => {
  const { createProbeLoopLab } = await import(
    "../app/labs/three-d/probe-loop-lab.js"
  );
  const documentRef = createFakeDocument();
  const container = new FakeNode("div", documentRef);
  const lab = createProbeLoopLab({
    createShell: async () => ({
      kind: "fallback",
      controls: {},
      dispose() {},
    }),
  });
  await lab.mount(container);
  const safety = walk(container).find(
    (node) => node.className === "spatial-lab-safety",
  );
  assert.match(safety.textContent, /보호접지.*대지 공통모드/);
  assert.equal(safety.getAttribute("aria-live"), null);
  lab.dispose();
});
