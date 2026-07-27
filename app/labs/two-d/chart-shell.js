const PALETTE = Object.freeze({
  background: "#ffffff",
  grid: "#d8dde6",
  axis: "#6e7781",
  text: "#424a53",
  primary: "#0071e3",
  comparison: "#b76e00",
});

const SERIES_STYLE = Object.freeze({
  comparison: Object.freeze({
    color: PALETTE.comparison,
    dash: Object.freeze([7, 5]),
    lineWidth: 2,
  }),
  primary: Object.freeze({
    color: PALETTE.primary,
    dash: Object.freeze([]),
    lineWidth: 2.5,
  }),
});

function validateAxis(axis) {
  if (!axis?.label || typeof axis.unit !== "string") {
    throw new TypeError("Chart axes require labels and units");
  }
  if (!Array.isArray(axis.domain) || axis.domain.length !== 2) {
    throw new TypeError("Chart axis domain must contain two values");
  }
  const [minimum, maximum] = axis.domain;
  if (!Number.isFinite(minimum) || !Number.isFinite(maximum) || minimum >= maximum) {
    throw new RangeError("Chart axis domain must be finite and increasing");
  }
  if (!["linear", "log"].includes(axis.scale)) {
    throw new TypeError("Chart axis scale must be linear or log");
  }
  if (axis.scale === "log" && minimum <= 0) {
    throw new RangeError("Log axis domain must be positive");
  }
  if (
    !Array.isArray(axis.ticks?.values)
    || axis.ticks.values.length === 0
    || typeof axis.ticks.format !== "function"
  ) {
    throw new TypeError("Chart axis ticks require values and a formatter");
  }
  for (const value of axis.ticks.values) {
    if (
      !Number.isFinite(value)
      || value < minimum
      || value > maximum
      || (axis.scale === "log" && value <= 0)
    ) {
      throw new RangeError("Chart axis tick must lie inside its domain");
    }
  }
}

function validateAxes(axes) {
  validateAxis(axes?.x);
  validateAxis(axes?.y);
}

function validateSeries(series) {
  if (!Array.isArray(series) || series.length === 0) {
    throw new TypeError("Chart requires at least one series");
  }
  for (const entry of series) {
    if (
      !entry?.label
      || !["comparison", "primary"].includes(entry.role)
      || typeof entry.sample !== "function"
    ) {
      throw new TypeError("Chart series require a label, role, and sample function");
    }
    if (entry.sampling !== undefined) validateSampling(entry.sampling);
  }
}

function validateSampling(sampling) {
  let prototype;
  try {
    prototype = sampling === null || typeof sampling !== "object"
      ? null
      : Object.getPrototypeOf(sampling);
  } catch {
    throw new TypeError("Chart sampling must be a plain object");
  }
  if (sampling === null || Array.isArray(sampling) || prototype !== Object.prototype) {
    throw new TypeError("Chart sampling must be a plain object");
  }
  const {
    segmentsPerPixel = 1.25,
    minSegments = 64,
    maxSegments = 4096,
  } = sampling;
  if (!Number.isFinite(segmentsPerPixel) || segmentsPerPixel <= 0 || segmentsPerPixel > 16) {
    throw new RangeError("Chart sampling segmentsPerPixel must be between 0 and 16");
  }
  if (!Number.isInteger(minSegments) || minSegments < 32 || minSegments > 8192) {
    throw new RangeError("Chart sampling minSegments must be between 32 and 8192");
  }
  if (!Number.isInteger(maxSegments) || maxSegments < 32 || maxSegments > 8192) {
    throw new RangeError("Chart sampling maxSegments must be between 32 and 8192");
  }
  if (minSegments > maxSegments) {
    throw new RangeError("Chart sampling minSegments cannot exceed maxSegments");
  }
}

function segmentCount(entry, plotWidth) {
  const sampling = entry.sampling ?? {};
  const segmentsPerPixel = sampling.segmentsPerPixel ?? 1.25;
  const minSegments = sampling.minSegments ?? 64;
  const maxSegments = sampling.maxSegments ?? 4096;
  return Math.min(maxSegments, Math.max(minSegments, Math.ceil(plotWidth * segmentsPerPixel)));
}

function axisTitle(axis) {
  return axis.unit ? `${axis.label} (${axis.unit})` : axis.label;
}

function scalePosition(axis, value) {
  const [minimum, maximum] = axis.domain;
  if (!Number.isFinite(value) || (axis.scale === "log" && value <= 0)) return Number.NaN;
  if (axis.scale === "log") {
    return (Math.log(value) - Math.log(minimum)) / (Math.log(maximum) - Math.log(minimum));
  }
  return (value - minimum) / (maximum - minimum);
}

function valueAtPosition(axis, position) {
  const [minimum, maximum] = axis.domain;
  if (axis.scale === "log") {
    return Math.exp(Math.log(minimum) + position * (Math.log(maximum) - Math.log(minimum)));
  }
  return minimum + position * (maximum - minimum);
}

