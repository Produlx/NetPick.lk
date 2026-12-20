"use client";

import { createContext, useContext, useEffect, useRef, useState } from "react";

const tau = 2 * Math.PI;
type Point = [number, number, number, number];
const palettes = [
  ["#005548", "#12659d", "#954c09", "#176375", "#bb710e"],
  ["#68cdff", "#88ffe4", "#ffbc51", "#e4f5ff", "#ffdc91"],
];

// Corresponding samples on each surface give every speck a continuous path.
function geometry(count: number) {
  let seed = 9321;
  const random = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const jitter = () => random() + random() + random() - 1.5;
  return Array.from({ length: count }, () => {
    const u = random(),
      v = random(),
      angle = tau * u,
      y = 2 * v - 1;
    const r = Math.sqrt(1 - y * y),
      side = random() < 0.5 ? -1 : 1;
    const shade = random();
    let planet: Point;
    if (random() < 0.65) {
      const lon = angle + Math.sin(y * 10) * 0.24;
      const band =
        Math.sin(lon * 4 + y * 6) +
        Math.cos(lon * 3 - y * 11) +
        Math.sin(y * 21);
      planet = [
        r * Math.cos(lon),
        y,
        r * Math.sin(lon),
        band > 0.9 ? 2 : band > -0.6 ? 0 : 1,
      ];
    } else {
      const ring = 1.28 + random() * 0.58;
      planet = [
        ring * Math.cos(angle),
        jitter() * 0.04,
        ring * Math.sin(angle),
        ring > 1.66 ? 1 : shade < 0.75 ? 2 : 4,
      ];
    }
    let satellite: Point;
    const part = random();
    if (part < 0.48) {
      // Paired solar panels with bright bus bars.
      satellite = [
        side * (0.56 + 1.2 * u),
        y * 0.46,
        jitter() * 0.025,
        (u * 5) % 1 < 0.09 || (v * 4) % 1 < 0.07 ? 3 : 0,
      ];
    } else if (part < 0.76) {
      const a = (Math.floor(random() * 4) * Math.PI) / 2;
      satellite = [
        0.42 * Math.cos(a) + y * 0.42 * Math.sin(a),
        u * 1.08 - 0.42,
        0.42 * Math.sin(a) - y * 0.42 * Math.cos(a),
        shade < 0.65 ? 2 : 4,
      ];
    } else if (part < 0.94) {
      const radius = Math.sqrt(v) * 0.65;
      satellite = [
        radius * Math.cos(angle),
        -0.48 - radius * radius * 0.72,
        radius * Math.sin(angle),
        shade < 0.65 ? 3 : 1,
      ];
    } else {
      satellite = [
        jitter() * 0.05,
        -0.52 - u * 0.68,
        jitter() * 0.05,
        u > 0.9 ? 2 : 3,
      ];
    }
    const arc = random();
    const radius = (arc < 0.4 ? 1.76 : arc < 0.71 ? 1.24 : 0.73) + y * 0.105;
    const theta = (u - 0.5) * 1.84;
    const wifi: Point =
      arc > 0.91
        ? [
            0.22 * r * Math.cos(angle),
            0.88 + y * 0.22,
            0.22 * r * Math.sin(angle),
            2,
          ]
        : [
            radius * Math.sin(theta),
            0.88 - radius * Math.cos(theta),
            jitter() * 0.17,
            arc < 0.4 ? 0 : arc < 0.71 ? 1 : 2,
          ];
    return {
      forms: [planet, satellite, wifi],
      noise: [jitter(), jitter(), jitter()],
      phase: random() * tau,
      size: 0.65 + random() * 0.95,
    };
  });
}

