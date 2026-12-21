(function () {
  var doc = document.documentElement;
  doc.classList.add("js");

  document.addEventListener("DOMContentLoaded", function () {
    // hide images whose files are missing
    document.querySelectorAll("img").forEach(function (img) {
      function bad() { img.classList.add("img-missing"); }
      if (img.complete && img.naturalWidth === 0) bad(); else img.addEventListener("error", bad);
    });

    // dialogs (e.g. Recommend a Book)
    document.querySelectorAll("[data-open]").forEach(function (btn) {
      var dlg = document.getElementById(btn.getAttribute("data-open"));
      if (!dlg || typeof dlg.showModal !== "function") return;
      btn.addEventListener("click", function () {
        var form = dlg.querySelector("form"), done = dlg.querySelector(".modal-done");
        if (done && !done.hidden) { done.hidden = true; form.hidden = false; form.reset(); updateCount(form); }
        dlg.showModal();
        var first = dlg.querySelector("input:not([type=hidden]):not(.hp)");
        if (first) first.focus();
      });
      dlg.addEventListener("click", function (e) {
        if (e.target === dlg || e.target.closest("[data-close]")) dlg.close();
      });
    });

    function updateCount(form) {
      var ta = form.querySelector("textarea[maxlength]"), out = form.querySelector(".field-count");
      if (ta && out) out.textContent = ta.value.length + " / " + ta.getAttribute("maxlength");
    }
    document.querySelectorAll("form[data-ajax]").forEach(function (form) {
      form.addEventListener("input", function () { updateCount(form); });
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        var status = form.querySelector(".form-status"), submit = form.querySelector("[type=submit]");
        if (/YOUR_FORM_ID/.test(form.action)) {
          status.textContent = "This form isn't connected yet. Please try again later.";
          status.className = "form-status error";
          return;
        }
        submit.disabled = true;
        status.textContent = "Sending…";
        status.className = "form-status";
        fetch(form.action, { method: "POST", body: new FormData(form), headers: { Accept: "application/json" } })
          .then(function (r) {
            if (!r.ok) throw new Error();
            return r.json().catch(function () { return {}; });
          })
          .then(function (data) {
            // FormSubmit answers 200 with success "false" (e.g. before activation)
            if (data && String(data.success) === "false") throw new Error();
            form.hidden = true;
            form.parentElement.querySelector(".modal-done").hidden = false;
            status.textContent = "";
          })
          .catch(function () {
            status.textContent = "Something went wrong. Please try again.";
            status.className = "form-status error";
          })
          .then(function () { submit.disabled = false; });
      });
    });

    var year = document.getElementById("year");
    if (year) year.textContent = new Date().getFullYear();

    // active nav link
    var here = location.pathname.split("/").pop() || "index.html";
    var inMemoirs = /\/memoirs\//.test(location.pathname);
    document.querySelectorAll(".navbar a").forEach(function (a) {
      var target = a.getAttribute("href").split("/").pop();
      if (target === here || (inMemoirs && target === "memoirs.html")) a.setAttribute("aria-current", "page");
    });

    // header shadow on scroll + reading progress
    var header = document.querySelector(".site-header");
    var bar = null;
    if (document.querySelector(".memoir-container")) {
      bar = document.createElement("div");
      bar.className = "progress";
      bar.setAttribute("aria-hidden", "true");
      document.body.appendChild(bar);
    }
    function onScroll() {
      var y = window.scrollY;
      if (header) header.classList.toggle("scrolled", y > 8);
      if (bar) {
        var max = doc.scrollHeight - window.innerHeight;
        bar.style.transform = "scaleX(" + (max > 0 ? Math.min(1, y / max) : 0) + ")";
      }
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    // scroll reveal
    var sel = [
      ".bio-text p", ".latest .header-name", ".latest .list li", ".read-more-button",
      ".page-news .list li", ".hub-section", ".book-list li", ".sidequest-item",
      ".content > *", ".lab-records", ".footer-nav"
    ].join(",");
    var els = Array.prototype.slice.call(document.querySelectorAll(sel));
    if (!("IntersectionObserver" in window) || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var groups = new Map();
    els.forEach(function (el) {
      el.classList.add("reveal");
      var p = el.parentElement;
      var i = groups.get(p) || 0;
      groups.set(p, i + 1);
      el.style.setProperty("--d", Math.min(i, 4) * 0.07 + "s");
    });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.add("in");
          io.unobserve(e.target);
        }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.05 });
    els.forEach(function (el) { io.observe(el); });
  });
})();
