// Cybersecurity lab: fix a file's permissions in a simulated Linux terminal. Nothing runs on a real machine.
import { h, markPassed, loadPassed, stagger, pop, shake, enter } from "./ui.js";
import { jump } from "./jump.js";
import { newWorld, run, complete, fileState } from "./shell.js";
import { labSteps, labCommands, cheatSheet } from "./lab-guide.js";

const FILE = "/srv/reports/weekly.txt";

function dialog(title, body) {
  const close = h("button", { class: "btn btn-ghost btn-sm", type: "button" }, "Close");
  const d = h("dialog", { class: "dialog", "aria-label": title }, h("div", { class: "dialog-head" }, h("h2", {}, title), close), body);
  close.addEventListener("click", () => d.close());
  d.addEventListener("click", (e) => { if (e.target === d) d.close(); });
  return d;
}

function commandsList() {
  return h("dl", { class: "cmd-list" }, labCommands.map((c) => [
    h("dt", {}, h("code", {}, c.syntax)),
    h("dd", {}, c.what, h("br"), h("span", { class: "dim" }, "Example: "), h("code", {}, c.ex)),
  ]));
}

function cheatSheetBody() {
  return h("div", { class: "cheat" },
    h("p", { class: "dim" }, "Common Linux commands. The ones marked \"works here\" run in this lab's terminal."),
    cheatSheet.map((g) => h("section", {}, h("h3", {}, g.group), h("table", {}, h("tbody", {}, g.items.map((it) =>
      h("tr", {}, h("td", {}, h("code", {}, it.cmd)), h("td", {}, it.what, it.demo ? h("span", { class: "chip" }, "works here") : null)))))))
  );
}

