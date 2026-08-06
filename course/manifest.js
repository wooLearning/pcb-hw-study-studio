import { part01 } from "./part-01-orientation.js";
import { part02 } from "./part-02-signals.js";
import { part03 } from "./part-03-circuits.js";
import { part04 } from "./part-04-dynamics.js";
import { part05 } from "./part-05-devices.js";
import { part06 } from "./part-06-fields.js";
import { part07 } from "./part-07-pcb.js";
import { part08 } from "./part-08-si.js";
import { part09 } from "./part-09-pi.js";
import { part10 } from "./part-10-emc.js";
import { part11 } from "./part-11-measurement.js";
import { part12 } from "./part-12-verification.js";
import { visualManifest } from "./visual-manifest.js";

const sourceCourse = [
  part01, part02, part03, part04, part05, part06,
  part07, part08, part09, part10, part11, part12,
];

export const course = sourceCourse.map((part) => ({
  ...part,
  lessons: part.lessons.map((lesson) => ({
    ...lesson,
    visuals: visualManifest[lesson.id],
  })),
}));

export const courseMeta = {
  title: "PCB HW Study Studio",
  subtitle: "회로의 전하에서 보드 검증의 판단까지",
  version: "2.0",
  updated: "2026-08-06",
};
