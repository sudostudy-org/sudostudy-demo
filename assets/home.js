// Keep all navigation visible if scripts are unavailable.
const menu = document.querySelector('#menu');
const nav = document.querySelector('#navigation');
const narrow = matchMedia('(max-width: 900px)');
function setMenu(open) {
  menu.hidden = !narrow.matches;
  nav.hidden = narrow.matches && !open;
  menu.setAttribute('aria-expanded', String(open));
  menu.textContent = open ? 'Close' : 'Menu';
}
setMenu(false);
menu.onclick = () => setMenu(nav.hidden);
narrow.addEventListener('change', () => setMenu(false));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && narrow.matches && !nav.hidden) {
    setMenu(false);
    menu.focus();
  }
});
function dismiss(event) {
  if (!menu.contains(event.target) && !nav.contains(event.target)) setMenu(false);
}
document.addEventListener('focusin', dismiss);
document.addEventListener('click', dismiss);
nav.addEventListener('click', () => setMenu(false));

const used = document.querySelector('#used');
function calculate() {
  document.querySelector('#amount').textContent = used.value;
  document.querySelector('output').textContent = 'Battery left: ' + (80 - used.valueAsNumber);
}
used.oninput = calculate;
calculate();
used.parentElement.hidden = false;
