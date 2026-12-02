// src/lib/motion.ts
// One place for every scroll / animation / 3D behaviour on the marketing pages.
// Everything here respects prefers-reduced-motion and is safe to import during SSR
// (actions only ever run in the browser).

export const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const canHover = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(hover: hover) and (pointer: fine)").matches;

/** Duration helper: collapses to 0 when the user prefers reduced motion. */
export const ms = (n: number) => (prefersReducedMotion() ? 0 : n);

const clamp = (v: number, min: number, max: number) =>
  Math.min(max, Math.max(min, v));

/* ────────────────────────────────────────────────────────────────
   SCROLL BUS — a single passive listener, rAF-throttled.
   Nav state, progress bar, parallax and scroll-3D all subscribe here
   instead of each adding their own window listener.
──────────────────────────────────────────────────────────────── */
const subscribers = new Set<(y: number) => void>();
let bound = false;
let ticking = false;

function bindScroll() {
  if (bound || typeof window === "undefined") return;
  bound = true;
  window.addEventListener(
    "scroll",
    () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        ticking = false;
        const y = window.scrollY;
        subscribers.forEach((fn) => fn(y));
      });
    },
    { passive: true },
  );
}

/** Subscribe to scroll. Fires once immediately. Returns an unsubscribe function. */
export function onScroll(fn: (y: number) => void) {
  bindScroll();
  subscribers.add(fn);
  fn(window.scrollY);
  return () => {
    subscribers.delete(fn);
  };
}

/** Scroll-spy: calls cb with the id of the section crossing the middle of the viewport. */
export function spy(ids: string[], cb: (id: string) => void) {
  const els = ids
    .map((id) => document.getElementById(id))
    .filter((el): el is HTMLElement => el !== null);

  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries)
        if (entry.isIntersecting) cb(entry.target.id);
    },
    { rootMargin: "-45% 0px -50% 0px" },
  );
  els.forEach((el) => io.observe(el));
  return () => io.disconnect();
}

/* ────────────────────────────────────────────────────────────────
   ACTIONS
──────────────────────────────────────────────────────────────── */

type RevealOpts = { delay?: number; y?: number; duration?: number };

/** Fade + rise once when the element enters the viewport. Uses `translate`, not `transform`,
 *  so it never fights with tilt/scroll3d on child elements. */
export function reveal(node: HTMLElement, opts: RevealOpts = {}) {
  if (prefersReducedMotion()) return;
  const { delay = 0, y = 20, duration = 700 } = opts;

  node.style.opacity = "0";
  node.style.translate = `0 ${y}px`;
  node.style.transition = `opacity ${duration}ms cubic-bezier(.2,.7,.2,1) ${delay}ms, translate ${duration}ms cubic-bezier(.2,.7,.2,1) ${delay}ms`;

  const io = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting) return;
      node.style.opacity = "1";
      node.style.translate = "0 0";
      io.disconnect();
    },
    { threshold: 0.15 },
  );
  io.observe(node);
  return { destroy: () => io.disconnect() };
}

/** Run a callback once when the element is visible (used to trigger the meter bars). */
export function inView(
  node: HTMLElement,
  opts: { onEnter: () => void; threshold?: number },
) {
  const io = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting) return;
      opts.onEnter();
      io.disconnect();
    },
    { threshold: opts.threshold ?? 0.35 },
  );
  io.observe(node);
  return { destroy: () => io.disconnect() };
}

type CountOpts = {
  to: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  duration?: number;
};

/** Count a number up from 0 when it scrolls into view. */
export function countUp(node: HTMLElement, opts: CountOpts) {
  if (prefersReducedMotion()) return;
  const { to, decimals = 0, prefix = "", suffix = "", duration = 1400 } = opts;
  const fmt = (v: number) =>
    prefix +
    v.toLocaleString("en-US", {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    }) +
    suffix;

  node.textContent = fmt(0);
  let raf = 0;

  const io = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting) return;
      io.disconnect();
      const t0 = performance.now();
      const tick = (t: number) => {
        const p = Math.min(1, (t - t0) / duration);
        node.textContent = fmt(to * (1 - Math.pow(1 - p, 3)));
        if (p < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    },
    { threshold: 0.6 },
  );
  io.observe(node);

  return {
    destroy() {
      io.disconnect();
      cancelAnimationFrame(raf);
    },
  };
}

