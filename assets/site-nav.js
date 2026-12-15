(() => {
// Keep all navigation visible if scripts are unavailable.
const menu = document.querySelector('#menu');
const nav = document.querySelector('#navigation');
const quick = menu.parentElement;
const narrow = matchMedia('(max-width: 1000px)');
function setMenu(open) {
  nav.hidden = narrow.matches && !open;
  menu.setAttribute('aria-expanded', String(open));
}
function layout() {
  // Tab order follows what's on screen: the links come after the menu button on phones, before Sign in on desktop.
  if (narrow.matches) quick.after(nav);
  else quick.before(nav);
  nav.classList.toggle('drop', narrow.matches);
  menu.hidden = !narrow.matches;
  setMenu(false);
}
layout();
menu.onclick = () => setMenu(nav.hidden);
narrow.addEventListener('change', layout);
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
})();
