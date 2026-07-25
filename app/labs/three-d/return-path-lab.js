import { createFieldLoops, createReturnCurrentProfile } from "./field-lines.js";
import { createPcbStack } from "./pcb-geometry.js";
import { createSceneShell } from "./scene-shell.js";
import { renderStaticFallback } from "./static-fallback.js";

const FALLBACK = Object.freeze({
  src: "assets/lab-fallbacks/return-path-continuous-vs-split.png",
  alt: "연속 기준면과 분할 기준면에서 신호 전류와 귀환 전류가 만드는 루프 비교",
  explanation: "왼쪽 연속 기준면에서는 귀환 전류가 신호선 바로 아래에 집중되고, 오른쪽 분할 기준면에서는 슬롯을 피해 우회하여 더 큰 전류 루프를 만듭니다.",
});

const DISCLAIMER = "정성적 학습 모델: 장선과 전류 분포는 공간 관계를 비교하기 위한 개념도이며, 실제 보드의 재료·경계조건을 푼 정량 전자기 해석 결과가 아닙니다.";

const CONTROL_DEFINITIONS = Object.freeze([
  Object.freeze({
    id: "frequency",
    type: "range",
    label: "주파수",
    min: 6,
    max: 10,
    step: 0.05,
    value: 8,
    unit: "Hz",
    scale: "log10",
  }),
  Object.freeze({
    id: "show-e",
    type: "checkbox",
    label: "E장",
    value: true,
    unit: "",
  }),
  Object.freeze({
    id: "show-h",
    type: "checkbox",
    label: "H장",
    value: true,
    unit: "",
  }),
  Object.freeze({
    id: "show-current",
    type: "checkbox",
    label: "전류",
    value: true,
    unit: "",
  }),
  Object.freeze({
    id: "reset-view",
    type: "button",
    label: "두 시점 초기화",
    unit: "",
  }),
]);

const DEFAULT_STATE = Object.freeze({
  frequencyHz: 1e8,
  showE: true,
  showH: true,
  showCurrent: true,
});

const COLORS = Object.freeze({
  background: 0xf7f8fb,
  trace: 0x8b5a2b,
  plane: 0x9aa6b2,
  dielectric: 0xdbeafe,
  e: 0x2563eb,
  h: 0xd97706,
  signalCurrent: 0x005bb5,
  returnCurrent: 0xea7a16,
});

let labSequence = 0;

function formatFrequency(frequencyHz) {
  if (frequencyHz >= 1e9) {
    return `${Number((frequencyHz / 1e9).toPrecision(3))} GHz`;
  }
  return `${Number((frequencyHz / 1e6).toPrecision(3))} MHz`;
}

function normalizedState(state = {}) {
  const frequencyHz = Number(state.frequencyHz ?? DEFAULT_STATE.frequencyHz);
  if (!Number.isFinite(frequencyHz) || frequencyHz < 1e6 || frequencyHz > 1e10) {
    throw new TypeError("frequencyHz must be finite and between 1 MHz and 10 GHz");
  }
  return {
    frequencyHz,
    showE: state.showE ?? DEFAULT_STATE.showE,
    showH: state.showH ?? DEFAULT_STATE.showH,
    showCurrent: state.showCurrent ?? DEFAULT_STATE.showCurrent,
  };
}

function fieldDimensions(stack) {
  return {
    lengthM: stack.dimensions.lengthM,
    widthM: stack.dimensions.widthM,
    traceWidthM: stack.dimensions.traceWidthM,
    traceThicknessM: stack.dimensions.copperThicknessM,
    traceSurfaceYM:
      stack.trace.geometry.centerM.y - stack.trace.geometry.sizeM.y / 2,
    referenceSurfaceYM:
      stack.referencePlane.geometry.centerM.y
      + stack.referencePlane.geometry.sizeM.y / 2,
    originM: stack.coordinateSystem.originM,
    currentCenterM: stack.trace.geometry.centerM,
    samples: 28,
  };
}

