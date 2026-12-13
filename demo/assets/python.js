// Talks to the Python worker. Loading starts the first time a Python lab opens, and a run that
// takes longer than LIMIT_MS is treated as an endless loop: the worker is replaced with a fresh one.

const LIMIT_MS = 5000;
let worker = null;
let ready = null;
let nextId = 1;
const listeners = new Set();
export let status = "idle"; // idle | loading | ready | failed

function setStatus(s) {
  status = s;
  listeners.forEach((fn) => fn(s));
}

export function onStatus(fn) {
  listeners.add(fn);
  fn(status);
  return () => listeners.delete(fn);
}

export function warmUp() {
  if (ready) return ready;
  setStatus("loading");
  worker = new Worker(new URL("./py-worker.js?v=1", import.meta.url), { type: "module" });
  ready = new Promise((resolve, reject) => {
    const first = (e) => {
      if (e.data.type === "ready") { worker.removeEventListener("message", first); setStatus("ready"); resolve(); }
      if (e.data.type === "failed") { worker.removeEventListener("message", first); setStatus("failed"); reject(new Error(e.data.message)); }
    };
    worker.addEventListener("message", first);
    worker.addEventListener("error", () => { setStatus("failed"); reject(new Error("Python could not start")); });
  });
  return ready;
}

function restart() {
  worker?.terminate();
  worker = null;
  ready = null;
  warmUp();
}

/** Runs code (and optional Python check code). Resolves { out, err, results }. */
export async function runPython(code, checks) {
  await warmUp();
  const id = nextId++;
  const w = worker;
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      w.removeEventListener("message", onMsg);
      restart();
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
