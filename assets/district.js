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

const fields = ['students','teachers'].map(id => document.getElementById(id));
const output = document.querySelector('output');
function estimate() {
  const [students,teachers] = fields.map(field => field.valueAsNumber);
  const total = students * 50 + teachers * 75;
  output.value = [students,teachers,total].every(n => Number.isSafeInteger(n) && n >= 0)
    ? '$' + total.toLocaleString('en-US') : 'Use whole numbers ≥ 0';
}
fields.forEach(field => field.addEventListener('input',estimate));
estimate();
document.getElementById('estimate').hidden = false;
const links = [...document.querySelectorAll('.toc a')];
function markSection(){
  const visible = links.filter(a => document.querySelector(a.hash).getBoundingClientRect().top <= 125);
  const active = (innerHeight + scrollY >= document.documentElement.scrollHeight - 2) ? links.at(-1) : visible.at(-1) || links[0];
  for(const a of links) {
    if(a === active) a.setAttribute('aria-current','location');
    else a.removeAttribute('aria-current');
  }
}
addEventListener('scroll',markSection,{passive:true});
markSection();
