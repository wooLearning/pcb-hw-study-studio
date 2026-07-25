import test from "node:test";
import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";

test("index has semantic application landmarks", async () => {
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");

  for (const marker of [
    "<header",
    "<nav",
    "<main",
    'id="search-input"',
    'id="chapter-view"',
  ]) {
    assert.ok(html.includes(marker), `missing ${marker}`);
  }
});

test("icon-only controls retain accessible names on mobile", async () => {
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  assert.match(html, /id="search-open"[^>]+aria-label="개념 검색 열기"/);
});

test("application loads every content module", async () => {
  const app = await readFile(new URL("../scripts/app.js", import.meta.url), "utf8");
  for (const moduleName of [
    "foundations.js",
    "electromagnetics-pcb.js",
    "integrity-emc.js",
    "measurement-debug.js",
    "references.js",
  ]) {
    assert.ok(app.includes(moduleName), `missing ${moduleName}`);
  }
});

test("GitHub Pages support files are present and assets use project-relative URLs", async () => {
  await access(new URL("../.nojekyll", import.meta.url));
  await access(new URL("../404.html", import.meta.url));
  await access(new URL("../README.md", import.meta.url));

  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  assert.doesNotMatch(html, /(?:href|src)="\/(?!\/)/);
});
