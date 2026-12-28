(function () {
  "use strict";

  function getUtms() {
    var params = new URLSearchParams(window.location.search);
    return {
      utm_source: params.get("utm_source") || "",
      utm_medium: params.get("utm_medium") || "",
      utm_campaign: params.get("utm_campaign") || "",
      utm_term: params.get("utm_term") || "",
      utm_content: params.get("utm_content") || ""
    };
  }

  function normalizePhoneDigits(raw) {
    var digits = String(raw || "").replace(/\D/g, "");
    if (digits.length === 11 && digits.charAt(0) === "1") {
      digits = digits.slice(1);
    }
    return digits;
  }

  function initForm(form) {
    var statusEl = form.querySelector(".form-status");
    var submitBtn = form.querySelector('button[type="submit"]');

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!statusEl) return;

      var cfg = window.SITE_CONFIG || {};
      var fd = new FormData(form);

      var fullName = String(fd.get("full_name") || "").trim();
      var phoneRaw = String(fd.get("phone") || "").trim();
      var phoneDigits = normalizePhoneDigits(phoneRaw);
      var email = String(fd.get("email") || "").trim();
      var zipCode = String(fd.get("zip_code") || "").trim();
      var town = String(fd.get("town") || cfg.defaultTown || "Fort Lauderdale").trim();
      var damageType = String(fd.get("damage_type") || "").trim();
      var standingWater = String(fd.get("standing_water") || "").trim();
      var insuranceClaim = String(fd.get("insurance_claim") || "").trim();
      var urgency = String(fd.get("urgency") || "").trim();
      var notes = String(fd.get("notes") || "").trim();
      var tcpaEl = form.querySelector('input[name="tcpa_consent"]');
      var tcpaConsent = !!(tcpaEl && tcpaEl.checked);

      if (!fullName || phoneDigits.length < 10) {
        statusEl.className = "form-status is-error";
        statusEl.textContent = "Please enter your full name and a valid 10-digit phone number.";
        return;
      }
      if (!/^\d{5}$/.test(zipCode)) {
        statusEl.className = "form-status is-error";
        statusEl.textContent = "Please enter a valid 5-digit Florida ZIP code, such as 33301.";
        return;
      }
      if (!tcpaConsent) {
        statusEl.className = "form-status is-error";
        statusEl.textContent = "Please check the consent box so Broward Impact Garage Door Match and a matched local garage door contractor may contact you about your request.";
        return;
      }

      var utms = getUtms();
      var payload = {
        full_name: fullName,
        phone: phoneRaw,
        phone_digits: phoneDigits,
        email: email,
        zip_code: zipCode,
        town: town,
        market: cfg.market || "fort-lauderdale-fl-hurricane-garage-doors",
        damage_type: damageType,
        standing_water: standingWater,
        insurance_claim: insuranceClaim,
        urgency: urgency,
        notes: notes,
        tcpa_consent: true,
        consent_timestamp: new Date().toISOString(),
        page_url: window.location.href,
        page_title: document.title,
        referrer: document.referrer || "",
        utm_source: utms.utm_source,
        utm_medium: utms.utm_medium,
        utm_campaign: utms.utm_campaign,
        utm_term: utms.utm_term,
        utm_content: utms.utm_content
      };

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.dataset.origText = submitBtn.textContent;
        submitBtn.textContent = "Matching you with a local garage door contractor...";
      }
      statusEl.className = "form-status is-pending";
      statusEl.textContent = "Submitting your Broward County impact garage door request...";

      var webhookUrl = cfg.ghlWebhookUrl;
      if (!webhookUrl) {
        statusEl.className = "form-status is-error";
        statusEl.textContent = "Dispatch endpoint is temporarily unavailable. Please try again shortly.";
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = submitBtn.dataset.origText || "Request My Impact Door Match";
        }
        return;
      }

      fetch(webhookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      })
        .then(function (res) {
          if (!res.ok) throw new Error("HTTP " + res.status);
          statusEl.className = "form-status is-success";
          statusEl.textContent = "Request received. A local garage door contractor serving your part of Broward County will contact you shortly.";
          form.reset();
        })
        .catch(function () {
          statusEl.className = "form-status is-error";
          statusEl.textContent = "We could not reach the dispatch server right now. Please check your connection and try submitting again.";
        })
        .finally(function () {
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent = submitBtn.dataset.origText || "Request My Impact Door Match";
          }
        });
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    var forms = document.querySelectorAll("form.lead-match-form");
    for (var i = 0; i < forms.length; i++) {
      initForm(forms[i]);
    }
  });
})();
