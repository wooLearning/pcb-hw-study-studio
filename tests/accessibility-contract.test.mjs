import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const readProjectFile = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");

test("reader breakpoints preserve a reachable, bounded learning layout", async () => {
  const [shell, lesson, threeD] = await Promise.all([
    readProjectFile("styles/shell.css"),
    readProjectFile("styles/lesson.css"),
    readProjectFile("styles/three-d.css"),
  ]);

  assert.match(
    shell,
    /@media\s*\(max-width:\s*1180px\)[\s\S]*?\.page-outline\s*\{[^}]*display:\s*none/s,
    "the secondary outline should leave the reading column at tablet widths",
  );
  assert.match(
    shell,
    /@media\s*\(max-width:\s*760px\)[\s\S]*?\.course-rail\s*\{[^}]*position:\s*fixed[^}]*transform:\s*translateX\(-100%\)[\s\S]*?body\.course-open\s+\.course-rail\s*\{[^}]*translateX\(0\)/s,
    "the existing course toggle should reveal a real mobile sheet",
  );
  assert.match(
    shell,
    /@media\s*\(max-width:\s*760px\)[\s\S]*?body\.course-open\s*\{[^}]*overflow:\s*hidden/s,
    "the mobile modal state should prevent background page scrolling",
  );
  assert.match(
    shell,
    /\.reader-shell\s*\{[^}]*overflow-x:\s*(?:clip|hidden)/s,
    "wide descendants must not create page-level horizontal scrolling",
  );
  assert.match(
    shell,
    /\.icon-button,[\s\S]*?\.search-button\s*\{[^}]*min-width:\s*44px[^}]*min-height:\s*44px/s,
    "global controls should meet the minimum touch target",
  );
  assert.match(
    shell,
    /\.studio-brand\s*\{[^}]*min-height:\s*44px/s,
    "the home link should remain a full touch target",
  );
  assert.match(
    shell,
    /\.course-lesson\s*\{[^}]*min-height:\s*44px/s,
    "course links should meet the minimum touch target",
  );
  assert.match(
    lesson,
    /@media\s*\(max-width:\s*520px\)[\s\S]*?\.inline-comparison\s*\{[^}]*grid-template-columns:\s*1fr/s,
    "side-by-side learning comparisons should stack on narrow phones",
  );
  assert.match(
    threeD,
    /@media\s*\(max-width:\s*520px\)[\s\S]*?\.spatial-lab-controls\s*\{[^}]*(?:display:\s*flex|grid-template-columns:\s*repeat)[^}]*flex-wrap:\s*wrap/s,
    "spatial lab controls should remain a compact wrapping row",
  );
});

test("long technical content remains inside bounded containers", async () => {
  const lesson = await readProjectFile("styles/lesson.css");

  for (const selector of ["equation", "formula-line"]) {
    assert.match(
      lesson,
      new RegExp(`\\.${selector}\\s*\\{[^}]*max-width:\\s*100%[^}]*overflow-x:\\s*auto`, "s"),
      `${selector} should scroll locally instead of widening the page`,
    );
  }
  assert.match(
    lesson,
    /\.lesson-references\s+(?:a|small|li)[\s\S]*?\{[^}]*overflow-wrap:\s*anywhere/s,
    "long source titles and URLs should wrap within their cards",
  );
  assert.match(
    lesson,
    /\.lesson-page\s+:focus-visible,[\s\S]*?\.tool-page\s+:focus-visible\s*\{[^}]*outline:\s*3px/s,
    "keyboard focus must remain visible without depending on color alone",
  );
});

