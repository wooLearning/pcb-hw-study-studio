import { getLab as getRegisteredLab } from "./registry.js";

const errorMarkup = '<p class="lab-error" role="status">이 실험을 불러올 수 없습니다.</p>';

export function mountInlineLabs(root, deps = {}) {
  const elements = [...root.querySelectorAll("[data-inline-lab]")];
  const lookup = deps.getLab ?? getRegisteredLab;
  const Observer = Object.hasOwn(deps, "IntersectionObserver")
    ? deps.IntersectionObserver
    : globalThis.IntersectionObserver;
  const mounted = new Map();
  const processed = new Set();
  let disposed = false;
  let observer = null;

  const mount = (element) => {
    if (disposed || processed.has(element)) return;
    processed.add(element);
    let lab = null;
    try {
      lab = lookup(element.dataset.inlineLab);
      if (!lab) {
        element.innerHTML = errorMarkup;
        return;
      }
      lab.mount(element);
      mounted.set(element, lab);
    } catch {
      try {
        lab?.dispose();
      } catch {
        // A failed Lab must not prevent sibling Labs from mounting.
      }
      mounted.delete(element);
      element.innerHTML = errorMarkup;
    } finally {
      observer?.unobserve(element);
    }
  };

  if (typeof Observer === "function") {
    observer = new Observer((entries) => {
      if (disposed) return;
      entries.forEach((entry) => {
        if (entry.isIntersecting) mount(entry.target);
      });
    }, { rootMargin: "400px 0px" });
    elements.forEach((element) => observer.observe(element));
  } else {
    elements.forEach(mount);
  }

  return () => {
    if (disposed) return;
    disposed = true;
    observer?.disconnect();
    mounted.forEach((lab) => {
      try {
        lab.dispose();
      } catch {
        // Continue disposing the remaining independently mounted Labs.
      }
    });
    mounted.clear();
    processed.clear();
  };
}

export function createInlineLabRouteLifecycle(mountLabs = mountInlineLabs) {
  let cleanup = () => {};

  const clear = () => {
    const currentCleanup = cleanup;
    cleanup = () => {};
    try {
      currentCleanup();
    } catch {
      // A stale route cleanup cannot block rendering the next route.
    }
  };

  return {
    clear,
    mount(root) {
      clear();
      try {
        const nextCleanup = mountLabs(root);
        cleanup = typeof nextCleanup === "function" ? nextCleanup : () => {};
      } catch {
        cleanup = () => {};
      }
    },
  };
}
