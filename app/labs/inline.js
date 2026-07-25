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
    const lab = lookup(element.dataset.inlineLab);
    if (!lab) {
      element.innerHTML = errorMarkup;
      observer?.unobserve(element);
      return;
    }
    mounted.set(element, lab);
    lab.mount(element);
    observer?.unobserve(element);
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
    mounted.forEach((lab) => lab.dispose());
    mounted.clear();
    processed.clear();
  };
}