export function renderTerminal() {
  const world = newWorld();
  const history = [];
  let hIndex = 0;
  let escaped = false;

  // ----- terminal -----
  const screen = h("div", { class: "term-screen", role: "log", "aria-live": "polite", "aria-label": "Terminal output" });
  const prompt = h("span", { class: "term-prompt" });
  const input = h("input", { class: "term-input", placeholder: "Type a command", "aria-label": "Type a command, then press Enter. Press Escape, then Tab, to leave.", autocomplete: "off", autocapitalize: "off", autocorrect: "off", spellcheck: "false" });
  const setPrompt = () => { prompt.textContent = `learner@lab:${world.cwd.replace("/home/learner", "~")}$ `; };
  const print = (text, cls) => screen.append(h("div", { class: "term-line " + (cls || "") }, text));
  print("Type help for this lab's commands. Tab completes names, Up and Down walk your history.", "dim");
  setPrompt();

  const objectives = [
    { id: "report", text: "report can read weekly.txt", test: () => world.flags[`read:report:${FILE}`] },
    { id: "guest", text: "guest is still refused", test: () => world.flags[`denied:guest:${FILE}`] },
    { id: "least", text: "The file is not readable by everyone", test: () => { const f = fileState(world, FILE); return world.flags.changed && (f.mode & 4) === 0 && (f.mode & 2) === 0; } },
  ];
  const objList = h("ul", { class: "checks objectives" });
  const question = h("div", { class: "term-q", hidden: true });
  const done = h("div", { class: "pass-banner", hidden: true, role: "status" });
  let objectivesMet = false;

  function refreshObjectives() {
    const prev = [...objList.children].map((li) => li.classList.contains("ok"));
    objList.replaceChildren(...objectives.map((o) => h("li", { class: o.test() ? "ok" : "todo" }, h("strong", {}, (o.test() ? "Done: " : "To do: ") + o.text))));
    [...objList.children].forEach((li, i) => { if (li.classList.contains("ok") && !prev[i]) pop(li); });
    const all = objectives.every((o) => o.test());
    if (all && !objectivesMet) { objectivesMet = true; question.hidden = false; stagger([question]); }
  }

  input.addEventListener("keydown", (e) => {
    if (e.key === "Escape") { escaped = true; return; }
    if (e.key === "Enter") {
      const line = input.value;
      print(prompt.textContent + line, "cmdline");
      if (line.trim()) { history.push(line); hIndex = history.length; }
      const res = run(world, line);
      if (res.clear) screen.replaceChildren();
      for (const o of res.out) print(o.text, o.cls);
      input.value = "";
      setPrompt();
      screen.scrollTop = screen.scrollHeight;
      refreshObjectives();
    } else if (e.key === "Tab" && !escaped && !e.shiftKey) {
      e.preventDefault();
      const c = complete(world, input.value);
      input.value = c.line;
      if (c.options.length > 1) { print(c.options.join("  "), "dim"); screen.scrollTop = screen.scrollHeight; }
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (hIndex > 0) input.value = history[--hIndex];
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      hIndex = Math.min(history.length, hIndex + 1);
      input.value = history[hIndex] || "";
    }
    if (e.key !== "Escape") escaped = false;
  });

  const cmdDialog = dialog("Commands in this lab", commandsList());
  const cheatDialog = dialog("Linux cheat sheet", cheatSheetBody());
  const cmdBtn = h("button", { class: "btn btn-ghost btn-sm", type: "button" }, "Commands");
  const cheatBtn = h("button", { class: "btn btn-ghost btn-sm", type: "button" }, "Linux cheat sheet");
  cmdBtn.addEventListener("click", () => { cmdDialog.showModal(); enter(cmdDialog); });
  cheatBtn.addEventListener("click", () => { cheatDialog.showModal(); enter(cheatDialog); });

  const terminal = h("div", { class: "term" },
    h("div", { class: "term-head" }, h("span", { class: "file" }, "learner@lab"), h("div", { class: "row" }, cmdBtn, cheatBtn)),
    screen,
    h("label", { class: "term-input-row" }, prompt, input),
  );
  terminal.addEventListener("click", (e) => { if (e.target === screen || e.target.closest(".term-line")) input.focus(); });

  // ----- question once the objectives are met -----
  const feedback = h("p", { class: "feedback", "aria-live": "polite" });
  const choices = ["owner", "group", "others"].map((c) => {
    const b = h("button", { class: "btn btn-ghost", type: "button" }, c);
    b.addEventListener("click", () => {
      const f = fileState(world, FILE);
      const right = f.owner === "report" ? "owner" : ["report", "reports"].includes(f.group) ? "group" : "others";
      if (c === right) {
        feedback.textContent = right === "group"
          ? `Right. report isn't the owner, but it is in the ${f.group} group, so Linux used the group bits.`
          : "Right. You made report the owner, so Linux used the owner bits. On a shared server, changing the group is usually safer than handing over ownership.";
        feedback.className = "feedback ok";
        markPassed("terminal");
        done.replaceChildren(h("strong", {}, "Lab passed"), h("span", {}, "See what a teacher sees for a class like this."), h("a", { class: "btn btn-primary btn-sm", href: "#teachers" }, "View a sample class"));
        done.hidden = false;
        pop(done);
      } else {
        feedback.textContent = c === "others"
          ? "Not quite. You removed read from others, so the others bits can't be what let report in. Run ls -l and id report."
          : `Not quite. Run ls -l ${FILE} to see the owner and group, then id report to see report's groups.`;
        feedback.className = "feedback bad";
        shake(b);
      }
    });
    return b;
  });
  question.append(h("h3", {}, "One question"), h("p", {}, "Which set of permission bits let report read the file?"), h("div", { class: "row" }, choices), feedback);

  // ----- steps -----
  const steps = h("ol", { class: "steps" }, labSteps.map((s) => h("li", {},
    h("h3", {}, s.title),
    h("p", {}, h("span", { class: "dim" }, "Run: "), h("code", {}, s.cmd), s.cmd2 ? [h("span", { class: "dim" }, " then "), h("code", {}, s.cmd2)] : null),
    h("p", {}, h("strong", {}, "How to read it: "), s.read),
    h("p", {}, h("strong", {}, "Why: "), s.why),
  )));

  const passed = loadPassed().has("terminal");
  const guide = h("section", { class: "pane lesson", "aria-label": "Lab guide" },
    h("p", { class: "eyebrow" }, "Cybersecurity lab", passed ? h("span", { class: "chip chip-ok" }, "Passed") : null),
    h("h1", {}, "Fix file permissions"),
    h("p", { class: "lead" }, "The report account needs to read a weekly report. The guest account must not. Right now nobody but root can read it."),
    h("p", {}, "Linux decides who can read, write or run a file with three sets of permission bits: one for the owner, one for the file's group and one for everyone else. Giving each account only the access it needs is called least privilege."),
    h("h2", {}, "Goals"),
    objList,
    h("h2", {}, "Steps"),
    steps,
    h("h2", {}, "Commands in this lab"),
    commandsList(),
  );
  refreshObjectives();

  const work = h("section", { class: "pane work", "aria-label": "Terminal" }, terminal, question, done, cmdDialog, cheatDialog);
  guide.querySelector("h1").after(jump(work, "Go to terminal \u2193"));
  work.prepend(jump(guide, "Back to steps \u2191"));
  return h("div", { class: "split" }, guide, work);
}
