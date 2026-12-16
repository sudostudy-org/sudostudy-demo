// Demo shell: a hash router (#home, #python/<id>, #bits, #terminal, #teachers) and the home and teacher views.
import { h, loadPassed, resetProgress, stagger, enter, grow, revealOnScroll } from "./ui.js";
import { pythonLabs } from "./labs.js";
import { renderPythonLab } from "./python-view.js?v=7";
import { renderBits } from "./bits.js?v=4";
import { renderTerminal } from "./terminal-view.js?v=2";

const view = document.getElementById("view");
const ALL = [...pythonLabs.map((l) => l.id), "bits", "terminal"];
let current = null;

function card(href, kicker, title, text, meta, passed) {
  return h("a", { class: "card" + (passed ? " is-passed" : ""), href },
    h("span", { class: "card-kicker" }, kicker),
    h("span", { class: "card-title" }, title),
    h("span", { class: "card-text" }, text),
    h("span", { class: "card-meta" }, meta, passed ? h("span", { class: "chip chip-ok" }, "Passed") : null),
  );
}

function renderHome() {
  const passed = loadPassed();
  const count = ALL.filter(id => passed.has(id)).length;
  const next = ALL.find(id => !passed.has(id));
  const href = !next ? "#teachers" : ["terminal", "bits"].includes(next) ? "#" + next : "#python/" + next;
  const bar = h("span", { class: "bar-fill" });
  const reset = h("button", { class: "btn btn-link", type: "button", onclick: () => {
    if (confirm("Clear all passed marks on this device? Your saved code will stay.")) {
      resetProgress();
      route();
    }
  } }, "Reset progress");

  const tasks = [
    "Calculate how much battery your phone has left.",
    "Use a score to decide whether a student passes.",
    "Print a times table with a single loop.",
    "Convert Celsius to Fahrenheit with a function.",
    "Count the passing scores in a list."
  ];
  const labs = pythonLabs.map((lab, i) => {
    const done = passed.has(lab.id);
    return h("a", { class: "lesson-row" + (done ? " complete" : ""), href: "#python/" + lab.id },
      h("span", { class: "number", "aria-hidden": "true" }, done ? "✓" : String(i+1).padStart(2,"0")),
      h("span", { class: "lesson-name" }, h("strong", {}, lab.title), h("span", {}, tasks[i])),
      h("span", { class: "duration" }, done ? "Passed" : lab.minutes + " min"),
      h("span", { class: "arrow", "aria-hidden": "true" }, "→"));
  });
  const page = h("div", { class: "home" },
    h("section", { class: "hero" },
      h("p", { class: "eyebrow" }, "Interactive demo"),
      h("h1", {}, "Try a lab", h("span", {}, ".")),
      h("p", { class: "lead" }, "Write Python, build a binary number or solve a file permissions puzzle. All seven labs run in your browser with no account. They’re a small sample of the full course."),
      h("div", { class: "row" },
        h("a", { class: "btn btn-primary", href }, !next ? "View a sample class" : count ? "Continue to next lab" : "Start the Python lab", h("span", { "aria-hidden":"true" }, "→")),
        next ? h("a", { class: "btn btn-ghost", href: "#teachers" }, "View a sample class") : null),
    ),
    h("div", { class: "progress" },
      h("strong", {}, count === ALL.length ? "All labs passed" : "Your progress"),
      h("span", { class:"bar", role:"progressbar", "aria-valuemin":"0", "aria-valuemax": String(ALL.length), "aria-valuenow":String(count), "aria-label":"Labs passed" }, bar),
      h("span", { class: "progress-text" }, count + " of " + ALL.length + " passed"),
      count ? reset : null),
    h("div", { class: "catalog" },
      h("section", { class: "group" }, h("h2", {}, "Python labs"), h("div", { class:"lessons" }, labs)),
      h("section", { class:"group" }, h("h2", {}, "More labs"),
        h("div", { class: "cards" },
          card("#bits", "Computer science", "Binary numbers", "Flip eight switches to match a target number.", "5 min", passed.has("bits")),
          card("#terminal", "Cybersecurity", "Fix file permissions", "Choose who can read a file in a simulated Linux terminal.", "10 min", passed.has("terminal"))))),
    h("section", { class: "classroom-preview" },
      h("div", {}, h("h2", {}, "Teaching a class?"), h("p", {}, "See attempts, passed labs and common mistakes in a sample gradebook.")),
      h("a", { href:"#teachers", class:"btn btn-ghost" }, "View a sample class →")),
  );
  requestAnimationFrame(() => grow(bar, count / ALL.length));
  return page;
}

// Only these fictional, intentionally incorrect submissions can open in review mode.
const samples = new Map([
  ["conditionals", { name: "Student E", code: 'score = 72\nif score > 60:\n    print("Pass")\nelse:\n    print("Try again")' }],
  ["loops", { name: "Student C", code: 'for i in range(1, 10):\n    print(7, "x", i, "=", 7 * i)' }],
  ["functions", { name: "Student B", code: 'def to_fahrenheit(c):\n    print(c * 9 / 5 + 32)\n\nprint(to_fahrenheit(100))' }],
]);