test("reduced motion removes nonessential CSS motion while preserving controls", async () => {
  const [shell, lesson, threeD] = await Promise.all([
    readProjectFile("styles/shell.css"),
    readProjectFile("styles/lesson.css"),
    readProjectFile("styles/three-d.css"),
  ]);

  assert.match(
    `${shell}\n${lesson}\n${threeD}`,
    /@media\s*\(prefers-reduced-motion:\s*reduce\)[\s\S]*?animation:\s*none\s*!important/s,
  );
  assert.match(
    threeD,
    /@media\s*\(prefers-reduced-motion:\s*reduce\)[\s\S]*?transition:\s*none\s*!important/s,
  );
  assert.match(
    shell,
    /@media\s*\(prefers-reduced-motion:\s*reduce\)[\s\S]*?html\s*\{[^}]*scroll-behavior:\s*auto/s,
  );
  assert.match(
    threeD,
    /\.three-d-viewport:focus-visible\s*\{[^}]*(?:outline-offset:\s*-\d+px|box-shadow:\s*inset)/s,
    "the viewport focus indicator must render inside its clipping shell",
  );
  assert.match(threeD, /\.three-d-control:focus-visible\s*\{[^}]*outline:/s);
});

class FakeNode {
  constructor(tagName, ownerDocument) {
    this.tagName = tagName.toUpperCase();
    this.ownerDocument = ownerDocument;
    this.children = [];
    this.attributes = new Map();
    this.listeners = new Map();
    this.clientWidth = 640;
    this.clientHeight = 360;
    this.textContent = "";
    this.className = "";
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
    const entries = this.listeners.get(type) ?? new Set();
    entries.add(listener);
    this.listeners.set(type, entries);
  }

  removeEventListener(type, listener) {
    this.listeners.get(type)?.delete(listener);
  }

  getBoundingClientRect() {
    return { width: this.clientWidth, height: this.clientHeight };
  }
}

const walk = (node) => [node, ...node.children.flatMap(walk)];