function bendElectricFieldToSplitCopper(field, stack) {
  const gapHalfM = stack.splitPlane.gap.widthM / 2;
  const landingXM = gapHalfM + stack.dimensions.traceWidthM * 0.35;
  return {
    ...field,
    label: `${field.label} · 분할 가장자리 종단`,
    lines: field.lines.map((line, index) => {
      const startZ = line.points[0].positionM.z;
      const direction = startZ === 0 ? (index % 2 === 0 ? -1 : 1) : Math.sign(startZ);
      return {
        ...line,
        endSurface: direction < 0 ? "reference-plane-left" : "reference-plane-right",
        points: line.points.map((point, pointIndex) => {
          const progress = pointIndex / (line.points.length - 1);
          return {
            ...point,
            positionM: {
              ...point.positionM,
              x: direction * landingXM * progress ** 1.7,
            },
          };
        }),
      };
    }),
  };
}

function createPartialSlotGeometry(stack) {
  const halfLengthM = stack.dimensions.lengthM / 2;
  const halfWidthM = stack.dimensions.widthM / 2;
  const gapWidthM = stack.splitPlane.gap.widthM;
  const gapHalfM = gapWidthM / 2;
  const startZM = -halfWidthM;
  const endZM = halfWidthM * 0.6;
  const copperThicknessM = stack.dimensions.copperThicknessM;
  const sideLengthM = halfLengthM - gapHalfM;
  const sideCenterXM = gapHalfM + sideLengthM / 2;
  const bridgeDepthM = halfWidthM - endZM;

  return {
    topology: "partial-slot",
    extents: { halfLengthM, halfWidthM },
    slot: { gapHalfM, startZM, endZM },
    primitives: [
      {
        id: "slot-plane-left",
        role: "reference-plane-left",
        geometry: {
          kind: "box",
          centerM: { x: -sideCenterXM, y: 0, z: 0 },
          sizeM: {
            x: sideLengthM,
            y: copperThicknessM,
            z: stack.dimensions.widthM,
          },
        },
      },
      {
        id: "slot-plane-right",
        role: "reference-plane-right",
        geometry: {
          kind: "box",
          centerM: { x: sideCenterXM, y: 0, z: 0 },
          sizeM: {
            x: sideLengthM,
            y: copperThicknessM,
            z: stack.dimensions.widthM,
          },
        },
      },
      {
        id: "slot-end-bridge",
        role: "slot-end-bridge",
        geometry: {
          kind: "box",
          centerM: {
            x: 0,
            y: 0,
            z: endZM + bridgeDepthM / 2,
          },
          sizeM: {
            x: gapWidthM,
            y: copperThicknessM,
            z: bridgeDepthM,
          },
        },
      },
    ],
  };
}

export function createReturnPathModel(state = DEFAULT_STATE) {
  const normalized = normalizedState(state);
  const continuousStack = createPcbStack({ splitPlane: false });
  const splitStack = createPcbStack({ splitPlane: true });
  const profile = createReturnCurrentProfile({
    frequencyHz: normalized.frequencyHz,
    widthM: continuousStack.dimensions.widthM,
    sampleCount: 41,
  });
  const continuousDimensions = fieldDimensions(continuousStack);
  const splitDimensions = fieldDimensions(splitStack);
  const splitElectricField = bendElectricFieldToSplitCopper(
    createFieldLoops({
      kind: "E",
      count: 7,
      dimensions: splitDimensions,
    }),
    splitStack,
  );
  const referenceGeometry = createPartialSlotGeometry(splitStack);
  const boardHalfLengthM = referenceGeometry.extents.halfLengthM;
  const detourOffsetM = (
    referenceGeometry.slot.endZM + referenceGeometry.extents.halfWidthM
  ) / 2;
  const gapHalfM = referenceGeometry.slot.gapHalfM;
  const returnDetourM = [
    { x: boardHalfLengthM * 0.8, y: 0.00012, z: 0 },
    { x: gapHalfM * 2.5, y: 0.00012, z: 0 },
    { x: gapHalfM * 1.4, y: 0.00012, z: detourOffsetM },
    { x: -gapHalfM * 1.4, y: 0.00012, z: detourOffsetM },
    { x: -gapHalfM * 2.5, y: 0.00012, z: 0 },
    { x: -boardHalfLengthM * 0.8, y: 0.00012, z: 0 },
  ];
  const layers = {
    e: Boolean(normalized.showE),
    h: Boolean(normalized.showH),
    current: Boolean(normalized.showCurrent),
  };

  return {
    modelKind: "정성적 학습 모델",
    disclaimer: DISCLAIMER,
    frequencyHz: normalized.frequencyHz,
    layers,
    continuous: {
      topology: "continuous",
      layers,
      stack: continuousStack,
      eField: createFieldLoops({
        kind: "E",
        count: 7,
        dimensions: continuousDimensions,
      }),
      hField: createFieldLoops({
        kind: "H",
        count: 5,
        dimensions: continuousDimensions,
      }),
      returnProfile: profile,
      loopAreaFactor: 1,
    },
    split: {
      topology: "split",
      layers,
      stack: splitStack,
      eField: splitElectricField,
      hField: createFieldLoops({
        kind: "H",
        count: 5,
        dimensions: splitDimensions,
      }),
      returnProfile: profile,
      referenceGeometry,
      returnDetourM,
      returnDirection: "-x",
      loopAreaFactor: 3.4,
    },
    caption: `${formatFrequency(normalized.frequencyHz)}에서 연속 기준면의 귀환 전류는 주파수가 높아질수록 신호 바로 아래에 집중됩니다. 분할 기준면에서는 슬롯 끝을 우회하므로 루프 면적이 증가합니다.`,
  };
}

