// Demo shell: a hash router (#home, #python/<id>, #bits, #terminal, #teachers) and the home and teacher views.
import { h, loadPassed, resetProgress, stagger, enter, grow, hoverLift, revealOnScroll } from "./ui.js";
import { pythonLabs } from "./labs.js";
import { renderPythonLab } from "./python-view.js";
import { renderBits } from "./bits.js?v=2";
import { renderTerminal } from "./terminal-view.js";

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
  const count = ALL.filter((id) => passed.has(id)).length;
  const bar = h("span", { class: "bar-fill" });
  const reset = h("button", { class: "btn btn-link btn-sm", type: "button" }, "Reset progress");
  reset.addEventListener("click", () => { resetProgress(); route(); });

  const pyCards = pythonLabs.map((l, i) => card(`#python/${l.id}`, `Python ${i + 1}`, l.title, l.topic, `About ${l.minutes} min`, passed.has(l.id)));
  const page = h("div", { class: "home" },
    h("section", { class: "hero" },
      h("p", { class: "eyebrow" }, "SudoStudy demo"),
      h("h1", {}, "Try the labs your students would use."),
      h("p", { class: "lead" }, "Write real Python in the browser and get checked on the spot, with a lesson and a worked example beside the code. Seven short activities, about 45 minutes in all. No account and nothing to install."),
      h("div", { class: "progress" },
        h("span", { class: "bar", role: "progressbar", "aria-valuemin": "0", "aria-valuemax": String(ALL.length), "aria-valuenow": String(count), "aria-label": "Activities passed" }, bar),
        h("span", { class: "progress-text" }, `${count} of ${ALL.length} passed`),
        count ? reset : null,
      ),
    ),
    h("section", { class: "group" },
      h("h2", {}, "Intro to Python"),
      h("p", { class: "group-text" }, "The topics most high school courses start with. Each lab checks your code by running it, then tells you exactly what to fix."),
      h("div", { class: "cards" }, pyCards),
    ),
    h("section", { class: "group" },
      h("h2", {}, "Beyond code"),
      h("p", { class: "group-text" }, "A taste of the computer science and cybersecurity labs that sit beside the Python course."),
      h("div", { class: "cards" },
        card("#bits", "Computer science", "Binary numbers", "Flip bits to build numbers and see how computers store them.", "About 5 min", passed.has("bits")),
        card("#terminal", "Cybersecurity", "Fix file permissions", "Use a real-feeling Linux terminal to give one account access and keep another out.", "About 10 min", passed.has("terminal")),
        card("#teachers", "For teachers", "What you see", "A sample class: who passed, who is stuck and where.", "About 2 min", false),
      ),
    ),
  );
  requestAnimationFrame(() => {
    stagger(page.querySelectorAll(".hero > *"), { y: 30 });
    stagger(page.querySelectorAll(".card"), { delay: 0.2 });
    grow(bar, count / ALL.length);
    hoverLift(".card", page);
  });
  return page;
}

function renderTeachers() {
  const labs = ["Python 1", "Python 2", "Python 3", "Python 4", "Python 5", "Binary", "Terminal"];
  // Made-up sample students; P = passed, a number = attempts so far on a lab not yet passed.
  const rows = [
    ["Student A", ["P", "P", "P", "P", "P", "P", "P"], ""],
    ["Student B", ["P", "P", "P", 4, "", "P", ""], "Python 4: returns None (used print)"],
    ["Student C", ["P", "P", 6, "", "", "", ""], "Python 3: loop stops one short"],
    ["Student D", ["P", "P", "P", "P", 2, "P", "P"], ""],
    ["Student E", ["P", 3, "", "", "", "P", ""], "Python 2: score of 60 prints Try again"],
    ["Student F", ["P", "P", "P", "P", "P", "P", 2], ""],
  ];
  const cell = (v) => v === "P" ? h("td", { class: "t-pass" }, "Passed") : v === "" ? h("td", { class: "t-none" }, "Not started") : h("td", { class: "t-try" }, v === 1 ? "1 try" : `${v} tries`);
  const table = h("div", { class: "table-wrap", tabindex: "0", role: "region", "aria-label": "Sample class progress" }, h("table", { class: "class-table" },
    h("caption", {}, "Sample class, made-up students"),
    h("thead", {}, h("tr", {}, h("th", { scope: "col" }, "Student"), labs.map((l) => h("th", { scope: "col" }, l)), h("th", { scope: "col" }, "Stuck on"))),
    h("tbody", {}, rows.map(([name, cells, stuck]) => h("tr", {}, h("th", { scope: "row" }, name), cells.map(cell), h("td", { class: "t-stuck" }, stuck || "-")))),
  ));
  const points = [
    ["Assign by unit", "Pick a unit or a single lab for a class and set when it opens and when it's due."],
    ["See who is stuck", "Every task is checked automatically, so you see who passed, how many tries others have taken, and which check they keep failing."],
    ["Grade with the key beside you", "Open turned-in work next to the answer key and the checks it passed."],
    ["Run a live class quiz", "Put questions on the projector and run a quick, game-style quiz with the whole class."],
  ];
  const page = h("div", { class: "single teachers" },
    h("section", { class: "pane" },
      h("p", { class: "eyebrow" }, "For teachers"),
      h("h1", {}, "See where each student gets stuck."),
      h("p", { class: "lead" }, "Students work through the same labs you just tried. You get one view of the whole class."),
      table,
      h("div", { class: "points" }, points.map(([t, d]) => h("div", { class: "point" }, h("h3", {}, t), h("p", {}, d)))),
      h("div", { class: "cta" },
        h("h2", {}, "Available to schools in early 2027."),
        h("p", {}, "Join the waitlist and we'll reach out when your school can start. We also build custom labs that fit the course you already teach."),
        h("a", { class: "btn btn-primary", href: "../#join" }, "Join the waitlist"),
      ),
    ),
  );
  requestAnimationFrame(() => {
    stagger(page.querySelectorAll(".class-table tbody tr"), { y: 16, delay: 0.15 });
    revealOnScroll(page.querySelectorAll(".point, .cta"));
  });
  return page;
}

function route() {
  const hash = location.hash.replace(/^#\/?/, "") || "home";
  const [name, arg] = hash.split("/");
  current?.cleanup?.();
  let next = null;
  if (name === "python") next = renderPythonLab(arg);
  else if (name === "bits") next = renderBits();
  else if (name === "terminal") next = renderTerminal();
  else if (name === "teachers") next = renderTeachers();
  if (!next) next = renderHome();
  current = next;
  view.replaceChildren(next);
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

window.addEventListener("hashchange", route);
route();
