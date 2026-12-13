// Runs student Python in a module worker, so a slow or endless loop never freezes the page:
// the page can terminate this worker and start a fresh one. Python comes from ../pyodide/ on
// this site, never a CDN.
import { loadPyodide } from "../pyodide/pyodide.mjs";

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
        err = {"type": type(e).__name__, "msg": msg, "line": line}
    finally:
        sys.stdout = old
    return ns, out.getvalue(), err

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
            results.append({"ok": bool(ok), "label": label, "fix": "" if ok else fix})
        def rerun(new_src):
            return _exec(new_src)
        env = {"ns": ns, "out": out, "src": src, "check": check, "rerun": rerun, "call": _quiet}
        try:
            exec(checks, env)
        except BaseException as e:
            results.append({"ok": False, "label": "Your code ran into an error while being checked", "fix": type(e).__name__ + ": " + str(e)})
    return json.dumps({"out": out, "err": err, "results": results})
`;

let py;

async function boot() {
  py = await loadPyodide({ indexURL: new URL("../pyodide/", import.meta.url).href });
  py.runPython(HARNESS);
  postMessage({ type: "ready" });
}

const booting = boot().catch((e) => postMessage({ type: "failed", message: String(e) }));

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