function createElement(documentRef, tagName, className, text) {
  const element = documentRef.createElement(tagName);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function createToggle(documentRef, definition, inputId) {
  const label = createElement(documentRef, "label", "return-path-toggle");
  const input = createElement(documentRef, "input");
  input.setAttribute("type", "checkbox");
  input.setAttribute("id", inputId);
  input.setAttribute("name", definition.id);
  input.setAttribute("data-control-id", definition.id);
  input.checked = Boolean(definition.value);
  const text = createElement(documentRef, "span", "", definition.label);
  label.append(input, text);
  return { label, input };
}

function createFrequencyControl(documentRef, inputId) {
  const definition = CONTROL_DEFINITIONS[0];
  const label = createElement(documentRef, "label", "return-path-frequency");
  label.setAttribute("for", inputId);
  const row = createElement(documentRef, "span", "return-path-control-label");
  const text = createElement(documentRef, "span", "", definition.label);
  const output = createElement(documentRef, "output", "", formatFrequency(DEFAULT_STATE.frequencyHz));
  output.setAttribute("for", inputId);
  row.append(text, output);
  const input = createElement(documentRef, "input");
  input.setAttribute("type", "range");
  input.setAttribute("id", inputId);
  input.setAttribute("name", definition.id);
  input.setAttribute("data-control-id", definition.id);
  input.setAttribute("min", String(definition.min));
  input.setAttribute("max", String(definition.max));
  input.setAttribute("step", String(definition.step));
  input.value = String(definition.value);
  input.setAttribute("aria-valuetext", formatFrequency(DEFAULT_STATE.frequencyHz));
  label.append(row, input);
  return { label, input, output };
}

function createViewportCard(documentRef, topology) {
  const continuous = topology === "continuous";
  const card = createElement(documentRef, "article", "return-path-view");
  card.setAttribute("data-topology", topology);
  const header = createElement(documentRef, "header", "return-path-view__header");
  const title = createElement(
    documentRef,
    "h3",
    "",
    continuous ? "연속 기준면" : "분할 기준면",
  );
  const summary = createElement(
    documentRef,
    "p",
    "",
    continuous ? "신호 바로 아래의 좁은 귀환 경로" : "슬롯 가장자리를 도는 넓은 귀환 루프",
  );
  header.append(title, summary);

  const sceneHost = createElement(documentRef, "div", "return-path-scene");
  sceneHost.setAttribute(
    "aria-label",
    continuous
      ? "연속 기준면 위 마이크로스트립 3D 보기"
      : "분할 기준면 위 마이크로스트립 3D 보기",
  );
  const directLabels = createElement(documentRef, "div", "return-path-direct-labels");
  directLabels.setAttribute("aria-hidden", "false");
  directLabels.append(
    createElement(documentRef, "span", "is-signal", "신호 전류 →"),
    createElement(
      documentRef,
      "span",
      continuous ? "is-return" : "is-detour",
      continuous ? "← 귀환 전류 밀도" : "← 슬롯 우회 귀환",
    ),
  );
  card.append(header, sceneHost, directLabels);
  return { card, sceneHost, directLabels };
}

function addLine(THREE, parent, points, color, { dashed = false, opacity = 1 } = {}) {
  const geometry = new THREE.BufferGeometry().setFromPoints(
    points.map(({ x, y, z }) => new THREE.Vector3(x, y, z)),
  );
  const Material = dashed ? THREE.LineDashedMaterial : THREE.LineBasicMaterial;
  const material = new Material({
    color,
    transparent: opacity < 1,
    opacity,
    ...(dashed ? { dashSize: 0.8, gapSize: 0.55 } : {}),
  });
  const line = new THREE.Line(geometry, material);
  if (dashed) line.computeLineDistances();
  parent.add(line);
  return line;
}

function addStackMeshes(THREE, parent, model) {
  const { stack } = model;
  const scale = 1000;
  const materialFor = (primitive) => {
    const transparent = primitive.role?.includes("dielectric");
    return new THREE.MeshStandardMaterial({
      color: primitive.role?.includes("trace") ? COLORS.trace
        : primitive.role?.includes("dielectric") ? COLORS.dielectric
          : COLORS.plane,
      transparent,
      opacity: transparent ? 0.34 : 0.72,
      roughness: 0.72,
      metalness: primitive.role?.includes("reference-plane") ? 0.18 : 0.04,
      side: THREE.DoubleSide,
    });
  };
  const addBox = (primitive) => {
    const { centerM, sizeM } = primitive.geometry;
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(sizeM.x * scale, sizeM.y * scale, sizeM.z * scale),
      materialFor(primitive),
    );
    mesh.position.set(centerM.x * scale, centerM.y * scale, centerM.z * scale);
    mesh.userData.learningRole = primitive.role;
    parent.add(mesh);
  };

  addBox(stack.trace);
  addBox(stack.dielectric);
  if (stack.referencePlane.enabled) addBox(stack.referencePlane);
  for (const primitive of model.referenceGeometry?.primitives ?? stack.splitPlane?.children ?? []) {
    addBox(primitive);
  }
}

