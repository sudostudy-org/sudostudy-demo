// Where waitlist signups go: a Google Form's "formResponse" address and the entry id of its email field.
window.WAITLIST = {
  FORM_ID: "1FAIpQLSfdGWnoWDNQYhyOGg4jcG-EM7YsdCuMtU2DAj6yagsD96ZMzg",
  EMAIL_ENTRY: "entry.1222571792",
  // Used by the waitlist forms (landing.js) and the estimate form's checkbox (district.js).
  // no-cors: Google doesn't send CORS headers, so we can't read the reply; a resolved fetch means it was sent.
  join: function (email) {
    var body = new URLSearchParams();
    body.set(this.EMAIL_ENTRY, email);
    return fetch("https://docs.google.com/forms/d/e/" + this.FORM_ID + "/formResponse", { method: "POST", mode: "no-cors", credentials: "omit", body: body, signal: AbortSignal.timeout(15000) });
  }
};
