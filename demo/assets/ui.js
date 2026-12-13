// Small shared helpers: building elements, saved progress and Motion presets.
// Motion (motion.dev, MIT) is loaded from ./motion.js as the global Motion. Every animation is skipped
// when the visitor has asked for reduced motion.

export function h(tag, props = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === "class") el.className = v;
    else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else if (k === "text") el.textContent = v;
    else el.setAttribute(k, v === true ? "" : v);
  }
  for (const kid of kids.flat(Infinity)) if (kid != null && kid !== false) el.append(kid instanceof Node ? kid : String(kid));
  return el;
}

// ---- progress (only which activities were passed; nothing else is kept) ----
const KEY = "sudostudy.demo.progress.v1";

export function loadPassed() {
  try {
    const data = JSON.parse(localStorage.getItem(KEY) || "{}");
    return new Set(Array.isArray(data.passed) ? data.passed.filter((x) => typeof x === "string") : []);
  } catch {
    return new Set();
  }
}

export function markPassed(id) {
  const set = loadPassed();
  set.add(id);
  try { localStorage.setItem(KEY, JSON.stringify({ passed: [...set] })); } catch { /* private mode: keep going */ }
}

export function resetProgress() {
  try { localStorage.removeItem(KEY); } catch { /* ignore */ }
}

// ---- motion ----
const M = globalThis.Motion;
export const reduced = () => !M || matchMedia("(prefers-reduced-motion: reduce)").matches;
const bouncy = { type: "spring", stiffness: 380, damping: 24 };

/** Children rise in one after another, 0.07 s apart. */
export function stagger(els, { y = 24, delay = 0 } = {}) {
  const list = [...els];
  if (reduced() || !list.length) return;
  M.animate(list, { opacity: [0, 1], y: [y, 0], scale: [0.97, 1] }, { ...bouncy, delay: M.stagger(0.07, { startDelay: delay }) });
}

/** A view slides in from below. */
export function enter(el) {
  if (reduced()) return;
  M.animate(el, { opacity: [0, 1], y: [32, 0] }, { duration: 0.45, ease: [0.22, 1, 0.36, 1] });
}

/** A success badge pops. */
export function pop(el) {
  if (reduced()) return;
  M.animate(el, { scale: [0.4, 1.15, 1], opacity: [0, 1, 1] }, { duration: 0.55, ease: "easeOut" });
}

/** A wrong answer shakes. */
export function shake(el) {
  if (reduced()) return;
  M.animate(el, { x: [0, -10, 10, -7, 7, -3, 0] }, { duration: 0.45 });
}

/** A bar grows to a fraction (0 to 1). */
export function grow(el, to) {
  if (reduced()) { el.style.transform = `scaleX(${to})`; return; }
  M.animate(el, { scaleX: to }, bouncy);
}

/** Lift cards on hover. */
export function hoverLift(selector, root = document) {
  if (reduced()) return;
  M.hover(root.querySelectorAll(selector), (el) => {
    M.animate(el, { y: -6, scale: 1.015 }, bouncy);
    return () => M.animate(el, { y: 0, scale: 1 }, bouncy);
  });
}

/** Elements rise in as they scroll into view. */
export function revealOnScroll(els) {
  if (reduced()) return;
  for (const el of els) {
    el.style.opacity = "0";
    M.inView(el, () => { M.animate(el, { opacity: [0, 1], y: [40, 0] }, bouncy); }, { amount: 0.2 });
  }
}

export function bump(el) {
  if (reduced()) return;
  M.animate(el, { scale: [1, 1.18, 1] }, { duration: 0.3 });
}