function createAccessibleSceneHarness({ reducedMotion = false } = {}) {
  const documentListeners = new Map();
  const documentRef = {
    hidden: false,
    createElement(tagName) {
      const node = new FakeNode(tagName, this);
      if (tagName === "canvas") {
        node.getContext = () => ({
          getExtension: () => ({ loseContext() {} }),
        });
      }
      return node;
    },
    addEventListener(type, listener) {
      const entries = documentListeners.get(type) ?? new Set();
      entries.add(listener);
      documentListeners.set(type, entries);
    },
    removeEventListener(type, listener) {
      documentListeners.get(type)?.delete(listener);
    },
  };
  const container = new FakeNode("div", documentRef);
  const motionListeners = new Set();
  const motionQuery = {
    matches: reducedMotion,
    addListener(listener) {
      motionListeners.add(listener);
    },
    removeListener(listener) {
      motionListeners.delete(listener);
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
  let nextFrame = 1;
  const windowRef = {
    devicePixelRatio: 1,
    matchMedia: () => motionQuery,
    requestAnimationFrame(callback) {
      const id = nextFrame++;
      pendingFrames.set(id, callback);
      return id;
    },
    cancelAnimationFrame(id) {
      pendingFrames.delete(id);
    },
  };

  class Scene {
    traverse() {}
  }
  class PerspectiveCamera {
    constructor() {
      this.position = { set() {} };
    }
    lookAt() {}
    updateProjectionMatrix() {}
  }
  class WebGLRenderer {
    constructor() {
      this.domElement = documentRef.createElement("canvas");
      this.renderCount = 0;
    }
    setPixelRatio() {}
    setSize() {}
    render() {
      this.renderCount += 1;
    }
    dispose() {}
    forceContextLoss() {}
  }
  class ResizeObserver {
    constructor(callback) {
      this.callback = callback;
    }
    observe() {}
    disconnect() {}
  }
  class IntersectionObserver {
    constructor(callback) {
      this.callback = callback;
    }
    observe() {}
    disconnect() {}
  }

  return {
    container,
    documentRef,
    motionQuery,
    pendingFrames,
    three: { Scene, PerspectiveCamera, WebGLRenderer },
    environment: {
      document: documentRef,
      window: windowRef,
      ResizeObserver,
      IntersectionObserver,
    },
  };
}

test("3d scene makes each viewport the single uniquely described interactive object", async () => {
  const { createSceneShell } = await import("../app/labs/three-d/scene-shell.js");
  const harness = createAccessibleSceneHarness();
  const shell = await createSceneShell(harness.container, {
    loadThree: async () => harness.three,
    environment: harness.environment,
    autoStart: true,
    label: "마이크로스트립 장 에너지 3D 모델",
    description: "전기장과 자기장 방향을 키보드로 돌려 확인합니다.",
    fallback: {
      explanation: "파란 전기장, 주황 자기장, 녹색 포인팅 벡터가 에너지 흐름을 설명합니다.",
    },
  });
  const nodes = walk(harness.container);
  const viewport = nodes.find((node) => node.className === "three-d-viewport");
  const canvas = nodes.find((node) => node.tagName === "CANVAS");
  const instructions = nodes.find((node) => node.className === "three-d-description");
  const fallbackText = nodes.find((node) => node.className === "three-d-text-fallback");
  const describedIds = viewport?.getAttribute("aria-describedby")?.split(/\s+/) ?? [];

  assert.equal(shell.kind, "three-d");
  assert.equal(viewport?.getAttribute("role"), "group");
  assert.equal(viewport?.getAttribute("aria-label"), "마이크로스트립 장 에너지 3D 모델");
  assert.deepEqual(
    new Set(describedIds),
    new Set([instructions?.getAttribute("id"), fallbackText?.getAttribute("id")]),
  );
  assert.equal(canvas?.getAttribute("aria-hidden"), "true");
  assert.equal(canvas?.getAttribute("role"), null);
  assert.equal(canvas?.getAttribute("aria-label"), null);
  assert.equal(canvas?.getAttribute("aria-describedby"), null);
  assert.equal(canvas?.getAttribute("tabindex"), null);
  assert.ok(fallbackText?.textContent.includes("포인팅 벡터"));

  const secondContainer = new FakeNode("div", harness.documentRef);
  const second = await createSceneShell(secondContainer, {
    loadThree: async () => harness.three,
    environment: harness.environment,
    label: "두 번째 3D 모델",
    description: "두 번째 조작 안내",
    fallback: { explanation: "두 번째 개념 설명" },
  });
  const secondNodes = walk(secondContainer);
  const secondViewport = secondNodes.find((node) => node.className === "three-d-viewport");
  const secondDescribedIds = secondViewport.getAttribute("aria-describedby").split(/\s+/);
  assert.equal(new Set([...describedIds, ...secondDescribedIds]).size, 4);

  assert.equal(harness.motionQuery.listenerCount(), 2);
  assert.equal(harness.pendingFrames.size, 1);

  harness.motionQuery.trigger(true);
  assert.equal(harness.pendingFrames.size, 0, "reduced motion should stop continuous frames");
  const renderCount = shell.renderer.renderCount;
  shell.controls.rotateBy(0.1);
  assert.ok(shell.renderer.renderCount > renderCount, "manual interaction should still render");
  assert.equal(harness.pendingFrames.size, 0, "manual interaction must not restart animation");

  second.dispose();
  assert.equal(harness.motionQuery.listenerCount(), 1);
  shell.dispose();
  assert.equal(harness.motionQuery.listenerCount(), 0);
  assert.equal(harness.pendingFrames.size, 0);
});

test("an initially reduced-motion scene renders once without scheduling frame churn", async () => {
  const { createSceneShell } = await import("../app/labs/three-d/scene-shell.js");
  const harness = createAccessibleSceneHarness({ reducedMotion: true });
  const shell = await createSceneShell(harness.container, {
    loadThree: async () => harness.three,
    environment: harness.environment,
    autoStart: true,
  });

  assert.equal(shell.kind, "three-d");
  assert.ok(shell.renderer.renderCount >= 1, "the static visual should still render");
  assert.equal(harness.pendingFrames.size, 0);
  shell.setAnimating(true);
  assert.equal(harness.pendingFrames.size, 0);

  shell.dispose();
  assert.equal(harness.motionQuery.listenerCount(), 0);
});
