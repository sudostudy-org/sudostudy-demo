// Binary lab: flip 8 bits to build target numbers, then answer one question from what you learned.
import { h, markPassed, loadPassed, stagger, pop, shake, bump } from "./ui.js";

const PLACES = [128, 64, 32, 16, 8, 4, 2, 1];
// Four targets that get harder: one from each range, so every new set still teaches small to big.
const RANGES = [[3, 15], [16, 63], [64, 127], [128, 254]];
const pick = ([lo, hi]) => lo + Math.floor(Math.random() * (hi - lo + 1));
const newTargets = () => RANGES.map(pick);

export function renderBits() {
  const bits = PLACES.map(() => 0);
  let round = 0;
  let TARGETS = newTargets();
  const value = () => bits.reduce((sum, b, i) => sum + b * PLACES[i], 0);

  const total = h("output", { class: "bits-total", "aria-live": "polite" }, "0");
  const sum = h("p", { class: "bits-sum" });
  const goal = h("p", { class: "bits-goal" });
  const progress = h("ol", { class: "rounds", "aria-label": "Targets" });
  const fillTargets = () => progress.replaceChildren(...TARGETS.map((t) => h("li", {}, String(t))));
  fillTargets();
  const refresh = h("button", { class: "btn btn-ghost btn-sm", type: "button" }, "New numbers");
  refresh.addEventListener("click", () => {
    TARGETS = newTargets();
    round = 0;
    bits.fill(0);
    fillTargets();
    question.hidden = true;
    done.hidden = true;
    answer.value = "";
    feedback.textContent = "";
    update();
    stagger(progress.children, { y: 12 });
  });
  const done = h("div", { class: "pass-banner", hidden: true, role: "status" });

  const question = h("div", { class: "bits-q", hidden: true },
    h("h2", {}, "One question"),
    h("p", {}, "Turn every bit on. What is the biggest number 8 bits can hold?"),
  );
  const answer = h("input", { class: "input", inputmode: "numeric", "aria-label": "Biggest number 8 bits can hold" });
  const feedback = h("p", { class: "feedback", "aria-live": "polite" });
  const submit = h("button", { class: "btn btn-primary", type: "submit" }, "Check answer");
  const form = h("form", { class: "row" }, answer, submit);
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const n = Number(answer.value.trim());
    if (n === 255) {
      feedback.textContent = "Right. 128 + 64 + 32 + 16 + 8 + 4 + 2 + 1 = 255, so one byte holds 0 to 255: 256 different values.";
      feedback.className = "feedback ok";
      markPassed("bits");
      done.replaceChildren(h("strong", {}, "Lab passed"), h("span", {}, "Next, try a cybersecurity lab in a terminal."), h("a", { class: "btn btn-primary btn-sm", href: "#terminal" }, "Open the terminal lab"));
      done.hidden = false;
      pop(done);
    } else {
      feedback.textContent = n === 256
        ? "Close. 256 is how many different values there are, but counting starts at 0. What is the biggest one?"
        : "Not yet. Turn all eight bits on and read the total.";
      feedback.className = "feedback bad";
      shake(form);
    }
  });
  question.append(form, feedback);

  const buttons = PLACES.map((place, i) => {
    // Named by its place value, the number people see. On or off comes from aria-pressed.
    const b = h("button", { class: "bit", type: "button", "aria-pressed": "false" },
      h("span", { class: "bit-val", "aria-hidden": "true" }, "0"), h("span", { class: "bit-place" }, String(place)));
    b.addEventListener("click", () => {
      bits[i] ^= 1;
      update();
      bump(b);
      bump(total);
    });
    return b;
  });

  function update() {
    buttons.forEach((b, i) => {
      b.setAttribute("aria-pressed", String(!!bits[i]));
      b.classList.toggle("on", !!bits[i]);
      b.querySelector(".bit-val").textContent = String(bits[i]);
    });
    total.textContent = String(value());
    const on = PLACES.filter((_, i) => bits[i]);
    sum.textContent = on.length ? `${on.join(" + ")} = ${value()}` : "All bits are off: 0";
    [...progress.children].forEach((li, i) => li.className = i < round ? "done" : i === round ? "now" : "");
    if (round < TARGETS.length && value() === TARGETS[round]) {
      const li = progress.children[round];
      round++;
      li.className = "done";
      pop(li);
      if (round === TARGETS.length) {
        goal.textContent = "All four targets made.";
        question.hidden = false;
        stagger([question]);
      } else {
        goal.textContent = `Made it. Next target: ${TARGETS[round]}`;
      }
    } else if (round < TARGETS.length) {
      goal.textContent = `Target: ${TARGETS[round]}`;
    }
  }

  const passed = loadPassed().has("bits");
  const view = h("div", { class: "single" },
    h("section", { class: "pane" },
      h("p", { class: "eyebrow" }, "Computer science lab", passed ? h("span", { class: "chip chip-ok" }, "Passed") : null),
      h("h1", {}, "Binary numbers"),
      h("p", { class: "lead" }, "Computers store every number as bits: switches that are 0 or 1."),
      h("p", {}, "Each bit has a place value, and each place is double the one to its right: 1, 2, 4, 8 and so on up to 128. To read a binary number, add up the places whose bit is 1. 00000101 is 4 + 1 = 5."),
      h("p", {}, "Flip the bits to make each target number. Start with the biggest place that still fits, then fill in the rest."),
      h("div", { class: "bits-board" },
        h("div", { class: "bits-row", role: "group", "aria-label": "Bits" }, buttons),
        h("div", { class: "bits-read" }, h("span", { class: "label" }, "Total"), total),
        sum,
      ),
      goal,
      h("div", { class: "row rounds-row" }, progress, refresh),
      question,
      done,
    ),
  );
  update();
  return view;
}
