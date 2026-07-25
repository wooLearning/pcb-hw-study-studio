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
