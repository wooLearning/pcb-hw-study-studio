import test from "node:test";
import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";

test("the shell uses course, reader, and page-outline regions", async () => {
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  assert.match(html, /id="course-rail"/);
  assert.match(html, /id="lesson-stage"/);
  assert.match(html, /id="page-outline"/);
  assert.match(html, /id="command-search"/);
  assert.match(html, /<script type="module" src="app\/bootstrap\.js"><\/script>/);
  assert.doesNotMatch(html, /id="lab-dock"/);
  assert.doesNotMatch(html, /LAB ONLINE|LAB DOCK|NO ACTIVE SIGNAL/);
});

test("the outline stylesheet loads between shell and lesson styles", async () => {
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  const shell = html.indexOf('href="styles/shell.css"');
  const outline = html.indexOf('href="styles/outline.css"');
  const lesson = html.indexOf('href="styles/lesson.css"');

  assert.ok(shell >= 0 && outline > shell && lesson > outline);
});

test("bootstrap does not query or activate removed shell controls", async () => {
  const bootstrap = await readFile(new URL("../app/bootstrap.js", import.meta.url), "utf8");
  for (const selector of [
    "lab-dock",
    "lab-stage",
    "lab-close",
    "theme-toggle",
    "top-progress",
  ]) {
    assert.doesNotMatch(bootstrap, new RegExp(`["']#${selector}["']`));
  }
  assert.doesNotMatch(bootstrap, /["']lab-open["']/);
  assert.doesNotMatch(bootstrap, /\bmountLab\b/);
});

test("search lesson links use the shared route encoder", async () => {
  const bootstrap = await readFile(new URL("../app/bootstrap.js", import.meta.url), "utf8");
  assert.match(bootstrap, /lessonRouteHref\(lesson\.id\)/);
});

test("bootstrap rejects invalid routes before lesson fallback", async () => {
  const bootstrap = await readFile(new URL("../app/bootstrap.js", import.meta.url), "utf8");
  const invalidGuard = bootstrap.indexOf('route.kind === "invalid"');
  const lessonFallback = bootstrap.indexOf("findLesson(course, route.id)");

  assert.notEqual(invalidGuard, -1, "missing invalid route guard");
  assert.ok(invalidGuard < lessonFallback, "invalid route guard must precede lesson fallback");
});

test("bootstrap renders lesson outlines and clears observers before every route", async () => {
  const bootstrap = await readFile(new URL("../app/bootstrap.js", import.meta.url), "utf8");
  const renderRouteStart = bootstrap.indexOf("function renderRoute(route)");
  const disconnect = bootstrap.indexOf("outlineObserver?.disconnect()", renderRouteStart);
  const invalidGuard = bootstrap.indexOf('route.kind === "invalid"', renderRouteStart);

  assert.match(bootstrap, /document\.querySelector\("#page-outline"\)/);
  assert.match(bootstrap, /renderPageOutline\(sections\)/);
  assert.match(bootstrap, /observePageOutline\(elements\.outline, sectionElements\)/);
  assert.match(bootstrap, /elements\.outline\.addEventListener\("click",/);
  assert.match(bootstrap, /elements\.outline\.addEventListener\("auxclick",/);
  assert.match(bootstrap, /handlePageOutlineClick\(event, elements\.stage\)/);
  assert.ok(disconnect > renderRouteStart && disconnect < invalidGuard);
});

test("reader print styles remove navigation chrome and collapse the shell", async () => {
  const shellCss = await readFile(new URL("../styles/shell.css", import.meta.url), "utf8");
  const printStart = shellCss.indexOf("@media print");

  assert.notEqual(printStart, -1, "missing @media print rules");
  const printCss = shellCss.slice(printStart);
  assert.match(
    printCss,
    /\.global-bar,\s*\.course-rail,\s*\.page-outline\s*\{[^}]*display:\s*none\s*!important;/,
  );
  assert.match(
    printCss,
    /\.reader-shell\s*\{[^}]*display:\s*block;[^}]*padding:\s*0;/,
  );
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

test("course navigator small text uses the accessible secondary color", async () => {
  const shellCss = await readFile(new URL("../styles/shell.css", import.meta.url), "utf8");
  for (const selector of [
    String.raw`\.course-part__toggle small`,
    String.raw`\.course-part__count`,
    String.raw`\.course-lesson__index`,
    String.raw`\.course-lesson__status`,
  ]) {
    assert.match(
      shellCss,
      new RegExp(`${selector}\\s*\\{[^}]*color:\\s*var\\(--text-secondary\\)`, "s"),
    );
  }
});

test("light tokens cover the approved system and staged CSS compatibility", async () => {
  const stylesUrl = new URL("../styles/", import.meta.url);
  const fileNames = (await readdir(stylesUrl)).filter((name) => name.endsWith(".css"));
  const stylesheets = await Promise.all(
    fileNames.map((name) => readFile(new URL(name, stylesUrl), "utf8")),
  );
  const tokenCss = await readFile(new URL("tokens.css", stylesUrl), "utf8");
  const actualTokens = new Map(
    [...tokenCss.matchAll(/^\s*(--[\w-]+):\s*([^;]+);/gm)]
      .map(([, name, value]) => [name, value.trim()]),
  );
  const localTokens = new Set(["--block-order"]);
  const referencedTokens = new Set(
    stylesheets.flatMap((css) =>
      [...css.matchAll(/var\(\s*(--[\w-]+)/g)].map(([, name]) => name)),
  );
  const unresolvedTokens = [...referencedTokens]
    .filter((name) => !actualTokens.has(name) && !localTokens.has(name))
    .sort();

  assert.deepEqual(unresolvedTokens, []);

  const expectedTokens = {
    "--page": "#f5f5f7",
    "--surface": "#ffffff",
    "--surface-muted": "#f9f9fb",
    "--text-primary": "#1d1d1f",
    "--text-secondary": "#6e6e73",
    "--line": "rgba(0, 0, 0, .10)",
    "--line-strong": "rgba(0, 0, 0, .18)",
    "--accent": "#0071e3",
    "--accent-soft": "rgba(0, 113, 227, .08)",
    "--warning": "#9a6700",
    "--danger": "#b42318",
    "--font-sans": '-apple-system, BlinkMacSystemFont, "Pretendard", "Noto Sans KR", sans-serif',
    "--font-mono": '"SFMono-Regular", Consolas, "Liberation Mono", monospace',
    "--reader": "812px",
    "--course-rail": "292px",
    "--page-outline": "216px",
    "--topbar": "52px",
    "--radius-sm": "10px",
    "--radius-md": "14px",
    "--ease": "cubic-bezier(.2, .8, .2, 1)",
    "--surface-1": "var(--surface)",
    "--surface-2": "var(--surface-muted)",
    "--surface-3": "#ececf0",
    "--ink-0": "var(--text-primary)",
    "--ink-1": "var(--text-primary)",
    "--ink-2": "var(--text-secondary)",
    "--ink-3": "#86868b",
    "--phosphor": "var(--accent)",
    "--phosphor-dim": "#005bb5",
    "--cyan": "#0a84ff",
    "--amber": "#b26a00",
    "--coral": "var(--danger)",
    "--violet": "#5e5ce6",
    "--surface-0": "var(--page)",
    "--rail": "var(--course-rail)",
    "--dock": "356px",
    "--shadow": "0 16px 45px rgba(32, 52, 46, .13)",
  };

  for (const [name, value] of Object.entries(expectedTokens)) {
    assert.equal(actualTokens.get(name), value, `${name} must match the approved token map`);
  }
});

test("lesson styles establish the approved long-form reading rhythm", async () => {
  const css = await readFile(new URL("../styles/lesson.css", import.meta.url), "utf8");

  assert.match(
    css,
    /\.lesson-page,\s*\.tool-page\s*\{[^}]*width:\s*min\(var\(--reader\),\s*calc\(100%\s*-\s*64px\)\)/s,
  );
  assert.match(
    css,
    /\.lesson-summary,\s*\.block-body\s*>\s*p\s*\{[^}]*font-size:\s*clamp\(17px,\s*[^,]+,\s*18px\);[^}]*line-height:\s*1\.8/s,
  );
  assert.match(
    css,
    /\.lesson-block\s*\{[^}]*display:\s*block;[^}]*padding:\s*34px\s+0;[^}]*border:\s*0;[^}]*border-top:\s*1px\s+solid\s+var\(--line\);[^}]*background:\s*transparent;/s,
  );
  assert.doesNotMatch(css, /repeating-linear-gradient/);
});

test("manifest lesson figures preserve their 16:9 image ratio at every breakpoint", async () => {
  const css = await readFile(new URL("../styles/lesson.css", import.meta.url), "utf8");
  const aspectRules = [...css.matchAll(
    /(\.lesson-figure(?:--manifest)?\s+img)\s*\{[^}]*aspect-ratio:\s*([^;]+);/gs,
  )].map((match) => ({
    selector: match[1],
    ratio: match[2].replace(/\s+/g, " ").trim(),
    index: match.index,
  }));

  assert.deepEqual(
    aspectRules.map(({ selector, ratio }) => ({ selector, ratio })),
    [
      { selector: ".lesson-figure img", ratio: "12 / 5" },
      { selector: ".lesson-figure--manifest img", ratio: "16 / 9" },
    ],
  );
  assert.ok(
    aspectRules[1].index > aspectRules[0].index,
    "manifest ratio must win the cascade after the legacy SVG rule",
  );
});

test("lesson learning tools use bright grouped surfaces", async () => {
  const css = await readFile(new URL("../styles/lesson.css", import.meta.url), "utf8");

  assert.match(
    css,
    /\.equation\s*\{[^}]*border:\s*1px\s+solid\s+rgba\(0,\s*113,\s*227,\s*\.22\);[^}]*background:\s*#f7fbff;/s,
  );
  for (const selector of [String.raw`\.inline-figure`, String.raw`\.textbook-note`, String.raw`\.checklist`, String.raw`\.inline-lab`]) {
    assert.match(
      css,
      new RegExp(`${selector}\\s*\\{[^}]*(?:border|background):`, "s"),
      `${selector} must have a real grouped surface`,
    );
  }
  assert.match(css, /\.lab-error\s*\{[^}]*color:\s*var\(--danger\)/s);
  assert.match(css, /\.inline-figure\s+img\s*\{[^}]*max-width:\s*100%/s);
});

