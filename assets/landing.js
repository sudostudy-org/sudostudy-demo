// Waiting-list form + scroll reveal. Signups go to a Google Form (free, no server of ours).
(function () {
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  document.querySelectorAll("form[data-waitlist]").forEach(function (form) {
    var msg = form.parentElement.querySelector(".wl-msg");
    var field = form.elements.email;
    function say(t, cls) { msg.textContent = t; msg.className = "wl-msg" + (cls ? " " + cls : ""); }
    // The message is the field's description (aria-describedby), so focusing the field reads it out.
    function reject(t) { say(t, "err"); field.setAttribute("aria-invalid", "true"); field.focus(); }
    field.addEventListener("input", function () {
      if (!field.hasAttribute("aria-invalid")) return;
      field.removeAttribute("aria-invalid");
      say("");
    });
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var email = field.value.trim();
      if (form.elements.company.value) return say("You're on the list. We'll email you when SudoStudy opens to schools.", "ok"); // honeypot: silently drop bots
      if (!email) return reject("Enter your work email to join the waitlist.");
      if (!EMAIL_RE.test(email) || email.length > 254) return reject("That email address doesn't look right. Use a format like you@school.org.");
      field.removeAttribute("aria-invalid");
      var btn = form.querySelector("button"); btn.disabled = true; say("Joining…");
      window.WAITLIST.join(email)
        .then(function () { form.reset(); say("You're on the list. We'll email you when SudoStudy opens to schools.", "ok"); })
        .catch(function () { say("Something went wrong. Please try again in a moment.", "err"); })
        .then(function () { btn.disabled = false; });
    });
  });

  var els = document.querySelectorAll(".rv");
  if (!("IntersectionObserver" in window)) { els.forEach(function (n) { n.classList.add("in"); }); return; }
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } });
  }, { threshold: 0.12 });
  els.forEach(function (n) { io.observe(n); });
})();
