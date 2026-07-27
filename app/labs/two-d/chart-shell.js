const PALETTE = Object.freeze({
  background: "#ffffff",
  grid: "#d8dde6",
  axis: "#6e7781",
  text: "#424a53",
  primary: "#0071e3",
  comparison: "#b76e00",
});

const TICKS = Object.freeze([0, 0.25, 0.5, 0.75, 1]);

function clamp01(value) {
  return Math.min(1, Math.max(0, Number.isFinite(value) ? value : 0));
}

function axisTitle(axis) {
  return axis.unit ? `${axis.label} (${axis.unit})` : axis.label;
}

function tickText(value) {
  return String(Number(value.toFixed(2)));
}

function drawChart(ctx, width, height, axes, series) {
  const margin = { top: 46, right: 18, bottom: 42, left: 56 };
  const plotWidth = Math.max(1, width - margin.left - margin.right);
  const plotHeight = Math.max(1, height - margin.top - margin.bottom);
  const xAt = (value) => margin.left + clamp01(value) * plotWidth;
  const yAt = (value) => margin.top + (1 - clamp01(value)) * plotHeight;

  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = PALETTE.background;
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = PALETTE.grid;
  ctx.lineWidth = 1;
  for (const tick of TICKS) {
    ctx.beginPath();
    ctx.moveTo(xAt(tick), margin.top);
    ctx.lineTo(xAt(tick), margin.top + plotHeight);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(margin.left, yAt(tick));
    ctx.lineTo(margin.left + plotWidth, yAt(tick));
    ctx.stroke();
  }

  ctx.strokeStyle = PALETTE.axis;
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.moveTo(margin.left, margin.top);
  ctx.lineTo(margin.left, margin.top + plotHeight);
  ctx.lineTo(margin.left + plotWidth, margin.top + plotHeight);
  ctx.stroke();

  ctx.fillStyle = PALETTE.axis;
  ctx.font = "11px system-ui, sans-serif";
  ctx.textBaseline = "top";
  ctx.textAlign = "center";
  for (const tick of TICKS) {
    ctx.fillText(tickText(tick), xAt(tick), margin.top + plotHeight + 7);
  }
  ctx.textBaseline = "middle";
  ctx.textAlign = "right";
  for (const tick of TICKS) {
    ctx.fillText(tickText(tick), margin.left - 8, yAt(tick));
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

  const colors = [PALETTE.primary, PALETTE.comparison];
  series.forEach((entry, index) => {
    ctx.strokeStyle = entry.color ?? colors[index % colors.length];
    ctx.lineWidth = index === 0 ? 2.5 : 2;
    ctx.beginPath();
    for (let point = 0; point <= 160; point += 1) {
      const x = point / 160;
      const px = xAt(x);
      const py = yAt(entry.sample(x));
      if (point === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  });

  ctx.font = "600 11px system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  let legendX = margin.left;
  for (const [index, entry] of series.entries()) {
    const color = entry.color ?? colors[index % colors.length];
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(legendX, 19);
    ctx.lineTo(legendX + 18, 19);
    ctx.stroke();
    ctx.fillStyle = PALETTE.text;
    ctx.fillText(entry.label, legendX + 24, 19);
    legendX += 32 + Math.max(64, entry.label.length * 13);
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
  if (!axes?.x?.label || !axes?.y?.label) throw new TypeError("Chart axes require explicit labels");
  if (!Array.isArray(series) || series.length === 0) throw new TypeError("Chart requires at least one series");

  let active = true;
  let frameId = null;
  let current = { axes, series };
  const media = environment.matchMedia?.("(prefers-reduced-motion: reduce)") ?? null;
  let reduceMotion = Boolean(media?.matches);

  const render = () => {
    if (!active) return;
    const width = Math.max(1, canvas.clientWidth || 320);
    const height = Math.max(1, canvas.clientHeight || 210);
    const ratio = Math.min(2, Math.max(1, environment.devicePixelRatio ?? 1));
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
        environment.cancelAnimationFrame?.(frameId);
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
  media?.addEventListener?.("change", onMotionChange);

  const observer = typeof environment.ResizeObserver === "function"
    ? new environment.ResizeObserver(schedule)
    : null;

  try {
    render();
    observer?.observe(canvas);
  } catch (error) {
    media?.removeEventListener?.("change", onMotionChange);
    observer?.disconnect();
    throw error;
  }

  return {
    update(next) {
      if (!active) return;
      current = {
        axes: next.axes ?? current.axes,
        series: next.series ?? current.series,
      };
      schedule();
    },
    resize: schedule,
    dispose() {
      if (!active) return;
      active = false;
      if (frameId !== null) {
        environment.cancelAnimationFrame?.(frameId);
        frameId = null;
      }
      observer?.disconnect();
      media?.removeEventListener?.("change", onMotionChange);
    },
  };
}