test("lesson metadata uses restrained accessible reading surfaces", async () => {
  const css = await readFile(new URL("../styles/lesson.css", import.meta.url), "utf8");

  assert.match(
    css,
    /\.lesson-objectives\s*\{[^}]*border:\s*1px\s+solid\s+var\(--line\);[^}]*background:\s*var\(--surface-muted\);/s,
  );
  assert.match(
    css,
    /\.lesson-safety\s*\{[^}]*border:\s*1px\s+solid\s+rgba\(154,\s*103,\s*0,\s*\.24\);[^}]*border-left:\s*4px\s+solid\s+var\(--warning\);[^}]*background:\s*#fffbeb;/s,
  );
  assert.match(
    css,
    /\.lesson-references\s*\{[^}]*border-top:\s*1px\s+solid\s+var\(--line\);/s,
  );
  assert.match(css, /\.lesson-references\s+a\s*\{[^}]*color:\s*var\(--accent\)/s);
  assert.doesNotMatch(
    css,
    /\.lesson-(?:objectives|safety|references)[^{]*::(?:before|after)\s*\{/,
  );
});

test("reader and lab styles preserve keyboard, motion, and mobile accessibility", async () => {
  const lessonCss = await readFile(new URL("../styles/lesson.css", import.meta.url), "utf8");
  const labCss = await readFile(new URL("../styles/lab.css", import.meta.url), "utf8");
  const css = `${lessonCss}\n${labCss}`;

  assert.match(css, /:focus-visible\s*\{[^}]*outline:/s);
  assert.match(css, /@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{[^}]*transition:\s*none\s*!important;[^}]*animation:\s*none\s*!important;/s);
  assert.match(
    lessonCss,
    /@media\s*\(max-width:\s*720px\)\s*\{[\s\S]*?\.lesson-page,\s*\.tool-page\s*\{[^}]*width:\s*calc\(100%\s*-\s*30px\)/,
  );
  assert.match(css, /@media\s*\(max-width:\s*720px\)[\s\S]*?min-height:\s*44px/);
  assert.match(labCss, /\.lab-control\s+input\[type="range"\]:focus-visible\s*\{[^}]*outline:/s);
  assert.match(labCss, /\.lab-control\s+input\[type="range"\]\s*\{[^}]*min-height:\s*44px/s);
  assert.doesNotMatch(labCss, /repeating-linear-gradient|#04100d|scanline/i);
});

test("print stylesheet emits clean article content and hides interactive chrome", async () => {
  const css = await readFile(new URL("../styles/print.css", import.meta.url), "utf8");

  assert.match(
    css,
    /\.global-bar,\s*\.instrument-bar,\s*\.course-rail,\s*\.page-outline,[\s\S]*?\.lab-controls[\s\S]*?\{[^}]*display:\s*none\s*!important;/,
  );
  assert.match(css, /\.lesson-page,\s*\.tool-page\s*\{[^}]*width:\s*100%;[^}]*padding:\s*0;/s);
  assert.match(
    css,
    /\.equation,\s*\.inline-figure,\s*\.lesson-figure,\s*\.textbook-note,\s*\.checklist\s*\{[^}]*break-inside:\s*avoid;/s,
  );
  assert.match(css, /\.scope-frame\s*\{[^}]*display:\s*none\s*!important;/s);
  assert.match(css, /\.inline-figure\s+img,\s*\.lesson-figure\s+img\s*\{[^}]*max-width:\s*100%/s);
  assert.match(
    css,
    /\.lesson-objectives,\s*\.lesson-safety,\s*\.lesson-references\s*\{[^}]*break-inside:\s*avoid;/s,
  );
  assert.match(
    css,
    /\.lesson-references\s+a\[href\^="http"\]::after\s*\{[^}]*content:\s*" \(" attr\(href\) "\)";/s,
  );
  assert.doesNotMatch(
    css,
    /\.lesson-(?:objectives|safety|references)[^{]*\{[^}]*display:\s*none/s,
  );
});

test("the 2D Lab plot uses a high-contrast light-theme palette without glow", async () => {
  const chartShell = await readFile(new URL("../app/labs/two-d/chart-shell.js", import.meta.url), "utf8");
  const labCss = await readFile(new URL("../styles/lab.css", import.meta.url), "utf8");
  const background = labCss.match(/\.scope-frame\s*\{[^}]*background:\s*(#[0-9a-f]{6})/is)?.[1];
  const waveform = chartShell.match(/primary:\s*"(#[0-9a-f]{6})"/i)?.[1];
  const luminance = (hex) => {
    const channels = hex.slice(1).match(/.{2}/g).map((value) => {
      const channel = Number.parseInt(value, 16) / 255;
      return channel <= .04045 ? channel / 12.92 : ((channel + .055) / 1.055) ** 2.4;
    });
    return .2126 * channels[0] + .7152 * channels[1] + .0722 * channels[2];
  };

  assert.equal(background?.toLowerCase(), "#ffffff");
  assert.equal(waveform?.toLowerCase(), "#0071e3");
  assert.ok(
    (luminance(background) + .05) / (luminance(waveform) + .05) >= 3,
    "waveform must have at least 3:1 contrast against the plotting surface",
  );
  assert.match(chartShell, /grid:\s*"#d8dde6"/i);
  assert.match(chartShell, /comparison:\s*"#b76e00"/i);
  assert.doesNotMatch(chartShell, /#79eeab|rgba\(121,\s*238,\s*171|shadowBlur|shadowColor/i);
});

test("print keeps Lab evidence while hiding only interactive controls", async () => {
  const css = await readFile(new URL("../styles/print.css", import.meta.url), "utf8");

  assert.doesNotMatch(css, /\.lab-controls,\s*\.lab-readout\s*\{[^}]*display:\s*none/s);
  assert.match(
    css,
    /\.lab-readout\s*\{[^}]*display:\s*grid;[^}]*grid-template-columns:\s*repeat\(2,\s*minmax\(0,\s*1fr\)\)/s,
  );
  assert.match(css, /\.lab-readout\s+span\s*\{[^}]*border:\s*1px\s+solid\s+#999/s);
  assert.match(css, /\.lab-readout\s+(?:small|strong)[\s\S]*?color:\s*#000\s*!important;/);
});

test("Lab range styling does not capture future input types", async () => {
  const css = await readFile(new URL("../styles/lab.css", import.meta.url), "utf8");

  assert.match(css, /\.lab-control\s+input\[type="range"\]\s*\{/);
  assert.match(css, /\.lab-control\s+input\[type="range"\]:focus-visible\s*\{/);
  assert.doesNotMatch(css, /\.lab-control\s+input(?!\[type="range"\])/);
});
