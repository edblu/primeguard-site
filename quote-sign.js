// PrimeGuard customer quote signing page.
// Public by design: the customer opens quote-sign.html?id=<customer_quotes doc>
// from their email, reviews the quote, picks full payment or a 20% deposit,
// and signs by typing their full legal name. No account is needed; Firestore
// rules allow a single-doc public get and a tightly constrained sign update
// (status "sent" -> "signed", signing fields only). Each real view also
// appends one create-only doc to quote_opens (open tracking for the admin
// dashboard; dashboard previews arrive with &preview=1 and are skipped).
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
      return d.toLocaleDateString(qsLang === "es" ? "es-US" : "en-US", { month: "long", day: "numeric", year: "numeric" });
    } catch (e) { return ""; }
  }

  // ---- Bilingual quote body (Edwin, Dec 12, 2026) ----
  // site.js owns the header EN/ES toggle: it persists the choice in
  // localStorage "pg-lang" and its applyI18n() only rewrites the
  // [data-i18n] nav/footer strings (and sets the <html lang>
  // attribute). The quote body is rendered here, so this file carries
  // its own dictionary for everything it renders, plus the static
  // quote-body copy in quote-sign.html (tagged data-qs-i18n /
  // data-qs-i18n-ph), and re-renders when the customer taps the
  // toggle. English strings are the exact wording the page has always
  // shown; Spanish is formal usted throughout.
  var QS = {
    en: {
      kicker: "Written quote",
      loading: "Loading your quote…",
      your_quote: "Your quote",
      total_word: "Total",
      how_it_works: "How it works",
      terms_1: "Everything goes into a written work order before we start.",
      terms_2: "You get before and after photos on every job.",
      terms_3: "Pay in full now, or put 20% down to schedule and pay the balance when the job is done.",
      terms_4: "Payments have a 3 day grace period. If a payment is not received within 3 days after its due date, a $25 late fee is added, once per late payment.",
      terms_5: "Your signature is legally binding, the same as signing on paper under Florida law. It is your agreement to pay the price shown for the work we perform and document with a written work order and before and after photos.",
      terms_6: "If a balance is not paid, PrimeGuard may pause or cancel service and pursue the amount owed, including through a collection agency or Miami-Dade County small claims court. Where the court allows, the balance grows by the court filing fees, the cost of serving the court papers, reasonable collection costs, and interest on a judgment at the rate set by Florida law until it is paid. A court judgment is a public record and may be enforced as Florida law provides.",
      terms_7: "This agreement is governed by Florida law. Any legal action about this agreement or the work under it will be filed in Miami-Dade County, Florida.",
      terms_8: "Your signature below accepts this quote. You can then pay securely online right on this page, and we confirm your start date.",
      pay_h: "How would you like to pay?",
      sign_h: "Sign to accept",
      email_label: "Your email",
      marketing_optin: "Email me offers and seasonal specials from PrimeGuard",
      phone_label: "Your mobile phone",
      sms_optin: "Text me appointment confirmations and reminders, and occasional offers, from PrimeGuard. Msg and data rates may apply. Reply STOP to stop. Not required to sign.",
      sign_name_label: "Type your full legal name",
      sign_name_ph: "Your full name",
      agree_label: "I agree to this quote and the terms above.",
      help_pre: "Questions? Call us at ",
      not_found_title: "We could not find this quote",
      not_found_body: "The link may be incomplete. Call us at (305) 930-1922 and we will sort it out.",
      expired_title: "This quote has expired",
      expired_body: "Call us at (305) 930-1922 and we will refresh it for you.",
      error_title: "Something went wrong",
      error_body: "We could not load this quote. Call us at (305) 930-1922 and we will sort it out.",
      pay_received_title: "Payment received. Thank you!",
      pay_received_body: "We will confirm your start date shortly.",
      nothing_due_title: "Nothing due now",
      due_only_done: " is due only when the job is done",
      due_rest: " and you have seen the finished yard and the before and after photos. We will confirm your start window shortly.",
      secure_spot: "One last step: secure your spot",
      due_today_suffix: " due today.",
      balance_due: "The {balance} balance is due when the job is done.",
      full_rest: "One payment, and we schedule your job right away.",
      zelle_intro: "Please pay by <strong>Zelle</strong> to PrimeGuard Preservation LLC at:",
      zelle_steps: "Open Zelle in your banking app, send <strong>{amount}</strong> to that email, and put your name in the memo. As soon as we see it, we confirm your start date.",
      no_zelle: "No Zelle? Call us at (305) 930-1922 and we will set up another way to pay.",
      pay_in_full: "Pay in full: ",
      dep_t_pre: "Pay 20% deposit to schedule: ",
      now_word: " now",
      dep_d: "{dep} today, and the {balance} balance is due when the job is done.",
      autopay_t: "Set up monthly autopay: ",
      autopay_d: "Bank account (ACH) through Stripe. Opens in a new tab and takes about a minute. Your monthly payment then runs automatically, no Zelle needed each month.",
      autopay_btn: "Set up autopay",
      autopay_panel_h: "Set up monthly autopay",
      autopay_panel_d: " a month from your bank account (ACH). Set it up now and your plan runs on autopay.",
      service: "Service",
      subtotal: "Subtotal",
      discount: "Discount",
      commitment_mid: " · ",
      commitment_end: "-month commitment",
      tax: "Tax",
      addons_head: "Optional add-ons, only if you want them",
      valid_until: "Valid until ",
      rec_head: "Recommended for your yard",
      rec_sub: "Not part of your quote above. This is what we noticed while looking at your property, in case you want to think about adding it.",
      oncomp_terms: "Nothing is due at signing on this quote. The full amount is due when the job is done and you have seen the finished work and the before and after photos.",
      err_sign_oncomp: "Type your full legal name and check the agreement box.",
      err_sign: "Pick a payment option, type your full legal name, and check the agreement box.",
      err_email: "That email does not look complete. Fix it, or clear the field to sign without one.",
      err_phone: "To get texts, add your 10-digit mobile number, or uncheck the text box to sign without texts.",
      signing: "Signing…",
      sign_btn: "Sign quote",
      err_save: "We could not save your signature. Check your connection and try again, or call us at (305) 930-1922.",
      youre_signed: "You're signed.",
      thanks: "Thanks, {name}. Your quote is accepted and saved.",
      signed_title: "This quote is signed",
      signed_by: "Signed by ",
      on_word: " on ",
      total_label: "Total: ",
      pay_when_done: "Pay when the job is done · nothing due now",
      deposit_word: "20% deposit",
      full_payment: "Full payment",
      due_now_suffix: " due now",
      questions: "Questions? Call us at (305) 930-1922."
    },
    es: {
      kicker: "Cotización escrita",
      loading: "Cargando su cotización…",
      your_quote: "Su cotización",
      total_word: "Total",
      how_it_works: "Cómo funciona",
      terms_1: "Todo queda registrado en una orden de trabajo escrita antes de comenzar.",
      terms_2: "Usted recibe fotos del antes y el después en cada trabajo.",
      terms_3: "Pague el total ahora, o abone el 20% para programar y pague el saldo cuando el trabajo esté terminado.",
      terms_4: "Los pagos tienen un período de gracia de 3 días. Si un pago no se recibe dentro de los 3 días posteriores a su fecha de vencimiento, se agregará un cargo por pago tardío de $25, una vez por cada pago atrasado.",
      terms_5: "Su firma es legalmente vinculante, igual que firmar en papel según la ley de Florida. Es su compromiso de pagar el precio indicado por el trabajo que realizamos y documentamos con una orden de trabajo escrita y fotos del antes y el después.",
      terms_6: "Si un saldo no se paga, PrimeGuard podrá pausar o cancelar el servicio y reclamar el monto adeudado, incluso a través de una agencia de cobros o del tribunal de reclamos menores del condado de Miami-Dade. Cuando el tribunal lo permita, al saldo se sumarán las costas de presentación judicial, el costo de la notificación de los documentos judiciales, los costos razonables de cobro y los intereses sobre una sentencia a la tasa establecida por la ley de Florida hasta que se pague. Una sentencia judicial es un registro público y podrá ejecutarse según lo dispuesto por la ley de Florida.",
      terms_7: "Este acuerdo se rige por la ley de Florida. Cualquier acción legal relacionada con este acuerdo o con el trabajo realizado bajo el mismo se presentará en el condado de Miami-Dade, Florida.",
      terms_8: "Su firma a continuación acepta esta cotización. Luego podrá pagar de forma segura en línea en esta misma página, y le confirmaremos su fecha de inicio.",
      pay_h: "¿Cómo desea pagar?",
      sign_h: "Firme para aceptar",
      email_label: "Su correo electrónico",
      marketing_optin: "Envíeme por correo electrónico ofertas y especiales de temporada de PrimeGuard",
      phone_label: "Su teléfono móvil",
      sms_optin: "Envíeme mensajes de texto con confirmaciones y recordatorios de citas, y ofertas ocasionales, de PrimeGuard. Pueden aplicar tarifas de mensajes y datos. Responda STOP para cancelar. No es obligatorio para firmar.",
      sign_name_label: "Escriba su nombre legal completo",
      sign_name_ph: "Su nombre completo",
      agree_label: "Acepto esta cotización y los términos anteriores.",
      help_pre: "¿Preguntas? Llámenos al ",
      not_found_title: "No pudimos encontrar esta cotización",
      not_found_body: "Es posible que el enlace esté incompleto. Llámenos al (305) 930-1922 y lo resolveremos.",
      expired_title: "Esta cotización ha vencido",
      expired_body: "Llámenos al (305) 930-1922 y la actualizaremos para usted.",
      error_title: "Algo salió mal",
      error_body: "No pudimos cargar esta cotización. Llámenos al (305) 930-1922 y lo resolveremos.",
      pay_received_title: "Pago recibido. ¡Gracias!",
      pay_received_body: "Le confirmaremos su fecha de inicio muy pronto.",
      nothing_due_title: "No se debe nada ahora",
      due_only_done: " se paga únicamente cuando el trabajo esté terminado",
      due_rest: " y usted haya visto el jardín terminado y las fotos del antes y el después. Le confirmaremos su ventana de inicio muy pronto.",
      secure_spot: "Un último paso: asegure su lugar",
      due_today_suffix: " a pagar hoy.",
      balance_due: "El saldo de {balance} se paga cuando el trabajo esté terminado.",
      full_rest: "Un solo pago, y programamos su trabajo de inmediato.",
      zelle_intro: "Por favor pague por <strong>Zelle</strong> a PrimeGuard Preservation LLC en:",
      zelle_steps: "Abra Zelle en la aplicación de su banco, envíe <strong>{amount}</strong> a ese correo electrónico y escriba su nombre en el memo. En cuanto lo recibamos, le confirmaremos su fecha de inicio.",
      no_zelle: "¿No tiene Zelle? Llámenos al (305) 930-1922 y coordinaremos otra forma de pago.",
      pay_in_full: "Pague el total: ",
      dep_t_pre: "Pague el 20% de depósito para programar: ",
      now_word: " ahora",
      dep_d: "{dep} hoy, y el saldo de {balance} se paga cuando el trabajo esté terminado.",
      autopay_t: "Active el pago automático mensual: ",
      autopay_d: "Cuenta bancaria (ACH) a través de Stripe. Se abre en una pestaña nueva y toma aproximadamente un minuto. Su pago mensual se realizará automáticamente, sin necesidad de Zelle cada mes.",
      autopay_btn: "Activar el pago automático",
      autopay_panel_h: "Active el pago automático mensual",
      autopay_panel_d: " al mes desde su cuenta bancaria (ACH). Actívelo ahora y su plan funcionará con pago automático.",
      service: "Servicio",
      subtotal: "Subtotal",
      discount: "Descuento",
      commitment_mid: " · compromiso de ",
      commitment_end: " meses",
      tax: "Impuesto",
      addons_head: "Servicios adicionales opcionales, solo si usted los desea",
      valid_until: "Válido hasta el ",
      rec_head: "Recomendado para su jardín",
      rec_sub: "No forma parte de su cotización anterior. Esto es lo que observamos al revisar su propiedad, por si desea considerar agregarlo.",
      oncomp_terms: "En esta cotización no se debe nada al firmar. El monto total se paga cuando el trabajo esté terminado y usted haya visto el trabajo finalizado y las fotos del antes y el después.",
      err_sign_oncomp: "Escriba su nombre legal completo y marque la casilla de aceptación.",
      err_sign: "Elija una opción de pago, escriba su nombre legal completo y marque la casilla de aceptación.",
      err_email: "Ese correo electrónico no parece completo. Corríjalo, o borre el campo para firmar sin uno.",
      err_phone: "Para recibir mensajes de texto, agregue su número de móvil de 10 dígitos, o desmarque la casilla de mensajes de texto para firmar sin ellos.",
      signing: "Firmando…",
      sign_btn: "Firmar la cotización",
      err_save: "No pudimos guardar su firma. Verifique su conexión e inténtelo de nuevo, o llámenos al (305) 930-1922.",
      youre_signed: "Su cotización está firmada.",
      thanks: "Gracias, {name}. Su cotización ha sido aceptada y guardada.",
      signed_title: "Esta cotización está firmada",
      signed_by: "Firmado por ",
      on_word: " el ",
      total_label: "Total: ",
      pay_when_done: "Pague cuando el trabajo esté terminado · no se debe nada ahora",
      deposit_word: "Depósito del 20%",
      full_payment: "Pago completo",
      due_now_suffix: " a pagar ahora",
      questions: "¿Preguntas? Llámenos al (305) 930-1922."
    }
  };
  var qsLang = "en";
  try {
    var savedQsLang = localStorage.getItem("pg-lang");
    if (savedQsLang === "es" || savedQsLang === "en") qsLang = savedQsLang;
  } catch (e) {}
  function L(key) {
    var d = QS[qsLang] || QS.en;
    return d[key] != null ? d[key] : (QS.en[key] != null ? QS.en[key] : key);
  }
  // qsRepaint re-renders whichever dynamic view is on screen (form,
  // signed view, post-sign success) in the current language; it never
  // touches what the customer has typed. qsMessageKind tracks the
  // simple full-page message views (not found / expired / error).
  var qsRepaint = null;
  var qsMessageKind = null;
  function applyQsI18n() {
    document.querySelectorAll("[data-qs-i18n]").forEach(function (el) {
      var val = L(el.getAttribute("data-qs-i18n"));
      if (!el.children.length) { el.textContent = val; return; }
      // Elements that wrap a control (the form labels) or a link (the
      // help line): translate only the text node so the control and
      // the link are never disturbed.
      for (var i = 0; i < el.childNodes.length; i++) {
        var n = el.childNodes[i];
        if (n.nodeType === 3 && n.nodeValue.trim()) { n.nodeValue = val; break; }
      }
    });
    document.querySelectorAll("[data-qs-i18n-ph]").forEach(function (el) {
      el.setAttribute("placeholder", L(el.getAttribute("data-qs-i18n-ph")));
    });
    if (qsRepaint) qsRepaint();
    else if (qsMessageKind) showQsMessage(qsMessageKind);
  }
  function setQsLang(lang) {
    if (lang !== "es" && lang !== "en") return;
    qsLang = lang;
    applyQsI18n();
  }
  // The toggle buttons: site.js (loaded after this file) writes
  // pg-lang in its own click handler, so read the tapped button's
  // data-lang directly and handler order does not matter.
  document.querySelectorAll(".lang-toggle button").forEach(function (b) {
    b.addEventListener("click", function () { setQsLang(b.getAttribute("data-lang")); });
  });
  // Backup path: site.js applyI18n() sets the <html lang> attribute
  // whenever the language changes; follow it.
  try {
    new MutationObserver(function () {
      var l = document.documentElement.getAttribute("lang");
      if ((l === "es" || l === "en") && l !== qsLang) setQsLang(l);
    }).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  } catch (e) {}
  applyQsI18n();

  var id = "", paidParam = "", previewParam = "";
  try {
    var qsParams = new URLSearchParams(window.location.search);
    id = qsParams.get("id") || "";
    paidParam = qsParams.get("paid") || "";
    previewParam = qsParams.get("preview") || "";
  } catch (e) {}

  // Same Apps Script exec the rest of the site posts to (config.js).
  var payEndpoint = (window.SITE_CONFIG && (window.SITE_CONFIG.leadEndpoint || window.SITE_CONFIG.photoEndpoint)) || "";

  function message(html) {
    hide($("qs-loading")); hide($("qs-main")); hide($("qs-signed"));
    var m = $("qs-message");
    m.innerHTML = html;
    show(m);
  }
  function showQsMessage(kind) {
    qsMessageKind = kind;
    if (kind === "expired") {
      message('<h1 class="qs-title">' + L("expired_title") + "</h1>" +
        '<p class="qs-meta">' + L("expired_body") + "</p>");
    } else if (kind === "error") {
      message('<h1 class="qs-title">' + L("error_title") + "</h1>" +
        '<p class="qs-meta">' + L("error_body") + "</p>");
    } else {
      message('<h1 class="qs-title">' + L("not_found_title") + "</h1>" +
        '<p class="qs-meta">' + L("not_found_body") + "</p>");
    }
  }
  function notFound() { showQsMessage("notfound"); }

  if (!cfg || !cfg.apiKey || !id || typeof firebase === "undefined") { notFound(); return; }
  if (!firebase.apps.length) firebase.initializeApp(cfg);
  var db = firebase.firestore();
  var ref = db.collection("customer_quotes").doc(id);
  var quote = null;

  // Quote open tracking (admin v156 build, Dec 22, 2026): one
  // create-only event doc per real customer view lands in the
  // quote_opens collection; the admin dashboard aggregates count /
  // first / last opened from those docs so staff can tell a customer
  // actually looked before following up. Admin-only: nothing about
  // opens ever renders on this page. Fire-and-forget: if the
  // quote_opens rules are not published yet the write is denied and
  // swallowed, and the page is never affected. Dashboard previews
  // carry &preview=1 (the Preview links in the admin) and are NOT
  // recorded.
  var openRecorded = false;
  function recordQuoteOpen() {
    if (openRecorded || previewParam) return;
    openRecorded = true;
    try {
      db.collection("quote_opens").add({
        quoteId: id,
        at: firebase.firestore.FieldValue.serverTimestamp()
      }).catch(function () {});
    } catch (e) {}
  }

  ref.get().then(function (snap) {
    hide($("qs-loading"));
    if (!snap.exists) { notFound(); return; }
    quote = snap.data() || {};
    if (quote.status === "signed") {
      recordQuoteOpen();
      qsRepaint = function () { renderSigned(quote, paidParam); };
      renderSigned(quote, paidParam);
      return;
    }
    if (quote.status !== "sent") { notFound(); return; }
    recordQuoteOpen();
    if (quote.expiresAt && String(quote.expiresAt) < todayKey()) {
      showQsMessage("expired");
      return;
    }
    renderForm(quote);
  }).catch(function () {
    showQsMessage("error");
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

  // Recurring autopay block: rendered ONLY when the quote doc carries
  // an autopayLink (set by the office at enrollment). Quotes without
  // one render exactly as before.
  function autopayPanelHtml(q) {
    if (!q || !q.autopayLink) return "";
    var amt = money(Number(q.autopayAmount) || 0);
    return '<div class="qs-autopay-panel">' +
      '<p class="qs-meta"><strong>' + L("autopay_panel_h") + "</strong></p>" +
      '<p class="qs-meta"><strong>' + esc(amt) + "</strong>" + L("autopay_panel_d") + "</p>" +
      '<a class="btn btn-gold qs-pay-btn" href="' + esc(q.autopayLink) + '" target="_blank" rel="noopener">' + L("autopay_btn") + "</a></div>";
  }

  function payPanelHtml(q, paidReturn) {
    if (paidReturn === "1") {
      return '<div class="qs-pay qs-pay-done">' +
        '<h2 class="qs-h2" style="margin-top:0">' + L("pay_received_title") + "</h2>" +
        '<p class="qs-meta">' + L("pay_received_body") + "</p></div>";
    }
    var d = dueOf(q);
    if (choiceOf(q) === "onCompletion") {
      return '<div class="qs-pay">' +
        '<h2 class="qs-h2" style="margin-top:0">' + L("nothing_due_title") + "</h2>" +
        '<p class="qs-meta"><strong>' + esc(money(d.total)) + L("due_only_done") + "</strong>" + L("due_rest") + "</p>" + autopayPanelHtml(q) + "</div>";
    }
    var amountLine = d.dep
      ? "<strong>" + esc(money(d.due)) + L("due_today_suffix") + "</strong> " + L("balance_due").replace("{balance}", esc(money(d.balance)))
      : "<strong>" + esc(money(d.due)) + L("due_today_suffix") + "</strong> " + L("full_rest");
    return '<div class="qs-pay">' +
      '<h2 class="qs-h2" style="margin-top:0">' + L("secure_spot") + "</h2>" +
      '<p class="qs-meta">' + amountLine + "</p>" +
      '<p class="qs-meta">' + L("zelle_intro") + "</p>" +
      '<p class="qs-meta" style="font-size:1.15em"><strong>primeguardllc.office@pgpbiz.com</strong></p>' +
      '<p class="qs-meta">' + L("zelle_steps").replace("{amount}", "<strong>" + esc(money(d.due)) + "</strong>") + "</p>" +
      '<p class="qs-meta">' + L("no_zelle") + "</p>" +
      autopayPanelHtml(q) +
      "</div>";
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
      $("qs-opt-full-t").textContent = L("pay_in_full") + money(total);
      $("qs-opt-dep-t").textContent = L("dep_t_pre") + money(deposit) + L("now_word");
      $("qs-opt-dep-d").textContent = L("dep_d").replace("{dep}", money(deposit)).replace("{balance}", money(balance));
    }

    $("qs-for").innerHTML = "<strong>" + esc(q.customerName || "") + "</strong>" +
      (q.address ? "<br>" + esc(q.address) : "") +
      (q.service ? "<br>" + esc(q.service) : "");

    var items = Array.isArray(q.items) ? q.items : [];
    if (!items.length && total) items = [{ label: q.service || L("service"), amount: total }];
    function paintItems() {
      $("qs-items").innerHTML = items.map(function (it) {
        var was = Number(it.was) || 0, amt = Number(it.amount) || 0;
        var price = (was > amt ? '<span class="qs-was">' + esc(money(was)) + "</span>" : "") + esc(money(amt));
        return '<div class="qs-line"><span>' + esc(it.label || L("service")) + "</span><span>" + price + "</span></div>";
      }).join("");
    }
    paintItems();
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
    function paintBreakdown() {
      var bd = $("qs-breakdown");
      if (!bd) return;
      var bdRows = '<div class="qs-line"><span>' + L("subtotal") + '</span><span>' + (regTotal > subtotal ? '<span class="qs-was">' + esc(money(regTotal)) + "</span>" : "") + esc(money(subtotal)) + "</span></div>";
      if (discPct > 0) bdRows += '<div class="qs-line"><span>' + L("discount") + " (" + discPct + "%" + (q.commitmentMonths ? L("commitment_mid") + q.commitmentMonths + L("commitment_end") : "") + ')</span><span class="qs-disc-val">- ' + esc(money(discAmt)) + "</span></div>";
      // v20 (Dec 22, 2026): no tax line whenever there is no tax to
      // show (rate 0 or amount 0). Florida lawn and landscaping labor
      // is not taxed to the customer, so most quotes show no tax line.
      if (taxRate > 0 && taxAmt > 0) bdRows += '<div class="qs-line"><span>' + L("tax") + '</span><span>' + esc(money(taxAmt)) + "</span></div>";
      bd.innerHTML = bdRows;
      bd.style.display = "";
    }
    paintBreakdown();
    var addons = Array.isArray(q.addons) ? q.addons.filter(function (a) { return a && a.label && Number(a.amount) > 0; }) : [];
    if (addons.length) {
      var box = $("qs-addons");
      box.innerHTML = '<div class="qs-addon-head"></div>' + addons.map(function (a) {
        return '<label class="qs-addon"><input type="checkbox" data-label="' + esc(a.label) + '" data-price="' + Number(a.amount) + '"><span>' + esc(a.label) + '</span><span class="amt">+ ' + esc(money(a.amount)) + "</span></label>";
      }).join("");
      box.style.display = "";
      Array.prototype.forEach.call(box.querySelectorAll("input[type=checkbox]"), function (cb) { cb.addEventListener("change", recompute); });
    }
    // The add-on rows themselves are quote data (never translated);
    // only the heading is page copy, so a language repaint touches
    // just the heading and the checked boxes keep their state.
    function paintAddonHead() {
      var h = document.querySelector("#qs-addons .qs-addon-head");
      if (h) h.textContent = L("addons_head");
    }
    paintAddonHead();
    recompute();
    function paintExpiry() {
      var expTxt = fmtDate(q.expiresAt);
      $("qs-expiry").textContent = expTxt ? L("valid_until") + expTxt : "";
    }
    paintExpiry();
    if (q.notes) { var n = $("qs-notes"); n.textContent = q.notes; show(n); }

    // v9: Recommendations. A separate panel BELOW the total, rendered
    // from the quote's `recommendations` array (set in the dashboard
    // quote builder). Display only: not part of the total, nothing to
    // sign for here; it gives the customer more work to think about.
    var recs = Array.isArray(q.recommendations) ? q.recommendations.filter(function (r) { return r && r.label; }) : [];
    function paintRecs() {
      if (!recs.length) return;
      var rbox = $("qs-recs");
      rbox.innerHTML = '<div class="qs-rec-head">' + L("rec_head") + "</div>" +
        '<p class="qs-rec-sub">' + L("rec_sub") + "</p>" +
        recs.map(function (r) {
          return '<div class="qs-rec"><div class="qs-rec-main"><strong>' + esc(r.label) + "</strong>" +
            (r.why ? '<span class="qs-rec-why">' + esc(r.why) + "</span>" : "") + "</div>" +
            (r.price ? '<span class="qs-rec-price">' + esc(r.price) + "</span>" : "") + "</div>";
        }).join("");
      rbox.style.display = "";
    }
    paintRecs();

    function paintFullD() { $("qs-opt-full-d").textContent = L("full_rest"); }
    paintFullD();

    // Recurring autopay option in the payment step: shown ONLY when
    // the quote doc carries an autopayLink. It is a link card, not a
    // radio: the full / deposit choice and the sign update are
    // unchanged, and the card opens the Stripe ACH enrollment in a
    // new tab. Quotes without an autopayLink never see it.
    function paintAutopay() {
      var box = $("qs-opt-autopay");
      if (!box) return;
      if (!q.autopayLink) { box.style.display = "none"; return; }
      $("qs-opt-autopay-t").textContent = L("autopay_t") + money(Number(q.autopayAmount) || 0) + " / month";
      $("qs-opt-autopay-d").textContent = L("autopay_d");
      var a = $("qs-opt-autopay-a");
      a.setAttribute("href", q.autopayLink);
      a.textContent = L("autopay_btn");
      box.style.display = "";
    }
    paintAutopay();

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
    function paintOnComp() {
      if (!onComp) return;
      Array.prototype.forEach.call(document.querySelectorAll('input[name="qs-pay"]'), function (r) {
        var lab = r.closest ? r.closest("label") : null;
        if (lab) lab.style.display = "none";
      });
      Array.prototype.forEach.call(document.querySelectorAll("#qs-form .qs-h2"), function (h) {
        if (h.textContent === QS.en.pay_h || h.textContent === QS.es.pay_h) h.style.display = "none";
      });
      Array.prototype.forEach.call(document.querySelectorAll(".qs-terms li"), function (li) {
        var tx = li.textContent;
        if (/pay in full now/i.test(tx) || /pague el total ahora/i.test(tx) || tx === QS.en.oncomp_terms || tx === QS.es.oncomp_terms) {
          li.textContent = L("oncomp_terms");
        }
      });
    }
    paintOnComp();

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

    btn.textContent = L("sign_btn");
    // Language repaint for this form: re-runs every string the form
    // owns (items, breakdown, option labels, expiry, recommendations,
    // pay-on-completion adjustments, button label) in the new
    // language. Typed values and checked boxes are never touched.
    function paint() {
      paintItems();
      paintBreakdown();
      paintAddonHead();
      recompute();
      paintExpiry();
      paintRecs();
      paintFullD();
      paintAutopay();
      paintOnComp();
      if (btn.textContent === QS.en.sign_btn || btn.textContent === QS.es.sign_btn) btn.textContent = L("sign_btn");
      else if (btn.textContent === QS.en.signing || btn.textContent === QS.es.signing) btn.textContent = L("signing");
    }
    qsRepaint = paint;

    $("qs-form").addEventListener("submit", function (e) {
      e.preventDefault();
      var err = $("qs-err"); hide(err);
      var choice = payChoice();
      var signedName = nameInput.value.trim();
      if (!choice || !agree.checked || signedName.split(/\s+/).filter(Boolean).length < 2) {
        err.textContent = onComp ? L("err_sign_oncomp") : L("err_sign");
        show(err);
        return;
      }
      var emailVal = emailInput ? emailInput.value.trim() : "";
      if (emailVal && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailVal)) {
        err.textContent = L("err_email");
        show(err);
        return;
      }
      var phoneVal = phoneInput ? phoneInput.value.trim() : "";
      if (smsInput && smsInput.checked && phoneVal.replace(/\D/g, "").length < 10) {
        err.textContent = L("err_phone");
        show(err);
        return;
      }
      var amountDueNow = choice === "onCompletion" ? 0 : (choice === "deposit20" ? deposit : total);
      btn.disabled = true; btn.textContent = L("signing");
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
        var firstName = signedName.split(/\s+/)[0];
        function signedOkHtml() {
          return '<div class="qs-ok-ico">✓</div>' +
            '<h1 class="qs-title">' + L("youre_signed") + "</h1>" +
            '<p class="qs-meta">' + L("thanks").replace("{name}", esc(firstName)) + "</p>" +
            payPanelHtml(q, "");
        }
        s.innerHTML = signedOkHtml();
        show(s);
        qsRepaint = function () { s.innerHTML = signedOkHtml(); show(s); };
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
        btn.disabled = false; btn.textContent = L("sign_btn");
        err.textContent = L("err_save");
        show(err);
      });
    });
  }

  function renderSigned(q, paidReturn) {
    var d = dueOf(q);
    var when = fmtDate(q.signedAt);
    var s = $("qs-signed");
    s.innerHTML = '<div class="qs-ok-ico">✓</div>' +
      '<h1 class="qs-title">' + L("signed_title") + "</h1>" +
      '<p class="qs-meta">' + L("signed_by") + "<strong>" + esc(q.signedName || "") + "</strong>" + (when ? L("on_word") + esc(when) : "") + ".</p>" +
      '<p class="qs-meta">' + L("total_label") + "<strong>" + esc(money(d.total)) + "</strong> · " +
      (choiceOf(q) === "onCompletion"
        ? L("pay_when_done")
        : (d.dep ? L("deposit_word") : L("full_payment")) +
          (paidReturn === "1" ? "" : " · " + esc(money(d.due)) + L("due_now_suffix"))) + ".</p>" +
      payPanelHtml(q, paidReturn) +
      '<p class="qs-help" style="text-align:left">' + L("questions") + "</p>";
    show(s);
    if (paidReturn !== "1") wirePay(q);
  }
})();
