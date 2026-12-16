// Waiting-list form + scroll reveal. It says you're on the list only when the signup was saved (waitlist-config.js).
(function () {
  var BAD_EMAIL = "That email address doesn't look right. Use a format like you@school.org.";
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
      if (!EMAIL_RE.test(email) || email.length > 254) return reject(BAD_EMAIL);
      field.removeAttribute("aria-invalid");
      var btn = form.querySelector("button"); btn.disabled = true; say("Joining…");
      window.WAITLIST.join(email).then(function (result) {
        btn.disabled = false;
        if (result.ok) {
          form.reset();
          say("You're on the list. We'll email you when SudoStudy opens to schools.", "ok");
        } else if (result.reason === "invalid") {
          reject(BAD_EMAIL);
        } else {
          say("We couldn't confirm your signup. Please try again, or email ", "err");
          var mail = document.createElement("a");
          mail.className = "inline";
          mail.href = "mailto:team@sudostudy.org?subject=Join%20the%20waitlist";
          mail.textContent = "team@sudostudy.org";
          msg.append(mail, " and we'll add you.");
        }
      });
    });
  });

  var els = document.querySelectorAll(".rv");
  if (!("IntersectionObserver" in window)) { els.forEach(function (n) { n.classList.add("in"); }); return; }
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } });
  }, { threshold: 0.12 });
  els.forEach(function (n) { io.observe(n); });
})();
