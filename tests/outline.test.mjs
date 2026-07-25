import test from "node:test";
import assert from "node:assert/strict";
import {
  observePageOutline,
  renderPageOutline,
  setActiveOutlineLink,
} from "../app/render/outline.js";

test("outline links point to stable lesson section ids", () => {
  const sections = [
    { id: "section-intuition", title: "먼저 잡을 직관" },
    { id: "section-pcb", title: "PCB에서의 의미" },
  ];
  const html = renderPageOutline(sections, "section-intuition");
  assert.match(html, /href="#section-intuition"/);
  assert.match(html, /aria-current="location"/);
  assert.match(html, /PCB에서의 의미/);
});

test("outline returns no markup when there are no valid sections", () => {
  assert.equal(renderPageOutline(), "");
  assert.equal(renderPageOutline([]), "");
  assert.equal(renderPageOutline([null, { id: "", title: "제목 없음" }]), "");
});

test("outline escapes titles and sanitizes unsafe hash ids", () => {
  const html = renderPageOutline([{
    id: 'section-pcb" onclick="boom',
    title: "<PCB & EMC>",
  }]);

  assert.match(html, /href="#section-pcb-onclick-boom"/);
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
  assert.match(selected, /href="#section-two" aria-current="location"/);
  assert.equal((fallback.match(/aria-current="location"/g) ?? []).length, 1);
  assert.match(fallback, /href="#section-one" aria-current="location"/);
});

test("outline deduplicates colliding safe ids and marks only one current item", () => {
  const html = renderPageOutline([
    { id: "section-a b", title: "첫 번째 제목" },
    { id: "section-a@b", title: "두 번째 제목" },
    { id: "section-a-b", title: "세 번째 제목" },
  ], "section-a-b");
  const hrefs = [...html.matchAll(/href="#([^"]+)"/g)].map((match) => match[1]);

  assert.deepEqual(hrefs, ["section-a-b", "section-a-b-2", "section-a-b-3"]);
  assert.equal(new Set(hrefs).size, 3);
  assert.equal((html.match(/aria-current="location"/g) ?? []).length, 1);
  assert.match(html, /첫 번째 제목/);
  assert.match(html, /두 번째 제목/);
  assert.match(html, /세 번째 제목/);
});

test("active outline updates leave exactly one current link", () => {
  const links = ["section-one", "section-two"].map((id) => ({
    hash: `#${id}`,
    attributes: new Map([["aria-current", "location"]]),
    setAttribute(name, value) { this.attributes.set(name, value); },
    removeAttribute(name) { this.attributes.delete(name); },
  }));
  const outline = {
    querySelectorAll(selector) {
      assert.equal(selector, 'a[href^="#"]');
      return links;
    },
  };

  assert.equal(setActiveOutlineLink(outline, "section-two"), true);
  assert.equal(links[0].attributes.has("aria-current"), false);
  assert.equal(links[1].attributes.get("aria-current"), "location");
});

test("outline observer watches every section and selects the relevant entry", () => {
  const originalObserver = globalThis.IntersectionObserver;
  const links = ["section-one", "section-two"].map((id) => ({
    hash: `#${id}`,
    attributes: new Map(),
    setAttribute(name, value) { this.attributes.set(name, value); },
    removeAttribute(name) { this.attributes.delete(name); },
  }));
  const outline = { querySelectorAll: () => links };
  const sections = [
    { id: "section-one", getBoundingClientRect: () => ({ top: 220 }) },
    { id: "section-two", getBoundingClientRect: () => ({ top: 82 }) },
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
      boundingClientRect: { top: 82 },
    }]);

    assert.equal(links[0].attributes.has("aria-current"), false);
    assert.equal(links[1].attributes.get("aria-current"), "location");
  } finally {
    globalThis.IntersectionObserver = originalObserver;
  }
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
