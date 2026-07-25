import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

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

function createFakeDocument({ webGL = false } = {}) {
  const listeners = new Map();
  return {
    hidden: false,
    createElement(tagName) {
      const node = new FakeNode(tagName, this);
      if (tagName === "canvas") {
        node.getContext = () => (webGL ? {} : null);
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
}

function walk(node) {
  return [node, ...node.children.flatMap(walk)];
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
