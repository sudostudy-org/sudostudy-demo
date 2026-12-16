// One Python lab: lesson and worked example on the left, the editor and checks on the right.
import { h, markPassed, loadPassed, stagger, pop, shake, enter } from "./ui.js";
import { jump } from "./jump.js";
import { pythonLabs, errorHelp } from "./labs.js";
import { runPython, warmUp, onStatus } from "./python.js?v=2";

function codeBlock(code) {
  return h("pre", { class: "code" }, h("code", {}, code));
}

function outputBox() {
  return h("pre", { class: "out", "aria-live": "polite" });
}

/** Shown when Python can't load. `again` runs when the student presses Try again. */
function loadError(again) {
  const btn = h("button", { class: "btn btn-ghost btn-sm", type: "button" }, "Try again");
  btn.addEventListener("click", again);
  return h("div", { class: "load-error" },
    h("strong", {}, "Python didn't load"),
    h("p", {}, "The connection may have dropped, or a school web filter may be blocking it. Check your Wi-Fi and try again. If it keeps happening, tell your teacher that Python may be blocked on sudostudy.org."),
    btn);
}

function showResult(box, res, name) {
  box.replaceChildren();
  if (res.out) {
    const text = h("span", { class: "out-text", role: "group", "aria-label": name }, res.out);
    box.append(text);
    // Long output scrolls inside its box, so the keyboard needs a way in.
    if (text.scrollHeight > text.clientHeight) text.tabIndex = 0;
  }
  if (res.cut) box.append(h("span", { class: "out-cut" }, "Output stopped here. Your code printed more than this page can show."));
  if (res.err) {
    const where = res.err.line ? `Line ${res.err.line}: ` : "";
    box.append(h("span", { class: "out-err" }, `${where}${res.err.type === "TimeLimit" ? "" : res.err.type + ": "}${res.err.msg}`));
    const tip = errorHelp[res.err.type];
    if (tip) box.append(h("span", { class: "out-tip" }, tip));
  }
  if (!res.out && !res.err) box.append(h("span", { class: "out-dim" }, "(Your code ran but printed nothing.)"));
}

/**
 * Locks the buttons while `work` runs and always gives them back, with their labels and the keyboard focus.
 * The pressed button says "Loading Python..." until Python is there, then `busy`.
 */
async function locked(pressed, buttons, busy, work) {
  const label = pressed.textContent;
  const focused = document.activeElement === pressed;
  buttons.forEach((b) => { b.disabled = true; });
  const stop = onStatus((s) => { pressed.textContent = s === "ready" ? busy : "Loading Python..."; });
  try {
    return await work();
  } finally {
    stop();
    pressed.textContent = label;
    buttons.forEach((b) => { b.disabled = false; });
    if (focused && (document.activeElement === document.body || document.activeElement === pressed)) pressed.focus({ preventScroll: true });
  }
}

/** A small runnable code sample: the output comes from really running it. */
function runnable(code, label) {
  const out = outputBox();
  out.hidden = true;
  const problem = h("div", { role: "status" });
  const btn = h("button", { class: "btn btn-ghost btn-sm", type: "button" }, label);
  async function run() {
    btn.focus({ preventScroll: true }); // Try again is about to go away
    problem.replaceChildren();
    const res = await locked(btn, [btn], "Running...", () => runPython(code));
    out.hidden = !!res.loadFailed;
    if (res.loadFailed) return problem.replaceChildren(loadError(run));
    showResult(out, res, label + " output");
    enter(out);
  }
  btn.addEventListener("click", run);
  // If Python loads some other way, the old problem is no longer true.
  const stop = onStatus((s) => { if (s === "ready") problem.replaceChildren(); });
  return { el: h("div", { class: "runnable" }, codeBlock(code), h("div", { class: "row" }, btn), problem, out), stop };
}

