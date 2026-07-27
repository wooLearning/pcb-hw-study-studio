import { renderStaticFallback } from "./static-fallback.js";

const DEFAULT_FALLBACK = Object.freeze({
  alt: "3D 학습 장면의 정적 설명",
  explanation: "현재 환경에서는 3D 장면 대신 같은 개념을 설명하는 정적 자료를 표시합니다.",
});

const DEFAULT_VIEW = Object.freeze({
  position: [5.4, 4.2, 7.2],
  target: [0, 0, 0],
  fov: 38,
  near: 0.05,
  far: 200,
});

const webGLSupportedDocuments = new WeakSet();
let sceneSequence = 0;

function loadVendoredThree() {
  return import("../../../vendor/three.module.min.js");
}

function noop() {}

function createFallbackShell(container, fallback) {
  const fallbackOptions = { ...DEFAULT_FALLBACK, ...fallback };
  const result = renderStaticFallback(container, fallbackOptions);
  const controls = Object.freeze({
    rotateBy: noop,
    zoomBy: noop,
    resetView: noop,
    getViewState: () => null,
    setViewState: noop,
  });

  return {
    kind: "fallback",
    scene: null,
    camera: null,
    renderer: null,
    controls,
    setDescription(value) {
      result.setDescription(
        `${fallbackOptions.explanation} 현재 조절 상태: ${String(value ?? "")}`,
      );
    },
    setAnimating: noop,
    renderOnce: noop,
    dispose: result.dispose,
  };
}

function requireContainer(container) {
  if (!container || typeof container.replaceChildren !== "function") {
    throw new TypeError("createSceneShell requires a DOM container");
  }
}

function releaseProbeContext(context) {
  try {
    context?.getExtension?.("WEBGL_lose_context")?.loseContext?.();
  } catch {
    // Capability detection must not fail because a driver rejects explicit context loss.
  }
}

export function supportsWebGL(documentRef = globalThis.document) {
  if (!documentRef?.createElement) return false;
  if (webGLSupportedDocuments.has(documentRef)) return true;

  let context = null;
  try {
    const canvas = documentRef.createElement("canvas");
    for (const kind of ["webgl2", "webgl", "experimental-webgl"]) {
      try {
        context = canvas.getContext?.(kind, { failIfMajorPerformanceCaveat: true }) ?? null;
      } catch {
        context = null;
      }
      if (context) break;
    }
  } catch {
    return false;
  }

  if (!context) return false;
  releaseProbeContext(context);
  webGLSupportedDocuments.add(documentRef);
  return true;
}

function visitTextures(value, textures, visited) {
  if (!value || (typeof value !== "object" && typeof value !== "function")) return;
  if (visited.has(value)) return;
  visited.add(value);

  if (value.isTexture && typeof value.dispose === "function") {
    textures.add(value);
    return;
  }

  if (Array.isArray(value)) {
    for (const item of value) visitTextures(item, textures, visited);
    return;
  }

  for (const item of Object.values(value)) {
    visitTextures(item, textures, visited);
  }
}

function safelyDispose(resources) {
  for (const resource of resources) {
    try {
      resource.dispose();
    } catch {
      // Continue releasing sibling GPU resources after one driver-level failure.
    }
  }
}

export function disposeSceneResources(scene) {
  if (!scene) return;

  const geometries = new Set();
  const materials = new Set();
  const textures = new Set();
  const visited = new Set();

  const collect = (object) => {
    if (object?.geometry?.dispose) geometries.add(object.geometry);
    const objectMaterials = Array.isArray(object?.material) ? object.material : [object?.material];
    for (const material of objectMaterials) {
      if (!material?.dispose) continue;
      materials.add(material);
      visitTextures(material, textures, visited);
    }
  };

  try {
    scene.traverse?.(collect);
  } catch {
    // Dispose resources already collected from a partially constructed scene.
  }
  visitTextures(scene.background, textures, visited);
  visitTextures(scene.environment, textures, visited);

  safelyDispose(textures);
  safelyDispose(materials);
  safelyDispose(geometries);
}

function createCleanupStack() {
  const callbacks = [];
  let active = true;

  return {
    defer(callback) {
      if (!active) throw new Error("cannot register cleanup after disposal");
      callbacks.push(callback);
    },
    run() {
      if (!active) return;
      active = false;
      while (callbacks.length) {
        try {
          callbacks.pop()();
        } catch {
          // Transaction rollback is best-effort and always advances to older resources.
        }
      }
    },
  };
}

function createButton(documentRef, label, text) {
  const button = documentRef.createElement("button");
  button.className = "three-d-control";
  button.setAttribute("type", "button");
  button.setAttribute("aria-label", label);
  button.textContent = text;
  return button;
}

