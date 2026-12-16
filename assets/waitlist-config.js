// Both forms go to one Google Apps Script web app (backend/estimate.gs).
// Used by the waitlist forms (landing.js) and the estimate form (district.js).
window.WAITLIST = {
  ENDPOINT: "https://script.google.com/macros/s/AKfycbz3qIYtHwC5agVX5chF0x1aXM-vse8usj3WNku9nOceS5vVN7BTMuaR67rk8-9fDs7B-Q/exec",
  // Resolves { ok: true } only when the script confirms the signup was saved. Anything else is { ok: false }.
  join: function (email) {
    var endpoint = this.ENDPOINT;
    return Promise.resolve().then(function () {
      return fetch(endpoint, {
        method: "POST",
        body: new URLSearchParams({ form: "waitlist", email: email }),
        credentials: "omit",
        signal: AbortSignal.timeout(30000)
      });
    })
      .then(function (reply) { return reply.json(); })
      .then(function (result) { return { ok: result.ok === true, reason: result.reason }; })
      .catch(function () { return { ok: false }; });
  }
};