/** A textarea editor with line numbers, Tab indenting and auto-indent after a colon. Esc then Tab leaves it. */
function editor(initial, onChange) {
  const gutter = h("div", { class: "gutter", "aria-hidden": "true" });
  const ta = h("textarea", { class: "editor-text", wrap: "off", spellcheck: "false", autocapitalize: "off", autocomplete: "off", autocorrect: "off", "aria-label": "Your Python code. Press Escape, then Tab, to leave the editor." });
  ta.value = initial;
  let escaped = false;
  const sync = () => {
    const n = ta.value.split("\n").length;
    gutter.textContent = Array.from({ length: n }, (_, i) => i + 1).join("\n");
    gutter.scrollTop = ta.scrollTop;
    edge();
  };
  ta.addEventListener("input", () => { sync(); onChange(ta.value); });
  // iPhones hide scrollbars, so show when a line continues past the right edge.
  const note = h("p", { class: "editor-note", hidden: true }, "Swipe or scroll sideways to see the whole line.");
  const edge = () => {
    box.classList.toggle("more", ta.scrollWidth - ta.clientWidth - ta.scrollLeft > 4);
    note.hidden = ta.scrollWidth - ta.clientWidth <= 4;
  };
  ta.addEventListener("scroll", () => { gutter.scrollTop = ta.scrollTop; edge(); });
  ta.addEventListener("keydown", (e) => {
    if (e.key === "Escape") { escaped = true; return; }
    if (e.key === "Tab" && !escaped && !e.shiftKey) {
      e.preventDefault();
      ta.setRangeText("    ", ta.selectionStart, ta.selectionEnd, "end");
      ta.dispatchEvent(new Event("input"));
    } else if (e.key === "Enter" && !e.shiftKey && !e.ctrlKey && !e.metaKey) {
      const before = ta.value.slice(0, ta.selectionStart);
      const line = before.slice(before.lastIndexOf("\n") + 1);
      let indent = line.match(/^ */)[0];
      if (/:\s*$/.test(line)) indent += "    ";
      e.preventDefault();
      ta.setRangeText("\n" + indent, ta.selectionStart, ta.selectionEnd, "end");
      ta.dispatchEvent(new Event("input"));
    }
    if (e.key !== "Escape") escaped = false;
  });
  const box = h("div", { class: "editor" }, gutter, ta);
  sync();
  const watch = new ResizeObserver(edge);
  watch.observe(ta);
  return { el: h("div", { class: "editor-wrap" }, box, note), stop: () => watch.disconnect(), ta, set(v) { ta.value = v; sync(); onChange(v); } };
}

