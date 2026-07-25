import { copyFile, mkdir } from "node:fs/promises";

const vendorDirectory = new URL("../vendor/", import.meta.url);

await mkdir(vendorDirectory, { recursive: true });
await copyFile(
  new URL("../node_modules/three/build/three.module.min.js", import.meta.url),
  new URL("three.module.min.js", vendorDirectory),
);
await copyFile(
  new URL("../node_modules/three/build/three.core.min.js", import.meta.url),
  new URL("three.core.min.js", vendorDirectory),
);
await copyFile(
  new URL("../node_modules/three/LICENSE", import.meta.url),
  new URL("LICENSE.three.txt", vendorDirectory),
);