type TiltOpts = { max?: number; scale?: number; perspective?: number };

/** Pointer-driven 3D tilt with eased follow. Also sets --mx / --my (0–100%)
 *  so children can draw a spotlight that tracks the cursor. */
export function tilt(node: HTMLElement, opts: TiltOpts = {}) {
  if (prefersReducedMotion() || !canHover()) return;
  const { max = 8, scale = 1.02, perspective = 900 } = opts;

  let tx = 0,
    ty = 0,
    ts = 1; // targets
  let cx = 0,
    cy = 0,
    cs = 1; // current
  let raf = 0;
  let hovering = false;

  const loop = () => {
    cx += (tx - cx) * 0.14;
    cy += (ty - cy) * 0.14;
    cs += (ts - cs) * 0.14;
    node.style.transform = `perspective(${perspective}px) rotateX(${cy}deg) rotateY(${cx}deg) scale3d(${cs},${cs},${cs})`;

    const settled =
      Math.abs(tx - cx) < 0.01 &&
      Math.abs(ty - cy) < 0.01 &&
      Math.abs(ts - cs) < 0.001;
    if (!settled) {
      raf = requestAnimationFrame(loop);
    } else {
      raf = 0;
      if (!hovering) node.style.transform = "";
    }
  };
  const kick = () => {
    if (!raf) raf = requestAnimationFrame(loop);
  };

  const enter = () => {
    hovering = true;
  };
  const move = (e: PointerEvent) => {
    const r = node.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    tx = (px - 0.5) * max * 2;
    ty = (0.5 - py) * max * 2;
    ts = scale;
    node.style.setProperty("--mx", `${px * 100}%`);
    node.style.setProperty("--my", `${py * 100}%`);
    kick();
  };
  const leave = () => {
    hovering = false;
    tx = ty = 0;
    ts = 1;
    kick();
  };

  node.addEventListener("pointerenter", enter);
  node.addEventListener("pointermove", move);
  node.addEventListener("pointerleave", leave);

  return {
    destroy() {
      cancelAnimationFrame(raf);
      node.removeEventListener("pointerenter", enter);
      node.removeEventListener("pointermove", move);
      node.removeEventListener("pointerleave", leave);
    },
  };
}

type Scroll3dOpts = { rx?: number; ry?: number; perspective?: number };

/** Rotates the element in 3D based on where it sits in the viewport:
 *  tilted when it enters from below, flat at the centre, tilted the other way as it leaves. */
export function scroll3d(node: HTMLElement, opts: Scroll3dOpts = {}) {
  if (prefersReducedMotion()) return;
  const { rx = 6, ry = 10, perspective = 1200 } = opts;

  const off = onScroll(() => {
    const r = node.getBoundingClientRect();
    const t = clamp(
      (r.top + r.height / 2 - innerHeight / 2) / (innerHeight / 2),
      -1,
      1,
    );
    node.style.transform = `perspective(${perspective}px) rotateX(${t * rx}deg) rotateY(${-t * ry}deg)`;
  });
  return { destroy: off };
}

/** Moves the element vertically at a fraction of scroll speed (negative = rises). */
export function parallax(node: HTMLElement, speed = 0.12) {
  if (prefersReducedMotion()) return;
  const off = onScroll((y) => {
    node.style.translate = `0 ${y * speed}px`;
  });
  return { destroy: off };
}

/** Pulls a button slightly toward the cursor. Uses `translate`, so it doesn't clash with other transforms. */
export function magnetic(node: HTMLElement, strength = 0.25) {
  if (prefersReducedMotion() || !canHover()) return;

  const move = (e: PointerEvent) => {
    const r = node.getBoundingClientRect();
    const x = e.clientX - (r.left + r.width / 2);
    const y = e.clientY - (r.top + r.height / 2);
    node.style.translate = `${x * strength}px ${y * strength}px`;
  };
  const leave = () => {
    node.style.translate = "";
  };

  node.addEventListener("pointermove", move);
  node.addEventListener("pointerleave", leave);
  return {
    destroy() {
      node.removeEventListener("pointermove", move);
      node.removeEventListener("pointerleave", leave);
    },
  };
}
