// The form goes to a Google Apps Script (backend/estimate.gs), which emails it to team@sudostudy.org through Resend.
const ENDPOINT = 'https://script.google.com/macros/s/AKfycbz3qIYtHwC5agVX5chF0x1aXM-vse8usj3WNku9nOceS5vVN7BTMuaR67rk8-9fDs7B-Q/exec';
const form = document.getElementById('estimate');
const status = form.querySelector('[role=status]');
const send = form.querySelector('[type=submit]');
const alsoWaitlist = document.getElementById('also-waitlist'); // no name, so it isn't part of the request
let id = crypto.randomUUID(); // the same request sent twice keeps its id, so the team gets one email

function say(text, failed) {
  status.textContent = text;
  status.classList.toggle('error', Boolean(failed));
}
form.addEventListener('input', () => {
  say('');
  id = crypto.randomUUID();
});
form.addEventListener('submit', async event => {
  event.preventDefault();
  if (send.disabled) return;
  const request = new URLSearchParams(new FormData(form));
  request.set('id', id);
  send.disabled = true;
  say('Sending…');
  let result = {};
  try {
    const reply = await fetch(ENDPOINT, { method: 'POST', body: request, credentials: 'omit', signal: AbortSignal.timeout(30000) });
    result = await reply.json();
  } catch { /* handled as not sent */ }
  if (result.ok) {
    const email = request.get('email').trim();
    let waitlist = '';
    if (alsoWaitlist.checked && !request.get('company')) {
      waitlist = await window.WAITLIST.join(email).then(
        () => ' You’re on the waitlist too.',
        () => ' We couldn’t add you to the waitlist. You can join it from the link at the top of the page.');
    }
    form.reset();
    id = crypto.randomUUID();
    say('Request sent. We’ll email your estimate to ' + email + '.' + waitlist);
  } else if (result.reason === 'invalid') {
    say('Please check your email address and both totals, then try again.', true);
  } else {
    say('We couldn’t confirm your request was sent. Please try again, or email your school name and totals to team@sudostudy.org.', true);
  }
  send.disabled = false;
});
send.disabled = false; // off in the page until this script can handle it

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
