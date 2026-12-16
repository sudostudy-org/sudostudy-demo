// Talks to the Python worker. Loading starts the first time a Python lab opens, and a run that
// takes longer than LIMIT_MS is treated as an endless loop: the worker is replaced with a fresh one.
// Loading can fail or hang (a school web filter, dropped Wi-Fi). Nothing here rejects or waits forever,
// so the page can always give its buttons back.

const LIMIT_MS = 5000;
// The worker reports in as bytes arrive, so this is time with no progress at all, not total time.
// A slow download keeps going for as long as it needs.
const STALL_MS = 30000;
const SLOW_MS = 10000;
let worker = null;
let ready = null; // promise of true (loaded) or false (failed); cleared on failure so the next call starts again
let nextId = 1;
const listeners = new Set();
export let status = "idle"; // idle | loading | slow | ready | failed

function setStatus(s) {
  status = s;
  listeners.forEach((fn) => fn(s));
}

export function onStatus(fn) {
  listeners.add(fn);
  fn(status);
  return () => listeners.delete(fn);
}

function load() {
  setStatus("loading");
  return new Promise((resolve) => {
    let w = null;
    let stall;
    const slow = setTimeout(() => setStatus("slow"), SLOW_MS);
    const finish = (ok) => {
      clearTimeout(stall);
      clearTimeout(slow);
      w?.removeEventListener("message", onMsg);
      w?.removeEventListener("error", onError);
      if (!ok) {
        w?.terminate();
        worker = null;
        ready = null;
      }
      setStatus(ok ? "ready" : "failed");
      resolve(ok);
    };
    const alive = () => {
      clearTimeout(stall);
      stall = setTimeout(() => finish(false), STALL_MS);
    };
    const onMsg = (e) => {
      if (e.data.type === "progress") alive();
      else if (e.data.type === "ready") finish(true);
      else if (e.data.type === "failed") finish(false);
    };
    const onError = () => finish(false);
    alive();
    try {
      w = worker = new Worker(new URL("./py-worker.js?v=2", import.meta.url), { type: "module" });
      w.addEventListener("message", onMsg);
      w.addEventListener("error", onError);
    } catch {
      // Wait a moment, so warmUp has stored this promise before a failure clears it.
      queueMicrotask(() => finish(false));
    }
  });
}

/** Loads Python if it isn't loaded, with a new worker after a failure. Resolves true or false. */
export function warmUp() {
  ready ??= load();
  return ready;
}

function restart() {
  worker?.terminate();
  worker = null;
  ready = null;
  warmUp();
}

/** Runs code (and optional Python check code). Resolves { out, cut, err, results }, or { loadFailed } if Python can't load. */
export async function runPython(code, checks) {
  if (!(await warmUp())) return { loadFailed: true, out: "", err: null, results: [] };
  const id = nextId++;
  const w = worker;
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      w.removeEventListener("message", onMsg);
      if (worker === w) restart(); // two runs can time out together: replace the worker once
      resolve({ out: "", err: { type: "TimeLimit", msg: "Your code ran for more than 5 seconds, so it was stopped. Check for a loop that never ends.", line: null }, results: [] });
    }, LIMIT_MS);
    function onMsg(e) {
      if (e.data.type !== "result" || e.data.id !== id) return;
      clearTimeout(timer);
      w.removeEventListener("message", onMsg);
      resolve(e.data);
    }
    w.addEventListener("message", onMsg);
    w.postMessage({ id, code, checks });
  });
}
