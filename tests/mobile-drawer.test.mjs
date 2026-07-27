import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

test("bootstrap delegates the existing course controls to one drawer lifecycle", async () => {
  const source = await readFile(new URL("../app/bootstrap.js", import.meta.url), "utf8");

  assert.match(
    source,
    /import\s*\{\s*createCourseDrawerController\s*\}\s*from\s*["']\.\/mobile-drawer\.js["']/,
  );
  assert.match(source, /const\s+courseDrawer\s*=\s*createCourseDrawerController\(/);
  assert.match(source, /courseDrawer\.toggle\(event\.currentTarget\)/);
  assert.match(source, /courseDrawer\.handleKeydown\(event\)/);
});

class FakeClassList {
  constructor(values = []) {
    this.values = new Set(values);
  }

  add(value) {
    this.values.add(value);
  }

  remove(value) {
    this.values.delete(value);
  }

  contains(value) {
    return this.values.has(value);
  }

  toggle(value, force) {
    const enabled = force ?? !this.contains(value);
    if (enabled) this.add(value);
    else this.remove(value);
    return enabled;
  }
}

class FakeElement {
  constructor(documentRef, { focusable = false } = {}) {
    this.ownerDocument = documentRef;
    this.attributes = new Map();
    this.classList = new FakeClassList();
    this.style = { overflow: "" };
    this.hidden = false;
    this.inert = false;
    this.disabled = false;
    this.focusable = focusable;
    this.focusables = [];
    this.focusCount = 0;
  }

  setAttribute(name, value) {
    this.attributes.set(name, String(value));
  }

  getAttribute(name) {
    return this.attributes.get(name) ?? null;
  }

  hasAttribute(name) {
    return this.attributes.has(name);
  }

  removeAttribute(name) {
    this.attributes.delete(name);
  }

  querySelectorAll() {
    return this.focusables;
  }

  contains(node) {
    return node === this || this.focusables.includes(node);
  }

  focus() {
    this.focusCount += 1;
    this.ownerDocument.activeElement = this;
  }
}

function createDrawerHarness({ mobile = true, legacyMedia = false } = {}) {
  const documentRef = { activeElement: null };
  const body = new FakeElement(documentRef);
  body.style.overflow = "clip";
  const rail = new FakeElement(documentRef);
  rail.setAttribute("aria-label", "전체 학습 경로");
  const first = new FakeElement(documentRef, { focusable: true });
  const last = new FakeElement(documentRef, { focusable: true });
  rail.focusables = [first, last];
  const toggle = new FakeElement(documentRef, { focusable: true });
  toggle.setAttribute("aria-expanded", "false");
  const shade = new FakeElement(documentRef);
  shade.hidden = true;
  const stage = new FakeElement(documentRef);
  const outline = new FakeElement(documentRef);
  outline.inert = true;
  outline.setAttribute("inert", "persist");
  const mediaListeners = new Set();
  const mediaQuery = {
    matches: mobile,
    trigger(matches) {
      this.matches = matches;
      for (const listener of mediaListeners) listener({ matches });
    },
    listenerCount() {
      return mediaListeners.size;
    },
  };
  if (legacyMedia) {
    mediaQuery.addListener = (listener) => mediaListeners.add(listener);
    mediaQuery.removeListener = (listener) => mediaListeners.delete(listener);
  } else {
    mediaQuery.addEventListener = (type, listener) => {
      if (type === "change") mediaListeners.add(listener);
    };
    mediaQuery.removeEventListener = (type, listener) => {
      if (type === "change") mediaListeners.delete(listener);
    };
  }
  const windowRef = {
    matchMedia(query) {
      assert.equal(query, "(max-width: 760px)");
      return mediaQuery;
    },
  };

  return {
    documentRef,
    windowRef,
    mediaQuery,
    body,
    rail,
    toggle,
    shade,
    stage,
    outline,
    first,
    last,
  };
}

async function createController(harness) {
  const { createCourseDrawerController } = await import("../app/mobile-drawer.js");
  return createCourseDrawerController({
    body: harness.body,
    rail: harness.rail,
    toggle: harness.toggle,
    shade: harness.shade,
    backgroundElements: [harness.stage, harness.outline],
    documentRef: harness.documentRef,
    windowRef: harness.windowRef,
  });
}

test("mobile drawer owns focus, modal semantics, inert state, and scroll lock", async () => {
  const harness = createDrawerHarness();
  const controller = await createController(harness);

  assert.equal(harness.rail.getAttribute("aria-hidden"), "true");
  assert.equal(harness.mediaQuery.listenerCount(), 1);

  harness.documentRef.activeElement = harness.toggle;
  controller.open(harness.toggle);
  assert.equal(controller.isOpen(), true);
  assert.equal(harness.body.classList.contains("course-open"), true);
  assert.equal(harness.toggle.getAttribute("aria-expanded"), "true");
  assert.equal(harness.rail.getAttribute("aria-hidden"), null);
  assert.equal(harness.rail.getAttribute("role"), "dialog");
  assert.equal(harness.rail.getAttribute("aria-modal"), "true");
  assert.equal(harness.shade.hidden, false);
  assert.equal(harness.stage.inert, true);
  assert.equal(harness.stage.hasAttribute("inert"), true);
  assert.equal(harness.outline.inert, true);
  assert.equal(harness.outline.getAttribute("inert"), "");
  assert.equal(harness.body.style.overflow, "hidden");
  assert.equal(harness.documentRef.activeElement, harness.first);

  controller.close();
  assert.equal(controller.isOpen(), false);
  assert.equal(harness.body.classList.contains("course-open"), false);
  assert.equal(harness.toggle.getAttribute("aria-expanded"), "false");
  assert.equal(harness.rail.getAttribute("aria-hidden"), "true");
  assert.equal(harness.rail.getAttribute("role"), null);
  assert.equal(harness.rail.getAttribute("aria-modal"), null);
  assert.equal(harness.shade.hidden, true);
  assert.equal(harness.stage.inert, false);
  assert.equal(harness.stage.hasAttribute("inert"), false);
  assert.equal(harness.outline.inert, true);
  assert.equal(harness.outline.getAttribute("inert"), "persist");
  assert.equal(harness.body.style.overflow, "clip");
  assert.equal(harness.documentRef.activeElement, harness.toggle);

  controller.dispose();
  assert.equal(harness.mediaQuery.listenerCount(), 0);
  assert.equal(harness.rail.getAttribute("aria-hidden"), null);
});

test("drawer traps Tab, closes on Escape, and preserves the opener", async () => {
  const harness = createDrawerHarness();
  const controller = await createController(harness);
  harness.documentRef.activeElement = harness.toggle;
  controller.toggle(harness.toggle);

  harness.documentRef.activeElement = harness.last;
  const tab = {
    key: "Tab",
    shiftKey: false,
    prevented: 0,
    preventDefault() { this.prevented += 1; },
  };
  assert.equal(controller.handleKeydown(tab), true);
  assert.equal(tab.prevented, 1);
  assert.equal(harness.documentRef.activeElement, harness.first);

  harness.documentRef.activeElement = harness.first;
  const shiftTab = {
    key: "Tab",
    shiftKey: true,
    prevented: 0,
    preventDefault() { this.prevented += 1; },
  };
  controller.handleKeydown(shiftTab);
  assert.equal(shiftTab.prevented, 1);
  assert.equal(harness.documentRef.activeElement, harness.last);

  const escape = {
    key: "Escape",
    prevented: 0,
    preventDefault() { this.prevented += 1; },
  };
  assert.equal(controller.handleKeydown(escape), true);
  assert.equal(escape.prevented, 1);
  assert.equal(controller.isOpen(), false);
  assert.equal(harness.documentRef.activeElement, harness.toggle);

  controller.dispose();
});

test("drawer focus order excludes controls inside hidden or inert course sections", async () => {
  const harness = createDrawerHarness();
  const hiddenControl = new FakeElement(harness.documentRef, { focusable: true });
  hiddenControl.closest = (selector) => (
    selector.includes("[hidden]") ? { hidden: true } : null
  );
  harness.rail.focusables.unshift(hiddenControl);
  const controller = await createController(harness);

  controller.open(harness.toggle);
  assert.equal(harness.documentRef.activeElement, harness.first);
  assert.equal(hiddenControl.focusCount, 0);

  controller.dispose();
});

test("desktop media transition clears modal state without moving focus to a hidden toggle", async () => {
  const harness = createDrawerHarness();
  const controller = await createController(harness);
  controller.open(harness.toggle);
  const openerFocusCount = harness.toggle.focusCount;

  harness.mediaQuery.trigger(false);
  assert.equal(controller.isOpen(), false);
  assert.equal(harness.toggle.focusCount, openerFocusCount);
  assert.equal(harness.documentRef.activeElement, harness.first);
  assert.equal(harness.toggle.getAttribute("aria-expanded"), "false");
  assert.equal(harness.rail.getAttribute("aria-hidden"), null);
  assert.equal(harness.rail.getAttribute("aria-modal"), null);
  assert.equal(harness.body.classList.contains("course-open"), false);
  assert.equal(harness.body.style.overflow, "clip");
  assert.equal(harness.stage.inert, false);

  harness.mediaQuery.trigger(true);
  assert.equal(harness.rail.getAttribute("aria-hidden"), "true");
  assert.equal(harness.documentRef.activeElement, harness.toggle);
  assert.equal(harness.toggle.focusCount, openerFocusCount + 1);
  controller.open(harness.toggle);
  controller.dispose();
  assert.equal(harness.mediaQuery.listenerCount(), 0);
  assert.equal(harness.stage.inert, false);
  assert.equal(harness.body.style.overflow, "clip");
  assert.equal(harness.rail.getAttribute("aria-hidden"), null);
});

test("legacy media subscriptions are removed and desktop open requests are inert", async () => {
  const harness = createDrawerHarness({ mobile: false, legacyMedia: true });
  const controller = await createController(harness);

  assert.equal(controller.open(harness.toggle), false);
  assert.equal(controller.isOpen(), false);
  assert.equal(harness.mediaQuery.listenerCount(), 1);
  assert.equal(harness.rail.getAttribute("aria-hidden"), null);

  controller.dispose();
  assert.equal(harness.mediaQuery.listenerCount(), 0);
});
