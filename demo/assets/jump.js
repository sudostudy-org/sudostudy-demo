// On narrow screens a lab's guide and its workspace stack, so these buttons jump between them.
import { h } from "./ui.js";

export const jump = (target, text) => h("button", {
  type: "button",
  class: "btn btn-ghost btn-sm lab-jump",
  onclick: () => {
    target.tabIndex = -1;
    target.focus({ preventScroll: true });
    target.scrollIntoView({ block: "start" });
  },
}, text);