function addFieldLines(THREE, parent, fieldModel, color, dashed = false) {
  for (const line of fieldModel.lines) {
    addLine(
      THREE,
      parent,
      line.points.map(({ positionM }) => ({
        x: positionM.x * 1000,
        y: positionM.y * 1000,
        z: positionM.z * 1000,
      })),
      color,
      { dashed, opacity: 0.86 },
    );
  }
}

function disposeObject(object) {
  object?.traverse?.((child) => {
    child.geometry?.dispose?.();
    const materials = Array.isArray(child.material) ? child.material : [child.material];
    for (const material of materials) material?.dispose?.();
  });
  object?.clear?.();
}

function addSignalCurrent(THREE, parent) {
  const direction = new THREE.Vector3(1, 0, 0);
  const arrow = new THREE.ArrowHelper(
    direction,
    new THREE.Vector3(-15, 2.45, 0),
    30,
    COLORS.signalCurrent,
    2.8,
    1.6,
  );
  parent.add(arrow);
}

function addReturnCurrent(THREE, parent, model) {
  const planeY = 0.12;
  if (model.topology === "split") {
    const points = model.returnDetourM.map(
      ({ x, y, z }) => new THREE.Vector3(x * 1000, y * 1000, z * 1000),
    );
    const curve = new THREE.CurvePath();
    for (let index = 1; index < points.length; index += 1) {
      curve.add(new THREE.LineCurve3(points[index - 1], points[index]));
    }
    const tube = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 64, 0.18, 8, false),
      new THREE.MeshBasicMaterial({ color: COLORS.returnCurrent }),
    );
    parent.add(tube);
    const direction = new THREE.Vector3(-1, 0, 0);
    parent.add(new THREE.ArrowHelper(
      direction,
      new THREE.Vector3(-12, planeY + 0.2, 0),
      4,
      COLORS.returnCurrent,
      2.1,
      1.2,
    ));
    return;
  }

  const points = model.returnProfile.points;
  const maximumWeight = Math.max(...points.map(({ weight }) => weight));
  const spacing = model.returnProfile.widthM * 1000 / (points.length - 1);
  for (const point of points) {
    const intensity = point.weight / maximumWeight;
    if (intensity < 0.035) continue;
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(31, 0.09 + intensity * 0.12, Math.max(0.08, spacing * 0.68)),
      new THREE.MeshBasicMaterial({
        color: COLORS.returnCurrent,
        transparent: true,
        opacity: 0.16 + intensity * 0.72,
      }),
    );
    mesh.position.set(0, planeY, point.positionM * 1000);
    parent.add(mesh);
  }
  parent.add(new THREE.ArrowHelper(
    new THREE.Vector3(-1, 0, 0),
    new THREE.Vector3(-12, planeY + 0.22, 0),
    4,
    COLORS.returnCurrent,
    2.1,
    1.2,
  ));
}