function normalizedView(view = {}) {
  return {
    position: view.position ?? DEFAULT_VIEW.position,
    target: view.target ?? DEFAULT_VIEW.target,
    fov: view.fov ?? DEFAULT_VIEW.fov,
    near: view.near ?? DEFAULT_VIEW.near,
    far: view.far ?? DEFAULT_VIEW.far,
  };
}

function getEnvironment(container, overrides = {}) {
  const windowRef = overrides.window ?? globalThis.window ?? globalThis;
  return {
    documentRef: overrides.document ?? container.ownerDocument ?? globalThis.document,
    windowRef,
    ResizeObserverClass: overrides.ResizeObserver ?? globalThis.ResizeObserver,
    IntersectionObserverClass: overrides.IntersectionObserver ?? globalThis.IntersectionObserver,
    requestFrame: overrides.requestAnimationFrame
      ?? windowRef.requestAnimationFrame?.bind(windowRef)
      ?? globalThis.requestAnimationFrame?.bind(globalThis),
    cancelFrame: overrides.cancelAnimationFrame
      ?? windowRef.cancelAnimationFrame?.bind(windowRef)
      ?? globalThis.cancelAnimationFrame?.bind(globalThis),
  };
}

function initializeSceneShell({
  container,
  options,
  environment,
  THREE,
  renderer,
  cleanup,
}) {
  cleanup.defer(() => {
    try {
      renderer.dispose();
    } finally {
      renderer.forceContextLoss?.();
    }
  });

  const view = normalizedView(options.view);
  const scene = new THREE.Scene();
  cleanup.defer(() => disposeSceneResources(scene));
  const camera = new THREE.PerspectiveCamera(view.fov, 1, view.near, view.far);
  const { documentRef, windowRef } = environment;
  const [targetX, targetY, targetZ] = view.target;
  const initialOffset = {
    x: view.position[0] - targetX,
    y: view.position[1] - targetY,
    z: view.position[2] - targetZ,
  };
  const initialDistance = Math.max(
    0.25,
    Math.hypot(initialOffset.x, initialOffset.y, initialOffset.z),
  );
  const initialOrbit = {
    azimuth: Math.atan2(initialOffset.x, initialOffset.z),
    polar: Math.acos(Math.max(-1, Math.min(1, initialOffset.y / initialDistance))),
    distance: initialDistance,
  };
  const orbit = { ...initialOrbit };

  const root = documentRef.createElement("section");
  cleanup.defer(() => root.remove());
  root.className = "three-d-shell";
  const viewport = documentRef.createElement("div");
  viewport.className = "three-d-viewport";
  viewport.setAttribute("tabindex", "0");
  viewport.setAttribute("role", "group");
  const accessibleLabel = options.label
    ?? "3D 장면. 방향키로 회전하고 더하기와 빼기로 확대하거나 축소합니다.";
  viewport.setAttribute(
    "aria-label",
    accessibleLabel,
  );

  const descriptionId = `three-d-description-${++sceneSequence}`;
  const fallbackDescriptionId = `${descriptionId}-fallback`;
  const description = documentRef.createElement("p");
  description.className = "three-d-description";
  description.setAttribute("id", descriptionId);
  description.textContent = options.description
    ?? "드래그하거나 방향키를 사용해 시점을 바꾸고, 휠 또는 확대·축소 버튼으로 거리를 조절할 수 있습니다.";
  const fallbackDescription = documentRef.createElement("p");
  fallbackDescription.className = "three-d-text-fallback";
  fallbackDescription.setAttribute("id", fallbackDescriptionId);
  fallbackDescription.textContent = {
    ...DEFAULT_FALLBACK,
    ...options.fallback,
  }.explanation;
  viewport.setAttribute("aria-describedby", descriptionId);
  renderer.domElement.setAttribute?.("role", "img");
  renderer.domElement.setAttribute?.("aria-label", accessibleLabel);
  renderer.domElement.setAttribute?.(
    "aria-describedby",
    `${descriptionId} ${fallbackDescriptionId}`,
  );
  renderer.domElement.setAttribute?.("tabindex", "-1");
  viewport.append(renderer.domElement);

  const controlBar = documentRef.createElement("div");
  controlBar.className = "three-d-controls";
  controlBar.setAttribute("role", "toolbar");
  controlBar.setAttribute("aria-label", "3D 시점 조절");
  const rotateLeft = createButton(documentRef, "왼쪽으로 회전", "↶");
  const rotateRight = createButton(documentRef, "오른쪽으로 회전", "↷");
  const zoomIn = createButton(documentRef, "확대", "+");
  const zoomOut = createButton(documentRef, "축소", "−");
  const reset = createButton(documentRef, "기본 시점으로 초기화", "시점 초기화");
  controlBar.append(rotateLeft, rotateRight, zoomIn, zoomOut, reset);
  root.append(viewport, controlBar, description, fallbackDescription);
  container.replaceChildren(root);

  const devicePixelRatio = windowRef.devicePixelRatio ?? globalThis.devicePixelRatio ?? 1;
  renderer.setPixelRatio?.(Math.min(devicePixelRatio, 2));

  let disposed = false;
  let animating = Boolean(options.autoStart);
  let pageVisible = !documentRef.hidden;
  let inViewport = true;
  let reducedMotion = false;
  let frameId = null;
  let lastFrameTime = 0;
  let dragging = false;
  let previousPointer = null;
  const listeners = [];

  cleanup.defer(() => {
    for (const [target, type, listener, listenerOptions] of listeners.splice(0)) {
      target?.removeEventListener?.(type, listener, listenerOptions);
    }
  });

  const listen = (target, type, listener, listenerOptions) => {
    target?.addEventListener?.(type, listener, listenerOptions);
    listeners.push([target, type, listener, listenerOptions]);
  };

  const applyCamera = () => {
    const sinPolar = Math.sin(orbit.polar);
    camera.position.set(
      targetX + orbit.distance * sinPolar * Math.sin(orbit.azimuth),
      targetY + orbit.distance * Math.cos(orbit.polar),
      targetZ + orbit.distance * sinPolar * Math.cos(orbit.azimuth),
    );
    camera.lookAt(targetX, targetY, targetZ);
  };

  const renderOnce = () => {
    if (disposed) return;
    applyCamera();
    renderer.render(scene, camera);
  };

  const shouldAnimate = () => (
    !disposed && animating && pageVisible && inViewport && !reducedMotion
  );

  const stopFrame = () => {
    if (frameId === null) return;
    environment.cancelFrame?.(frameId);
    frameId = null;
  };
  cleanup.defer(stopFrame);

  const runFrame = (time = 0) => {
    frameId = null;
    if (!shouldAnimate()) return;
    const delta = lastFrameTime ? Math.min((time - lastFrameTime) / 1000, 0.1) : 0;
    lastFrameTime = time;
    options.onFrame?.({ time, delta, scene, camera, renderer });
    renderOnce();
    if (shouldAnimate()) frameId = environment.requestFrame?.(runFrame) ?? null;
  };

  const syncAnimation = () => {
    if (!shouldAnimate()) {
      stopFrame();
      lastFrameTime = 0;
      return;
    }
    if (frameId === null) frameId = environment.requestFrame?.(runFrame) ?? null;
  };

  const resize = () => {
    if (disposed) return;
    const rect = viewport.getBoundingClientRect?.();
    const width = Math.max(1, Math.round(rect?.width || viewport.clientWidth || 1));
    const height = Math.max(1, Math.round(rect?.height || viewport.clientHeight || width * 0.5625));
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    renderOnce();
  };

  const rotateBy = (azimuthDelta = 0, polarDelta = 0) => {
    orbit.azimuth += Number(azimuthDelta) || 0;
    orbit.polar = Math.max(
      0.12,
      Math.min(Math.PI - 0.12, orbit.polar + (Number(polarDelta) || 0)),
    );
    renderOnce();
    options.onViewChange?.(getViewState());
  };

  const zoomBy = (amount = 0) => {
    const scale = Math.exp(Number(amount) || 0);
    orbit.distance = Math.max(
      initialDistance * 0.24,
      Math.min(initialDistance * 4.5, orbit.distance * scale),
    );
    renderOnce();
    options.onViewChange?.(getViewState());
  };

  const resetView = () => {
    Object.assign(orbit, initialOrbit);
    renderOnce();
    options.onViewChange?.(getViewState());
  };

  function getViewState() {
    return Object.freeze({
      azimuth: orbit.azimuth,
      polar: orbit.polar,
      distance: orbit.distance,
    });
  }

  const setViewState = (next, { notify = false } = {}) => {
    if (!next || typeof next !== "object") return;
    const azimuth = Number(next.azimuth);
    const polar = Number(next.polar);
    const distance = Number(next.distance);
    if (![azimuth, polar, distance].every(Number.isFinite)) return;
    orbit.azimuth = azimuth;
    orbit.polar = Math.max(0.12, Math.min(Math.PI - 0.12, polar));
    orbit.distance = Math.max(
      initialDistance * 0.24,
      Math.min(initialDistance * 4.5, distance),
    );
    renderOnce();
    if (notify) options.onViewChange?.(getViewState());
  };

  const controls = Object.freeze({
    rotateBy,
    zoomBy,
    resetView,
    getViewState,
    setViewState,
  });

  listen(rotateLeft, "click", () => rotateBy(-0.18));
  listen(rotateRight, "click", () => rotateBy(0.18));
  listen(zoomIn, "click", () => zoomBy(-0.16));
  listen(zoomOut, "click", () => zoomBy(0.16));
  listen(reset, "click", resetView);

  listen(viewport, "keydown", (event) => {
    const actions = {
      ArrowLeft: () => rotateBy(-0.12),
      ArrowRight: () => rotateBy(0.12),
      ArrowUp: () => rotateBy(0, -0.1),
      ArrowDown: () => rotateBy(0, 0.1),
      "+": () => zoomBy(-0.14),
      "=": () => zoomBy(-0.14),
      "-": () => zoomBy(0.14),
      _: () => zoomBy(0.14),
      r: resetView,
      R: resetView,
    };
    const action = actions[event.key];
    if (!action) return;
    event.preventDefault?.();
    action();
  });

  listen(viewport, "wheel", (event) => {
    event.preventDefault?.();
    zoomBy(Math.sign(event.deltaY || 0) * 0.12);
  }, { passive: false });

  listen(viewport, "pointerdown", (event) => {
    if (event.button !== undefined && event.button !== 0) return;
    dragging = true;
    previousPointer = { x: event.clientX ?? 0, y: event.clientY ?? 0 };
    viewport.setPointerCapture?.(event.pointerId);
  });
  listen(viewport, "pointermove", (event) => {
    if (!dragging || !previousPointer) return;
    const next = { x: event.clientX ?? 0, y: event.clientY ?? 0 };
    rotateBy((next.x - previousPointer.x) * 0.008, (next.y - previousPointer.y) * 0.008);
    previousPointer = next;
  });
  const finishPointer = (event) => {
    if (!dragging) return;
    dragging = false;
    previousPointer = null;
    if (viewport.hasPointerCapture?.(event.pointerId)) {
      viewport.releasePointerCapture?.(event.pointerId);
    }
  };
  listen(viewport, "pointerup", finishPointer);
  listen(viewport, "pointercancel", finishPointer);

  const visibilityHandler = () => {
    pageVisible = !documentRef.hidden;
    syncAnimation();
    if (pageVisible) renderOnce();
  };
  listen(documentRef, "visibilitychange", visibilityHandler);

  if (environment.ResizeObserverClass) {
    const resizeObserver = new environment.ResizeObserverClass(resize);
    cleanup.defer(() => resizeObserver.disconnect());
    resizeObserver.observe(viewport);
  } else {
    listen(windowRef, "resize", resize);
  }

  if (environment.IntersectionObserverClass) {
    const intersectionObserver = new environment.IntersectionObserverClass((entries) => {
      const entry = entries.find((item) => item.target === root) ?? entries[0];
      inViewport = Boolean(entry?.isIntersecting && entry.intersectionRatio > 0);
      syncAnimation();
      if (inViewport) renderOnce();
    }, { rootMargin: "80px 0px", threshold: 0.01 });
    cleanup.defer(() => intersectionObserver.disconnect());
    intersectionObserver.observe(root);
  }

  const motionQuery = windowRef.matchMedia?.("(prefers-reduced-motion: reduce)");
  if (motionQuery) {
    reducedMotion = Boolean(motionQuery.matches);
    const motionHandler = (event) => {
      reducedMotion = Boolean(event.matches);
      syncAnimation();
      renderOnce();
    };
    if (typeof motionQuery.addEventListener === "function") {
      listen(motionQuery, "change", motionHandler);
    } else if (typeof motionQuery.addListener === "function") {
      motionQuery.addListener(motionHandler);
      cleanup.defer(() => motionQuery.removeListener?.(motionHandler));
    }
  }

  applyCamera();
  resize();
  syncAnimation();

  const dispose = () => {
    if (disposed) return;
    disposed = true;
    cleanup.run();
  };

  return {
    kind: "three-d",
    scene,
    camera,
    renderer,
    controls,
    setDescription(value) {
      description.textContent = String(value ?? "");
    },
    setAnimating(next) {
      animating = Boolean(next);
      syncAnimation();
      if (!animating) renderOnce();
    },
    renderOnce,
    dispose,
  };
}

export async function createSceneShell(container, options = {}) {
  requireContainer(container);

  const environment = getEnvironment(container, options.environment);
  const fallback = options.fallback ?? DEFAULT_FALLBACK;

  if (!supportsWebGL(environment.documentRef)) {
    return createFallbackShell(container, fallback);
  }

  const cleanup = createCleanupStack();
  try {
    const THREE = await (options.loadThree ?? loadVendoredThree)();
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    return initializeSceneShell({
      container,
      options,
      environment,
      THREE,
      renderer,
      cleanup,
    });
  } catch {
    cleanup.run();
    return createFallbackShell(container, fallback);
  }
}
