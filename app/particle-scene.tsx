"use client";

import { createContext, useContext, useEffect, useRef, useState } from "react";

import coastlines from "./coastlines.json";
const tau = 2 * Math.PI;
// Natural Earth 1:110m land, sampled at half-degree latitude centers.
// Each pair bounds a strip of land in tenths of a degree longitude.
function geometry() {
  const land = [];
  for (const [row, edges] of coastlines.entries()) {
    const lat = ((row - 89.5) * tau) / 360,
      r = Math.cos(lat);
    const n = Math.round(360 * r);
    for (let i = 0; i < n; i++) {
      const lon = (i / n) * 3600 - 1800;
      if (edges.filter((e) => e < lon).length % 2) {
        land.push({
          x: r * Math.sin((lon * tau) / 3600),
          y: -Math.sin(lat),
          z: r * Math.cos((lon * tau) / 3600),
        });
      }
    }
  }
  return land;
}
function animate(canvas: HTMLCanvasElement) {
  const context = canvas.getContext("2d");
  if (!context) return;
  const ctx = context;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const land = geometry();
  let width = 0,
    height = 0,
    frame = 0,
    elapsed = 0,
    previous = 0,
    progress = 0,
    visible = true;

  let xGoal = 0,
    yGoal = 0,
    mx = 0,
    my = 0,
    power = 0,
    tracking = false;
  function leave() {
    tracking = false;
  }
  function out(e: PointerEvent) {
    if (!e.relatedTarget) leave();
  }
  function move(e: PointerEvent) {
    if (
      e.pointerType !== "mouse" ||
      reduced.matches ||
      canvas.dataset.paused === "true"
    )
      return leave();
    xGoal = e.clientX;
    yGoal = e.clientY;
    if (!power) {
      mx = xGoal;
      my = yGoal;
    }
    tracking = true;
  }

  const radius = 185;
  function point(x: number, y: number, s: number, alpha: number) {
    if (power) {
      const dx = x - mx,
        dy = y - my;
      const falloff = 1 - (dx * dx + dy * dy) / (radius * radius);
      if (falloff > 0) {
        // Ease to zero at the boundary so points enter and leave continuously.
        const force = power * falloff * falloff;
        x += (dx * 0.52 - dy * 0.22) * force;
        y += (dy * 0.52 + dx * 0.22) * force;
        s *= 1 + 0.52 * force;
        alpha += 0.32 * force;
      }
    }
    ctx.globalAlpha = Math.min(1, alpha);
    ctx.fillRect(x, y, s, s);
  }
  function draw() {
    if (!width || !height) return;
    const t = elapsed / 1000;
    const mobile = width < 740;
    const travel = 1 - Math.exp(-progress * 2);
    const R = mobile
      ? Math.min(width * 0.58, 290)
      : Math.min(width * 0.29, 420);
    // Bring the globe behind the grid without sending its horizon off small screens.
    const startX = mobile ? 0.69 : 0.79;
    const cx =
      width * (startX + (0.54 - startX) * travel) +
      power * (mx / width - 0.5) * 18;
    const cy =
      (mobile ? 440 : 180) * (1 - travel) +
      (mobile
        ? Math.max(32, height * 0.63 - R)
        : Math.min(height * 0.35, 260)) *
        travel +
      R +
      power * (my / height - 0.5) * 12;
    ctx.clearRect(0, 0, width, height);
    ctx.globalAlpha = 1;
    const halo = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * 1.19);
    for (const [s, c] of [
      [0, "#020b19"],
      [0.65, "#04203a"],
      [0.79, "#075980"],
      [0.833, "#42cff6"],
      [0.84, "#d5ffff"],
      [0.846, "#3abff8aa"],
      [0.89, "#158ee33a"],
      [1, "#148dff00"],
    ] as const)
      halo.addColorStop(s, c);
    ctx.fillStyle = halo;
    ctx.fillRect(cx - R * 1.2, cy - R * 1.2, R * 2.4, R * 2.4);
    const yaw = -1.15 + t * 0.086 + progress * 1.65,
      cos = Math.cos(yaw),
      sin = Math.sin(yaw);
    function project(x: number, y: number, z: number) {
      const a = x * cos + z * sin,
        b = z * cos - x * sin,
        v = y * 0.94 + b * 0.341;
      return [
        cx + R * (a * 0.98 + v * 0.199),
        cy + R * (v * 0.98 - a * 0.199),
        b * 0.94 - y * 0.341,
      ];
    }
    ctx.fillStyle = "#a2eeff";
    for (let i = 0; i < land.length; i++) {
      const p = land[i],
        [x, y, z] = project(p.x, p.y, p.z);
      if (z > 0) point(x, y, Math.max(1.35, R * 0.0068), 0.52 + 0.42 * (1 - z));
    }
    // A second shell of triangles rotates just above the continents.
    const nodes = Array.from({ length: 480 }, (_, i) => {
      const y = (i + 0.5) / 240 - 1,
        r = Math.sqrt(1 - y * y),
        a = i * 2.39996 + 0.031 * Math.sin(i * 67);
      return project(
        r * Math.sin(a) * 1.055,
        y * 1.055,
        r * Math.cos(a) * 1.055,
      );
    });
    ctx.beginPath();
    for (const [i, [x, y, z]] of nodes.entries()) {
      if (z < -0.16) continue;
      point(x, y, 2.4, 0.89);
      for (const offset of [8, 13, 21, 34]) {
        const other = nodes[i + offset];
        if (
          other &&
          other[2] > -0.16 &&
          Math.hypot(x - other[0], y - other[1]) < R * 0.29
        ) {
          ctx.moveTo(x, y);
          ctx.lineTo(other[0], other[1]);
        }
      }
    }
    ctx.globalAlpha = 0.38 + travel * 0.22;
    ctx.strokeStyle = "#73e6ff";
    ctx.lineWidth = 0.8;
    ctx.stroke();
    if (power) {
      const light = ctx.createRadialGradient(mx, my, 0, mx, my, radius);
      light.addColorStop(0, "#58daff38");
      light.addColorStop(1, "#58daff00");
      ctx.globalAlpha = power;
      ctx.fillStyle = light;
      ctx.fillRect(mx - radius, my - radius, radius * 2, radius * 2);
    }
    ctx.fillStyle = "#93e6ff";
    for (let i = 1; i < (mobile ? 155 : 420); i++) {
      const x = (((i * 0.618034) % 1) * width + t * (1 + (i % 4))) % width;
      const y =
        (((i * 0.41421) % 1) * height +
          height +
          12 * Math.sin(t * 0.35 + i) -
          ((progress * 38) % height)) %
        height;
      point(x, y, 1 + (i % 3) * 0.55, 0.38 + 0.24 * Math.sin(t + i));
    }
    ctx.globalAlpha = 1;
  }
  function tick(now: number) {
    if (!previous) previous = now - 34;
    if (now - previous >= 32) {
      const dt = Math.min(64, now - previous);
      elapsed += dt;
      const ease = 1 - Math.exp(-dt / 110);
      mx += (xGoal - mx) * ease;
      my += (yGoal - my) * ease;
      power += ((tracking ? 1 : 0) - power) * (1 - Math.exp(-dt / 200));
      if (!tracking && power < 0.002) power = 0;
      previous = now;
      const target = (Math.max(0, window.scrollY) / Math.max(1, height)) * 0.62;
      progress += (target - progress) * 0.13;
      draw();
    }
    frame = requestAnimationFrame(tick);
  }
  function resume() {
    cancelAnimationFrame(frame);
    previous = 0;
    if (
      document.hidden ||
      !visible ||
      reduced.matches ||
      canvas.dataset.paused === "true"
    ) {
      leave();
      power = 0;
    }
    if (document.hidden || !visible) return;
    if (reduced.matches) {
      elapsed = progress = 0;
      draw();
    } else if (canvas.dataset.paused === "true") draw();
    else frame = requestAnimationFrame(tick);
  }
  const pause = new MutationObserver(resume);
  pause.observe(canvas, { attributes: true, attributeFilter: ["data-paused"] });
  const resize = new ResizeObserver(() => {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    const dpr = Math.min(devicePixelRatio, width < 700 ? 1.5 : 1.25);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    resume();
  });
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    resume();
  });
  window.addEventListener("pointermove", move, { passive: true });
  window.addEventListener("pointerout", out);
  window.addEventListener("blur", leave);
  resize.observe(canvas);
  observer.observe(canvas);
  reduced.addEventListener("change", resume);
  document.addEventListener("visibilitychange", resume);
  return () => {
    cancelAnimationFrame(frame);
    window.removeEventListener("pointermove", move);
    window.removeEventListener("pointerout", out);
    window.removeEventListener("blur", leave);
    pause.disconnect();
    resize.disconnect();
    observer.disconnect();

    reduced.removeEventListener("change", resume);
    document.removeEventListener("visibilitychange", resume);
  };
}

type Preferences = {
  paused: boolean;
  toggleMotion: () => void;
};
const BackgroundContext = createContext<Preferences | null>(null);

export function useBackground() {
  const settings = useContext(BackgroundContext);
  if (!settings) throw new Error("Missing background layout");
  return settings;
}

// Keep one canvas and animation clock alive across client-side route changes.
export default function Background({
  children,
}: {
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLCanvasElement>(null);

  const [paused, setPaused] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        setPaused(localStorage.getItem("particles") === "paused");
      } catch {}
    }, 0);
    return () => clearTimeout(timer);
  }, []);
  useEffect(() => {
    if (ref.current) return animate(ref.current);
  }, []);
  function toggleMotion() {
    setPaused(!paused);
    try {
      localStorage.setItem("particles", paused ? "playing" : "paused");
    } catch {}
  }
  return (
    <BackgroundContext.Provider value={{ paused, toggleMotion }}>
      <div className="shell">
        <div className="particle-sky" aria-hidden="true">
          <canvas ref={ref} data-paused={paused} />
        </div>
        {children}
      </div>
    </BackgroundContext.Provider>
  );
}
