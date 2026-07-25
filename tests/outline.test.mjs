import test from "node:test";
import assert from "node:assert/strict";
import {
  handlePageOutlineClick,
  observePageOutline,
  renderPageOutline,
  selectActiveOutlineSection,
  setActiveOutlineLink,
} from "../app/render/outline.js";

test("outline links point to stable lesson section ids", () => {
  const sections = [
    { id: "section-intuition", title: "먼저 잡을 직관" },
    { id: "section-pcb", title: "PCB에서의 의미" },
  ];
  const html = renderPageOutline(sections, "section-intuition");
  assert.match(html, /href="#section-intuition"/);
  assert.match(html, /data-outline-target="section-intuition"/);
  assert.match(html, /aria-current="location"/);
  assert.match(html, /PCB에서의 의미/);
});

test("outline returns no markup when there are no valid sections", () => {
  assert.equal(renderPageOutline(), "");
  assert.equal(renderPageOutline([]), "");
  assert.equal(renderPageOutline([null, { id: "", title: "제목 없음" }]), "");
});

test("outline preserves safe ids and rejects unsafe ids without rewriting them", () => {
  const html = renderPageOutline([
    { id: 'section-pcb" onclick="boom', title: "거부할 제목" },
    { id: "section-pcb--emc_2", title: "<PCB & EMC>" },
  ]);

  assert.match(html, /href="#section-pcb--emc_2"/);
  assert.match(html, /data-outline-target="section-pcb--emc_2"/);
  assert.doesNotMatch(html, /section-pcb-onclick-boom|거부할 제목/);
  assert.match(html, /&lt;PCB &amp; EMC&gt;/);
  assert.doesNotMatch(html, /\sonclick=/);
});

test("outline marks exactly one current location and falls back to the first link", () => {
  const sections = [
    { id: "section-one", title: "하나" },
    { id: "section-two", title: "둘" },
  ];
  const selected = renderPageOutline(sections, "section-two");
  const fallback = renderPageOutline(sections, "missing");

  assert.equal((selected.match(/aria-current="location"/g) ?? []).length, 1);
  assert.match(selected, /data-outline-target="section-two" aria-current="location"/);
  assert.equal((fallback.match(/aria-current="location"/g) ?? []).length, 1);
  assert.match(fallback, /data-outline-target="section-one" aria-current="location"/);
});

test("outline filters duplicate ids instead of inventing dead-link targets", () => {
  const html = renderPageOutline([
    { id: "section-a", title: "첫 번째 제목" },
    { id: "section-a", title: "중복 제목" },
    { id: "section-b", title: "두 번째 제목" },
  ], "section-a");
  const hrefs = [...html.matchAll(/href="#([^"]+)"/g)].map((match) => match[1]);

  assert.deepEqual(hrefs, ["section-a", "section-b"]);
  assert.equal((html.match(/aria-current="location"/g) ?? []).length, 1);
  assert.match(html, /첫 번째 제목/);
  assert.doesNotMatch(html, /중복 제목/);
  assert.match(html, /두 번째 제목/);
});

test("active outline updates leave exactly one current link", () => {
  const links = ["section-one", "section-two"].map((id) => ({
    dataset: { outlineTarget: id },
    attributes: new Map([["aria-current", "location"]]),
    setAttribute(name, value) { this.attributes.set(name, value); },
    removeAttribute(name) { this.attributes.delete(name); },
  }));
  const outline = {
    querySelectorAll(selector) {
      assert.equal(selector, "a[data-outline-target]");
      return links;
    },
  };

  assert.equal(setActiveOutlineLink(outline, "section-two"), true);
  assert.equal(links[0].attributes.has("aria-current"), false);
  assert.equal(links[1].attributes.get("aria-current"), "location");
});

test("active selector keeps a tall current section while the next enters below", () => {
  const sections = [
    { id: "section-current", getBoundingClientRect: () => ({ top: 20, bottom: 520 }) },
    { id: "section-next", getBoundingClientRect: () => ({ top: 500, bottom: 740 }) },
  ];

  assert.equal(selectActiveOutlineSection(sections, 76), sections[0]);
});

