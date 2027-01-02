// thebillryan.com: menu, print button, and the contact forms.
(function () {
  var btn = document.getElementById("menu-btn");
  var nav = document.getElementById("site-nav");
  if (btn && nav) {
    btn.addEventListener("click", function () {
      var open = nav.classList.toggle("open");
      btn.setAttribute("aria-expanded", open ? "true" : "false");
    });
  }

  document.querySelectorAll("[data-print]").forEach(function (b) {
    b.addEventListener("click", function () {
      var sec = b.closest("section");
      if (sec) { sec.querySelectorAll("details.spoiler").forEach(function (d) { d.open = true; }); document.body.classList.add("print-one"); sec.classList.add("print-this"); }
      try { window.print(); } catch (e) { /* printing blocked in previews */ }
      document.body.classList.remove("print-one");
      if (sec) sec.classList.remove("print-this");
    });
  });

  // The Architecture of Why drawings: a sign-up opens them, and this browser remembers.
  function openWork(focus) {
    var files = document.getElementById("work-files");
    if (!files) return;
    files.hidden = false;
    ["work-signup", "work-preview", "work-intro"].forEach(function (id) { var el = document.getElementById(id); if (el) el.hidden = true; });
    if (focus) { files.focus({ preventScroll: true }); files.scrollIntoView(); }
  }
  try { if (localStorage.getItem("aow-work") === "open") openWork(false); } catch (e) { /* storage blocked */ }

  // Forms post to /api/contact on the live site. Anywhere else (a preview), they explain instead.
  // Vercel previews (*.vercel.app) count as previews: they do not have the email and database settings.
  var live = /(^|\.)thebillryan\.com$/.test(location.hostname);
  document.querySelectorAll(".contact-form").forEach(function (form) {
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var status = form.querySelector(".form-status");
      status.className = "form-status";
      var missing = Array.prototype.filter.call(form.querySelectorAll("[required]"), function (el) { return !el.value.trim(); });
      if (missing.length) {
        status.textContent = "Please fill in: " + missing.map(function (el) { return form.querySelector('label[for="' + el.id + '"]').textContent.replace(" optional", ""); }).join(", ") + ".";
        status.classList.add("err");
        missing[0].focus();
        return;
      }
      var data = { kind: form.getAttribute("data-kind") };
      new FormData(form).forEach(function (v, k) { data[k] = v; });
      if (!live) {
        if (form.getAttribute("data-unlock")) { openWork(true); return; }
        status.textContent = "This is a preview, so nothing was sent. On thebillryan.com this form goes straight to Bill.";
        return;
      }
      var submit = form.querySelector('button[type="submit"]');
      submit.disabled = true;
      fetch("/api/contact", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) })
        .then(function (r) { if (!r.ok) throw new Error(String(r.status)); })
        .then(function () {
          form.reset();
          if (form.getAttribute("data-unlock")) {
            try { localStorage.setItem("aow-work", "open"); } catch (e) { /* storage blocked */ }
            openWork(true);
            return;
          }
          status.textContent = form.getAttribute("data-kind") === "AOW resources waitlist" ? "You are on the list. I will let you know when the drawings and worksheets open." : form.getAttribute("data-kind").indexOf("Pamphlet claim") === 0 ? "Thank you. Your pamphlet will be in the mail soon." : "Thank you. Bill will reply by email."; status.classList.add("ok");
        })
        .catch(function () { status.textContent = "That did not send. Please try again in a minute."; status.classList.add("err"); })
        .then(function () { submit.disabled = false; });
    });
  });
})();
