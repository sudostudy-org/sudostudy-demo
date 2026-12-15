// The site has no server, so the request is written into an email the visitor sends.
const form = document.getElementById('estimate');
const status = form.querySelector('[role=status]');
function request() {
  const data = new FormData(form);
  const value = name => data.get(name).trim();
  return [
    'School or district: ' + value('school'),
    'Work email: ' + value('email'),
    'Total students across all CS classes: ' + value('students'),
    'Total teachers: ' + value('teachers'),
  ].join('\n');
}
form.addEventListener('input', () => { status.textContent = ''; });
form.addEventListener('submit', event => {
  event.preventDefault();
  location.href = 'mailto:team@sudostudy.org?subject=' + encodeURIComponent('School pricing estimate') +
    '&body=' + encodeURIComponent(request());
  status.textContent = 'Not sent yet: press send in your email app. If nothing opened, copy the request and email it to team@sudostudy.org.';
});
form.querySelector('.copy').addEventListener('click', async () => {
  if (!form.reportValidity()) return;
  try {
    await navigator.clipboard.writeText(request());
    status.textContent = 'Copied. Paste it into an email to team@sudostudy.org.';
  } catch {
    status.textContent = 'Couldn’t copy. Use the email link below instead.';
  }
});
form.hidden = false;

// The page list is a sidebar on wide screens and folds away on narrow ones.
const list = document.querySelector('.toc details');
const folded = matchMedia('(max-width: 900px)');
function fold() { list.open = !folded.matches; }
fold();
folded.addEventListener('change', fold);
list.addEventListener('click', event => { if (event.target.closest('a')) fold(); });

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
