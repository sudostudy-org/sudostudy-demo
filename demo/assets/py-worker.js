// Runs student Python in a module worker, so a slow or endless loop never freezes the page:
// the page can terminate this worker and start a fresh one. Python comes from ../pyodide/ on
// this site, never a CDN.

// Tells the page that loading is still moving, at most once a second.
let lastPing = 0;
function progress() {
  const now = Date.now();
  if (now - lastPing < 1000) return;
  lastPing = now;
  postMessage({ type: "progress" });
}
const failed = (e) => postMessage({ type: "failed", message: String(e) });

// Pyodide waits forever if its .wasm file can't be downloaded, so every download is watched here:
// each piece that arrives counts as progress, and a refused or broken one is reported right away.
// School filters often answer with their own "blocked" web page, so HTML counts as refused.
const plainFetch = self.fetch.bind(self);
self.fetch = async (url, options) => {
  try {
    const res = await plainFetch(url, options);
    if (!res.ok || /text\/html/i.test(res.headers.get("content-type") || "")) throw new Error("Blocked or missing: " + url);
    progress();
    const reader = res.body.getReader();
    const body = new ReadableStream({
      async pull(out) {
        try {
          const { done, value } = await reader.read();
          if (done) return out.close();
          progress();
          out.enqueue(value);
        } catch (e) {
          failed(e);
          out.error(e);
        }
      },
      cancel: (why) => reader.cancel(why),
    });
    return new Response(body, { status: res.status, headers: res.headers });
  } catch (e) {
    failed(e);
    throw e;
  }
};

const HARNESS = `
import sys, io, json, traceback, builtins

def _no_input(prompt=""):
    raise RuntimeError("input() isn't used in this demo. Set the value in your code instead.")

builtins.input = _no_input

def _exec(src):
    """Runs src in a fresh namespace. Returns (namespace, printed text, error or None)."""
    ns = {"__name__": "__main__"}
    out = io.StringIO()
    old = sys.stdout
    sys.stdout = out
    err = None
    try:
        exec(compile(src, "main.py", "exec"), ns)
    except BaseException as e:
        line = None
        if isinstance(e, SyntaxError):
            line = e.lineno
        else:
            for f in traceback.extract_tb(e.__traceback__):
                if f.filename == "main.py":
                    line = f.lineno
        msg = e.msg if isinstance(e, SyntaxError) else str(e)
        err = {"type": type(e).__name__, "msg": _clip(str(msg)), "line": line}
    finally:
        sys.stdout = old
    return ns, out.getvalue(), err

# The page gets at most this much of what a program prints. More would freeze the tab.
MAX_LINES = 500
MAX_CHARS = 20000

def _cap(text):
    """Returns (what to show, whether anything was left out). Cuts at the end of a line when it can."""
    shown = text[:MAX_CHARS]
    end = -1
    for _ in range(MAX_LINES):
        end = shown.find("\\n", end + 1)
        if end < 0:
            break
    if end >= 0:
        shown = shown[:end + 1]
    elif len(text) > MAX_CHARS and "\\n" in shown:
        shown = shown[:shown.rfind("\\n") + 1]
    return shown, len(shown) < len(text)

def _clip(text):
    return text if len(text) <= 400 else text[:400] + "..."

def _quiet(fn, *args):
    """Calls a student function without its prints reaching the output panel."""
    old = sys.stdout
    sys.stdout = io.StringIO()
    try:
        return fn(*args)
    finally:
        sys.stdout = old

def _run(src, checks):
    ns, out, err = _exec(src)
    results = []
    if checks and err is None:
        def check(ok, label, fix):
            results.append({"ok": bool(ok), "label": _clip(label), "fix": "" if ok else _clip(fix)})
        def rerun(new_src):
            return _exec(new_src)
        env = {"ns": ns, "out": out, "src": src, "check": check, "rerun": rerun, "call": _quiet}
        try:
            exec(checks, env)
        except BaseException as e:
            results.append({"ok": False, "label": "Your code ran into an error while being checked", "fix": _clip(type(e).__name__ + ": " + str(e))})
    # The checks above saw everything the program printed. Only the page's copy is cut short.
    shown, cut = _cap(out)
    return json.dumps({"out": shown, "cut": cut, "err": err, "results": results})
`;

let py;

async function boot() {
  const indexURL = new URL("../pyodide/", import.meta.url).href;
  const { loadPyodide } = await import("../pyodide/pyodide.mjs");
  progress();
  py = await loadPyodide({ indexURL });
  self.fetch = plainFetch;
  py.runPython(HARNESS);
  postMessage({ type: "ready" });
}

const booting = boot().catch(failed);

onmessage = async (event) => {
  const { id, code, checks } = event.data;
  await booting;
  try {
    const run = py.globals.get("_run");
    const json = run(code, checks || "");
    run.destroy();
    postMessage({ type: "result", id, ...JSON.parse(json) });
  } catch (e) {
    postMessage({ type: "result", id, out: "", err: { type: "Error", msg: String(e), line: null }, results: [] });
  }
};
