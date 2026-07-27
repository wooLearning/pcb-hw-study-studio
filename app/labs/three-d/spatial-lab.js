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
  for (const label of config.directLabels) {
    labels.append(element(documentRef, "span", label.className, label.text));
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
  readout.setAttribute("aria-live", "polite");
  const disclaimer = element(
    documentRef,
    "p",
    "spatial-lab-disclaimer",
    config.disclaimer,
  );
  root.append(header, controls, stage, legend, readout, caption, disclaimer);
  container.replaceChildren(root);
  return { root, controls: controlMap, stage, sceneHost, caption, readout };
}

export function createSpatialLab(config, dependencies = {}) {
  const createShell = dependencies.createShell ?? createSceneShell;
  const buildScene = dependencies.buildScene ?? config.buildScene;
  const renderFallback = dependencies.renderFallback ?? renderStaticFallback;
  const loadThree = dependencies.loadThree;
  let epoch = 0;
  let disposed = true;
  let root = null;
  let listeners = [];
  let shell = null;
  let controller = null;
  let fallback = null;
  let state = config.defaultState();

  const cleanupMounted = () => {
    epoch += 1;
    disposed = true;
    for (const [target, type, listener] of listeners.splice(0)) {
      target.removeEventListener?.(type, listener);
    }
    try {
      controller?.dispose?.();
    } catch {
      // A scene-level cleanup failure must not leak the renderer or DOM.
    }
    try {
      shell?.dispose?.();
    } catch {
      // Continue with fallback and DOM cleanup.
    }
    try {
      fallback?.dispose?.();
    } catch {
      // Fallback listeners are isolated from the route lifecycle.
    }
    controller = null;
    shell = null;
    fallback = null;
    root?.remove?.();
    root = null;
  };

  const listen = (target, type, listener) => {
    target.addEventListener(type, listener);
    listeners.push([target, type, listener]);
  };

  return {
    title: config.title,
    kind: "three-d",
    controls: config.controls,
    fallback: config.fallback,
    disclaimer: config.disclaimer,
    describe(values = state) {
      return config.createModel(values).caption;
    },
    async mount(container) {
      cleanupMounted();
      state = config.defaultState();
      disposed = false;
      const mountEpoch = epoch;
      const dom = createDom(container, config);
      root = dom.root;

      const update = () => {
        const model = config.createModel(state);
        for (const definition of config.controls) {
          const control = dom.controls.get(definition.id);
          if (definition.type !== "range") continue;
          const value = state[definition.stateKey];
          const text = definition.format(value);
          control.output.textContent = text;
          control.input.setAttribute("aria-valuetext", text);
        }
        dom.caption.textContent = model.caption;
        dom.readout.textContent = model.readout;
        controller?.update?.(model);
      };

      for (const definition of config.controls) {
        const control = dom.controls.get(definition.id);
        if (definition.type === "range") {
          listen(control.input, "input", (event) => {
            state[definition.stateKey] = Number(
              event.currentTarget?.value ?? event.target?.value,
            );
            update();
          });
        } else if (definition.type === "checkbox") {
          listen(control.input, "change", (event) => {
            state[definition.stateKey] = Boolean(
              event.currentTarget?.checked ?? event.target?.checked,
            );
            update();
          });
        } else {
          listen(control.input, "click", () => {
            const action = definition.action ?? "reset-view";
            if (action === "reset-view") {
              shell?.controls?.resetView?.();
              return;
            }
            state = config.applyAction(action, state);
            for (const range of config.controls.filter(({ type }) => type === "range")) {
              const entry = dom.controls.get(range.id);
              entry.input.value = String(state[range.stateKey]);
            }
            update();
            shell?.controls?.resetView?.();
          });
        }
      }
      update();

      try {
        const acquiredShell = await createShell(dom.sceneHost, {
          label: config.sceneLabel,
          description: config.sceneDescription,
          fallback: config.fallback,
          view: config.view,
        });
        if (disposed || epoch !== mountEpoch) {
          acquiredShell.dispose?.();
          return () => {};
        }
        shell = acquiredShell;
        if (shell.kind === "three-d") {
          try {
            const acquiredController = await buildScene(
              shell,
              config.createModel(state),
              loadThree ? { loadThree } : undefined,
            );
            if (disposed || epoch !== mountEpoch) {
              acquiredController.dispose?.();
              shell.dispose?.();
              shell = null;
              return () => {};
            }
            controller = acquiredController;
            controller.update?.(config.createModel(state));
          } catch {
            shell.dispose?.();
            shell = null;
            if (disposed || epoch !== mountEpoch) return () => {};
            fallback = renderFallback(dom.sceneHost, config.fallback);
          }
        }
      } catch {
        const acquiredFallback = renderFallback(dom.sceneHost, config.fallback);
        if (disposed || epoch !== mountEpoch) {
          acquiredFallback.dispose?.();
          return () => {};
        }
        fallback = acquiredFallback;
      }

      return () => {
        if (!disposed && epoch === mountEpoch) cleanupMounted();
      };
    },
    dispose() {
      cleanupMounted();
    },
  };
}
