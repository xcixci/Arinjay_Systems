(function () {
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Scroll reveals: add .in when an element comes into view
  var items = document.querySelectorAll(".rv, .dr, .st");
  if (!reduce && "IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
      });
    }, { rootMargin: "0px 0px -12% 0px", threshold: 0.15 });
    items.forEach(function (el) { io.observe(el); });
  } else {
    items.forEach(function (el) { el.classList.add("in"); });
  }

  // Mobile call bar: show once the hero button has scrolled away, hide at the contact section
  var bar = document.getElementById("callbar");
  var hero = document.getElementById("hero-actions");
  var contact = document.getElementById("contact");
  if (bar && hero && "IntersectionObserver" in window) {
    var heroIn = true, contactIn = false;
    var update = function () { bar.classList.toggle("is-on", !heroIn && !contactIn); };
    new IntersectionObserver(function (e) { heroIn = e[0].isIntersecting; update(); }).observe(hero);
    if (contact) new IntersectionObserver(function (e) { contactIn = e[0].isIntersecting; update(); }).observe(contact);
  }

  // Enquiry form: sends straight into HubSpot (no HubSpot script, no cookies)
  var form = document.getElementById("enquiry");
  if (form && window.fetch) {
    var status = form.querySelector(".form__status");
    var button = form.querySelector("button[type=submit]");
    var say = function (html, isError) {
      status.innerHTML = html;
      status.classList.toggle("is-error", !!isError);
    };
    var fallback = ' You can also <a href="' + form.dataset.wa + '" target="_blank" rel="noopener">message me on WhatsApp</a>.';

    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var bad = null;
      form.querySelectorAll("[required]").forEach(function (el) {
        var ok = el.value.trim() !== "" && (el.type !== "email" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(el.value.trim()));
        el.closest(".field").classList.toggle("is-bad", !ok);
        if (!ok && !bad) bad = el;
      });
      if (bad) { say("Please fill in the highlighted boxes.", true); bad.focus(); return; }

      // Bots fill the hidden box; people never see it
      if (form.elements.website.value) { form.classList.add("form--done"); say("Thanks. I’ll reply the same day."); return; }

      var names = ["firstname", "phone", "email", "company", "message"];
      var fields = names.map(function (n) { return { objectTypeId: "0-1", name: n, value: form.elements[n].value.trim() }; })
                        .filter(function (f) { return f.value !== ""; });
      var host = form.dataset.region && form.dataset.region !== "na1" ? "https://api-" + form.dataset.region + ".hsforms.com" : "https://api.hsforms.com";
      var url = host + "/submissions/v3/integration/submit/" + form.dataset.portal + "/" + form.dataset.form;

      button.disabled = true; button.textContent = "Sending…"; say("");
      fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fields: fields, context: { pageUri: location.href, pageName: document.title } })
      }).then(function (r) {
        if (!r.ok) throw new Error("HTTP " + r.status);
        form.classList.add("form--done");
        say("Got it, thanks. I’ll reply the same day.");
      }).catch(function () {
        button.disabled = false; button.textContent = "Send";
        say("Sorry, that didn’t go through." + fallback, true);
      });
    });
  }
})();
