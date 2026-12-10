// Sends the contact form to /api/contact (the Worker) instead of Webflow's form service.
(function () {
  var form = document.getElementById("wf-form-Nachricht");
  if (!form) return;

  var block = form.closest(".w-form");
  var done = block && block.querySelector(".w-form-done");
  var fail = block && block.querySelector(".w-form-fail");
  var button = form.querySelector('input[type="submit"]');

  function show(el, on) { if (el) el.style.display = on ? "block" : "none"; }

  // If the page was reached after a submit without JavaScript, show the result.
  var status = new URLSearchParams(location.search).get("kontakt");
  if (status === "gesendet") { show(form, false); show(done, true); }
  if (status === "fehler") { show(fail, true); }

  // Capture on window so this runs before webflow.js, which listens on the document.
  window.addEventListener("submit", function (e) {
    if (e.target !== form) return;
    e.preventDefault();
    e.stopImmediatePropagation();

    var label = button ? button.value : "";
    if (button) { button.disabled = true; button.value = button.getAttribute("data-wait") || label; }
    show(fail, false);

    fetch(form.action, { method: "POST", body: new FormData(form), headers: { Accept: "application/json" } })
      .then(function (res) { return res.json().catch(function () { return { ok: false }; }); })
      .then(function (data) {
        if (!data.ok) throw new Error(data.error || "failed");
        show(form, false);
        show(done, true);
      })
      .catch(function () { show(fail, true); })
      .then(function () {
        if (button) { button.disabled = false; button.value = label; }
      });
  }, true);
})();