async function loadVendoredThree() {
  return import("../../../vendor/three.module.min.js");
}

export async function buildReturnPathScene(
  shell,
  model,
  { loadThree = loadVendoredThree } = {},
) {
  if (shell.kind !== "three-d") return { update() {}, dispose() {} };
  const THREE = await loadThree();
  const root = new THREE.Group();
  const electric = new THREE.Group();
  const magnetic = new THREE.Group();
  const current = new THREE.Group();
  root.name = "return-path-learning-model";
  electric.name = "return-path-e-field";
  magnetic.name = "return-path-h-field";
  current.name = "return-path-current";
  root.add(electric, magnetic, current);
  const previousBackground = shell.scene.background;
  const learningBackground = new THREE.Color(COLORS.background);
  shell.scene.background = learningBackground;
  const hemisphereLight = new THREE.HemisphereLight(0xffffff, 0xcbd5e1, 2.15);
  const directionalLight = new THREE.DirectionalLight(0xffffff, 2.8);
  directionalLight.position.set(16, 28, 18);
  const addedObjects = [hemisphereLight, directionalLight, root];
  shell.scene.add(...addedObjects);

  addStackMeshes(THREE, root, model);
  addFieldLines(THREE, electric, model.eField, COLORS.e);
  addFieldLines(THREE, magnetic, model.hField, COLORS.h, true);
  addSignalCurrent(THREE, current);

  let active = true;
  const update = (nextModel) => {
    if (!active) return;
    electric.visible = nextModel.layers.e;
    magnetic.visible = nextModel.layers.h;
    current.visible = nextModel.layers.current;
    disposeObject(current);
    addSignalCurrent(THREE, current);
    addReturnCurrent(THREE, current, nextModel);
    shell.renderOnce();
  };
  update(model);

  return {
    update,
    dispose() {
      if (!active) return;
      active = false;
      for (const object of addedObjects) object.removeFromParent();
      disposeObject(root);
      electric.clear();
      magnetic.clear();
      current.clear();
      if (shell.scene.background === learningBackground) {
        shell.scene.background = previousBackground;
      }
      shell.renderOnce();
    },
  };
}

