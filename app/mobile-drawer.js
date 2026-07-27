const MOBILE_QUERY = "(max-width: 760px)";
const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "[tabindex]:not([tabindex=\"-1\"])",
].join(",");

function requireElement(value, name) {
  if (!value || typeof value.setAttribute !== "function") {
    throw new TypeError(`createCourseDrawerController requires ${name}`);
  }
  return value;
}

function captureAttribute(element, name) {
  return {
    present: Boolean(element.hasAttribute?.(name)),
    value: element.getAttribute?.(name),
  };
}

function restoreAttribute(element, name, snapshot) {
  if (snapshot.present) element.setAttribute(name, snapshot.value ?? "");
  else element.removeAttribute?.(name);
}

function focusableChildren(rail) {
  return [...(rail.querySelectorAll?.(FOCUSABLE_SELECTOR) ?? [])]
    .filter((element) => (
      !element.disabled
      && !element.hidden
      && !element.inert
      && element.getAttribute?.("aria-hidden") !== "true"
      && !element.closest?.("[hidden], [aria-hidden=\"true\"], [inert]")
    ));
}

function captureInert(element) {
  return {
    element,
    property: Boolean(element.inert),
    attribute: captureAttribute(element, "inert"),
  };
}

function setInert(element) {
  element.inert = true;
  element.setAttribute?.("inert", "");
}

function restoreInert(snapshot) {
  snapshot.element.inert = snapshot.property;
  restoreAttribute(snapshot.element, "inert", snapshot.attribute);
}

export function createCourseDrawerController({
  body,
  rail,
  toggle,
  shade,
  backgroundElements = [],
  documentRef = globalThis.document,
  windowRef = globalThis.window,
} = {}) {
  requireElement(body, "body");
  requireElement(rail, "rail");
  requireElement(toggle, "toggle");
  if (!shade) throw new TypeError("createCourseDrawerController requires shade");

  const initial = {
    railHidden: captureAttribute(rail, "aria-hidden"),
    railRole: captureAttribute(rail, "role"),
    railModal: captureAttribute(rail, "aria-modal"),
    railTabIndex: captureAttribute(rail, "tabindex"),
    toggleExpanded: captureAttribute(toggle, "aria-expanded"),
    shadeHidden: Boolean(shade.hidden),
  };
  const backgrounds = [...new Set(backgroundElements.filter(Boolean))];
  const mediaQuery = windowRef?.matchMedia?.(MOBILE_QUERY) ?? null;
  let openState = false;
  let disposed = false;
  let opener = null;
  let previousOverflow = null;
  let inertSnapshots = [];

  const isMobile = () => Boolean(mediaQuery?.matches);

  const restoreModalAttributes = () => {
    restoreAttribute(rail, "role", initial.railRole);
    restoreAttribute(rail, "aria-modal", initial.railModal);
  };

  const syncClosedSemantics = () => {
    toggle.setAttribute("aria-expanded", "false");
    shade.hidden = true;
    restoreModalAttributes();
    if (isMobile()) {
      if (rail.contains?.(documentRef?.activeElement)) {
        toggle.focus?.({ preventScroll: true });
      }
      rail.setAttribute("aria-hidden", "true");
    } else {
      restoreAttribute(rail, "aria-hidden", initial.railHidden);
    }
  };

  const restoreBackground = () => {
    for (const snapshot of inertSnapshots.splice(0)) restoreInert(snapshot);
    if (previousOverflow !== null) {
      body.style.overflow = previousOverflow;
      previousOverflow = null;
    }
  };

  const focusFirst = () => {
    const [first] = focusableChildren(rail);
    if (first) {
      first.focus?.({ preventScroll: true });
      return;
    }
    rail.setAttribute("tabindex", "-1");
    rail.focus?.({ preventScroll: true });
  };

  const close = ({ restoreFocus = true } = {}) => {
    if (disposed) return false;
    const wasOpen = openState;
    openState = false;
    body.classList?.remove("course-open");
    restoreBackground();
    const focusTarget = opener;
    opener = null;
    if (wasOpen && restoreFocus) focusTarget?.focus?.({ preventScroll: true });
    syncClosedSemantics();
    restoreAttribute(rail, "tabindex", initial.railTabIndex);
    return wasOpen;
  };

  const open = (nextOpener = documentRef?.activeElement ?? toggle) => {
    if (disposed || !isMobile()) return false;
    if (openState) return true;
    openState = true;
    opener = nextOpener?.focus ? nextOpener : toggle;
    previousOverflow = body.style.overflow ?? "";
    inertSnapshots = backgrounds.map(captureInert);
    for (const element of backgrounds) setInert(element);
    body.style.overflow = "hidden";
    body.classList?.add("course-open");
    toggle.setAttribute("aria-expanded", "true");
    rail.removeAttribute?.("aria-hidden");
    rail.setAttribute("role", "dialog");
    rail.setAttribute("aria-modal", "true");
    shade.hidden = false;
    focusFirst();
    return true;
  };

  const toggleDrawer = (nextOpener = toggle) => (
    openState ? close() : open(nextOpener)
  );

  const handleKeydown = (event) => {
    if (!openState || !isMobile()) return false;
    if (event.key === "Escape") {
      event.preventDefault?.();
      close();
      return true;
    }
    if (event.key !== "Tab") return false;

    const focusables = focusableChildren(rail);
    const first = focusables[0] ?? rail;
    const last = focusables.at(-1) ?? rail;
    const active = documentRef?.activeElement;
    const escapedBackward = event.shiftKey && (active === first || !rail.contains?.(active));
    const escapedForward = !event.shiftKey && (active === last || !rail.contains?.(active));
    if (!escapedBackward && !escapedForward) return false;
    event.preventDefault?.();
    (escapedBackward ? last : first).focus?.({ preventScroll: true });
    return true;
  };

  const syncViewport = () => {
    if (disposed) return;
    if (!isMobile() && openState) {
      close({ restoreFocus: false });
      return;
    }
    if (!openState) syncClosedSemantics();
  };

  const mediaHandler = () => syncViewport();
  let removeMediaListener = () => {};
  if (typeof mediaQuery?.addEventListener === "function") {
    mediaQuery.addEventListener("change", mediaHandler);
    removeMediaListener = () => mediaQuery.removeEventListener?.("change", mediaHandler);
  } else if (typeof mediaQuery?.addListener === "function") {
    mediaQuery.addListener(mediaHandler);
    removeMediaListener = () => mediaQuery.removeListener?.(mediaHandler);
  }
  syncViewport();

  return {
    open,
    close,
    toggle: toggleDrawer,
    handleKeydown,
    isOpen: () => openState,
    dispose() {
      if (disposed) return;
      close({ restoreFocus: false });
      disposed = true;
      removeMediaListener();
      restoreAttribute(rail, "aria-hidden", initial.railHidden);
      restoreModalAttributes();
      restoreAttribute(rail, "tabindex", initial.railTabIndex);
      restoreAttribute(toggle, "aria-expanded", initial.toggleExpanded);
      shade.hidden = initial.shadeHidden;
    },
  };
}