function orderedSeries(series) {
  return [...series].sort((left, right) => {
    const order = { comparison: 0, primary: 1 };
    return order[left.role] - order[right.role];
  });
}

function measuredTextWidth(ctx, label) {
  const measured = ctx.measureText?.(label)?.width;
  return Number.isFinite(measured) ? measured : Math.max(7, label.length * 7);
}

function visibleXTicks(ctx, geometry, axis) {
  const entries = axis.ticks.values.map((value) => {
    const label = String(axis.ticks.format(value));
    const width = measuredTextWidth(ctx, label);
    return {
      label,
      left: geometry.xAt(value) - width / 2,
      right: geometry.xAt(value) + width / 2,
      value,
      width,
      x: geometry.xAt(value),
    };
  });
  if (entries.length <= 2) return entries;

  const minimumGap = 10;
  const first = entries[0];
  const last = entries.at(-1);
  const visible = [first];
  for (const candidate of entries.slice(1, -1)) {
    const previous = visible.at(-1);
    if (
      candidate.left - previous.right >= minimumGap
      && last.left - candidate.right >= minimumGap
    ) {
      visible.push(candidate);
    }
  }
  visible.push(last);
  return visible;
}

function drawGridAndAxes(ctx, geometry, axes, xTicks) {
  const { margin, plotWidth, plotHeight, xAt, yAt } = geometry;
  ctx.setLineDash([]);
  ctx.strokeStyle = PALETTE.grid;
  ctx.lineWidth = 1;
  for (const tick of xTicks) {
    const x = xAt(tick.value);
    ctx.beginPath();
    ctx.moveTo(x, margin.top);
    ctx.lineTo(x, margin.top + plotHeight);
    ctx.stroke();
  }
  for (const tick of axes.y.ticks.values) {
    const y = yAt(tick);
    ctx.beginPath();
    ctx.moveTo(margin.left, y);
    ctx.lineTo(margin.left + plotWidth, y);
    ctx.stroke();
  }

  ctx.strokeStyle = PALETTE.axis;
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.moveTo(margin.left, margin.top);
  ctx.lineTo(margin.left, margin.top + plotHeight);
  ctx.lineTo(margin.left + plotWidth, margin.top + plotHeight);
  ctx.stroke();
}

