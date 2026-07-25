import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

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
