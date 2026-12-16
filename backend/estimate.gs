// The web app behind both forms on sudostudy.org:
// - "Get an estimate" is emailed to the team through Resend. The recipient is fixed here, so nobody can use this
//   address to send mail to anyone else.
// - A waitlist signup (form=waitlist) is entered in the waitlist's Google Form, and gets an ok only once the form
//   has saved it.
// It is Estimate.gs in the Apps Script project attached to that Google Form. Code.gs in the same project sends the
// welcome email and the team alert when the form is submitted. RESEND_API_KEY is in the project's script properties.
// To publish a change: Deploy > Manage deployments > edit > New version. The address stays the same.
const ESTIMATE_INBOX = 'team@sudostudy.org';
// Resend's free plan is shared with the waitlist, so a flood of requests must not use it up.
const ESTIMATE_LIMIT = 12;
const WAITLIST_LIMIT = 25; // counted apart from estimates, so neither form can use up the other's share
const WINDOW_SECONDS = 6 * 60 * 60;

const WAITLIST_FORM = 'https://docs.google.com/forms/d/e/1FAIpQLSfdGWnoWDNQYhyOGg4jcG-EM7YsdCuMtU2DAj6yagsD96ZMzg/formResponse';
const WAITLIST_EMAIL_ENTRY = 'entry.1222571792';
// The same rule as Code.gs, which skips the welcome email for an address that doesn't match.
const WAITLIST_EMAIL = /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i;

function doPost(event) {
  const input = (event && event.parameter) || {};
  const waitlist = input.form === 'waitlist';
  let result;
  try {
    result = waitlist ? joinWaitlist_(input) : sendEstimate_(input);
  } catch (error) {
    // Never log what was typed: only that it failed.
    console.error((waitlist ? 'Waitlist signup' : 'Estimate request') + ' failed: ' + (error && error.name));
    result = { ok: false, reason: 'error' };
  }
  return ContentService.createTextOutput(JSON.stringify(result)).setMimeType(ContentService.MimeType.JSON);
}

function readEstimate_(input) {
  const line = (name) => String(input[name] || '').replace(/\s+/g, ' ').trim();
  const request = { school: line('school'), email: line('email'), students: line('students'), teachers: line('teachers') };
  const count = /^[1-9][0-9]{0,6}$/;
  const valid = request.school && request.school.length <= 140 &&
    request.email.length <= 254 && /^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]{2,}$/.test(request.email) &&
    count.test(request.students) && count.test(request.teachers);
  return valid ? request : null;
}

function sendEstimate_(input) {
  if (input.company) return { ok: true }; // hidden field that only bots fill in
  const request = readEstimate_(input);
  const id = String(input.id || '');
  if (!request || !/^[a-z0-9-]{16,64}$/i.test(id)) return { ok: false, reason: 'invalid' };
  if (!takeSlot_('estimate-times', ESTIMATE_LIMIT)) return { ok: false, reason: 'busy' };

  const response = UrlFetchApp.fetch('https://api.resend.com/emails', {
    method: 'post',
    contentType: 'application/json',
    muteHttpExceptions: true,
    headers: {
      Authorization: 'Bearer ' + PropertiesService.getScriptProperties().getProperty('RESEND_API_KEY'),
      // Pressing the button again after a lost reply doesn't send a second email.
      'Idempotency-Key': 'estimate-' + id,
    },
    payload: JSON.stringify({
      from: 'SudoStudy estimates <team@sudostudy.org>',
      to: [ESTIMATE_INBOX],
      reply_to: request.email,
      subject: 'Estimate request: ' + request.school,
      text: [
        'New estimate request from sudostudy.org',
        '',
        'School or district: ' + request.school,
        'Work email: ' + request.email,
        'Total students across all CS classes: ' + request.students,
        'Total teachers: ' + request.teachers,
        '',
        'Reply to this email to answer them directly.',
      ].join('\n'),
    }),
  });
  const status = response.getResponseCode();
  if (status >= 200 && status < 300) return { ok: true };
  console.error('Resend refused an estimate request: ' + status);
  return { ok: false, reason: 'error' };
}

// Posts to the form's public address, like a visitor would. FormResponse.submit() would save the signup too, but
// Google doesn't run form-submit triggers for it, so nobody would get a welcome email.
function joinWaitlist_(input) {
  if (input.company) return { ok: true }; // hidden field that only bots fill in
  const email = String(input.email || '').trim();
  if (email.length > 254 || !WAITLIST_EMAIL.test(email)) return { ok: false, reason: 'invalid' };

  // Pressing the button again after a lost reply doesn't add the same person twice.
  const since = new Date(Date.now() - 15 * 60 * 1000);
  if (waitlistHas_(email, since)) return { ok: true };
  if (!takeSlot_('waitlist-times', WAITLIST_LIMIT)) return { ok: false, reason: 'busy' };

  const response = UrlFetchApp.fetch(WAITLIST_FORM + '?hl=en', {
    method: 'post',
    payload: { [WAITLIST_EMAIL_ENTRY]: email },
    muteHttpExceptions: true,
  });
  // Google can answer 200 without saving anything, for example when the form is closed. So look for the signup itself.
  for (let tries = 0; tries < 8; tries++) {
    const saved = waitlistHas_(email, since);
    if (saved) return { ok: true };
    // Only if the form can't be read from here: go by its thank-you page.
    if (saved === null && response.getContentText().includes('Your response has been recorded')) return { ok: true };
    if (saved === null) break;
    Utilities.sleep(750);
  }
  console.error('Waitlist signup not saved. Google Forms answered ' + response.getResponseCode());
  return { ok: false, reason: 'error' };
}

// Whether the form has a signup from this address since then. null: the form can't be read.
function waitlistHas_(email, since) {
  const form = FormApp.getActiveForm();
  if (!form) return null;
  const wanted = email.toLowerCase();
  return form.getResponses(since).some((response) =>
    response.getItemResponses().some((item) => String(item.getResponse()).trim().toLowerCase() === wanted));
}

// Run this from the editor after a test signup. It shows whether the form-submit trigger in Code.gs did its two
// jobs for the newest signup, without printing the address.
function checkLastWaitlistSignup() {
  const last = FormApp.getActiveForm().getResponses().pop();
  if (!last) return console.log('The form has no signups.');
  const email = String(last.getItemResponses()[0].getResponse()).trim().toLowerCase();
  const digest = Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, email));
  const sent = (key) => PropertiesService.getScriptProperties().getProperty(key) === 'sent' ? 'sent' : 'NOT SENT';
  console.log('Newest signup: ' + last.getTimestamp());
  console.log('Welcome email: ' + sent('welcome:' + digest));
  console.log('Team alert: ' + sent('alert:' + last.getId()));
}

function takeSlot_(name, limit) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const cache = CacheService.getScriptCache();
    const now = Date.now();
    const recent = JSON.parse(cache.get(name) || '[]').filter((time) => now - time < WINDOW_SECONDS * 1000);
    if (recent.length >= limit) return false;
    cache.put(name, JSON.stringify(recent.concat(now)), WINDOW_SECONDS);
    return true;
  } finally {
    lock.releaseLock();
  }
}