function drawTicksAndTitles(ctx, geometry, axes, xTicks) {
  const {
    height,
    margin,
    plotWidth,
    plotHeight,
    xAt,
    yAt,
  } = geometry;
  ctx.fillStyle = PALETTE.axis;
  ctx.font = "11px system-ui, sans-serif";
  ctx.textBaseline = "top";
  ctx.textAlign = "center";
  for (const tick of xTicks) {
    ctx.fillText(tick.label, tick.x, margin.top + plotHeight + 7);
  }
  ctx.textBaseline = "middle";
  ctx.textAlign = "right";
  for (const tick of axes.y.ticks.values) {
    ctx.fillText(axes.y.ticks.format(tick), margin.left - 8, yAt(tick));
  }

  ctx.fillStyle = PALETTE.text;
  ctx.font = "600 12px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "bottom";
  ctx.fillText(axisTitle(axes.x), margin.left + plotWidth / 2, height - 2);
  ctx.save();
  ctx.translate(13, margin.top + plotHeight / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.fillText(axisTitle(axes.y), 0, 0);
  ctx.restore();
}

function drawCurve(ctx, geometry, axis, entry) {
  const style = SERIES_STYLE[entry.role];
  const segments = segmentCount(entry, geometry.plotWidth);
  ctx.strokeStyle = style.color;
  ctx.lineWidth = style.lineWidth;
  ctx.setLineDash(style.dash);
  ctx.beginPath();
  let drawing = false;
  for (let point = 0; point <= segments; point += 1) {
    const x = valueAtPosition(axis, point / segments);
    const y = entry.sample(x);
    const px = geometry.xAt(x);
    const py = geometry.yAt(y);
    if (!Number.isFinite(px) || !Number.isFinite(py)) {
      drawing = false;
      continue;
    }
    if (!drawing) {
      ctx.moveTo(px, py);
      drawing = true;
    } else {
      ctx.lineTo(px, py);
    }
  }
  ctx.stroke();

  if (entry.role === "primary") {
    const markerX = valueAtPosition(axis, 0.75);
    const markerY = entry.sample(markerX);
    const px = geometry.xAt(markerX);
    const py = geometry.yAt(markerY);
    if (Number.isFinite(px) && Number.isFinite(py)) {
      ctx.setLineDash([]);
      ctx.fillStyle = style.color;
      ctx.beginPath();
      ctx.arc(px, py, 3.25, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawLegend(ctx, series, margin) {
  ctx.font = "600 11px system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  let legendX = margin.left;
  for (const entry of orderedSeries(series)) {
    const style = SERIES_STYLE[entry.role];
    ctx.strokeStyle = style.color;
    ctx.lineWidth = style.lineWidth;
    ctx.setLineDash(style.dash);
    ctx.beginPath();
    ctx.moveTo(legendX, 19);
    ctx.lineTo(legendX + 18, 19);
    ctx.stroke();
    if (entry.role === "primary") {
      ctx.setLineDash([]);
      ctx.fillStyle = style.color;
      ctx.beginPath();
      ctx.arc(legendX + 9, 19, 3.1, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = PALETTE.text;
    ctx.fillText(entry.label, legendX + 24, 19);
    legendX += 32 + Math.max(64, entry.label.length * 13);
  }
  ctx.setLineDash([]);
}

function drawChart(ctx, width, height, axes, series) {
  const margin = { top: 46, right: 18, bottom: 42, left: 56 };
  const plotWidth = Math.max(1, width - margin.left - margin.right);
  const plotHeight = Math.max(1, height - margin.top - margin.bottom);
  const geometry = {
    width,
    height,
    margin,
    plotWidth,
    plotHeight,
    xAt: (value) => margin.left + scalePosition(axes.x, value) * plotWidth,
    yAt: (value) => margin.top + (1 - scalePosition(axes.y, value)) * plotHeight,
  };

  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = PALETTE.background;
  ctx.fillRect(0, 0, width, height);
  ctx.font = "11px system-ui, sans-serif";
  const xTicks = visibleXTicks(ctx, geometry, axes.x);
  drawGridAndAxes(ctx, geometry, axes, xTicks);
  drawTicksAndTitles(ctx, geometry, axes, xTicks);

  ctx.save();
  ctx.beginPath();
  ctx.rect(margin.left, margin.top, plotWidth, plotHeight);
  ctx.clip();
  for (const entry of orderedSeries(series)) {
    drawCurve(ctx, geometry, axes.x, entry);
  }
  ctx.restore();
  drawLegend(ctx, series, margin);
}

function safeCall(action) {
  try {
    action?.();
  } catch {
    // Cleanup must continue so a later resource cannot leak.
  }
}

export function createChartShell({
  canvas,
  axes,
  series,
  environment = globalThis,
}) {
  const context = canvas?.getContext?.("2d");
  if (!context) throw new Error("Chart canvas requires a 2D context");
  validateAxes(axes);
  validateSeries(series);

  let active = true;
  let frameId = null;
  let current = { axes, series };
  let media = null;
  let mediaListening = false;
  let observer = null;
  let reduceMotion = false;

  const render = () => {
    if (!active) return;
    const width = Math.max(1, canvas.clientWidth || 320);
    const height = Math.max(1, canvas.clientHeight || 210);
    const rawRatio = Number(environment.devicePixelRatio);
    const ratio = Math.min(2, Math.max(1, Number.isFinite(rawRatio) ? rawRatio : 1));
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    if (typeof context.setTransform === "function") {
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
    } else {
      context.scale(ratio, ratio);
    }
    drawChart(context, width, height, current.axes, current.series);
  };

  const schedule = () => {
    if (!active) return;
    if (reduceMotion || typeof environment.requestAnimationFrame !== "function") {
      if (frameId !== null) {
        safeCall(() => environment.cancelAnimationFrame?.(frameId));
        frameId = null;
      }
      render();
      return;
    }
    if (frameId !== null) return;
    frameId = environment.requestAnimationFrame(() => {
      frameId = null;
      render();
    });
  };

  const onMotionChange = (event) => {
    reduceMotion = Boolean(event.matches);
    schedule();
  };

  const rollback = () => {
    active = false;
    if (frameId !== null) {
      safeCall(() => environment.cancelAnimationFrame?.(frameId));
      frameId = null;
    }
    safeCall(() => observer?.disconnect());
    observer = null;
    if (mediaListening) {
      safeCall(() => media?.removeEventListener?.("change", onMotionChange));
      mediaListening = false;
    }
  };

  try {
    media = environment.matchMedia?.("(prefers-reduced-motion: reduce)") ?? null;
    reduceMotion = Boolean(media?.matches);
    if (typeof media?.addEventListener === "function") {
      mediaListening = true;
      media.addEventListener("change", onMotionChange);
    }
    if (typeof environment.ResizeObserver === "function") {
      observer = new environment.ResizeObserver(schedule);
    }
    render();
    observer?.observe(canvas);
  } catch (error) {
    rollback();
    throw error;
  }

  return {
    update(next) {
      if (!active) return;
      const nextAxes = next.axes ?? current.axes;
      const nextSeries = next.series ?? current.series;
      validateAxes(nextAxes);
      validateSeries(nextSeries);
      current = { axes: nextAxes, series: nextSeries };
      schedule();
    },
    resize: schedule,
    dispose: rollback,
  };
}
