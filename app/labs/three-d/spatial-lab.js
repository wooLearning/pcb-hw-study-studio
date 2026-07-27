import { createSceneShell } from "./scene-shell.js";
import { renderStaticFallback } from "./static-fallback.js";

let sequence = 0;

function element(documentRef, tagName, className, text) {
  const node = documentRef.createElement(tagName);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function createControl(documentRef, definition, labId, instanceId) {
  const id = `${labId}-${definition.id}-${instanceId}`;
  if (definition.type === "button") {
    const button = element(
      documentRef,
      "button",
      "spatial-lab-reset",
      definition.label,
    );
    button.setAttribute("type", "button");
    button.setAttribute("data-control-id", definition.id);
    button.setAttribute("aria-label", definition.ariaLabel ?? definition.label);
    return { root: button, input: button };
  }

  if (definition.type === "checkbox") {
    const label = element(documentRef, "label", "spatial-lab-toggle");
    const input = element(documentRef, "input");
    input.setAttribute("type", "checkbox");
    input.setAttribute("id", id);
    input.setAttribute("data-control-id", definition.id);
    input.checked = Boolean(definition.value);
    label.append(input, element(documentRef, "span", "", definition.label));
    return { root: label, input };
  }

  const label = element(documentRef, "label", "spatial-lab-control");
  label.setAttribute("for", id);
  const row = element(documentRef, "span", "spatial-lab-control__row");
  const output = element(
    documentRef,
    "output",
    "",
    definition.format(definition.value),
  );
  output.setAttribute("for", id);
  row.append(element(documentRef, "span", "", definition.label), output);
  const input = element(documentRef, "input");
  input.setAttribute("type", "range");
  input.setAttribute("id", id);
  input.setAttribute("data-control-id", definition.id);
  input.setAttribute("min", String(definition.min));
  input.setAttribute("max", String(definition.max));
  input.setAttribute("step", String(definition.step));
  input.value = String(definition.value);
  input.setAttribute("aria-valuetext", definition.format(definition.value));
  label.append(row, input);
  return { root: label, input, output };
}

function createDom(container, config) {
  const documentRef = container.ownerDocument ?? globalThis.document;
  if (!documentRef?.createElement || typeof container.replaceChildren !== "function") {
    throw new TypeError(`${config.id} requires a DOM container`);
  }
  const instanceId = ++sequence;
  const root = element(documentRef, "section", `spatial-lab ${config.className}`);
  root.setAttribute("data-lab-id", config.id);
  const header = element(documentRef, "header", "spatial-lab__header");
  header.append(
    element(documentRef, "small", "", config.eyebrow),
    element(documentRef, "h2", "", config.title),
    element(documentRef, "p", "", config.intro),
  );
  const controls = element(documentRef, "form", "spatial-lab-controls");
  controls.setAttribute("aria-label", `${config.title} 조절`);
  const controlMap = new Map();
  for (const definition of config.controls) {
    const control = createControl(documentRef, definition, config.id, instanceId);
    controlMap.set(definition.id, control);
    controls.append(control.root);
  }
  const stage = element(documentRef, "div", "spatial-lab-stage");
  stage.setAttribute("aria-label", config.sceneLabel);
  const sceneHost = element(documentRef, "div", "spatial-lab-scene");
  const labels = element(documentRef, "div", "spatial-lab-labels");
  labels.setAttribute("aria-hidden", "true");
  const directLabels = new Map();
  for (const label of config.directLabels) {
    const node = element(documentRef, "span", label.className, label.text);
    directLabels.set(label.id ?? label.className, node);
    labels.append(node);
  }
  stage.append(sceneHost, labels);
  const legend = element(documentRef, "ul", "spatial-lab-legend");
  legend.setAttribute("aria-label", "3D 학습 모델 범례");
  for (const item of config.legend) {
    const entry = element(documentRef, "li", item.className);
    entry.append(
      element(documentRef, "i"),
      element(documentRef, "span", "", item.text),
    );
    legend.append(entry);
  }
  const caption = element(documentRef, "p", "spatial-lab-caption");
  caption.setAttribute("aria-live", "polite");
  const readout = element(documentRef, "p", "spatial-lab-readout");
  const safety = config.notice
    ? element(documentRef, "p", "spatial-lab-safety", config.notice)
    : null;
  const disclaimer = element(
    documentRef,
    "p",
    "spatial-lab-disclaimer",
    config.disclaimer,
  );
  root.append(header, controls, stage, legend, readout, caption);
  if (safety) root.append(safety);
  root.append(disclaimer);
  container.replaceChildren(root);
  return {
    root,
    controls: controlMap,
    stage,
    sceneHost,
    directLabels,
    caption,
    readout,
  };
}

export function createSpatialLab(config, dependencies = {}) {
  const createShell = dependencies.createShell ?? createSceneShell;
  const buildScene = dependencies.buildScene ?? config.buildScene;
  const renderFallback = dependencies.renderFallback ?? renderStaticFallback;
  const loadThree = dependencies.loadThree;
  let epoch = 0;
  let current = null;
  let lastState = config.defaultState();
  const sceneDescriptionFor = (model) => (
    typeof config.sceneDescription === "function"
      ? config.sceneDescription(model)
      : config.sceneDescription
  );

  const cleanupRecord = (record) => {
    if (!record || record.cleaned) return;
    record.cleaned = true;
    for (const [target, type, listener] of record.listeners.splice(0)) {
      target.removeEventListener?.(type, listener);
    }
    try {
      record.controller?.dispose?.();
    } catch {
      // A scene-level cleanup failure must not leak the renderer or DOM.
    }
    try {
      record.shell?.dispose?.();
    } catch {
      // Continue with fallback and DOM cleanup.
    }
    try {
      record.fallback?.dispose?.();
    } catch {
      // Fallback listeners are isolated from the route lifecycle.
    }
    record.controller = null;
    record.shell = null;
    record.fallback = null;
    record.root?.remove?.();
    record.root = null;
    if (current === record) current = null;
  };

  return {
    title: config.title,
    kind: "three-d",
    controls: config.controls,
    fallback: config.fallback,
    disclaimer: config.disclaimer,
    describe(values = current?.state ?? lastState) {
      return config.createModel(values).caption;
    },
    async mount(container) {
      cleanupRecord(current);
      const mountEpoch = ++epoch;
      const dom = createDom(container, config);
      const record = {
        epoch: mountEpoch,
        cleaned: false,
        root: dom.root,
        listeners: [],
        shell: null,
        controller: null,
        fallback: null,
        state: config.defaultState(),
      };
      current = record;
      lastState = record.state;

      const listen = (target, type, listener) => {
        target.addEventListener(type, listener);
        record.listeners.push([target, type, listener]);
      };

      const update = () => {
        const model = config.createModel(record.state);
        for (const definition of config.controls) {
          const control = dom.controls.get(definition.id);
          if (definition.type !== "range") continue;
          const value = record.state[definition.stateKey];
          const text = definition.format(value);
          control.output.textContent = text;
          control.input.setAttribute("aria-valuetext", text);
        }
        dom.caption.textContent = model.caption;
        dom.readout.textContent = model.readout;
        config.updateDirectLabels?.(dom.directLabels, model);
        record.shell?.setDescription?.(sceneDescriptionFor(model));
        record.controller?.update?.(model);
      };

      for (const definition of config.controls) {
        const control = dom.controls.get(definition.id);
        if (definition.type === "range") {
          listen(control.input, "input", (event) => {
            record.state[definition.stateKey] = Number(
              event.currentTarget?.value ?? event.target?.value,
            );
            lastState = record.state;
            update();
          });
        } else if (definition.type === "checkbox") {
          listen(control.input, "change", (event) => {
            record.state[definition.stateKey] = Boolean(
              event.currentTarget?.checked ?? event.target?.checked,
            );
            lastState = record.state;
            update();
          });
        } else {
          listen(control.input, "click", () => {
            const action = definition.action ?? "reset-view";
            if (action === "reset-view") {
              record.shell?.controls?.resetView?.();
              return;
            }
            record.state = config.applyAction(action, record.state);
            lastState = record.state;
            for (const range of config.controls.filter(({ type }) => type === "range")) {
              const entry = dom.controls.get(range.id);
              entry.input.value = String(record.state[range.stateKey]);
            }
            update();
            record.shell?.controls?.resetView?.();
          });
        }
      }
      update();

      try {
        const acquiredShell = await createShell(dom.sceneHost, {
          label: config.sceneLabel,
          description: sceneDescriptionFor(config.createModel(record.state)),
          fallback: config.fallback,
          view: config.view,
        });
        if (record.cleaned || current !== record || epoch !== mountEpoch) {
          acquiredShell.dispose?.();
          return () => {};
        }
        record.shell = acquiredShell;
        if (acquiredShell.kind === "three-d") {
          const releaseMountedShell = () => {
            if (record.shell !== acquiredShell) return;
            acquiredShell.dispose?.();
            record.shell = null;
          };
          try {
            const acquiredController = await buildScene(
              acquiredShell,
              config.createModel(record.state),
              loadThree ? { loadThree } : undefined,
            );
            if (record.cleaned || current !== record || epoch !== mountEpoch) {
              acquiredController.dispose?.();
              releaseMountedShell();
              return () => {};
            }
            record.controller = acquiredController;
            acquiredController.update?.(config.createModel(record.state));
          } catch {
            releaseMountedShell();
            if (record.cleaned || current !== record || epoch !== mountEpoch) {
              return () => {};
            }
            record.fallback = renderFallback(dom.sceneHost, config.fallback);
          }
        }
      } catch {
        if (record.cleaned || current !== record || epoch !== mountEpoch) {
          return () => {};
        }
        const acquiredFallback = renderFallback(dom.sceneHost, config.fallback);
        if (record.cleaned || current !== record || epoch !== mountEpoch) {
          acquiredFallback.dispose?.();
          return () => {};
        }
        record.fallback = acquiredFallback;
      }

      return () => {
        if (current === record && epoch === mountEpoch) cleanupRecord(record);
      };
    },
    dispose() {
      epoch += 1;
      cleanupRecord(current);
    },
  };
}