export function renderPythonLab(id, sample = null) {
  const index = pythonLabs.findIndex((l) => l.id === id);
  const lab = pythonLabs[index];
  if (!lab) return null;
  warmUp();
  const draftKey = `sudostudy.demo.code.${lab.id}.v1`;
  // A teacher can try a fictional submission without changing their own work.
  let initial = sample?.code ?? lab.starter;
  if (!sample) {
    try { initial = localStorage.getItem(draftKey) ?? initial; } catch { /* ignore */ }
  }

  // ----- left: lesson -----
  const notes = h("dl", { class: "notes" }, lab.example.notes.map(([line, note]) => [h("dt", {}, h("code", {}, line.trim())), h("dd", {}, note)]));
  const example = runnable(lab.example.code, "Run example");
  const mistake = runnable(lab.mistake.code, "Run the mistake");
  const lesson = h("section", { class: "pane lesson", "aria-label": "Lesson" },
    h("p", { class: "eyebrow" }, `Python lab ${index + 1} of ${pythonLabs.length}`),
    h("h1", {}, lab.title),
    h("p", { class: "lead" }, lab.topic),
    lab.lesson.map((p) => h("p", {}, p)),
    h("h2", {}, "Worked example"),
    example.el,
    h("h3", {}, "What each line does"),
    notes,
    h("h2", {}, "Common mistake"),
    mistake.el,
    h("p", { class: "why" }, lab.mistake.why),
  );

  // ----- right: task, editor, checks -----
  const status = h("span", { class: "py-status" });
  const problem = h("div", { role: "status" });
  const stop = onStatus((s) => {
    status.textContent = {
      loading: "Loading Python (first time only)...",
      slow: "Still loading. Slow Wi-Fi can take a few minutes.",
      ready: "Python ready",
      failed: "Python didn't load",
    }[s] || "";
    status.dataset.state = s;
    problem.replaceChildren();
    if (s === "failed") problem.append(loadError(() => {
      runBtn.focus({ preventScroll: true }); // Try again is about to go away
      warmUp();
    }));
  });
  const out = outputBox();
  const results = h("ul", { class: "checks", "aria-live": "polite" });
  const passBadge = h("div", { class: "pass-banner", hidden: true, role: "status" });
  // Results belong to the code that produced them, so an edit clears them.
  let revision = 0;
  const ed = editor(initial, (v) => {
    revision++;
    if (out.childNodes.length || results.childNodes.length || !passBadge.hidden) {
      passBadge.hidden = true;
      results.replaceChildren();
      out.textContent = "Code changed. Run or check it again.";
    }
    if (sample) return;
    try { localStorage.setItem(draftKey, v); } catch { /* ignore */ }
  });

  let hintsShown = 0;
  const hintList = h("ol", { class: "hints" });
  const hintBtn = h("button", { class: "btn btn-ghost btn-sm", type: "button" }, `Show a hint (${lab.hints.length} left)`);
  hintBtn.addEventListener("click", () => {
    if (hintsShown >= lab.hints.length) return;
    const li = h("li", {}, lab.hints[hintsShown++]);
    hintList.append(li);
    stagger([li], { y: 10 });
    hintBtn.textContent = hintsShown >= lab.hints.length ? "No hints left" : `Show another hint (${lab.hints.length - hintsShown} left)`;
    hintBtn.disabled = hintsShown >= lab.hints.length;
  });

  const runBtn = h("button", { class: "btn btn-ghost", type: "button" }, "Run");
  const checkBtn = h("button", { class: "btn btn-primary", type: "button" }, "Check my code");
  const resetBtn = h("button", { class: "btn btn-link btn-sm", type: "button" }, "Start over");
  const resetCode = sample?.code ?? lab.starter;
  const resetMessage = sample ? "Restore the sample submission?" : "Replace your code with the starter code?";
  resetBtn.addEventListener("click", () => {
    if (ed.ta.value !== resetCode && !confirm(resetMessage)) return;
    ed.set(resetCode);
    results.replaceChildren();
    out.replaceChildren();
    passBadge.hidden = true;
  });

  async function go2(withChecks) {
    const submitted = revision;
    const res = await locked(withChecks ? checkBtn : runBtn, [runBtn, checkBtn, resetBtn], withChecks ? "Checking..." : "Running...",
      () => runPython(ed.ta.value, withChecks ? lab.checks : ""));
    if (res.loadFailed) {
      results.replaceChildren();
      passBadge.hidden = true;
      out.textContent = "Python didn't load, so your code hasn't run yet.";
      return;
    }
    if (submitted !== revision) {
      out.textContent = "Code changed. Run or check it again.";
      return;
    }
    showResult(out, res, "Your output");
    results.replaceChildren();
    if (withChecks) {
      if (res.err) {
        results.append(h("li", { class: "bad" }, h("strong", {}, "Fix the error first"), h("span", {}, "Your code stopped with an error, so the checks couldn't run. Read the output above.")));
      }
      for (const r of res.results) {
        results.append(h("li", { class: r.ok ? "ok" : "bad" }, h("strong", {}, (r.ok ? "Passed: " : "Not yet: ") + r.label), r.fix ? h("span", {}, r.fix) : null));
      }
      stagger(results.children, { y: 12 });
      const all = !res.err && res.results.length > 0 && res.results.every((r) => r.ok);
      if (all) {
        if (!sample) markPassed(lab.id);
        const passed = loadPassed();
        passed.add(lab.id);
        const next = pythonLabs.slice(index + 1).find(item => !passed.has(item.id))
          ?? pythonLabs.find(item => !passed.has(item.id));
        passBadge.replaceChildren(
          h("strong", {}, sample ? "Sample fixed" : "Lab passed"),
          h("span", {}, sample ? "All checks passed. Your own lab progress is unchanged."
            : next ? `Next up: ${next.title}.` : "All five Python labs passed."),
          h("a", { class: "btn btn-primary btn-sm", href: sample ? "#teachers" : next ? `#python/${next.id}` : "#bits" },
            sample ? "Back to sample class" : next ? "Next lab" : "Try the binary lab"),
        );
        passBadge.hidden = false;
        pop(passBadge);
      } else {
        passBadge.hidden = true;
        shake(results);
      }
    }
  }
  runBtn.addEventListener("click", () => go2(false));
  checkBtn.addEventListener("click", () => go2(true));

  const already = !sample && loadPassed().has(lab.id);
  const work = h("section", { class: "pane work", "aria-label": "Your task" },
    h("div", { class: "task" }, h("p", { class: "eyebrow" }, sample ? sample.name + " · Sample work" : "Your task", already ? h("span", { class: "chip chip-ok" }, "Passed") : null), h("p", {}, lab.task)),
    sample ? h("p", {}, "Select Check my code to see the feedback, then try a fix. Changes here are temporary.") : null,
    h("div", { class: "editor-head" }, h("span", { class: "file" }, "main.py"), status),
    ed.el,
    problem,
    h("div", { class: "row" }, runBtn, checkBtn, resetBtn),
    h("p", { class: "label" }, "Output"),
    out,
    results,
    passBadge,
    h("div", { class: "hint-box" }, hintBtn, hintList),
  );

  const picker = h("select", {
    class: "lab-picker",
    "aria-label": "Choose Python lab",
    onchange: (e) => { location.hash = "python/" + e.target.value; },
  }, pythonLabs.map((item, i) => h("option", { value: item.id, selected: i === index }, i + 1 + ". " + item.title)));
  if (!sample) lesson.querySelector(".eyebrow").after(picker);
  else lesson.querySelector(".eyebrow").replaceChildren(h("a", { href: "#teachers" }, "Back to sample class"));
  lesson.querySelector("h1").after(jump(work, "Go to editor \u2193"));
  work.prepend(jump(lesson, "Back to lesson \u2191"));
  const view = h("div", { class: "split" }, lesson, work);
  view.cleanup = () => { stop(); example.stop(); mistake.stop(); ed.stop(); };
  return view;
}
