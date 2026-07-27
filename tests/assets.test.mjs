import test from "node:test";
import assert from "node:assert/strict";
import { access, readFile, stat } from "node:fs/promises";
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

test("return path 3d fallback is a substantial 16:9 PNG", async () => {
  const url = new URL(
    "../assets/lab-fallbacks/return-path-continuous-vs-split.png",
    import.meta.url,
  );
  const info = await stat(url);
  const bytes = await readFile(url);

  assert.ok(info.size > 100_000, "fallback should retain readable diagram detail");
  assert.deepEqual([...bytes.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10]);
  const width = bytes.readUInt32BE(16);
  const height = bytes.readUInt32BE(20);
  assert.ok(width >= 1200, `expected width >= 1200, received ${width}`);
  assert.ok(height >= 675, `expected height >= 675, received ${height}`);
  assert.ok(Math.abs(width / height - 16 / 9) < 0.03, `${width}×${height} is not 16:9`);
});

test("the three additional spatial lab fallbacks are substantial readable PNGs", async () => {
  for (const name of ["field-energy.png", "via-transition.png", "probe-loop.png"]) {
    const url = new URL(`../assets/lab-fallbacks/${name}`, import.meta.url);
    const info = await stat(url);
    const bytes = await readFile(url);

    assert.ok(info.size > 100_000, `${name} should retain readable diagram detail`);
    assert.deepEqual(
      [...bytes.subarray(0, 8)],
      [137, 80, 78, 71, 13, 10, 26, 10],
      `${name} PNG signature`,
    );
    const width = bytes.readUInt32BE(16);
    const height = bytes.readUInt32BE(20);
    assert.ok(width >= 1200, `${name} expected width >= 1200, received ${width}`);
    assert.ok(height >= 675, `${name} expected height >= 675, received ${height}`);
    assert.ok(
      Math.abs(width / height - 16 / 9) < 0.03,
      `${name} ${width}×${height} is not 16:9`,
    );
  }
});
