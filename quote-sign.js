// PrimeGuard customer quote signing page.
// Public by design: the customer opens quote-sign.html?id=<customer_quotes doc>
// from their email, reviews the quote, picks full payment or a 20% deposit,
// and signs by typing their full legal name. No account is needed; Firestore
// rules allow a single-doc public get and a tightly constrained sign update
// (status "sent" -> "signed", signing fields only).
// Payment: after signing, the page prompts the customer to pay by Zelle to
// the PrimeGuard office email, primeguardllc.office@pgpbiz.com (Edwin's
// order Nov 30, 2026: the Stripe checkout link kept failing for customers,
// so Zelle is the payment route shown on this page, first and only).
(function () {
  var cfg = (window.SITE_CONFIG && window.SITE_CONFIG.firebase) || null;
  var $ = function (id) { return document.getElementById(id); };
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function show(el) { if (el) el.classList.remove("hidden"); }
  function hide(el) { if (el) el.classList.add("hidden"); }
  function money(n) {
    var v = Math.round((Number(n) || 0) * 100) / 100;
    return "$" + v.toLocaleString(undefined, { minimumFractionDigits: v % 1 === 0 ? 0 : 2, maximumFractionDigits: 2 });
  }
  function todayKey() {
    var d = new Date();
    var m = String(d.getMonth() + 1); if (m.length < 2) m = "0" + m;
    var day = String(d.getDate()); if (day.length < 2) day = "0" + day;
    return d.getFullYear() + "-" + m + "-" + day;
  }
  // Firestore date fields arrive in different shapes depending on how
  // they were written: an ISO / "YYYY-MM-DD" string, a Firestore
  // Timestamp instance (toDate() / seconds), or a plain
  // { seconds, nanoseconds } object. Normalize all of them to a Date
  // and render a friendly US date; anything missing or unparseable
  // renders "" (never the raw object text, never "Invalid Date").
  function fmtDate(v) {
    if (v == null || v === "") return "";
    try {
      var d = null;
      if (typeof v === "string") {
        var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(v);
        if (m) d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
        else { var p = new Date(v); if (!isNaN(p.getTime())) d = p; }
      } else if (typeof v.toDate === "function") {
        d = v.toDate();
      } else if (v.seconds != null && isFinite(Number(v.seconds))) {
        d = new Date(Number(v.seconds) * 1000 + Math.floor((Number(v.nanoseconds) || 0) / 1e6));
      } else if (v instanceof Date) {
        d = v;
      }
      if (!d || isNaN(d.getTime())) return "";
      return d.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
    } catch (e) { return ""; }
  }

  var id = "", paidParam = "";
  try {
    var qsParams = new URLSearchParams(window.location.search);
    id = qsParams.get("id") || "";
    paidParam = qsParams.get("paid") || "";
  } catch (e) {}

  // Same Apps Script exec the rest of the site posts to (config.js).
  var payEndpoint = (window.SITE_CONFIG && (window.SITE_CONFIG.leadEndpoint || window.SITE_CONFIG.photoEndpoint)) || "";

  function message(html) {
    hide($("qs-loading")); hide($("qs-main")); hide($("qs-signed"));
    var m = $("qs-message");
    m.innerHTML = html;
    show(m);
  }
  function notFound() {
    message('<h1 class="qs-title">We could not find this quote</h1>' +
      '<p class="qs-meta">The link may be incomplete. Call us at (305) 930-1922 and we will sort it out.</p>');
  }

  if (!cfg || !cfg.apiKey || !id || typeof firebase === "undefined") { notFound(); return; }
  if (!firebase.apps.length) firebase.initializeApp(cfg);
  var db = firebase.firestore();
  var ref = db.collection("customer_quotes").doc(id);
  var quote = null;

  ref.get().then(function (snap) {
    hide($("qs-loading"));
    if (!snap.exists) { notFound(); return; }
    quote = snap.data() || {};
    if (quote.status === "signed") { renderSigned(quote, paidParam); return; }
    if (quote.status !== "sent") { notFound(); return; }
    if (quote.expiresAt && String(quote.expiresAt) < todayKey()) {
      message('<h1 class="qs-title">This quote has expired</h1>' +
        '<p class="qs-meta">Call us at (305) 930-1922 and we will refresh it for you.</p>');
      return;
    }
    renderForm(quote);
  }).catch(function () {
    message('<h1 class="qs-title">Something went wrong</h1>' +
      '<p class="qs-meta">We could not load this quote. Call us at (305) 930-1922 and we will sort it out.</p>');
  });

  // ---- Payment panel (Zelle to the PrimeGuard office email) ----
  // The stored payChoice is "full" or "deposit20"; the backend
  // accepts "full" / "deposit" and re-verifies everything itself.
  function choiceOf(q) {
    var c = String((q && q.payChoice) || "").toLowerCase();
    if (c === "oncompletion" || c === "on-completion") return "onCompletion";
    return (c === "deposit20" || c === "deposit") ? "deposit" : "full";
  }
  function dueOf(q) {
    var total = Number(q.total) || 0;
    if (choiceOf(q) === "onCompletion") {
      return { total: total, due: 0, dep: false, balance: total };
    }
    var dep = choiceOf(q) === "deposit";
    var due = dep ? (Number(q.amountDueNow) || Math.round(total * 0.2)) : total;
    return { total: total, due: due, dep: dep, balance: Math.round((total - due) * 100) / 100 };
  }

  function payPanelHtml(q, paidReturn) {
    if (paidReturn === "1") {
      return '<div class="qs-pay qs-pay-done">' +
        '<h2 class="qs-h2" style="margin-top:0">Payment received. Thank you!</h2>' +
        '<p class="qs-meta">We will confirm your start date shortly.</p></div>';
    }
    var d = dueOf(q);
    if (choiceOf(q) === "onCompletion") {
      return '<div class="qs-pay">' +
        '<h2 class="qs-h2" style="margin-top:0">Nothing due now</h2>' +
        '<p class="qs-meta"><strong>' + esc(money(d.total)) + ' is due only when the job is done</strong> and you have seen the finished yard and the before and after photos. We will confirm your start window shortly.</p></div>';
    }
    var amountLine = d.dep
      ? '<strong>' + esc(money(d.due)) + ' due today.</strong> The ' + esc(money(d.balance)) + ' balance is due when the job is done.'
      : '<strong>' + esc(money(d.due)) + ' due today.</strong> One payment, and we schedule your job right away.';
    return '<div class="qs-pay">' +
      '<h2 class="qs-h2" style="margin-top:0">One last step: secure your spot</h2>' +
      '<p class="qs-meta">' + amountLine + '</p>' +
      '<p class="qs-meta">Please pay by <strong>Zelle</strong> to PrimeGuard Preservation LLC at:</p>' +
      '<p class="qs-meta" style="font-size:1.15em"><strong>primeguardllc.office@pgpbiz.com</strong></p>' +
      '<p class="qs-meta">Open Zelle in your banking app, send <strong>' + esc(money(d.due)) + '</strong> to that email, and put your name in the memo. As soon as we see it, we confirm your start date.</p>' +
      '<p class="qs-meta">No Zelle? Call us at (305) 930-1922 and we will set up another way to pay.</p>' +
      '</div>';
  }

  function wirePay(q) {
    // Payment is by Zelle now (see payPanelHtml). No button to wire.
    return;
  }

  function renderForm(q) {
    var baseTotal = Number(q.total) || 0;
    var total = baseTotal;
    var deposit = Math.round(total * 0.2);
    var balance = Math.round((total - deposit) * 100) / 100;
    function pickedAddons() {
      var picked = [];
      Array.prototype.forEach.call(document.querySelectorAll(".qs-addon input[type=checkbox]:checked"), function (cb) {
        picked.push({ label: cb.getAttribute("data-label") || "Add-on", amount: Number(cb.getAttribute("data-price")) || 0 });
      });
      return picked;
    }
    function recompute() {
      var extra = pickedAddons().reduce(function (s2, a) { return s2 + a.amount; }, 0);
      total = Math.round((baseTotal + extra) * 100) / 100;
      deposit = Math.round(total * 0.2);
      balance = Math.round((total - deposit) * 100) / 100;
      $("qs-total").textContent = money(total);
      $("qs-opt-full-t").textContent = "Pay in full: " + money(total);
      $("qs-opt-dep-t").textContent = "Pay 20% deposit to schedule: " + money(deposit) + " now";
      $("qs-opt-dep-d").textContent = money(deposit) + " today, and the " + money(balance) + " balance is due when the job is done.";
    }

    $("qs-for").innerHTML = "<strong>" + esc(q.customerName || "") + "</strong>" +
      (q.address ? "<br>" + esc(q.address) : "") +
      (q.service ? "<br>" + esc(q.service) : "");

    var items = Array.isArray(q.items) ? q.items : [];
    if (!items.length && total) items = [{ label: q.service || "Service", amount: total }];
    $("qs-items").innerHTML = items.map(function (it) {
      var was = Number(it.was) || 0, amt = Number(it.amount) || 0;
      var price = (was > amt ? '<span class="qs-was">' + esc(money(was)) + "</span>" : "") + esc(money(amt));
      return '<div class="qs-line"><span>' + esc(it.label || "Service") + "</span><span>" + price + "</span></div>";
    }).join("");
    // v11: price breakdown above the total. Subtotal (with the regular
    // total struck through when lines carry regular prices), then the
    // discount and tax lines, so the Total reads as the out-the-door
    // number. Falls back to computing from percentages so quotes saved
    // before the amount fields existed still render.
    var subtotal = (q.subtotal != null ? Number(q.subtotal) : items.reduce(function (s, it) { return s + (Number(it.amount) || 0); }, 0));
    var regTotal = items.reduce(function (s, it) { var w = Number(it.was) || 0, a = Number(it.amount) || 0; return s + (w > a ? w : a); }, 0);
    var discPct = Number(q.discountPct) || 0;
    var discAmt = (q.discountAmount != null ? Number(q.discountAmount) : Math.round(subtotal * discPct) / 100);
    var taxRate = Number(q.taxRate) || 0;
    var taxAmt = (q.taxAmount != null ? Number(q.taxAmount) : Math.round((subtotal - discAmt) * taxRate) / 100);
    // v13 (Edwin, Dec 7, 2026): receipt style. The breakdown ALWAYS
    // renders, Subtotal first, so every quote reads like a normal
    // receipt: what we charge, the discount, the tax, then the total.
    // v14 (Edwin, Dec 7, 2026): the discount line names the commitment
    // term when one was picked, so the customer sees why they are
    // getting the discount ("Discount (5% · 12-month commitment)").
    var bd = $("qs-breakdown");
    if (bd) {
      var bdRows = '<div class="qs-line"><span>Subtotal</span><span>' + (regTotal > subtotal ? '<span class="qs-was">' + esc(money(regTotal)) + "</span>" : "") + esc(money(subtotal)) + "</span></div>";
      if (discPct > 0) bdRows += '<div class="qs-line"><span>Discount (' + discPct + '%' + (q.commitmentMonths ? " · " + q.commitmentMonths + "-month commitment" : "") + ')</span><span class="qs-disc-val">- ' + esc(money(discAmt)) + "</span></div>";
      if (taxRate > 0) bdRows += '<div class="qs-line"><span>Tax (' + taxRate + '%' + (q.taxCounty && q.taxCounty !== "Custom" ? ", " + esc(q.taxCounty) : "") + ')</span><span>' + esc(money(taxAmt)) + "</span></div>";
      bd.innerHTML = bdRows;
      bd.style.display = "";
    }
    var addons = Array.isArray(q.addons) ? q.addons.filter(function (a) { return a && a.label && Number(a.amount) > 0; }) : [];
    if (addons.length) {
      var box = $("qs-addons");
      box.innerHTML = '<div class="qs-addon-head">Optional add-ons, only if you want them</div>' + addons.map(function (a) {
        return '<label class="qs-addon"><input type="checkbox" data-label="' + esc(a.label) + '" data-price="' + Number(a.amount) + '"><span>' + esc(a.label) + '</span><span class="amt">+ ' + esc(money(a.amount)) + "</span></label>";
      }).join("");
      box.style.display = "";
      Array.prototype.forEach.call(box.querySelectorAll("input[type=checkbox]"), function (cb) { cb.addEventListener("change", recompute); });
    }
    recompute();
    var expTxt = fmtDate(q.expiresAt);
    $("qs-expiry").textContent = expTxt ? "Valid until " + expTxt : "";
    if (q.notes) { var n = $("qs-notes"); n.textContent = q.notes; show(n); }

    // v9: Recommendations. A separate panel BELOW the total, rendered
    // from the quote's `recommendations` array (set in the dashboard
    // quote builder). Display only: not part of the total, nothing to
    // sign for here; it gives the customer more work to think about.
    var recs = Array.isArray(q.recommendations) ? q.recommendations.filter(function (r) { return r && r.label; }) : [];
    if (recs.length) {
      var rbox = $("qs-recs");
      rbox.innerHTML = '<div class="qs-rec-head">Recommended for your yard</div>' +
        '<p class="qs-rec-sub">Not part of your quote above. This is what we noticed while looking at your property, in case you want to think about adding it.</p>' +
        recs.map(function (r) {
          return '<div class="qs-rec"><div class="qs-rec-main"><strong>' + esc(r.label) + "</strong>" +
            (r.why ? '<span class="qs-rec-why">' + esc(r.why) + "</span>" : "") + "</div>" +
            (r.price ? '<span class="qs-rec-price">' + esc(r.price) + "</span>" : "") + "</div>";
        }).join("");
      rbox.style.display = "";
    }

    $("qs-opt-full-d").textContent = "One payment, and we schedule your job right away.";

    // Email capture: pre-fill from the quote doc when we already have
    // one (the office sets customerEmail when the quote is built; older
    // quotes may only carry it inside contact / customerContact).
    var emailInput = $("qs-email"), optinInput = $("qs-marketing");
    if (emailInput) {
      var preEmail = q.customerEmail ||
        (/@/.test(q.contact || "") ? q.contact : "") ||
        (/@/.test(q.customerContact || "") ? q.customerContact : "");
      if (preEmail) emailInput.value = preEmail;
    }
    // SMS consent: pre-fill the mobile from the quote doc when we have
    // one (customerPhone, or a phone-shaped contact / customerContact).
    var phoneInput = $("qs-phone"), smsInput = $("qs-sms");
    if (phoneInput) {
      var phoneLike = function (s) {
        return s && !/@/.test(s) && (s.replace(/\D/g, "").length >= 10) ? s : "";
      };
      var prePhone = q.customerPhone || q.phone ||
        phoneLike(q.contact || "") || phoneLike(q.customerContact || "");
      if (prePhone) phoneInput.value = prePhone;
    }

    show($("qs-main"));

    // Pay-on-completion quotes (payChoice preset to "onCompletion" by
    // the office): no payment step at signing at all. Hide the payment
    // options and the "pay now / 20% down" terms bullet; signing alone
    // accepts the quote and the total is due when the job is done.
    var onComp = choiceOf(q) === "onCompletion";
    if (onComp) {
      Array.prototype.forEach.call(document.querySelectorAll('input[name="qs-pay"]'), function (r) {
        var lab = r.closest ? r.closest("label") : null;
        if (lab) lab.style.display = "none";
      });
      Array.prototype.forEach.call(document.querySelectorAll("#qs-form .qs-h2"), function (h) {
        if (/how would you like to pay/i.test(h.textContent)) h.style.display = "none";
      });
      Array.prototype.forEach.call(document.querySelectorAll(".qs-terms li"), function (li) {
        if (/pay in full now/i.test(li.textContent)) {
          li.textContent = "Nothing is due at signing on this quote. The full amount is due when the job is done and you have seen the finished work and the before and after photos.";
        }
      });
    }

    var nameInput = $("qs-sign-name"), agree = $("qs-agree"), btn = $("qs-sign-btn");
    function payChoice() {
      if (onComp) return "onCompletion";
      var r = document.querySelector('input[name="qs-pay"]:checked');
      return r ? r.value : "";
    }
    function validate() {
      var words = nameInput.value.trim().split(/\s+/).filter(Boolean);
      btn.disabled = !(words.length >= 2 && agree.checked && payChoice());
    }
    nameInput.addEventListener("input", validate);
    agree.addEventListener("change", validate);
    Array.prototype.forEach.call(document.querySelectorAll('input[name="qs-pay"]'), function (r) {
      r.addEventListener("change", validate);
    });

    $("qs-form").addEventListener("submit", function (e) {
      e.preventDefault();
      var err = $("qs-err"); hide(err);
      var choice = payChoice();
      var signedName = nameInput.value.trim();
      if (!choice || !agree.checked || signedName.split(/\s+/).filter(Boolean).length < 2) {
        err.textContent = onComp
          ? "Type your full legal name and check the agreement box."
          : "Pick a payment option, type your full legal name, and check the agreement box.";
        show(err);
        return;
      }
      var emailVal = emailInput ? emailInput.value.trim() : "";
      if (emailVal && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailVal)) {
        err.textContent = "That email does not look complete. Fix it, or clear the field to sign without one.";
        show(err);
        return;
      }
      var phoneVal = phoneInput ? phoneInput.value.trim() : "";
      if (smsInput && smsInput.checked && phoneVal.replace(/\D/g, "").length < 10) {
        err.textContent = "To get texts, add your 10-digit mobile number, or uncheck the text box to sign without texts.";
        show(err);
        return;
      }
      var amountDueNow = choice === "onCompletion" ? 0 : (choice === "deposit20" ? deposit : total);
      btn.disabled = true; btn.textContent = "Signing…";
      var picked = pickedAddons();
      var upd = {
        status: "signed",
        signedName: signedName,
        signedAt: firebase.firestore.FieldValue.serverTimestamp(),
        payChoice: choice,
        amountDueNow: amountDueNow,
        acceptedAddons: picked,
        total: total,
        baseTotal: baseTotal
      };
      // Email + marketing consent ride along with the signature. A
      // blank email never overwrites one already on the doc, and an
      // opt-in recorded earlier is never wiped by an untouched box
      // here; only a fresh check sets a new opt-in timestamp.
      if (emailVal) upd.customerEmail = emailVal;
      var optIn = !!((optinInput && optinInput.checked) || q.marketingOptIn === true);
      upd.marketingOptIn = optIn;
      if (optIn && optinInput && optinInput.checked) {
        upd.marketingOptInAt = firebase.firestore.FieldValue.serverTimestamp();
      }
      // SMS consent rides along the same way: a blank phone never
      // overwrites one on the doc, and an earlier opt-in is never
      // wiped by an untouched box; only a fresh check timestamps it.
      if (phoneVal) upd.customerPhone = phoneVal;
      var smsOptIn = !!((smsInput && smsInput.checked) || q.smsOptIn === true);
      upd.smsOptIn = smsOptIn;
      if (smsOptIn && smsInput && smsInput.checked) {
        upd.smsOptInAt = firebase.firestore.FieldValue.serverTimestamp();
      }
      ref.update(upd).then(function () {
        hide($("qs-main"));
        q.payChoice = choice;
        q.amountDueNow = amountDueNow;
        q.total = total;
        var s = $("qs-signed");
        s.innerHTML = '<div class="qs-ok-ico">✓</div>' +
          '<h1 class="qs-title">You\'re signed.</h1>' +
          '<p class="qs-meta">Thanks, ' + esc(signedName.split(/\s+/)[0]) + '. Your quote is accepted and saved.</p>' +
          payPanelHtml(q, "");
        show(s);
        wirePay(q);
        // v15: ask the backend to build the signed agreement PDF right
        // away (agreement content + signature certificate, filed in
        // Drive and linked on the quote). Fire and forget: signing
        // never waits on it, and if the endpoint cannot complete (its
        // Google authorization is still pending), the agreement
        // watcher (agreement-pdf-watch, every 15 minutes) builds and
        // files the PDF on its next sweep.
        try {
          if (payEndpoint) {
            fetch(payEndpoint, {
              method: "POST",
              headers: { "Content-Type": "text/plain;charset=utf-8" },
              body: JSON.stringify({ type: "signed-agreement", quoteId: id }),
              mode: "no-cors"
            }).catch(function () {});
          }
        } catch (e) {}
      }).catch(function () {
        btn.disabled = false; btn.textContent = "Sign quote";
        err.textContent = "We could not save your signature. Check your connection and try again, or call us at (305) 930-1922.";
        show(err);
      });
    });
  }

  function renderSigned(q, paidReturn) {
    var d = dueOf(q);
    var when = fmtDate(q.signedAt);
    var s = $("qs-signed");
    s.innerHTML = '<div class="qs-ok-ico">✓</div>' +
      '<h1 class="qs-title">This quote is signed</h1>' +
      '<p class="qs-meta">Signed by <strong>' + esc(q.signedName || "") + "</strong>" + (when ? " on " + esc(when) : "") + ".</p>" +
      '<p class="qs-meta">Total: <strong>' + esc(money(d.total)) + "</strong> · " +
      (choiceOf(q) === "onCompletion"
        ? "Pay when the job is done · nothing due now"
        : (d.dep ? "20% deposit" : "Full payment") +
          (paidReturn === "1" ? "" : " · " + esc(money(d.due)) + " due now")) + ".</p>" +
      payPanelHtml(q, paidReturn) +
      '<p class="qs-help" style="text-align:left">Questions? Call us at (305) 930-1922.</p>';
    show(s);
    if (paidReturn !== "1") wirePay(q);
  }
})();