function animate(canvas: HTMLCanvasElement) {
  const context = canvas.getContext("2d");
  if (!context) return;
  const ctx = context;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const dots = geometry(6000);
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
    const t = elapsed / 1000;
    const phase = (t / 8 + progress) % 3;
    const stage = Math.floor(phase),
      next = (stage + 1) % 3;
    const f = Math.max(0, Math.min(1, (phase - stage - 0.65) / 0.35));
    const mix = f * f * (3 - 2 * f),
      scatter = Math.sin(Math.PI * mix);
    const yaw = 0.52 * Math.sin(t * 0.58) + 0.24,
      tilt = 0.32 + 0.13 * Math.sin(t * 0.45);
    const roll = [-0.36, -0.52, 0, -0.36];
    const spin =
      roll[stage] * (1 - mix) + roll[next] * mix + 0.075 * Math.sin(t * 0.7);
    const cy = Math.cos(yaw),
      sy = Math.sin(yaw),
      ct = Math.cos(tilt),
      st = Math.sin(tilt),
      cr = Math.cos(spin),
      sr = Math.sin(spin);
    const night = !!canvas.closest(".dark");
    const colors = night ? palettes[1] : palettes[0];
    const mobile = width < 700;
    const size = Math.min(width * 0.19, height * 0.25, 245);
    const shiftX = power * (mx / width - 0.5) * 32,
      shiftY = power * (my / height - 0.5) * 24;
    const centerX = shiftX + width * (0.89 + 0.025 * Math.sin(t * 0.19));
    const centerY =
      shiftY + height * (0.67 + 0.07 * Math.sin(t * 0.24 + progress));
    ctx.clearRect(0, 0, width, height);
    if (power) {
      const light = ctx.createRadialGradient(mx, my, 0, mx, my, radius);
      light.addColorStop(
        0,
        night ? "rgba(79,213,246,.16)" : "rgba(18,139,111,.11)",
      );
      light.addColorStop(
        1,
        night ? "rgba(79,213,246,0)" : "rgba(18,139,111,0)",
      );
      ctx.globalAlpha = power;
      ctx.fillStyle = light;
      ctx.fillRect(mx - radius, my - radius, radius * 2, radius * 2);
    }
    // Sparse points drifting through the open spaces between sections.
    const dust = mobile ? 175 : 480;
    for (let i = 0; i < dust; i++) {
      const p = dots[i];
      const x = ((p.phase / tau) * width + t * (1 + p.size) * 2) % width;
      const y =
        (((i * 0.618034 * height +
          height * 2 +
          12 * Math.sin(t * 0.36 + p.phase) -
          progress * 33) %
          height) +
          height) %
        height;
      const s = p.size * 1.95;
      const brightness = 0.49 + 0.21 * Math.sin(t * 0.9 + p.phase);
      ctx.fillStyle = colors[i % 5];
      point(x, y, s, brightness);
    }
    const count = mobile ? 2400 : 5200;
    for (let i = 0; i < count; i++) {
      const p = dots[i],
        a = p.forms[stage],
        b = p.forms[next];
      const drift = 0.015 + scatter * 0.46;
      const x = a[0] + (b[0] - a[0]) * mix + p.noise[0] * drift;
      const y = a[1] + (b[1] - a[1]) * mix + p.noise[1] * drift;
      const z = a[2] + (b[2] - a[2]) * mix + p.noise[2] * drift;
      const dx = x * cy - z * sy,
        dz = x * sy + z * cy,
        dy = y * ct - dz * st,
        depth = y * st + dz * ct;
      const scale = 6 / (6 - depth);
      const px = centerX + (dx * cr - dy * sr) * scale * size;
      const py =
        centerY +
        (dy * cr + dx * sr) * scale * size +
        Math.sin(t * 0.85) * size * 0.046;
      const s = p.size * scale * (mobile ? 1.13 : 1.65);
      ctx.fillStyle = colors[mix > i / count ? b[3] : a[3]];
      const alpha = Math.min(
        1,
        Math.max(0.12, 0.7 + depth * 0.25 + 0.12 * Math.sin(p.phase + t * 1.7)),
      );
      point(px, py, s, alpha);
      if (i % 2 === 0) {
        // A smaller, counter-rotating echo along the opposite margin.
        const lx =
          shiftX * 0.7 +
          width * 0.075 +
          (dx * cr + dy * sr) * size * 0.73 * scale;
        const ly =
          shiftY * 0.7 +
          height * (0.36 + 0.06 * Math.sin(t * 0.28 - progress)) +
          (dy * cr - dx * sr) * size * 0.73 * scale;
        point(lx, ly, s * 0.93, alpha * 0.84);
      }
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
  const theme = new MutationObserver(() => {
    if (reduced.matches || canvas.dataset.paused === "true") draw();
  });
  theme.observe(canvas.closest(".shell")!, {
    attributes: true,
    attributeFilter: ["class"],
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
    theme.disconnect();
    reduced.removeEventListener("change", resume);
    document.removeEventListener("visibilitychange", resume);
  };
}

type Preferences = {
  dark: boolean;
  toggleTheme: () => void;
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
  const [dark, setDark] = useState(false);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        setDark(localStorage.getItem("theme") === "dark");
        setPaused(localStorage.getItem("particles") === "paused");
      } catch {}
    }, 0);
    return () => clearTimeout(timer);
  }, []);
  useEffect(() => {
    if (ref.current) return animate(ref.current);
  }, []);
  function toggleTheme() {
    setDark(!dark);
    try {
      localStorage.setItem("theme", dark ? "light" : "dark");
    } catch {}
  }
  function toggleMotion() {
    setPaused(!paused);
    try {
      localStorage.setItem("particles", paused ? "playing" : "paused");
    } catch {}
  }
  return (
    <BackgroundContext.Provider
      value={{ dark, toggleTheme, paused, toggleMotion }}
    >
      <div className={dark ? "shell dark" : "shell"}>
        <div className="particle-sky" aria-hidden="true">
          <canvas ref={ref} data-paused={paused} />
        </div>
        {children}
      </div>
    </BackgroundContext.Provider>
  );
}