function renderTeachers() {
  const labs = ["Python 1", "Python 2", "Python 3", "Python 4", "Python 5", "Binary", "Terminal"];
  // Made-up sample students; P = passed, a number = attempts so far on a lab not yet passed.
  const rows = [
    ["Student A", ["P", "P", "P", "P", "P", "P", "P"], ""],
    ["Student B", ["P", "P", "P", 4, "", "P", ""], "Python 4: returns None (used print)", "functions"],
    ["Student C", ["P", "P", 6, "", "", "", ""], "Python 3: loop stops one short", "loops"],
    ["Student D", ["P", "P", "P", "P", 2, "P", "P"], ""],
    ["Student E", ["P", 3, "", "", "", "P", ""], "Python 2: score of 60 prints Try again", "conditionals"],
    ["Student F", ["P", "P", "P", "P", "P", "P", 2], ""],
  ];
  // Opens the lab the student is stuck in, so a teacher can see what the student sees.
  const stuckLink = (stuck, lab) => h("a", { class: "stuck-link", href: "#python/" + lab + "/sample" }, stuck);
  const cell = (v) => v === "P" ? h("td", { class: "t-pass" }, "Passed") : v === "" ? h("td", { class: "t-none" }, "Not started") : h("td", { class: "t-try" }, v === 1 ? "1 try" : `${v} tries`);
  const table = h("div", { class: "table-wrap", tabindex: "0", role: "region", "aria-label": "Sample class progress" }, h("table", { class: "class-table" },
    h("caption", {}, "Sample class, made-up students"),
    h("thead", {}, h("tr", {}, h("th", { scope: "col" }, "Student"), labs.map((l) => h("th", { scope: "col" }, l)), h("th", { scope: "col" }, "Stuck on"))),
    h("tbody", {}, rows.map(([name, cells, stuck, lab]) => h("tr", {}, h("th", { scope: "row" }, name), cells.map(cell), h("td", { class: "t-stuck" }, stuck ? stuckLink(stuck, lab) : "-")))),
  ));
  const roster = h("div", { class: "roster" },
    h("p", {}, "Sample class · Select a student for lab details."),
    rows.map(([name, cells, stuck, lab]) => h("details", {},
      h("summary", {}, name, h("span", {}, cells.filter(value => value === "P").length + " of " + labs.length + " passed")),
      stuck ? h("p", {}, stuckLink(stuck, lab)) : null,
      h("dl", {}, cells.map((value, i) => h("div", {},
        h("dt", {}, labs[i]), h("dd", { class: value === "P" ? "t-pass" : value ? "t-try" : "t-none" },
          value === "P" ? "Passed" : value ? value + " tries" : "Not started")))))));
  const points = [
    ["Assign by unit", "Pick a unit or a single lab for a class and set when it opens and when it's due."],
    ["See who is stuck", "Every task is checked automatically, so you see who passed, how many tries others have taken, and which check they keep failing."],
    ["Grade with the key beside you", "Open turned-in work next to the answer key and the checks it passed."],
    ["Run a live class quiz", "Put questions on the projector and run a quick, game-style quiz with the whole class.", true],
  ];
  const page = h("div", { class: "single teachers" },
    h("section", { class: "pane" },
      h("p", { class: "eyebrow" }, "Sample class"),
      h("h1", {}, "Class progress"),
      h("p", { class: "lead" }, "These six students are fictional. Open a mistake to see the code, check it and try a fix. Start with Student E to see why one passing score gets marked wrong."),
      table, roster,
      h("h2", {}, "Classroom tools"),
      h("div", { class: "points" }, points.map(([t, d, planned]) => h("div", { class: "point" }, h("h3", {}, t, planned ? h("span", { class: "chip" }, "Planned") : null), h("p", {}, d)))),
      h("div", { class: "cta" },
        h("h2", {}, "Interested in the spring 2027 pilot?"),
        h("p", {}, "We’re planning a small pilot with Illinois high schools. Get an estimate and review privacy with your district."),
        h("div", { class:"row" }, h("a", { class:"btn btn-primary", href:"../for-schools/" }, "For schools"), h("a", { class: "btn btn-ghost", href: "../#join" }, "Join the waitlist")),
      ),
    ),
  );
  requestAnimationFrame(() => {
    if (table.offsetWidth) stagger(page.querySelectorAll(".class-table tbody tr"), { y: 16, delay: 0.15 });
    revealOnScroll(page.querySelectorAll(".point, .cta"));
  });
  return page;
}

function route() {
  const wasOpen = !!current;
  const hash = location.hash.replace(/^#\/?/, "") || "home";
  const [name, arg, mode] = hash.split("/");
  current?.cleanup?.();
  let next = null;
  if (name === "python") next = renderPythonLab(arg, mode === "sample" ? samples.get(arg) : null);
  else if (name === "bits") next = renderBits();
  else if (name === "terminal") next = renderTerminal();
  else if (name === "teachers") next = renderTeachers();
  if (!next) next = renderHome();
  current = next;
  view.replaceChildren(next);
  if (wasOpen) view.focus({ preventScroll:true });
  document.querySelectorAll("[data-nav]").forEach((a) => {
    const on = a.dataset.nav === name || (name === "home" && a.dataset.nav === "home") || (!["python", "bits", "terminal", "teachers"].includes(name) && a.dataset.nav === "home");
    if (on) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
  });
  window.scrollTo(0, 0);
  if (!next.classList.contains("home")) {
    enter(next);
    stagger(next.querySelectorAll(".pane"), { y: 30 });
  }
  const h1 = next.querySelector("h1");
  document.title = (h1 && !next.classList.contains("home") ? h1.textContent + " | " : "") + "SudoStudy demo";
}

document.querySelector("#skip-demo").addEventListener("click", event => {
  event.preventDefault();
  view.focus();
});
window.addEventListener("hashchange", route);
route();
