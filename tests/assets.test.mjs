import test from "node:test";
import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import { course } from "../course/manifest.js";
import { flattenLessons } from "../app/content-schema.js";
import { labIds } from "../app/labs/registry.js";

test("all referenced diagrams exist and all lessons reference implemented labs", async () => {
  const lessons = flattenLessons(course);
  for (const lesson of lessons) {
    if (lesson.diagram) {
      await access(new URL(`../${lesson.diagram}`, import.meta.url));
    }
    if (lesson.lab) {
      assert.ok(labIds.includes(lesson.lab), `${lesson.id} references missing lab ${lesson.lab}`);
    }
  }
});

test("three.js runtime and license are vendored for offline labs", async () => {
  const moduleUrl = new URL("../vendor/three.module.min.js", import.meta.url);
  const coreUrl = new URL("../vendor/three.core.min.js", import.meta.url);
  await access(moduleUrl);
  await access(coreUrl);
  const moduleSource = await readFile(moduleUrl, "utf8");
  const relativeImports = [...new Set(
    [...moduleSource.matchAll(/from\s*["'](\.\/[^"']+)["']/g)].map((match) => match[1]),
  )];
  assert.deepEqual(relativeImports, ["./three.core.min.js"]);
  for (const specifier of relativeImports) {
    await access(new URL(specifier, moduleUrl));
  }
  const license = await readFile(new URL("../vendor/LICENSE.three.txt", import.meta.url), "utf8");
  assert.match(license, /MIT License/);
});

test("vendored three.js module loads the pinned runtime revision", async () => {
  const moduleUrl = new URL("../vendor/three.module.min.js", import.meta.url);
  moduleUrl.searchParams.set("asset-test", `${process.pid}-${Date.now()}`);
  const three = await import(moduleUrl.href);
  assert.equal(three.REVISION, "185");
});
