import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

test("new study studio shell exposes course, lesson and lab landmarks", async () => {
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  for (const marker of [
    'id="course-rail"',
    'id="lesson-stage"',
    'id="lab-dock"',
    'id="command-search"',
    'src="app/bootstrap.js"',
  ]) {
    assert.ok(html.includes(marker), `missing ${marker}`);
  }
});

test("the document ships the light textbook theme", async () => {
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  const tokens = await readFile(new URL("../styles/tokens.css", import.meta.url), "utf8");
  assert.match(html, /<html lang="ko" data-theme="light">/);
  assert.match(html, /name="theme-color" content="#f5f5f7"/i);
  assert.match(tokens, /--page:\s*#f5f5f7/i);
  assert.match(tokens, /--text-primary:\s*#1d1d1f/i);
  assert.match(tokens, /--accent:\s*#0071e3/i);
});