function createLabDom(container, sequence) {
  const documentRef = container.ownerDocument ?? globalThis.document;
  if (!documentRef?.createElement || typeof container.replaceChildren !== "function") {
    throw new TypeError("return path lab requires a DOM container");
  }

  const root = createElement(documentRef, "section", "return-path-lab");
  root.setAttribute("data-lab-id", "return-path-3d");
  const header = createElement(documentRef, "header", "return-path-lab__header");
  header.append(
    createElement(documentRef, "small", "", "RETURN PATH · 3D COMPARISON"),
    createElement(documentRef, "h2", "", "연속 기준면과 분할된 기준면 비교"),
    createElement(
      documentRef,
      "p",
      "",
      "같은 신호선에서 기준면 연속성만 바꾸고, 장과 귀환 전류의 공간 경로를 나란히 비교합니다.",
    ),
  );

  const controls = createElement(documentRef, "form", "return-path-controls");
  controls.setAttribute("aria-label", "리턴 경로 3D 실험 조절");
  const frequency = createFrequencyControl(documentRef, `return-path-frequency-${sequence}`);
  const toggleE = createToggle(
    documentRef,
    CONTROL_DEFINITIONS[1],
    `return-path-show-e-${sequence}`,
  );
  const toggleH = createToggle(
    documentRef,
    CONTROL_DEFINITIONS[2],
    `return-path-show-h-${sequence}`,
  );
  const toggleCurrent = createToggle(
    documentRef,
    CONTROL_DEFINITIONS[3],
    `return-path-show-current-${sequence}`,
  );
  const reset = createElement(documentRef, "button", "return-path-reset", "두 시점 초기화");
  reset.setAttribute("type", "button");
  reset.setAttribute("data-control-id", "reset-view");
  reset.setAttribute("aria-label", "두 3D 보기를 기본 시점으로 초기화");
  controls.append(
    frequency.label,
    toggleE.label,
    toggleH.label,
    toggleCurrent.label,
    reset,
  );

  const comparison = createElement(documentRef, "div", "return-path-comparison");
  const continuous = createViewportCard(documentRef, "continuous");
  const split = createViewportCard(documentRef, "split");
  comparison.append(continuous.card, split.card);

  const legend = createElement(documentRef, "ul", "return-path-legend");
  for (const [className, label] of [
    ["is-e", "전기장 E"],
    ["is-h", "자기장 H"],
    ["is-signal", "신호 전류"],
    ["is-return", "귀환 전류"],
  ]) {
    const item = createElement(documentRef, "li", className);
    item.append(
      createElement(documentRef, "i", ""),
      createElement(documentRef, "span", "", label),
    );
    legend.append(item);
  }
  legend.setAttribute("aria-label", "장과 전류 색상 범례");

  const caption = createElement(documentRef, "p", "return-path-caption");
  caption.setAttribute("aria-live", "polite");
  const disclaimer = createElement(
    documentRef,
    "p",
    "return-path-disclaimer",
    DISCLAIMER,
  );
  root.append(header, controls, comparison, legend, caption, disclaimer);
  container.replaceChildren(root);

  return {
    root,
    controls: {
      frequency: frequency.input,
      frequencyOutput: frequency.output,
      showE: toggleE.input,
      showH: toggleH.input,
      showCurrent: toggleCurrent.input,
      reset,
    },
    caption,
    views: {
      continuous: continuous.sceneHost,
      split: split.sceneHost,
    },
    currentLabels: [continuous.directLabels, split.directLabels],
  };
}