test("active selector chooses the last passed section then the nearest upcoming section", () => {
  const passed = [
    { id: "section-one", getBoundingClientRect: () => ({ top: -400, bottom: -100 }) },
    { id: "section-two", getBoundingClientRect: () => ({ top: -90, bottom: 50 }) },
    { id: "section-three", getBoundingClientRect: () => ({ top: 120, bottom: 300 }) },
  ];
  const upcoming = [
    { id: "section-one", getBoundingClientRect: () => ({ top: 120, bottom: 300 }) },
    { id: "section-two", getBoundingClientRect: () => ({ top: 340, bottom: 500 }) },
  ];

  assert.equal(selectActiveOutlineSection(passed, 76), passed[1]);
  assert.equal(selectActiveOutlineSection(upcoming, 76), upcoming[0]);
});

test("outline observer recomputes live geometry for all sections", () => {
  const originalObserver = globalThis.IntersectionObserver;
  const links = ["section-one", "section-two"].map((id) => ({
    dataset: { outlineTarget: id },
    attributes: new Map(),
    setAttribute(name, value) { this.attributes.set(name, value); },
    removeAttribute(name) { this.attributes.delete(name); },
  }));
  const outline = { querySelectorAll: () => links };
  const geometry = [
    { top: 20, bottom: 500 },
    { top: 480, bottom: 700 },
  ];
  const sections = [
    { id: "section-one", getBoundingClientRect: () => geometry[0] },
    { id: "section-two", getBoundingClientRect: () => geometry[1] },
  ];
  let callback;
  let options;
  const observed = [];

  globalThis.IntersectionObserver = class {
    constructor(nextCallback, nextOptions) {
      callback = nextCallback;
      options = nextOptions;
    }
    observe(section) { observed.push(section); }
    disconnect() {}
  };

  try {
    const observer = observePageOutline(outline, sections);
    assert.ok(observer);
    assert.deepEqual(observed, sections);
    assert.match(options.rootMargin, /^-\d+px 0px -\d+% 0px$/);

    callback([{
      target: sections[1],
      isIntersecting: true,
      intersectionRatio: 0.75,
      boundingClientRect: { top: 480, bottom: 700 },
    }]);

    assert.equal(links[0].attributes.get("aria-current"), "location");
    assert.equal(links[1].attributes.has("aria-current"), false);

    geometry[0] = { top: -400, bottom: 40 };
    geometry[1] = { top: 70, bottom: 290 };
    callback([{ target: sections[0], isIntersecting: false }]);

    assert.equal(links[0].attributes.has("aria-current"), false);
    assert.equal(links[1].attributes.get("aria-current"), "location");
  } finally {
    globalThis.IntersectionObserver = originalObserver;
  }
});

test("outline click scrolls inside the lesson without following the hash", () => {
  let prevented = false;
  let scrollOptions;
  let routeHash = "#/lesson/current";
  const target = {
    id: "section-pcb",
    scrollIntoView(options) { scrollOptions = options; },
  };
  const link = {
    dataset: { outlineTarget: "section-pcb" },
  };
  const event = {
    target: { closest: (selector) => selector === "a[data-outline-target]" ? link : null },
    preventDefault() { prevented = true; },
  };
  const stage = {
    querySelectorAll: () => [target],
  };

  assert.equal(handlePageOutlineClick(event, stage, false), true);
  if (!prevented) routeHash = "#section-pcb";
  assert.equal(prevented, true);
  assert.equal(routeHash, "#/lesson/current");
  assert.deepEqual(scrollOptions, { behavior: "smooth", block: "start" });
});

test("outline click respects reduced motion and handles a missing target", () => {
  let prevented = 0;
  let scrollOptions;
  const link = { dataset: { outlineTarget: "section-safe" } };
  const event = {
    target: { closest: () => link },
    preventDefault() { prevented += 1; },
  };
  const target = {
    id: "section-safe",
    scrollIntoView(options) { scrollOptions = options; },
  };

  assert.equal(handlePageOutlineClick(event, { querySelectorAll: () => [target] }, true), true);
  assert.deepEqual(scrollOptions, { behavior: "auto", block: "start" });
  assert.equal(handlePageOutlineClick(event, { querySelectorAll: () => [] }, true), false);
  assert.equal(prevented, 2);
});

test("outline remains usable without IntersectionObserver", () => {
  const originalObserver = globalThis.IntersectionObserver;
  globalThis.IntersectionObserver = undefined;
  try {
    assert.equal(observePageOutline({}, []), null);
  } finally {
    globalThis.IntersectionObserver = originalObserver;
  }
});
