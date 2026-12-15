// Receives "Get an estimate" from sudostudy.org/for-schools/ and emails it to the team through Resend.
// Runs as a web app in the waitlist's Apps Script project, which holds RESEND_API_KEY in its script properties.
// The recipient is fixed here, so nobody can use this address to send mail to anyone else.
const ESTIMATE_INBOX = 'team@sudostudy.org';
// Resend's free plan is shared with the waitlist, so a flood of requests must not use it up.
const ESTIMATE_LIMIT = 12;
const ESTIMATE_WINDOW_SECONDS = 6 * 60 * 60;

function doPost(event) {
  let result;
  try {
    result = sendEstimate_((event && event.parameter) || {});
  } catch (error) {
    // Never log what was typed: only that it failed.
    console.error('Estimate request failed: ' + (error && error.name));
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
  if (!takeEstimateSlot_()) return { ok: false, reason: 'busy' };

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

function takeEstimateSlot_() {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const cache = CacheService.getScriptCache();
    const now = Date.now();
    const recent = JSON.parse(cache.get('estimate-times') || '[]').filter((time) => now - time < ESTIMATE_WINDOW_SECONDS * 1000);
    if (recent.length >= ESTIMATE_LIMIT) return false;
    cache.put('estimate-times', JSON.stringify(recent.concat(now)), ESTIMATE_WINDOW_SECONDS);
    return true;
  } finally {
    lock.releaseLock();
  }
}