export function createReturnPathLab(dependencies = {}) {
  const createShell = dependencies.createShell ?? createSceneShell;
  const buildScene = dependencies.buildScene ?? buildReturnPathScene;
  const renderFallback = dependencies.renderFallback ?? renderStaticFallback;
  const loadThree = dependencies.loadThree ?? loadVendoredThree;
  let epoch = 0;
  let disposed = true;
  let root = null;
  let listeners = [];
  let sceneRecords = [];
  let state = { ...DEFAULT_STATE };

  const cleanupMounted = () => {
    epoch += 1;
    disposed = true;
    for (const [target, type, listener] of listeners.splice(0)) {
      target.removeEventListener?.(type, listener);
    }
    for (const record of sceneRecords.splice(0)) {
      try {
        record.controller?.dispose?.();
      } catch {
        // Each viewport owns its cleanup and cannot block its sibling.
      }
      try {
        record.shell?.dispose?.();
      } catch {
        // Continue disposing the remaining viewport resources.
      }
      try {
        record.fallback?.dispose?.();
      } catch {
        // A fallback listener failure cannot leak the other scene.
      }
    }
    root?.remove?.();
    root = null;
  };

  const listen = (target, type, listener) => {
    target.addEventListener(type, listener);
    listeners.push([target, type, listener]);
  };

  const api = {
    title: "연속 기준면과 분할된 기준면 비교",
    kind: "three-d",
    controls: CONTROL_DEFINITIONS,
    fallback: FALLBACK,
    disclaimer: DISCLAIMER,
    describe(values = state) {
      return createReturnPathModel(values).caption;
    },
    async mount(container) {
      cleanupMounted();
      state = { ...DEFAULT_STATE };
      disposed = false;
      const mountEpoch = epoch;
      const dom = createLabDom(container, ++labSequence);
      root = dom.root;

      const controllers = () => sceneRecords
        .map(({ controller }) => controller)
        .filter(Boolean);
      const shells = () => sceneRecords
        .map(({ shell }) => shell)
        .filter(Boolean);
      let synchronizingView = false;
      const synchronizeView = (sourceTopology, viewState) => {
        if (synchronizingView || disposed || epoch !== mountEpoch || !viewState) return;
        synchronizingView = true;
        try {
          for (const record of sceneRecords) {
            if (record.topology === sourceTopology) continue;
            record.shell?.controls?.setViewState?.(viewState);
          }
        } finally {
          synchronizingView = false;
        }
      };
      const update = () => {
        const model = createReturnPathModel(state);
        const frequencyText = formatFrequency(state.frequencyHz);
        dom.controls.frequencyOutput.textContent = frequencyText;
        dom.controls.frequency.setAttribute("aria-valuetext", frequencyText);
        dom.caption.textContent = model.caption;
        for (const label of dom.currentLabels) {
          label.hidden = !state.showCurrent;
          label.setAttribute("aria-hidden", String(!state.showCurrent));
        }
        for (const controller of controllers()) {
          const topology = controller.topology;
          controller.update?.(model[topology]);
        }
      };

      listen(dom.controls.frequency, "input", (event) => {
        const exponent = Number(event.currentTarget?.value ?? event.target?.value);
        state.frequencyHz = 10 ** exponent;
        update();
      });
      listen(dom.controls.showE, "change", (event) => {
        state.showE = Boolean(event.currentTarget?.checked ?? event.target?.checked);
        update();
      });
      listen(dom.controls.showH, "change", (event) => {
        state.showH = Boolean(event.currentTarget?.checked ?? event.target?.checked);
        update();
      });
      listen(dom.controls.showCurrent, "change", (event) => {
        state.showCurrent = Boolean(
          event.currentTarget?.checked ?? event.target?.checked,
        );
        update();
      });
      listen(dom.controls.reset, "click", () => {
        for (const shell of shells()) shell.controls?.resetView?.();
      });
      update();

      const mountViewport = async (topology, host) => {
        const specificFallback = {
          ...FALLBACK,
          explanation: topology === "continuous"
            ? `연속 기준면 보기. ${FALLBACK.explanation}`
            : `분할 기준면 보기. ${FALLBACK.explanation}`,
        };
        try {
          const shell = await createShell(host, {
            label: topology === "continuous"
              ? "연속 기준면 3D 보기"
              : "분할 기준면 3D 보기",
            description: "드래그·방향키로 회전하고 휠·더하기·빼기로 확대하거나 축소합니다.",
            fallback: specificFallback,
            view: {
              position: [35, 24, 42],
              target: [0, 0, 0],
              fov: 36,
              near: 0.1,
              far: 400,
            },
            onViewChange(viewState) {
              synchronizeView(topology, viewState);
            },
          });
          if (disposed || epoch !== mountEpoch) {
            shell.dispose?.();
            return;
          }
          const record = { topology, shell, controller: null, fallback: null };
          sceneRecords.push(record);
          const peer = sceneRecords.find((entry) => (
            entry !== record
            && entry.shell?.controls?.getViewState
            && entry.shell.controls.getViewState()
          ));
          const peerViewState = peer?.shell.controls.getViewState();
          if (peerViewState) shell.controls?.setViewState?.(peerViewState);
          if (shell.kind !== "three-d") return;
          try {
            const fullModel = createReturnPathModel(state);
            const controller = await buildScene(
              shell,
              fullModel[topology],
              { loadThree },
            );
            controller.topology = topology;
            if (disposed || epoch !== mountEpoch) {
              controller.dispose?.();
              shell.dispose?.();
              return;
            }
            record.controller = controller;
            controller.update?.(createReturnPathModel(state)[topology]);
          } catch {
            shell.dispose?.();
            record.shell = null;
            if (disposed || epoch !== mountEpoch) return;
            record.fallback = renderFallback(host, specificFallback);
          }
        } catch {
          const fallback = renderFallback(host, specificFallback);
          if (disposed || epoch !== mountEpoch) {
            fallback.dispose?.();
            return;
          }
          sceneRecords.push({
            topology,
            shell: null,
            controller: null,
            fallback,
          });
        }
      };

      await Promise.allSettled([
        mountViewport("continuous", dom.views.continuous),
        mountViewport("split", dom.views.split),
      ]);
      return () => {
        if (!disposed && epoch === mountEpoch) cleanupMounted();
      };
    },
    dispose() {
      cleanupMounted();
    },
  };

  return api;
}
