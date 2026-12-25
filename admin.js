// Admin build v158 (Dec 23 2026): Team Pay monitoring on the Team
// Scorecard. Each person's card gains an earnings strip (Accrued
// this period, Pending payout, Paid to date) read from the
// teampay_summaries collection, which the server-side teampay
// mirror writes from PrimeGuard Books, the money of record. The
// scorecard's own earnings figure stays the live estimate from
// claims; the strip is the pay record. Access is unchanged:
// Edwin (admin) sees everyone, and tscVisiblePeople still limits
// each team member to their own card, so nobody can see another
// person's pay. Customer ownership lock: a claimed customer shows
// as taken to other specialists (the existing claim badges), and
// Books accrues only to the recorded owner.
// Admin build v156 (Dec 22 2026): quote open tracking. When a
// customer opens their quote-sign link, quote-sign.js appends one
// create-only doc to the quote_opens collection; the quote detail
// (Awaiting signature list and Contracts, via cqDetailHtml) now
// shows how many times the customer opened it, first and last.
// Admin-only: the customer never sees any of it. Dashboard Preview
// links carry &preview=1 so staff look-throughs do not count as
// customer opens. Needs the quote_opens rules block published (see
// deploy-v156/firestore-rules-quote-opens-snippet.txt); until then
// the listener errors quietly and no opens line appears.
// Admin build v155 (Dec 22 2026): tax is OFF by default on quotes.
// Florida lawn and landscaping labor is not taxed to the customer, so
// the new-quote form now opens with no county picked and Tax % at 0,
// and the create-quote and edit-quote saves no longer refuse a 0 rate.
// Tax stays a manual opt-in per quote: pick a county or type a rate.
// Totals already handle 0 (taxAmount 0, total = discounted subtotal)
// and both breakdown renderers already hide the tax line at rate 0.
// Admin build v154 (Edwin, Dec 21 2026): Site Visits grow up. Customer
// photos and videos pull in live from the linked lead in their own
// blue Sent by customer section, site photos are Taken on site, a
// Send to vendor packet (scrubbed: no customer name, phone, email,
// or prices, town and ZIP only unless full address is ticked) goes
// out by text, email, or copy for Messenger, and Convert to work
// order creates one open unassigned work order, never a second.
// Admin build v153 (Edwin, Dec 21 2026): Site Visits fix. Photo notes
// were crushed into 110px grid cards on a phone, so they read as missing.
// Notes are now big labeled text boxes under every photo (pending and
// saved, autosave on blur), plus a visit notes box, a Property satellite
// section on each visit, and a Navigate button to Google Maps.
// Admin build v152 (Edwin, Dec 20 2026): new Site Visits tab, the
// field photo module Natasha takes to estimate visits (first use:
// Mike Martinez, Monday Dec 21, 9 AM). Open a visit tied to a
// customer or hot lead, shoot photos from the phone, tag Before or
// After, note per photo, visit checklist, all live for the office.
// Photos ride the existing hosted upload endpoint (folder
// site-visit-photos); Firebase Storage is not provisioned on this
// project yet, so the upload sits behind one switchable function
// and a ready storage.rules ships with this build.
// PrimeGuard admin: work orders, quotes, vendors, acquisition managers.
// Admin build v151 (Edwin, Dec 20 2026): loading hardening after the
// Team Scorecard sat on Loading placeholders on Edwin's phone.
// Every loadAll loader is guarded on its own and the scorecard
// loads first, so one section throwing can never stall the rest.
// The scorecard shell now paints a connecting state in every box
// (claims, team members, snapshots, claim dropdowns), listener
// errors surface in those boxes instead of leaving Loading text,
// and a 15 second wait turns into a visible still-waiting note.
// The auth staff check also catches failures instead of hanging.
// Admin build v149 (Edwin, Dec 20 2026): (1) Hot Leads cards get a
// Team Scorecard Claim button: the claim is a scorecard_claims doc
// (refType lead) and it owns the lead. The claimer and the admin
// keep full access; everyone else sees the card without contact
// details or actions, badged Claimed by / Owned by the claimer,
// until the claim is deleted on the Scorecard tab. (2) Loading
// resilience: loadAll guards the scorecard load in a try/catch so
// it can never stall the rest of the dashboard, and the scorecard
// paints its empty state immediately instead of waiting on its
// listeners. Pairs with the sw.js cache bump to pg-v12.
// Admin build v148 (Edwin, Dec 20 2026): new Team Scorecard section.
// Per-person scorecards (Natasha Rivero first, Founder tier at 50% of
// margin; Acquisition Specialist tier defaults to 25%): claim a
// contract, closing rate against the 60% target with a gauge, a won /
// lost / open donut, collected and margin trend bars, margin split,
// quarterly bonus tiers (gate 60%, then 5% / 10% of quarter margin),
// pace projection, pipeline value, 7-day follow-through flags, a
// leaderboard, period filter with last-year comparisons, and frozen
// quarter snapshots. Charts are interactive: hover or tap for exact
// values, click a segment or bar to filter the claims list.
// Access: edblucorp@gmail.com (admin) or users with a staff/{uid} doc.
// Admin build v147 (Edwin, Dec 15 2026): the dashboard side menu gets a
// proper hamburger button in the top-left of the header bar (the old
// floating circle sat apart from the header and was easy to miss, so
// Edwin reported the menu as missing). The header button drives the
// same drawer through the existing setNavOpen path; the floating
// circle is retired. The drawer also goes phone-first (min(300px,
// 84vw), 48px tap targets) and the top tab bar hides at 900px and
// below, where the drawer is the navigation.
// Admin build v146 (Edwin, Dec 15 2026): (1) the lead detail opens
// with an organized, editable Contact details card (name, phone,
// email, address, source, Marketplace thread) that saves to the
// hot_leads record, since phone and email often arrive after the
// lead is created; the add / edit lead form carries Phone and Email
// fields too. (2) Crew assignment offers two buttons: "Assign and
// notify vendor" (the original path) and "Assign only, no email",
// which assigns without triggering the vendor notify watch.
// Admin build v112 (Edwin, Nov 14 2026): the work order detail Status
// row is now a manual status changer (dropdown that saves on change);
// Edwin asked for it after finding the status was read-only text.
// Also: lead temperature gets a quick-set dropdown in the lead detail
// modal and the bell detail (was only in the full edit form), and
// temperature is color-coded everywhere it shows: hot = green,
// warm = yellow, cold = blue (pills, card borders, filter chips).
// (v111, Nov 12 2026: the work order detail now
// carries an "Accepted by" list (every company that accepted the job,
// from the accepts array portal v34 writes, with a legacy fallback
// for older work orders) and its own "Vendor quotes" zone loading
// every quotes doc for that work order. (v110: sort controls
// everywhere, persisted per list in localStorage.)
(function () {
  var cfg = (window.SITE_CONFIG && window.SITE_CONFIG.firebase) || null;
  if (!cfg || !cfg.apiKey) return;
  if (!firebase.apps.length) firebase.initializeApp(cfg);
  var auth = firebase.auth();
  var db = firebase.firestore();

  /* ---------- Ticket numbers (v144, Dec 15, 2026) ----------
     Every work order carries one sequential ticket (PG-####) from
     the shared counter counters/ticket_counter, the same counter
     the ticket engine (primeguard-tickets) allocates from, so the
     paid invoice, the vendor receipt, and the Books postings for a
     job all carry the same number. Allocation is transactional;
     on any failure the work order is still created, without a
     ticket, and the engine backfills it on its next cycle. */
  function allocTicket() {
    var ref = db.collection("counters").doc("ticket_counter");
    return db.runTransaction(function (tx) {
      return tx.get(ref).then(function (snap) {
        var next = snap.exists && Number(snap.data().nextTicket) ? Number(snap.data().nextTicket) : 1001;
        tx.set(ref, {
          nextTicket: next + 1,
          updatedAt: new Date().toISOString(),
          lastAllocated: "PG-" + next
        }, { merge: true });
        return "PG-" + next;
      });
    }).catch(function () { return ""; });
  }
  function addWorkOrderWithTicket(wo) {
    return allocTicket().then(function (t) {
      if (t) { wo.ticket = t; wo.ticketAssignedAt = new Date().toISOString(); }
      return db.collection("work_orders").add(wo);
    });
  }
  var ADMIN_EMAIL = "edblucorp@gmail.com";

  var $ = function (id) { return document.getElementById(id); };
  function show(el) { el.classList.remove("hidden"); }
  function hide(el) { el.classList.add("hidden"); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]; }); }

  var me = null, isAdmin = false, isStaff = false, myRole = "acquisition";
  var pendingPhotos = []; // dataURLs selected in the WO form
  var editingId = null; // work order id being edited, or null for create mode
  var woEditOrigVendorId = null; // v109: vendorId on the WO when edit mode loaded it, so the save path can tell whether the vendor changed and stamp the assignment record

  function setSelect(sel, val) {
    // ensure the value exists as an option (older orders may have custom text)
    var has = Array.prototype.some.call(sel.options, function (o) { return o.value === val; });
    if (!has && val) {
      var o = document.createElement("option");
      o.value = val; o.textContent = val;
      sel.appendChild(o);
    }
    sel.value = val || sel.options[0].value;
  }

  function setWoFormCollapsed(c) {
    $("wo-form-card").classList.toggle("hidden", c);
    $("wo-collapse-btn").textContent = c ? "Expand" : "Collapse";
    try { localStorage.setItem("pg_wo_form_collapsed", c ? "1" : ""); } catch (e) {}
  }
  $("wo-collapse-btn").addEventListener("click", function () {
    setWoFormCollapsed(!$("wo-form-card").classList.contains("hidden"));
  });
  try { if (localStorage.getItem("pg_wo_form_collapsed")) setWoFormCollapsed(true); } catch (e) {}

  // ---------- Nav emoji icons (Edwin, Oct 19: he loves the emoji tabs on
  // the vendor portal and wants the same treatment on the admin nav) ----
  (function navEmoji() {
    var EMOJI = {
      home: "\u{1F3E0}", hotleads: "\u{1F525}", work: "\u{1F4BC}", recurring: "\u{1F501}",
      quotes: "\u{1F4DD}", vendors: "\u{1F477}", vprogress: "\u{1F4CA}", followups: "\u2705",
      customers: "\u{1F465}", conversations: "\u{1F4AC}", contracts: "\u{1F4C4}", calendar: "\u{1F4C5}",
      team: "\u{1F91D}", scorecard: "\u{1F3C6}", sitevisits: "\u{1F4F8}", activity: "\u{1F440}", referrals: "\u{1F381}",
      traffic: "\u{1F4C8}"
    };
    document.querySelectorAll("[data-atab]").forEach(function (b) {
      if (b.dataset.emojiDone) return;
      var ic = EMOJI[b.getAttribute("data-atab")];
      if (!ic) return;
      b.dataset.emojiDone = "1";
      var s = document.createElement("span");
      s.className = "tab-emoji";
      s.setAttribute("aria-hidden", "true");
      s.textContent = ic;
      b.insertBefore(s, b.firstChild);
    });
    // Open section links (Edwin, Oct 23): the globe, the Books and Ava Chat
    // links carry no data-atab, so the map above never reached them and
    // they rendered with an empty slot. Give them their own glyphs.
    var LINK_EMOJI = [
      ["earth.google.com", "\u{1F30D}"],
      ["primeguard-books", "\u{1F4DA}"],
      ["/bridge.html", "\u{1F4AC}"]
    ];
    document.querySelectorAll(".pg-nav-item[href]").forEach(function (b) {
      if (b.dataset.emojiDone) return;
      var href = b.getAttribute("href") || "";
      for (var i = 0; i < LINK_EMOJI.length; i++) {
        if (href.indexOf(LINK_EMOJI[i][0]) >= 0) {
          b.dataset.emojiDone = "1";
          var s3 = document.createElement("span");
          s3.className = "tab-emoji";
          s3.setAttribute("aria-hidden", "true");
          s3.textContent = LINK_EMOJI[i][1];
          b.insertBefore(s3, b.firstChild);
          break;
        }
      }
    });
    // Nav alignment (Edwin, Oct 19): sidebar items with no emoji of their
    // own (the two external links) get an EMPTY slot span, so their labels
    // start at the same x as every emoji item's label. No glyph is added.
    document.querySelectorAll(".pg-nav-item").forEach(function (b) {
      if (b.querySelector(".tab-emoji")) return;
      var s2 = document.createElement("span");
      s2.className = "tab-emoji";
      s2.setAttribute("aria-hidden", "true");
      b.insertBefore(s2, b.firstChild);
    });
  })();

  // ---------- Light / dark theme toggle ----------
  var themeBtn = $("ad-theme");
  function syncThemeBtn() {
    var light = document.documentElement.classList.contains("pg-light");
    if (themeBtn) themeBtn.innerHTML = light ? "&#127769; Dark" : "&#9728; Light";
    var cal = $("cal-frame");
    if (cal && cal.src) {
      cal.src = light ? cal.src.replace("bgcolor=%23141417", "bgcolor=%23ffffff")
                      : cal.src.replace("bgcolor=%23ffffff", "bgcolor=%23141417");
    }
  }
  if (themeBtn) themeBtn.addEventListener("click", function () {
    var light = document.documentElement.classList.toggle("pg-light");
    try { localStorage.setItem("pg_admin_theme", light ? "light" : "dark"); } catch (e) {}
    syncThemeBtn();
  });
  syncThemeBtn();

  // ---------- Left drawer navigation (mirrors the LoraLedger drawer) ----------
  // Drawer items carry data-atab, the same attribute as the top tab bar, so the
  // inline tab script in admin.html wires them to showTab() exactly like any
  // other tab button — one code path per destination. This handler only adds
  // the drawer extras: highlight sync + close on selection.
  var navDrawer = $("pgNavDrawer"), navBackdrop = $("pgNavBackdrop"), navOpen = false;
  function navStoredClosed() {
    try { return localStorage.getItem("pg_admin_nav_closed") !== "0"; } catch (e) { return true; }
  }
  function setNavOpen(open, persist) {
    navOpen = !!open;
    if (navDrawer) navDrawer.classList.toggle("open", navOpen);
    if (navBackdrop) navBackdrop.classList.toggle("open", navOpen);
    if (persist !== false) { try { localStorage.setItem("pg_admin_nav_closed", navOpen ? "0" : "1"); } catch (e) {} }
  }
  function syncNavActive(name) {
    document.querySelectorAll("#pgNavDrawer [data-atab]").forEach(function (b) {
      b.classList.toggle("active", b.getAttribute("data-atab") === name);
    });
  }
  if ($("pgNavToggle")) $("pgNavToggle").addEventListener("click", function () { setNavOpen(!navOpen); });
  if ($("pgNavClose")) $("pgNavClose").addEventListener("click", function () { setNavOpen(false); });
  if (navBackdrop) navBackdrop.addEventListener("click", function () { setNavOpen(false); });
  document.querySelectorAll("#pgNavDrawer [data-atab]").forEach(function (b) {
    b.addEventListener("click", function () {
      syncNavActive(b.getAttribute("data-atab"));
      setNavOpen(false);
    });
  });
  // Keep drawer highlights in sync when the top tab bar is used instead.
  document.querySelectorAll("[data-atab]").forEach(function (b) {
    b.addEventListener("click", function () { syncNavActive(b.getAttribute("data-atab")); });
  });
  // External drawer links close the drawer too (they open in a new tab).
  document.querySelectorAll("#pgNavDrawer a.pg-nav-item").forEach(function (a) {
    a.addEventListener("click", function () { setNavOpen(false); });
  });
  syncNavActive("home");

  // ---------- v147: hamburger button in the header bar ----------
  // The drawer's open / close logic stays exactly where it has always
  // lived (setNavOpen above, driven by the floating #pgNavToggle).
  // This block only changes how a person reaches it: a hamburger
  // button that sits in the .atop header, top-left, ahead of the
  // brand. Its click is forwarded to the floating toggle's own click,
  // so there is still exactly one open / close code path, one active
  // highlight sync, and the same close behaviors (close button,
  // backdrop tap, selection, and the global Escape handler). The
  // floating circle is then hidden so the header button is the one
  // menu control. The style overrides are injected from here so the
  // v147 HTML stays a one-line change (the script tag), matching how
  // v145 to v146 shipped.
  (function () {
    var css = [
      "#pgNavToggle { display:none !important; }",
      "body.pg-nav-on .atop { padding-left:24px; }",
      "#pgNavToggleTop { display:none; align-items:center; justify-content:center; width:44px; height:44px; flex:none; border-radius:12px; background:transparent; border:1px solid rgba(212,168,67,.55); color:#e8bd4e; font-size:20px; line-height:1; cursor:pointer; font-family:inherit; padding:0; }",
      "body.pg-nav-on #pgNavToggleTop { display:inline-flex; }",
      "#pgNavToggleTop:hover { box-shadow:0 0 0 3px rgba(201,162,75,.22); }",
      ".pg-light #pgNavToggleTop { color:#7a5c14; border-color:rgba(138,109,42,.45); }",
      "#pgNavDrawer { width:min(300px,84vw); }",
      ".pg-nav-item { min-height:48px; }",
      "@media (max-width:900px) { .atabs { display:none; } }"
    ].join("\n");
    var st = document.createElement("style");
    st.id = "pg-v147-nav-style";
    st.textContent = css;
    document.head.appendChild(st);
    var atop = document.querySelector(".atop");
    var brand = atop ? atop.querySelector(".abrand") : null;
    if (atop && brand && !$("pgNavToggleTop")) {
      var hb = document.createElement("button");
      hb.id = "pgNavToggleTop";
      hb.type = "button";
      hb.setAttribute("aria-label", "Open menu");
      hb.textContent = "☰";
      hb.addEventListener("click", function () {
        var t = $("pgNavToggle");
        if (t) t.click();
      });
      atop.insertBefore(hb, brand);
    }
  })();

  function resetWoForm() {
    editingId = null;
    woEditOrigVendorId = null;
    $("ad-woform").reset();
    $("wo-preview").innerHTML = ""; pendingPhotos = [];
    $("wo-form-title").textContent = "Create work order";
    $("wo-submit").textContent = "Create work order";
    $("wo-ok").textContent = "Work order created. It is live on vendor dashboards now.";
    hide($("wo-cancel")); hide($("wo-delete")); hide($("wo-error")); hide($("wo-ok"));
  }

  function enterEditMode(id) {
    db.collection("work_orders").doc(id).get().then(function (snap) {
      if (!snap.exists) return;
      var w = snap.data();
      editingId = id;
      woEditOrigVendorId = w.vendorId || null;
        $("wo-title").value = w.title || "";
      $("wo-kind").value = w.kind || "job";
      setSelect($("wo-category"), w.category || "");
      setSelect($("wo-area"), w.area || "");
      $("wo-pay").value = w.pay || "";
      $("wo-details").value = w.details || "";
      $("wo-assign").value = w.broadcast ? "broadcast" : (w.vendorId || "broadcast");
      $("wo-form-title").textContent = "Edit work order";
      $("wo-submit").textContent = "Save changes";
      $("wo-ok").textContent = "Work order updated.";
      show($("wo-cancel")); show($("wo-delete")); hide($("wo-error")); hide($("wo-ok"));
      setWoFormCollapsed(false);
      $("wo-form-title").scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }

  $("wo-cancel").addEventListener("click", resetWoForm);
  // v101: delete from inside the edit screen too (Ava: there was no
  // delete/remove option in the card's edit screen). deleteWorkOrder
  // is declared further down; the click handler resolves it at tap time.
  $("wo-delete").addEventListener("click", function () { if (editingId) deleteWorkOrder(editingId); });

  $("ad-loginform").addEventListener("submit", function (e) {
    e.preventDefault();
    var errEl = $("ad-login-err"); hide(errEl);
    auth.signInWithEmailAndPassword($("ad-email").value.trim(), $("ad-pass").value)
      .catch(function (err) { errEl.textContent = err.message; show(errEl); });
  });
  $("ad-logout").addEventListener("click", function (e) {
    e.preventDefault();
    endSession().then(function () { auth.signOut(); });
  });

  $("ad-google").addEventListener("click", function () {
    var errEl = $("ad-login-err"); hide(errEl);
    var provider = new firebase.auth.GoogleAuthProvider();
    // Mobile browsers often block popups: fall back to full-page redirect.
    auth.signInWithPopup(provider).catch(function (err) {
      if (err && (err.code === "auth/popup-blocked" || err.code === "auth/popup-closed-by-user" ||
          err.code === "auth/cancelled-popup-request" || err.code === "auth/popup-window-closed")) {
        auth.signInWithRedirect(provider);
      } else {
        errEl.textContent = err.message; show(errEl);
      }
    });
  });

  $("ad-forgot").addEventListener("click", function (e) {
    e.preventDefault();
    var errEl = $("ad-login-err"); hide(errEl); hide($("ad-reset-ok"));
    var email = $("ad-email").value.trim();
    if (!email) { errEl.textContent = "Type your email above first."; show(errEl); return; }
    auth.sendPasswordResetEmail(email).then(function () {
      $("ad-reset-ok").textContent = "Reset link sent to " + email + ".";
      show($("ad-reset-ok"));
    }).catch(function (err) { errEl.textContent = err.message; show(errEl); });
  });

  auth.onAuthStateChanged(function (user) {
    me = user;
    if (!user) { liveOffAll(); show($("ad-loginwrap")); hide($("ad-dash")); document.body.classList.remove("pg-nav-on"); setNavOpen(false, false); return; }
    isAdmin = (user.email === ADMIN_EMAIL);
    var check = isAdmin
      ? Promise.resolve({ ok: true, role: "owner" })
      : db.collection("staff").doc(user.uid).get().then(function (s) {
          if (s.exists) return { ok: true, role: (s.data() && s.data().role) || "acquisition" };
          // Auto-claim an invite sent to this email
          return db.collection("staff_invites").doc(user.email).get().then(function (inv) {
            if (!inv.exists) return { ok: false };
            var invRole = (inv.data() && inv.data().role) || "acquisition";
            return db.collection("staff").doc(user.uid).set({
              email: user.email, role: invRole,
              createdAt: firebase.firestore.FieldValue.serverTimestamp()
            }).then(function () {
              return db.collection("staff_invites").doc(user.email).delete();
            }).then(function () { return { ok: true, role: invRole }; });
          });
        });
    check.then(function (res) {
      isStaff = res.ok;
      myRole = res.role || "acquisition";
      if (!res.ok) { show($("ad-loginwrap")); hide($("ad-dash")); document.body.classList.remove("pg-nav-on"); setNavOpen(false, false); $("ad-login-err").textContent = "This account is not staff."; show($("ad-login-err")); auth.signOut(); return; }
      hide($("ad-loginwrap")); show($("ad-dash"));
      document.body.classList.add("pg-nav-on");
      setNavOpen(!navStoredClosed(), false);
      $("ad-who").textContent = user.email + (isAdmin ? " (owner)" : " (" + roleLabel(myRole) + ")");
      if (!isStaff) hide($("ad-teamsec"));
      if (!isAdmin) { var nab = $("pg-nav-activity"); if (nab) nab.style.display = "none"; }
      if (!isAdmin) hide($("ad-invitewrap"));
      // ownerOnlyTraffic: the Traffic tab is revealed and its data loads
      // ONLY for the owner email. Staff accounts (even role "admin")
      // never see the button and the visits listener never starts.
      var tnb = $("pg-nav-traffic");
      if (isAdmin) { if (tnb) tnb.style.display = ""; try { startTraffic(); } catch (e) { if (window.console && console.error) console.error("Traffic failed to load; the rest of the dashboard is unaffected.", e); } }
      else if (tnb) { tnb.style.display = "none"; }
      loadAll();
      startTracking();
      pgBootDeepLink();
    }).catch(function (err) {
      show($("ad-loginwrap")); hide($("ad-dash"));
      document.body.classList.remove("pg-nav-on"); setNavOpen(false, false);
      $("ad-login-err").textContent = "Sign-in check failed: " + ((err && err.message) || err) + ". Reload the page and try again.";
      show($("ad-login-err"));
    });
  });

  /* ---------- Live data: Firestore snapshot listeners ----------
     Each main list registers ONE onSnapshot listener (first load
     call); later changes re-render automatically, no page refresh.
     Repeat load calls replay the cached snapshot into the same
     render path, so every existing "reload after save" call site
     keeps working exactly like the old one-time fetches did. */
  var liveSubs = {}, liveCache = {};
  function liveOn(key, query, onData, onErr) {
    if (liveSubs[key]) {
      if (liveCache[key] && onData) onData(liveCache[key]);
      return;
    }
    try {
      liveSubs[key] = query.onSnapshot(function (qs) {
        liveCache[key] = qs;
        if (onData) onData(qs);
        pgScheduleHeads(); // v83: page-head count chips ride every snapshot
      }, function (err) {
        delete liveSubs[key];
        if (onErr) onErr(err);
      });
    } catch (e) { if (onErr) onErr(e); }
  }
  function liveOffAll() {
    Object.keys(liveSubs).forEach(function (k) { try { liveSubs[k](); } catch (e) {} });
    liveSubs = {};
    liveCache = {};
  }

  /* ---------- List search bars (v123, Edwin, Dec 2 2026) ----------
     One search input per list tab (static markup in admin.html:
     .pg-list-search wrapping an input[data-pgsearch]). Typing
     filters the tab's ALREADY-LOADED rows in memory and re-renders
     that list only: no extra Firestore reads, which matters on the
     free quota. Matching is case-insensitive: every word typed must
     appear in the concatenated fields the card shows (name,
     address, phone, email, service, status); a word containing
     digits also matches the digits-only form, so "(305) 555-01"
     finds a phone stored as 30555501... Search composes with each
     tab's own filters (the render applies its filter AND this
     predicate), and clearing the input restores the full list.
     Contracts and Referral codes render from a small in-memory
     cache (renderContracts / renderReferrals) because their
     loaders do extra one-off .get() calls that a keystroke must
     never repeat; the other tabs re-run their existing render (or,
     for Vendors and Tasks, their loader, which liveOn replays from
     cache without a network read). */
  var pgListSearch = { hotleads: "", work: "", quotes: "", awaiting: "", contracts: "", recurring: "", customers: "", vendors: "", vprogress: "", tasks: "", referrals: "", tdocs: "" };
  function pgSearchOk(query, fields) {
    var q = String(query || "").toLowerCase().trim();
    if (!q) return true;
    var hay = "";
    (fields || []).forEach(function (f) { if (f != null && f !== "") hay += String(f).toLowerCase() + " "; });
    if (!hay) return false;
    var hayDigits = hay.replace(/\D+/g, "");
    return q.split(/\s+/).every(function (tok) {
      if (hay.indexOf(tok) > -1) return true;
      var td = tok.replace(/\D+/g, "");
      return td.length >= 3 && hayDigits.indexOf(td) > -1;
    });
  }
  function pgSearchEmptyMsg(what, query) {
    return '<p style="color:var(--faint)">No ' + what + ' match "' + esc(String(query || "").trim()) + '". Clear the search to see the full list.</p>';
  }
  function pgApplyListSearch(key) {
    if (key === "hotleads") renderHotLeads();
    else if (key === "work") renderWorkOrders();
    else if (key === "quotes") renderQuoteList();
    else if (key === "awaiting") renderAwaitingQuoteList();
    else if (key === "contracts") renderContracts();
    else if (key === "recurring") renderRecurringPlans();
    else if (key === "customers") renderCustomers();
    else if (key === "vendors") loadVendors();
    else if (key === "vprogress") renderVendorProgress();
    else if (key === "tasks") loadFollowUps();
    else if (key === "referrals") renderReferrals();
    else if (key === "tdocs") renderTicketDocs();
  }
  document.addEventListener("input", function (e) {
    var t = e.target;
    if (!t || t.tagName !== "INPUT" || !t.hasAttribute || !t.hasAttribute("data-pgsearch")) return;
    var key = t.getAttribute("data-pgsearch");
    if (!(key in pgListSearch)) return;
    pgListSearch[key] = t.value;
    pgApplyListSearch(key);
  });

  function loadAll() {
    // v150: each loader guarded on its own, scorecard first. One
    // section throwing synchronously can never leave the rest of
    // the dashboard sitting on its Loading placeholders.
    var loaders = [
      ["Team Scorecard", loadScorecard], ["Stats", loadStats],
      ["Work orders", loadWorkOrders], ["Recurring plans", loadRecurringPlans],
      ["Hot leads", loadHotLeads], ["Quotes", loadQuotes],
      ["Contracts", loadContracts], ["Vendors", loadVendors],
      ["Archived vendors", loadArchivedVendors], ["Team", loadTeam],
      ["Vendor options", loadVendorOptions], ["Referrals", loadReferrals],
      ["Activity", loadActivity], ["Follow-ups", loadFollowUps],
      ["Customers", loadCustomers], ["Vendor progress", loadVendorProgress],
      ["Conversations", loadConversations],
      ["Site visits", loadSiteVisits]
    ];
    loaders.forEach(function (pair) {
      try { pair[1](); }
      catch (e) { if (window.console && console.error) console.error(pair[0] + " failed to load; the rest of the dashboard is unaffected.", e); }
    });
  }

  /* ---------- Staff activity tracking (visible to the owner only) ---------- */
  var mySessionId = null, heartbeatTimer = null, trackingOn = false;

  function startTracking() {
    if (trackingOn || !me) return;
    trackingOn = true;
    mySessionId = db.collection("staff_sessions").doc().id;
    var sref = db.collection("staff_sessions").doc(mySessionId);
    sref.set({
      uid: me.uid, email: me.email, role: myRole,
      loginAt: firebase.firestore.FieldValue.serverTimestamp(),
      lastSeenAt: firebase.firestore.FieldValue.serverTimestamp(),
      endedAt: null
    }).catch(function () {});
    logActivity("Logged in");
    heartbeatTimer = setInterval(function () {
      sref.update({ lastSeenAt: firebase.firestore.FieldValue.serverTimestamp() }).catch(function () {});
    }, 60000);
  }

  function endSession() {
    if (!mySessionId) return Promise.resolve();
    if (heartbeatTimer) { clearInterval(heartbeatTimer); heartbeatTimer = null; }
    var sid = mySessionId; mySessionId = null; trackingOn = false;
    return db.collection("staff_sessions").doc(sid).update({
      endedAt: firebase.firestore.FieldValue.serverTimestamp(),
      lastSeenAt: firebase.firestore.FieldValue.serverTimestamp()
    }).catch(function () {});
  }

  function logActivity(action) {
    if (!me) return;
    db.collection("staff_activity").add({
      uid: me.uid, email: me.email, role: myRole, action: action,
      sessionId: mySessionId || "",
      at: firebase.firestore.FieldValue.serverTimestamp()
    }).catch(function () {});
  }

  /* ---------- Work order assignment audit trail (v109, Edwin Nov 10, 2026) ----------
     The work order itself carries who put a vendor on it and who took
     them off, not just the owner-only staff_activity feed. Every staff
     path that changes vendorId stamps these fields: the Assign control
     (assignVendor), Unassign (unassignVendor), and the Edit Work Order
     save path when the vendor field changed versus the loaded record.
     Assigning clears the unassigned fields and unassigning clears the
     assigned fields, so whichever stamp is present and latest is the
     current story. pgStaffName and tsMs are hoisted function
     declarations, so calling them from here is safe. */
  function woStaffIdentity() {
    var email = me ? (me.email || "") : "";
    var name = "";
    try { name = pgStaffName(email); } catch (e) {}
    if (!name) name = (me && me.displayName) || email || "Staff";
    return { name: name, email: email, uid: me ? (me.uid || "") : "" };
  }
  function woAssignedStamp() {
    var s = woStaffIdentity();
    return {
      assignedByName: s.name, assignedByEmail: s.email, assignedByUid: s.uid,
      assignedAt: firebase.firestore.FieldValue.serverTimestamp(),
      unassignedByName: null, unassignedByEmail: null, unassignedByUid: null, unassignedAt: null
    };
  }
  function woUnassignedStamp() {
    var s = woStaffIdentity();
    return {
      unassignedByName: s.name, unassignedByEmail: s.email, unassignedByUid: s.uid,
      unassignedAt: firebase.firestore.FieldValue.serverTimestamp(),
      assignedByName: null, assignedByEmail: null, assignedByUid: null, assignedAt: null
    };
  }
  function woStampWhen(v) {
    var ms = tsMs(v);
    return ms ? new Date(ms).toLocaleString([], { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" }) : "";
  }
  function woAssignmentText(w) {
    if (!w) return "";
    var aMs = tsMs(w.assignedAt), uMs = tsMs(w.unassignedAt), accMs = tsMs(w.acceptedAt);
    var aName = w.assignedByName || w.assignedByEmail || "";
    var uName = w.unassignedByName || w.unassignedByEmail || "";
    // Unassignment is the latest event: it is newer than any assign or
    // portal acceptance stamp still on the record.
    if ((uName || uMs) && uMs >= aMs && uMs >= accMs) {
      var uw = woStampWhen(w.unassignedAt);
      return "Unassigned by " + (uName || "staff") + (uw ? " on " + uw : "");
    }
    if (aName || aMs) {
      var aw = woStampWhen(w.assignedAt);
      return "Assigned by " + (aName || "staff") + (aw ? " on " + aw : "");
    }
    if (uName || uMs) {
      var uw2 = woStampWhen(w.unassignedAt);
      return "Unassigned by " + (uName || "staff") + (uw2 ? " on " + uw2 : "");
    }
    if (accMs) {
      var acw = woStampWhen(w.acceptedAt);
      return "Accepted by the vendor in the portal" + (acw ? " on " + acw : "");
    }
    return "";
  }
  function woAssignmentLineHtml(w) {
    var t = woAssignmentText(w);
    if (!t) return "";
    return '<div style="color:#7a7668;margin-top:4px;font-size:.85rem">' + esc(t) + "</div>";
  }

  function fmtClock(ts) {
    if (!ts || !ts.toDate) return "";
    return ts.toDate().toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
  }
  function fmtDur(ms) {
    var mins = Math.max(0, Math.round(ms / 60000));
    if (mins < 60) return mins + "m";
    return Math.floor(mins / 60) + "h " + (mins % 60) + "m";
  }

  function loadActivity() {
    if (!isAdmin) return;
    var nowD = new Date();
    var dayStart = new Date(nowD.getFullYear(), nowD.getMonth(), nowD.getDate()).getTime();
    liveOn("act-sessions", db.collection("staff_sessions").orderBy("loginAt", "desc").limit(60), function (qs) {
      var byUser = {}, history = [];
      qs.forEach(function (d) {
        var s = d.data();
        var loginMs = s.loginAt && s.loginAt.toDate ? s.loginAt.toDate().getTime() : 0;
        var seenMs = s.lastSeenAt && s.lastSeenAt.toDate ? s.lastSeenAt.toDate().getTime() : loginMs;
        var endMs = s.endedAt && s.endedAt.toDate ? s.endedAt.toDate().getTime() : seenMs;
        var online = !s.endedAt && (Date.now() - seenMs < 3 * 60 * 1000);
        var u = byUser[s.email] || (byUser[s.email] = { email: s.email, role: s.role, todayMs: 0, lastSeen: 0, online: false });
        if (loginMs >= dayStart) u.todayMs += Math.max(0, endMs - loginMs);
        if (seenMs > u.lastSeen) u.lastSeen = seenMs;
        if (online) u.online = true;
        history.push({ s: s, dur: Math.max(0, endMs - loginMs), online: online });
      });
      var sbox = $("ad-act-status");
      var emails = Object.keys(byUser);
      if (!emails.length) { sbox.innerHTML = '<p style="color:var(--faint)">No logins recorded yet. Activity appears here once a team member signs in.</p>'; }
      else {
        sbox.innerHTML = "";
        emails.forEach(function (em) {
          var u = byUser[em];
          var row = document.createElement("div"); row.className = "arow";
          row.innerHTML = '<div class="grow"><strong>' + esc(u.email) + "</strong><small>" + esc(roleLabel(u.role)) +
            " · Last active " + (u.lastSeen ? new Date(u.lastSeen).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) : "never") + "</small></div>" +
            '<span class="pill ' + (u.online ? "p-done" : "p-pend") + '">' + (u.online ? "Online now" : "Offline") + "</span>" +
            '<span class="pill p-acc">Today: ' + fmtDur(u.todayMs) + "</span>";
          sbox.appendChild(row);
        });
      }
      var hbox = $("ad-act-history");
      if (!history.length) { hbox.innerHTML = '<p style="color:var(--faint)">No sessions yet.</p>'; }
      else {
        hbox.innerHTML = "";
        history.slice(0, 20).forEach(function (h) {
          var row = document.createElement("div"); row.className = "arow";
          row.innerHTML = '<div class="grow"><strong>' + esc(h.s.email) + "</strong><small>Logged in " + fmtClock(h.s.loginAt) +
            (h.s.endedAt ? " · logged out " + fmtClock(h.s.endedAt) : (h.online ? " · still active" : " · no logout recorded")) + "</small></div>" +
            '<span class="pill p-open">' + fmtDur(h.dur) + "</span>";
          hbox.appendChild(row);
        });
      }
    }, function () {
      var sb = $("ad-act-status");
      if (sb) sb.innerHTML = '<p style="color:var(--faint)">Activity tracking is built in, but the database rules update has not been applied yet, so no data can be saved or read.</p>';
    });
    liveOn("act-feed", db.collection("staff_activity").orderBy("at", "desc").limit(30), function (qs) {
      var box = $("ad-act-feed");
      if (qs.empty) { box.innerHTML = '<p style="color:var(--faint)">No activity yet.</p>'; return; }
      box.innerHTML = "";
      qs.forEach(function (d) {
        var a = d.data();
        var row = document.createElement("div"); row.className = "arow";
        row.innerHTML = '<div class="grow"><strong>' + esc(a.action) + "</strong><small>" + esc(a.email) + " · " + fmtClock(a.at) + "</small></div>";
        box.appendChild(row);
      });
    }, function () {});
  }

  /* ---------- Shared notes, call log, and follow-ups ---------- */
  var CALL_OUTCOMES = [
    ["no_answer", "No answer"],
    ["left_message", "Left message"],
    ["not_interested", "Not interested"],
    ["interested", "Interested"],
    ["registered", "Registered"]
  ];

  function outcomeLabel(key) {
    for (var i = 0; i < CALL_OUTCOMES.length; i++) if (CALL_OUTCOMES[i][0] === key) return CALL_OUTCOMES[i][1];
    return key || "";
  }
  function tsMs(ts) {
    try { return ts && ts.toDate ? ts.toDate().getTime() : (ts ? new Date(ts).getTime() : 0); } catch (e) { return 0; }
  }
  function localDateKey(d) {
    var m = String(d.getMonth() + 1); if (m.length < 2) m = "0" + m;
    var day = String(d.getDate()); if (day.length < 2) day = "0" + day;
    return d.getFullYear() + "-" + m + "-" + day;
  }
  function fmtFollowDate(key) {
    if (!key) return "";
    var p = key.split("-");
    if (p.length !== 3) return key;
    return new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2])).toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" });
  }
  function noteEntryHtml(n) {
    var title = n.kind === "call" ? "Call · " + outcomeLabel(n.outcome) : "Note";
    var whenMs = tsMs(n.createdAt);
    var when = whenMs ? new Date(whenMs).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) : "";
    var follow = "";
    if (n.followUpOn) {
      follow = '<div class="note-follow' + (n.followUpDone ? " done" : "") + '">' +
        (n.followUpDone ? "Follow-up completed" : "Follow-up: " + esc(fmtFollowDate(n.followUpOn))) + "</div>";
    }
    return '<div class="sr-comment"><strong>' + esc(title) + "</strong><span>" +
      esc(n.createdByEmail || "") + (when ? " · " + esc(when) : "") + "</span>" +
      (n.text ? "<p>" + esc(n.text).replace(/\n/g, "<br>") + "</p>" : "") + follow + "</div>";
  }
  function loadItemNotes(entityType, entityId, box) {
    if (!box) return;
    box.innerHTML = '<p class="sr-faint">Loading notes…</p>';
    db.collection("item_notes").where("entityKey", "==", entityType + ":" + entityId).limit(100).get().then(function (qs) {
      var notes = [];
      qs.forEach(function (d) { notes.push(d.data()); });
      notes.sort(function (a, b) { return tsMs(b.createdAt) - tsMs(a.createdAt); });
      box.innerHTML = notes.length ? notes.map(noteEntryHtml).join("") : '<p class="sr-faint">No notes yet.</p>';
    }).catch(function () {
      box.innerHTML = '<p class="sr-faint">Notes could not load yet. The database rules update may still need to be published.</p>';
    });
  }
  function saveItemNote(data) {
    data.entityKey = data.entityType + ":" + data.entityId;
    data.createdByUid = me ? me.uid : "";
    data.createdByEmail = me ? me.email : "";
    data.createdByRole = myRole;
    data.followUpDone = false;
    data.createdAt = firebase.firestore.FieldValue.serverTimestamp();
    data.updatedAt = firebase.firestore.FieldValue.serverTimestamp();
    return db.collection("item_notes").add(data);
  }

  /* ---------- Tasks page: note follow-ups + standalone tasks, one queue ---------- */
  // Follow-ups still live on item_notes (followUpOn date + followUpDone flag;
  // completion writes completedAt/completedByEmail — see the data-fudone
  // handler below, unchanged). Standalone tasks are their own docs in the
  // `tasks` collection. Both merge here into one date-sorted queue:
  // Overdue, Today, Upcoming, then a Done section. The function keeps its
  // historical name (loadFollowUps) because every note-save flow calls it.
  var tkDateCtx = null; // { source: "note" | "task", id: string } for the date-editor modal

  function tkShiftKey(key, days) {
    if (!key) return key;
    var p = key.split("-");
    if (p.length !== 3) return key;
    return localDateKey(new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]) + days));
  }
  function tkDueMeta(key, today) {
    if (!key || key === today) return { label: "Today", cls: "p-pend", group: 1 };
    if (key < today) {
      var days = Math.max(1, Math.round((Date.parse(today) - Date.parse(key)) / 86400000));
      return { label: days + "d overdue", cls: "p-rev", group: 0 };
    }
    return { label: fmtFollowDate(key), cls: "p-acc", group: 2 };
  }
  function tkWhen(ms) {
    return ms ? new Date(ms).toLocaleDateString([], { month: "short", day: "numeric" }) : "";
  }
  function tkNoteDetail(n) {
    var detail = n.kind === "call" ? "Call · " + outcomeLabel(n.outcome) : "Note";
    if (n.text) detail += " · " + n.text;
    return detail;
  }

  var tkEntityFilter = "all"; // Tasks page entity filter (chips)
  // v110 sort for the Tasks page (persisted like pgWoSort). "due" is
  // the classic grouped view (Overdue / Today / Upcoming, due soonest
  // first); the other picks flatten the groups into one sorted list.
  var fuSort = "due";
  try { var pgFuSortSaved = localStorage.getItem("pgFuSort"); if (pgFuSortSaved) fuSort = pgFuSortSaved; } catch (e) {}
  var FU_SORTS = [
    ["due", "Sort: Due soonest"],
    ["due-desc", "Sort: Due latest"],
    ["name", "Sort: Name A–Z"],
    ["newest", "Sort: Newest first"],
    ["oldest", "Sort: Oldest first"]
  ];
  var fuSnaps = { open: null, done: null, tasks: null };
  var FU_EMPTY_SNAP = { forEach: function () {}, empty: true, size: 0 };
  function loadFollowUps() {
    var box = $("ad-fu-list");
    if (!box) return;
    // Live listeners on the three sources; the merged queue re-renders
    // whenever any of them changes. The done-notes and tasks reads stay
    // best-effort: an error there just yields an empty set, exactly
    // like the one-time reads did. An error on the open-notes read
    // shows the same message the old load failure did.
    liveOn("fu-done", db.collection("item_notes").where("followUpDone", "==", true).limit(100), function (qs) { fuSnaps.done = qs; renderFollowUps(); }, function () { fuSnaps.done = FU_EMPTY_SNAP; renderFollowUps(); });
    liveOn("fu-tasks", db.collection("tasks").limit(200), function (qs) { fuSnaps.tasks = qs; renderFollowUps(); }, function () { fuSnaps.tasks = FU_EMPTY_SNAP; renderFollowUps(); });
    liveOn("fu-open", db.collection("item_notes").where("followUpDone", "==", false).limit(200), function (qs) { fuSnaps.open = qs; renderFollowUps(); }, function () { box.innerHTML = '<p style="color:var(--faint)">Tasks could not load yet. The database rules update may still need to be published.</p>'; });
    renderFollowUps();
    function renderFollowUps() {
      if (!fuSnaps.open || !fuSnaps.done || !fuSnaps.tasks) return;
      var today = localDateKey(new Date());
      var statsBox = $("ad-task-stats");
      var res = [fuSnaps.open, fuSnaps.done, fuSnaps.tasks];
      var open = [], done = [];
      res[0].forEach(function (d) {
        var n = d.data();
        if (!n.followUpOn) return;
        open.push({ src: "note", id: d.id, due: n.followUpOn, text: tkNoteDetail(n),
          entityType: n.entityType, entityId: n.entityId, entityLabel: n.entityLabel || "Item",
          by: n.createdByEmail || "", createdMs: tsMs(n.createdAt), assignee: "", doneMs: 0,
          aiStatus: n.aiStatus || "", aiAgent: n.aiAgent || "" });
      });
      res[1].forEach(function (d) {
        var n = d.data();
        done.push({ src: "note", id: d.id, due: n.followUpOn, text: tkNoteDetail(n),
          entityType: n.entityType, entityId: n.entityId, entityLabel: n.entityLabel || "Item",
          by: n.completedByEmail || n.createdByEmail || "", createdMs: tsMs(n.createdAt), assignee: "",
          doneMs: tsMs(n.completedAt) });
      });
      res[2].forEach(function (d) {
        var t = d.data();
        var item = { src: "task", id: d.id, due: t.dueDate || today, text: t.details || "",
          entityType: t.entityType || null, entityId: t.entityId || null,
          entityLabel: t.title || "Task", by: t.createdBy || "", createdMs: tsMs(t.createdAt),
          assignee: pgTaskAssigneeLabel(t), dueTime: t.dueTime || "", doneMs: tsMs(t.doneAt),
          aiStatus: t.aiStatus || "", aiAgent: t.aiAgent || "" };
        if (t.done) done.push(item); else open.push(item);
      });
      open.sort(function (a, b) {
        if (a.due !== b.due) return a.due < b.due ? -1 : 1;
        return a.createdMs - b.createdMs;
      });
      done.sort(function (a, b) { return b.doneMs - a.doneMs; });
      // v110: Edwin's sort pick reorders the open queue. The grouped
      // render below (Overdue / Today / Upcoming) applies only to the
      // default "due" pick; the other picks render one flat list.
      if (fuSort === "due-desc") open.sort(function (a, b) {
        if (a.due !== b.due) return a.due > b.due ? -1 : 1;
        return b.createdMs - a.createdMs;
      });
      else if (fuSort === "name") open.sort(function (a, b) {
        var na = String(a.entityLabel || "").toLowerCase(), nb = String(b.entityLabel || "").toLowerCase();
        if (na !== nb) return na < nb ? -1 : 1;
        if (a.due !== b.due) return a.due < b.due ? -1 : 1;
        return a.createdMs - b.createdMs;
      });
      else if (fuSort === "newest") open.sort(function (a, b) { return b.createdMs - a.createdMs; });
      else if (fuSort === "oldest") open.sort(function (a, b) { return a.createdMs - b.createdMs; });
      // Header stats + drawer badge (open overdue + due today).
      var nOver = 0, nToday = 0, nUp = 0;
      open.forEach(function (it) {
        var g = tkDueMeta(it.due, today).group;
        if (g === 0) nOver++; else if (g === 1) nToday++; else nUp++;
      });
      var weekAgo = Date.now() - 7 * 86400000;
      var nWeek = done.filter(function (it) { return it.doneMs && it.doneMs >= weekAgo; }).length;
      var mb = $("pg-nav-b-followups"); if (mb) mb.textContent = nOver + nToday;
      if (statsBox) {
        statsBox.innerHTML = '<section class="astats">' +
          '<div class="astat"><div class="l">Overdue</div><div class="v">' + nOver + "</div></div>" +
          '<div class="astat"><div class="l">Due today</div><div class="v">' + nToday + "</div></div>" +
          '<div class="astat"><div class="l">Upcoming</div><div class="v">' + nUp + "</div></div>" +
          '<div class="astat"><div class="l">Done this week</div><div class="v">' + nWeek + "</div></div></section>";
      }
      if (!open.length && !done.length) {
        box.innerHTML = '<p style="color:var(--faint)">No tasks yet. Add a follow-up date to any note or call, or create a standalone task with the New task button.</p>';
        return;
      }
      var tkTypes = [["all", "All"], ["hot_lead", "Hot leads"], ["work_order", "Work orders"], ["customer", "Customers"], ["customer_quote", "Quotes"], ["vendor", "Vendors"], ["", "Unlinked"]];
      // v86 (Edwin, Oct 19): completed tasks DISAPPEAR from this list.
      // Filter chips count open items only, so every number on screen
      // matches the visible list. Done docs stay in Firestore untouched;
      // the done set is still read for the "Done this week" stat above,
      // which is a historical count, not a list.
      var tkCounts = {};
      open.forEach(function (it) { var k = it.entityType || ""; tkCounts[k] = (tkCounts[k] || 0) + 1; });
      var tkAllCount = open.length;
      if (tkEntityFilter !== "all") {
        var tkFk = tkEntityFilter;
        open = open.filter(function (it) { return (it.entityType || "") === tkFk; });
        done = done.filter(function (it) { return (it.entityType || "") === tkFk; });
      }
      // v123: the tab search narrows the open queue within the chip
      // filter (done items never render here, per v86).
      if (pgListSearch.tasks.trim()) {
        open = open.filter(function (it) { return pgSearchOk(pgListSearch.tasks, [it.entityLabel, it.text, it.assignee, it.by]); });
      }
      box.innerHTML = "";
      var tkChips = document.createElement("div");
      tkChips.className = "tk-filters";
      tkChips.innerHTML = tkTypes.map(function (tp) {
        var n = tp[0] === "all" ? tkAllCount : (tkCounts[tp[0]] || 0);
        return '<button type="button" class="tk-chip' + (tkEntityFilter === tp[0] ? " on" : "") + '" data-tkfilter="' + tp[0] + '">' + tp[1] + " (" + n + ")</button>";
      }).join("") +
        '<span class="pg-sort-row" style="margin:0 0 0 auto"><label for="ad-fu-sort">Sort tasks</label>' +
        '<select id="ad-fu-sort" class="cust-sort-sel" aria-label="Sort tasks">' +
        FU_SORTS.map(function (s) {
          return '<option value="' + s[0] + '"' + (fuSort === s[0] ? " selected" : "") + ">" + s[1] + "</option>";
        }).join("") + "</select></span>";
      box.appendChild(tkChips);
      var fuSortSel = tkChips.querySelector("#ad-fu-sort");
      if (fuSortSel) fuSortSel.addEventListener("change", function () {
        fuSort = fuSortSel.value || "due";
        try { localStorage.setItem("pgFuSort", fuSort); } catch (e) {}
        loadFollowUps();
      });
      if (!open.length) {
        var tkNp = document.createElement("p");
        tkNp.style.color = "var(--faint)";
        tkNp.textContent = pgListSearch.tasks.trim() ? 'No tasks match "' + pgListSearch.tasks.trim() + '".' : (tkEntityFilter !== "all" ? "No tasks match this filter." : "Nothing open. Everything is done, nice work.");
        box.appendChild(tkNp);
      }
      if (fuSort === "due") {
        [[0, "Overdue", "overdue"], [1, "Today", ""], [2, "Upcoming", ""]].forEach(function (g) {
          var items = open.filter(function (it) { return tkDueMeta(it.due, today).group === g[0]; });
          if (!items.length) return;
          var h = document.createElement("div");
          h.className = "tk-group-h" + (g[2] ? " " + g[2] : "");
          h.textContent = g[1];
          box.appendChild(h);
          items.forEach(function (it) { box.appendChild(tkRow(it, today, false)); });
        });
      } else {
        // v110: non-default sort picks render one flat list in the
        // chosen order instead of the due-date groups.
        open.forEach(function (it) { box.appendChild(tkRow(it, today, false)); });
      }
      // v86: no "Done" group renders here anymore. The moment a task or
      // follow-up is checked done, its snapshot moves it out of the open
      // set and this list re-renders without it. Data is NOT deleted.
    }
  }

  function fmtTaskTime(v) {
    var m = String(v || "").match(/^(\d{1,2}):(\d{2})/);
    if (!m) return "";
    var hh = parseInt(m[1], 10), mm = m[2];
    var ap = hh >= 12 ? "PM" : "AM";
    var h12 = hh % 12; if (h12 === 0) h12 = 12;
    return h12 + ":" + mm + " " + ap;
  }
  function tkRailHtml(key, doneMs) {
    var dt = null;
    if (key) { var p = String(key).split("-"); if (p.length === 3) dt = new Date(+p[0], +p[1] - 1, +p[2]); }
    if (!dt && doneMs) dt = new Date(doneMs);
    if (!dt || isNaN(dt.getTime())) return '<div class="tk-rail"><div class="tk-dow">DATE</div><div class="tk-day">·</div><div class="tk-mon"></div></div>';
    var dow = dt.toLocaleDateString([], { weekday: "short" }).toUpperCase();
    var mon = dt.toLocaleDateString([], { month: "short" });
    return '<div class="tk-rail"><div class="tk-dow">' + dow + '</div><div class="tk-day">' + dt.getDate() + '</div><div class="tk-mon">' + mon + "</div></div>";
  }
  /* ----- "Handle it" (Edwin, Oct 23): hand a task to the AI -----
     One click writes a request doc to ai_task_requests and stamps the
     source task/note (aiRequestedAt/aiAgent/aiStatus) so the row can
     show a live chip. Agent routing is by signed-in identity: Edwin
     (the owner account) sends to JC; Natasha (the office account)
     sends to Ava; any other staff defaults to JC. Duplicate sends are
     blocked while a request is queued or working. */
  var tkAiBusy = {};
  function aiAgentForMe() {
    var e = me && me.email ? String(me.email).toLowerCase() : "";
    if (e === "primeguardllc.office@pgpbiz.com") return "Ava";
    return "JC";
  }
  function aiHandleTask(source, id) {
    if (!id) return;
    var key = source + ":" + id;
    if (tkAiBusy[key]) return;
    tkAiBusy[key] = true;
    var coll = source === "note" ? "item_notes" : "tasks";
    var ref = db.collection(coll).doc(id);
    var agent = aiAgentForMe();
    ref.get().then(function (s) {
      if (!s.exists) throw new Error("That task no longer exists.");
      var data = s.data();
      if (data.aiStatus === "queued" || data.aiStatus === "working") return null; // already with the AI
      var taskText, entityLabel, dueOn;
      if (source === "note") {
        taskText = data.text || tkNoteDetail(data);
        entityLabel = data.entityLabel || "Item";
        dueOn = data.followUpOn || null;
      } else {
        taskText = data.title || "Task";
        if (data.details) taskText += " \u2014 " + data.details;
        entityLabel = data.entityName || data.title || "Task";
        dueOn = data.dueDate || null;
      }
      return db.collection("ai_task_requests").add({
        taskText: taskText,
        taskRef: coll + "/" + id,
        entityLabel: entityLabel,
        dueOn: dueOn,
        requestedBy: me ? me.email : "unknown",
        requestedByName: me ? pgStaffName(me.email) : "unknown",
        agent: agent,
        status: "queued",
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
      }).then(function () {
        return ref.update({
          aiRequestedAt: firebase.firestore.FieldValue.serverTimestamp(),
          aiAgent: agent,
          aiStatus: "queued",
          updatedAt: firebase.firestore.FieldValue.serverTimestamp()
        });
      });
    }).then(function () {
      logActivity("Sent a task to " + agent + " (AI handle-it)");
      delete tkAiBusy[key];
      loadFollowUps();
    }).catch(function (e2) {
      delete tkAiBusy[key];
      alert("Could not send this task to " + agent + ": " + (e2.message || e2));
      loadFollowUps();
    });
  }

  function tkRow(it, today, isDone) {
    var meta = tkDueMeta(it.due, today);
    var sub = [];
    if (it.text) sub.push(esc(it.text));
    if (it.assignee) sub.push("Assigned: " + esc(it.assignee));
    if (isDone) {
      sub.push("Done" + (it.doneMs ? " " + esc(tkWhen(it.doneMs)) : "") + (it.by ? " · by " + esc(it.by) : ""));
    } else if (it.by) {
      sub.push("Set by " + esc(it.by) + (it.createdMs ? " · " + esc(tkWhen(it.createdMs)) : ""));
    }
    var main = '<div class="grow"><strong>' + esc(it.entityLabel) + "</strong>" +
      (sub.length ? "<small>" + sub.join("<br>") + "</small>" : "") + "</div>";
    var links = [];
    if (!isDone) {
      var whenCls = meta.group === 0 ? "tk-over" : (meta.group === 1 ? "tk-today" : "tk-future");
      links.push('<span class="tk-when ' + whenCls + '">' + esc(meta.label + (it.dueTime ? " · " + fmtTaskTime(it.dueTime) : "")) + "</span>");
    }
    if (it.aiStatus) {
      var aiCls = it.aiStatus === "working" ? "p-teal" : it.aiStatus === "done" ? "p-done" : it.aiStatus === "failed" ? "p-bad" : "p-pend";
      links.push('<span class="pill ' + aiCls + '">Sent to ' + esc(it.aiAgent || "JC") + " · " + esc(it.aiStatus) + "</span>");
    }
    if (it.entityType && it.entityId) {
      links.push('<button class="mini tk-link" data-fuopen="' + esc(it.entityType) + "|" + esc(it.entityId) + '">Open</button>');
    }
    if (!isDone) {
      var aiBusy = it.aiStatus === "queued" || it.aiStatus === "working" || tkAiBusy[it.src + ":" + it.id];
      var aiLabel = (it.aiStatus === "done" || it.aiStatus === "failed") ? "\u{1F916} Handle it again" : "\u{1F916} Handle it";
      links.push('<button class="mini tk-link" data-aihandle="' + it.src + "|" + it.id + '"' + (aiBusy ? " disabled" : "") + ">" + aiLabel + "</button>");
      links.push('<button class="mini tk-link" data-tkremove="' + it.src + "|" + it.id + '">Remove</button>');
    }
    if (isDone) {
      links.push(it.src === "note"
        ? '<button class="mini tk-link" data-fuundo="' + it.id + '">Undo</button>'
        : '<button class="mini tk-link" data-taskundo="' + it.id + '">Undo</button>');
    } else if (it.src === "note") {
      links.push('<button class="mini tk-link" data-fudone="' + it.id + '">✓ Mark done</button>');
      links.push('<button class="mini tk-link" data-fusnooze="' + it.id + '">Snooze +1d</button>');
      links.push('<button class="mini tk-link" data-fueditdate="' + it.id + "|" + esc(it.due) + '">Edit date</button>');
    } else {
      links.push('<button class="mini tk-link" data-taskdone="' + it.id + '">✓ Mark done</button>');
      links.push('<button class="mini tk-link" data-tasksnooze="' + it.id + '">Snooze +1d</button>');
      links.push('<button class="mini tk-link" data-taskeditdate="' + it.id + "|" + esc(it.due) + '">Edit date</button>');
    }
    var row = document.createElement("div");
    row.className = "arow tk-row";
    row.setAttribute("data-tkrow", it.src + ":" + it.id);
    row.innerHTML = tkRailHtml(it.due, it.doneMs) +
      '<div class="tk-main">' + main +
      '<div class="tk-links">' + links.join('<span class="tk-sep">·</span>') + "</div></div>";
    return row;
  }

  /* ----- Task assignment: pick a person, never type an email ----- */
  // Friendly display names for the people who can hold a task. Staff docs
  // carry only email + role, so known principals are named here; anyone
  // else falls back to a prettified email local part.
  function pgStaffName(email) {
    var e = String(email || "").toLowerCase();
    if (!e) return "";
    if (e === ADMIN_EMAIL.toLowerCase()) return "Edwin Lora";
    if (e === "primeguardllc.office@pgpbiz.com") return "Natasha Rivero";
    var local = e.split("@")[0].replace(/[._-]+/g, " ").trim();
    return local ? local.replace(/\b\w/g, function (c) { return c.toUpperCase(); }) : e;
  }
  function pgTaskAssigneeLabel(t) {
    if (!t) return "";
    return t.assigneeName || (t.assigneeEmail ? pgStaffName(t.assigneeEmail) : "");
  }
  // Fill the task form's Assign-to select: "Me" first (a reminder for the
  // signed-in user), then every registered staff member, then the owner.
  function pgFillAssigneeSelect(sel, prefillEmail) {
    if (!sel) return;
    var myEmail = me ? me.email : "";
    var wanted = (prefillEmail || "").trim();
    var chosen = wanted || myEmail;
    var seen = {};
    var opts = [];
    function addOpt(email, name, label) {
      var key = String(email || "").toLowerCase();
      if (!key || seen[key]) return;
      seen[key] = true;
      opts.push({ email: email, name: name, label: label });
    }
    addOpt(myEmail, pgStaffName(myEmail), "Me (reminder for myself)");
    addOpt(ADMIN_EMAIL, "Edwin Lora", "Edwin Lora · Owner");
    function render() {
      if (wanted && !seen[wanted.toLowerCase()]) {
        opts.push({ email: wanted, name: pgStaffName(wanted), label: pgStaffName(wanted) + " (" + wanted + ")" });
      }
      sel.innerHTML = opts.map(function (o) {
        return '<option value="' + esc(o.email) + '" data-name="' + esc(o.name) + '"' +
          (o.email.toLowerCase() === chosen.toLowerCase() ? " selected" : "") + ">" + esc(o.label) + "</option>";
      }).join("");
    }
    render();
    db.collection("staff").get().then(function (qs) {
      qs.forEach(function (d) {
        var s = d.data() || {};
        if (!s.email) return;
        addOpt(s.email, pgStaffName(s.email), pgStaffName(s.email) + " · " + roleLabel(s.role));
      });
      render();
    }).catch(function () {});
  }

  /* ----- New standalone task (optionally linked to an entity) ----- */
  function openTaskForm(prefill) {
    prefill = prefill || {};
    var etOpts = [["", "No link"], ["vendor", "Vendor"], ["work_order", "Work order"], ["hot_lead", "Hot lead"], ["customer", "Customer"]]
      .map(function (o) {
        return '<option value="' + o[0] + '"' + ((prefill.entityType || "") === o[0] ? " selected" : "") + ">" + o[1] + "</option>";
      }).join("");
    $("taskFormBody").innerHTML = '<h3 id="taskFormTitle">New task</h3>' +
      '<form id="taskForm" class="aform" style="margin-top:10px">' +
      '<label>Title<input type="text" id="tk-f-title" required placeholder="Call the customer about the annual plan"></label>' +
      '<label>Details<textarea id="tk-f-details" rows="3" placeholder="Anything the person doing this needs to know…"></textarea></label>' +
      '<div class="row2"><label>Due date<input type="date" id="tk-f-due" value="' + esc(prefill.dueDate || localDateKey(new Date())) + '"></label>' +
      '<label>Due time (optional)<input type="time" id="tk-f-time" value="' + esc(prefill.dueTime || "") + '"></label></div>' +
      '<div class="row2"><label>Assign to<select id="tk-f-assignee"><option value="">Loading team…</option></select></label>' +
      '<label>&nbsp;<span style="display:block;padding:11px 0;color:var(--muted);font-size:.85rem">Time is optional: date alone is fine.</span></label></div>' +
      '<div class="row2"><label>Linked to<select id="tk-f-etype">' + etOpts + "</select></label>" +
      '<label>Linked record name<input type="text" id="tk-f-ename" placeholder="Customer, vendor, or job name" value="' + esc(prefill.entityName || "") + '"></label></div>' +
      '<input type="hidden" id="tk-f-eid" value="' + esc(prefill.entityId || "") + '">' +
      '<p class="aerr hidden" id="tk-f-err"></p>' +
      '<div class="sr-actions"><button class="btn btn-gold" type="submit" id="tk-f-save">Create task</button></div>' +
      "</form>";
    $("taskFormModal").classList.remove("hidden");
    document.body.style.overflow = "hidden";
    pgFillAssigneeSelect($("tk-f-assignee"), prefill.assigneeEmail || "");
    $("taskForm").addEventListener("submit", saveTaskForm);
    var tt = $("tk-f-title");
    if (tt) tt.focus();
  }
  function closeTaskForm() {
    $("taskFormModal").classList.add("hidden");
    if ($("custModal").classList.contains("hidden") && $("hlNoteModal").classList.contains("hidden")) {
      document.body.style.overflow = "";
    }
  }
  function saveTaskForm(e) {
    e.preventDefault();
    var err = $("tk-f-err"); err.classList.add("hidden");
    var title = $("tk-f-title").value.trim();
    if (!title) { err.textContent = "Title is required."; err.classList.remove("hidden"); return; }
    var eid = $("tk-f-eid").value.trim() || null;
    var btn = $("tk-f-save"); btn.disabled = true;
    db.collection("tasks").add({
      title: title,
      details: $("tk-f-details").value.trim(),
      dueDate: $("tk-f-due").value || localDateKey(new Date()),
      dueTime: ($("tk-f-time") && $("tk-f-time").value) || "",
      assigneeEmail: $("tk-f-assignee").value.trim(),
      assigneeName: ($("tk-f-assignee").selectedOptions && $("tk-f-assignee").selectedOptions[0] && $("tk-f-assignee").selectedOptions[0].getAttribute("data-name")) || "",
      entityType: eid ? ($("tk-f-etype").value || null) : null,
      entityId: eid,
      entityName: $("tk-f-ename").value.trim(),
      done: false,
      createdBy: me ? me.email : "",
      createdAt: firebase.firestore.FieldValue.serverTimestamp(),
      doneAt: null
    }).then(function () {
      logActivity("Created a task: " + title);
      closeTaskForm();
      loadFollowUps();
    }).catch(function (e2) {
      err.textContent = "Could not save: " + (e2.message || e2);
      err.classList.remove("hidden");
    }).finally(function () { btn.disabled = false; });
  }
  var tkAddBtn = $("tk-add");
  if (tkAddBtn) tkAddBtn.addEventListener("click", function () { openTaskForm(null); });

  /* ----- Shared due-date editor (note follow-ups + standalone tasks) ----- */
  function openTaskDateModal(source, id, key) {
    tkDateCtx = { source: source, id: id };
    $("taskDateBody").innerHTML = '<h3 id="taskDateTitle">Edit due date</h3>' +
      '<form id="taskDateForm" class="aform" style="margin-top:10px">' +
      '<label>Due date<input type="date" id="tk-d-date" value="' + esc(key || "") + '"></label>' +
      '<p class="aerr hidden" id="tk-d-err"></p>' +
      '<div class="sr-actions"><button class="btn btn-gold" type="submit" id="tk-d-save">Save date</button></div>' +
      "</form>";
    $("taskDateModal").classList.remove("hidden");
    document.body.style.overflow = "hidden";
    $("taskDateForm").addEventListener("submit", saveTaskDate);
  }
  function closeTaskDateModal() {
    $("taskDateModal").classList.add("hidden");
    document.body.style.overflow = "";
    tkDateCtx = null;
  }
  function saveTaskDate(e) {
    e.preventDefault();
    if (!tkDateCtx) return;
    var err = $("tk-d-err"); err.classList.add("hidden");
    var key = $("tk-d-date").value;
    if (!key) { err.textContent = "Pick a date."; err.classList.remove("hidden"); return; }
    var ctx = tkDateCtx;
    var upd = { updatedAt: firebase.firestore.FieldValue.serverTimestamp() };
    var ref;
    if (ctx.source === "note") { upd.followUpOn = key; ref = db.collection("item_notes").doc(ctx.id); }
    else { upd.dueDate = key; ref = db.collection("tasks").doc(ctx.id); }
    var btn = $("tk-d-save"); btn.disabled = true;
    ref.update(upd).then(function () {
      logActivity("Changed a task due date");
      closeTaskDateModal();
      loadFollowUps();
    }).catch(function (e2) {
      err.textContent = "Could not save: " + (e2.message || e2);
      err.classList.remove("hidden");
    }).finally(function () { btn.disabled = false; });
  }

  /* ---------- Hot leads pipeline + notification bell ---------- */
  // Customer conversations that got hot (asking prices, ready to move),
  // worked by the whole acquisition team. Notes reuse the exact item_notes
  // plumbing (loadItemNotes/saveItemNote) with entityType "hot_lead", in a
  // modal shell that mirrors the vendor Calls & notes card, same as the
  // vendor and work-order shells do.
  var HL_STAGES = [
    ["new", "New", "p-pend"],
    ["contacted", "Contacted", "p-acc"],
    ["quoted", "Quoted", "p-rev"],
    ["booked", "Booked", "p-done"],
    ["done", "Done", "p-done"],
    ["cold", "Cold", "p-cold"]
  ];
  var HL_SOURCES = ["Marketplace", "Instagram", "Website", "Referral", "Phone", "Other"];
  // Temperature: how hot the lead is, independent of pipeline stage.
  // [value, label, pill class], mirroring HL_STAGES. A lead with a
  // missing/invalid temperature is treated as "hot" everywhere.
  var HL_TEMPS = [
    ["hot", "Hot", "p-hot"],
    ["warm", "Warm", "p-warm"],
    ["cold", "Cold", "p-cold"]
  ];
  // v117 (Edwin, Nov 30, 2026): ONE combined filter for Hot Leads. The
  // tab used to carry the stage chips twice (page head plus filter row)
  // and "All" / "Cold" appeared in both the stage row and the
  // temperature row. Now a single chip row under the Hot Leads head:
  // all | new|contacted|quoted|booked|done (stage) | hot|warm
  // (temperature) | cold (stage cold OR temperature cold).
  var hlFilter = "all";
  var hlLeads = []; // cached { id, d } rows from the last loadHotLeads()
  // v110 sort for the Hot Leads queue (Edwin, Nov 11 2026: "I need to be
  // able to sort everything out, especially the hot leads, by date, by
  // name, which one is hotter, which one is open"). Persisted like
  // pgWoSort. Default "hottest": the old queue already put temperature
  // first, so this keeps that feel and adds the stage heat Edwin asked
  // for. Stage heat order (closest to money first): booked > quoted >
  // contacted > new > done > cold. Booked is signed work about to
  // convert, quoted has a price in front of the customer, contacted is
  // a live conversation, new is untouched, done is finished business
  // that has not converted off the queue yet, cold is parked.
  var hlSort = "hottest";
  try { var pgHlSortSaved = localStorage.getItem("pgHlSort"); if (pgHlSortSaved) hlSort = pgHlSortSaved; } catch (e) {}
  var HL_STAGE_HEAT = { booked: 0, quoted: 1, contacted: 2, new: 3, done: 4, cold: 5 };
  var HL_SORTS = [
    ["hottest", "Sort: Hottest first"],
    ["waiting", "Sort: Longest waiting"],
    ["newest", "Sort: Newest first"],
    ["oldest", "Sort: Oldest first"],
    ["name", "Sort: Name A–Z"],
    ["name-desc", "Sort: Name Z–A"],
    ["stage", "Sort: Stage A–Z"]
  ];
  var woFilter = "active"; // Board opens on Active so Done jobs file away (Edwin, Oct 18); All/Done chips still show them
  var woOrders = []; // cached { id, d } rows from the last loadWorkOrders()
  var woOpenId = null; // work order id whose card is expanded inline (Open/Close toggle)
  // Sort order for the board (Edwin, Nov 7 2026): the newest work order
  // added always sits on top by default; if Edwin picks a different sort
  // himself, that pick sticks (localStorage) until he changes it.
  var woSort = "newest";
  try { var pgWoSortSaved = localStorage.getItem("pgWoSort"); if (pgWoSortSaved) woSort = pgWoSortSaved; } catch (e) {}

  /* ================= Home dashboard (v62) =================
     Edwin's approved v4: goal hero, leads-by-stage donut, money
     bars, and a "needs you now" queue, all from live collections.
     Read-only: renders from the cached loaders plus three small
     count queries (vendor quotes pending, open tasks, vendors). */
  var homeExtraAt = 0, homeExtra = { quotesPending: null, tasksDue: null, vendApproved: null, vendTotal: null, openTasks: null, vendorRows: null };
  function homeParseDay(key) {
    if (!key) return null;
    var p = String(key).slice(0, 10).split("-");
    if (p.length !== 3) return null;
    var dt = new Date(+p[0], +p[1] - 1, +p[2]);
    return isNaN(dt.getTime()) ? null : dt;
  }
  function homeDayLabel(key, todayKey) {
    var dt = homeParseDay(key); if (!dt) return key || "";
    var base = dt.toLocaleDateString([], { weekday: "short" }) + " " + dt.toLocaleDateString([], { month: "short" }) + " " + dt.getDate();
    return key === todayKey ? "Today" : base;
  }
  function homeBindRows(scope) {
    if (!scope) return;
    scope.querySelectorAll(".home-row[data-atab], .home-day[data-atab]").forEach(function (b) {
      if (b.dataset.bound) return; b.dataset.bound = "1";
      b.addEventListener("click", function () {
        var nav = document.querySelector('#pgNavDrawer [data-atab="' + b.getAttribute("data-atab") + '"]');
        if (nav) nav.click();
      });
    });
  }
  function homeRowBtn(tab, nHtml, title, sub, jump) {
    return '<button class="home-row" type="button" data-atab="' + tab + '"' + (jump ? ' data-homejump="' + jump + '"' : "") + ">" + (nHtml || "") +
      '<span class="who"><span class="t">' + title + '</span>' + (sub ? '<br><span class="s">' + sub + "</span>" : "") + '</span><span class="go">&#8250;</span></button>';
  }
  function homeStageCounts() {
    var c = { new: 0, contacted: 0, quoted: 0, rest: 0, total: 0, unseen: 0 };
    (hlLeads || []).forEach(function (r) {
      var d = r.d || {};
      if (d.convertedWorkOrderId || d.customerId) return;
      c.total++;
      if (d.seen === false) c.unseen++;
      var st = hlStageValue(d);
      if (st === "new") c.new++; else if (st === "contacted") c.contacted++;
      else if (st === "quoted") c.quoted++; else c.rest++;
    });
    return c;
  }
  function homeDonutSvg(c) {
    var segs = [[c.new, "#0e7c86"], [c.contacted, "#d9ab2b"], [c.quoted, "#e8cf8f"], [c.rest, "#0b3b42"]];
    var total = Math.max(1, c.total), r = 52, circ = 2 * Math.PI * r, off = 0, out = "";
    segs.forEach(function (sg) {
      if (!sg[0]) return;
      var frac = sg[0] / total;
      out += '<circle cx="70" cy="70" r="' + r + '" fill="none" stroke="' + sg[1] + '" stroke-width="17" stroke-dasharray="' + Math.max(0, frac * circ - 3) + " " + circ + '" stroke-dashoffset="' + (-off) + '" transform="rotate(-90 70 70)"/>';
      off += frac * circ;
    });
    if (!c.total) out = '<circle cx="70" cy="70" r="' + r + '" fill="none" stroke="#e9e4d6" stroke-width="17"/>';
    return '<svg width="132" height="132" viewBox="0 0 140 140">' + out +
      '<text x="70" y="67" text-anchor="middle" font-family="Sora" font-weight="800" font-size="21" fill="#101c26">' + c.total + '</text>' +
      '<text x="70" y="86" text-anchor="middle" font-size="10" fill="#7a7668">active leads</text></svg>';
  }
  function homeBar(label, valText, pct, color) {
    return '<div class="home-bar-row"><span>' + label + '</span><strong>' + valText + '</strong></div>' +
      '<div class="home-bar"><i style="width:' + Math.max(1, Math.min(100, pct)) + '%;background:' + color + '"></i></div>';
  }
  /* ===== Money panel (v106, Edwin's order Nov 9, 2026) =====
     Real money only, computed live from the same Firestore records
     the admin already loads: customer_quotes (signed + paid),
     work_orders (crew pay), customers (annual plan). Nothing here
     is typed in by hand, so the goal bar moves the moment a
     customer signs or pays.
     Recurring rules (the plan terms on file, matched by name):
       - annual plan customers: $150/mo, $60 per cut to the crew.
       - Eugenia Fregoso (Broward biweekly): $66.99 per visit,
         2 visits a month = $133.98/mo; crew $65 per visit.
         Broward margin splits 30% to Natasha, labeled on screen.
       - signed one-time jobs (Mike): counted in money in only.
     Open sent quotes are PIPELINE, never counted as collected. */
  function homeParsePay(v) {
    var m = String(v == null ? "" : v).replace(",", "").match(/\$?\s*(\d+(?:\.\d{1,2})?)/);
    return m ? parseFloat(m[1]) : 0;
  }
  function homeMoney(n) {
    var v = Math.round((Number(n) || 0) * 100) / 100;
    return "$" + (v % 1 === 0 ? String(v) : v.toFixed(2));
  }
  /* v109 (Edwin, Nov 10, 2026): period + view state for the home
     money panel. The panel defaults to Totals at a glance for This
     month; the By person view is the extra option. Period math:
     collected is bucketed by each paid quote's paidAt (signedAt
     fallback), crew payouts out by the job's completion date
     (completedAt, else last completed visit, else updatedAt, else
     createdAt), committed payouts and unsigned quotes by the
     record's createdAt. Records with no usable date count in All
     time only. Recurring is a monthly rate, not a period total, so
     it never changes with the period, and the $10,000 goal bar keeps
     running on the default all-time call exactly as before. */
  var homeMoneyPeriod = "month", homeMoneyView = "totals";
  function homePeriodRange(key) {
    var now = new Date();
    // v138 (Edwin, Dec 7, 2026): per-day and per-week views.
    if (key === "day") {
      return { start: new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime(), end: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getTime(), label: "Today" };
    }
    if (key === "week") {
      var ws = new Date(now.getFullYear(), now.getMonth(), now.getDate() - now.getDay());
      return { start: ws.getTime(), end: new Date(ws.getFullYear(), ws.getMonth(), ws.getDate() + 7).getTime(), label: "This week" };
    }
    if (key === "lastmonth") {
      return { start: new Date(now.getFullYear(), now.getMonth() - 1, 1).getTime(), end: new Date(now.getFullYear(), now.getMonth(), 1).getTime(), label: "Last month" };
    }
    if (key === "quarter") {
      var qm = Math.floor(now.getMonth() / 3) * 3;
      return { start: new Date(now.getFullYear(), qm, 1).getTime(), end: new Date(now.getFullYear(), qm + 3, 1).getTime(), label: "This quarter" };
    }
    if (key === "all") return { start: 0, end: Infinity, label: "All time" };
    return { start: new Date(now.getFullYear(), now.getMonth(), 1).getTime(), end: new Date(now.getFullYear(), now.getMonth() + 1, 1).getTime(), label: "This month" };
  }
  /* v135: bank-synced goal meter. Stood up Dec 7, 2026 (v139 note):
     goal-meter-sync.mjs writes settings/goal_meter in Firestore
     from the Plaid-linked business bank accounts:
     { collectedMonthCents or collectedMonth, monthKey: "2026-12",
     updatedAt }. When that doc exists and its monthKey is the
     current month, the hero goal bar runs on the BANK figure (money
     that actually landed). Otherwise it falls back to the
     quote-based collectedMonth below. No figure is ever invented:
     no doc, a stale month, or a bad amount all mean fallback. */
  var goalMeterData = null, goalMeterStarted = false;
  function loadGoalMeter() {
    if (goalMeterStarted) return;
    goalMeterStarted = true;
    try {
      liveOn("goal-meter", db.collection("settings").doc("goal_meter"), function (ds) {
        goalMeterData = (ds && ds.exists) ? (ds.data() || {}) : null;
        try { renderHomeDash(); } catch (e) {}
      }, function () { goalMeterData = null; goalMeterStarted = false; });
    } catch (e) { goalMeterData = null; goalMeterStarted = false; }
  }
  function homeMoneyCalc(periodKey) {
    periodKey = periodKey || "all";
    var range = homePeriodRange(periodKey);
    function inPeriod(ms) {
      if (periodKey === "all") return true;
      return !!ms && ms >= range.start && ms < range.end;
    }
    var m = { collectedTotal: 0, collectedMonth: 0, recurring: 0, pipeRecurring: 0, pipeOnce: 0,
      inRows: [], outPaid: 0, outDue: 0, outEarned: 0, pipeRows: [], loaded: false,
      period: periodKey, periodLabel: range.label, collected: 0, outPaidP: 0, outDueP: 0,
      marginP: 0, pendingP: 0, pipeRecurringP: 0, pipeOnceP: 0, pipeRowsP: [], outEarnedP: 0,
      signedNoPay: 0, signedNoPayP: 0, bankCollectedMonth: 0, bankSynced: false };
    // Bank figure first (see loadGoalMeter note): only a doc whose
    // monthKey matches the current calendar month counts.
    try {
      var gmNow = new Date();
      var gmKey = gmNow.getFullYear() + "-" + ("0" + (gmNow.getMonth() + 1)).slice(-2);
      if (goalMeterData && String(goalMeterData.monthKey || "") === gmKey) {
        var gmAmt = NaN;
        if (goalMeterData.collectedMonthCents != null && goalMeterData.collectedMonthCents !== "") gmAmt = Number(goalMeterData.collectedMonthCents) / 100;
        else if (goalMeterData.collectedMonth != null && goalMeterData.collectedMonth !== "") gmAmt = Number(goalMeterData.collectedMonth);
        if (!isNaN(gmAmt) && gmAmt >= 0) { m.bankCollectedMonth = gmAmt; m.bankSynced = true; }
      }
    } catch (e) {}
    var cqs = [];
    try { cqs = pgSnapDocs("contracts"); } catch (e) {}
    if (!cqs.length) { try { cqs = pgSnapDocs("cq"); } catch (e) {} }
    if (!cqs.length) return m;
    m.loaded = true;
    var now = new Date(), cm = now.getMonth(), cy = now.getFullYear();
    var signedByWo = {}, signedAnnual = {};
    cqs.forEach(function (r) {
      var q = r.d || {};
      if (q.status === "signed" && q.workOrderId) signedByWo[q.workOrderId] = q;
    });
    (custRows || []).forEach(function (r) { if ((r.d || {}).annualContract === "signed") signedAnnual[String(r.d.name || "").toLowerCase()] = true; });
    var byCust = {};
    function custIn(name) {
      if (!byCust[name]) byCust[name] = { name: name, paid: 0, paidP: 0, outPaidP: 0, outDueP: 0, recurring: 0, broward: false, annual: false, signedNoPay: false };
      return byCust[name];
    }
    cqs.forEach(function (r) {
      var q = r.d || {};
      var name = q.customerName || "Customer";
      if (q.status === "signed") {
        // Payment proof: a paid flag, a charge id, or a Drive
        // payment record.
        var chargeId = q.stripeChargeId || q.chargeId || q.paymentIntentId || "";
        // v139: payment proof is real payment evidence only: a paid
        // status, a recorded paidAmount, a charge id, or a Drive
        // payment record. The old /jasmine/i name hack is gone;
        // Jasmine's quote now carries her real Stripe charge + paidAt.
        var paidProof = q.paymentStatus === "paid" || Number(q.paidAmount) > 0 || chargeId || q.paymentDriveUrl;
        if (paidProof) {
          // v135: paymentStatus "paid" means paid IN FULL, so count the
          // quote total. On those quotes amountDueNow is only the old
          // deposit figure (Zach Melendez: $38 due-now on a $190 quote
          // that Books verifies was paid in full on Dec 7, 2026), and
          // counting it alone hid the whole December collection.
          // Other payment proof (a deposit charge, a paidAt with no
          // paid status) still counts amountDueNow, as before.
          // v139: a recorded paidAmount is the exact money received
          // (partials count at what actually arrived). Paid in full
          // counts the quote total; other proof counts amountDueNow.
          var amt = Number(q.paidAmount) > 0 ? Number(q.paidAmount)
            : (q.paymentStatus === "paid" ? (Number(q.total) || 0)
            : (Number(q.amountDueNow) > 0 ? Number(q.amountDueNow) : (Number(q.total) || 0)));
          if (amt > 0) {
            var c1 = custIn(name); c1.paid += amt; m.collectedTotal += amt;
            // v139: bucket by the actual paid date only. No paid
            // date means All time only; never guess from signedAt.
            var pms = tsMs(q.paidAt) || tsMs(q.paidDate); var pd = pms ? new Date(pms) : null;
            if (pd && pd.getMonth() === cm && pd.getFullYear() === cy) m.collectedMonth += amt;
            if (inPeriod(pms)) { m.collected += amt; c1.paidP += amt; }
          }
        } else {
          var c0 = custIn(name); c0.signedNoPay = true;
          var amtNP = Number(q.amountDueNow) > 0 ? Number(q.amountDueNow) : (Number(q.total) || 0);
          if (amtNP > 0) {
            m.signedNoPay += amtNP;
            if (inPeriod(tsMs(q.signedAt) || tsMs(q.createdAt))) m.signedNoPayP += amtNP;
          }
        }
        if (/eugenia/i.test(name)) {
          var ce = custIn(name); ce.recurring = 132; ce.broward = true; m.recurring += ce.recurring; // v139: $132/mo flat per the Dec 7, 2026 billing model (was hardcoded 66.99 x 2)
        } else if (signedAnnual[String(name).toLowerCase()]) {
          var ca = custIn(name); ca.recurring = 150; ca.annual = true; m.recurring += 150;
        }
      } else if (q.status === "sent") {
        var ex = tsMs(q.expiresAt);
        if (ex && ex < Date.now()) return; // expired: not live pipeline
        var qMs = tsMs(q.createdAt) || tsMs(q.sentAt) || tsMs(q.updatedAt);
        var qInP = inPeriod(qMs);
        var up = Number(q.unitPrice) || 0;
        if (up > 0 && /biweekly/i.test(String(q.service || ""))) {
          m.pipeRecurring += up * 2;
          m.pipeRows.push({ name: name, label: homeMoney(up) + "/visit, biweekly", monthly: up * 2 });
          if (qInP) { m.pipeRecurringP += up * 2; m.pipeRowsP.push({ name: name, label: homeMoney(up) + "/visit, biweekly", monthly: up * 2 }); }
        } else {
          var t = Number(q.total) || 0;
          if (t > 0) {
            m.pipeOnce += t; m.pipeRows.push({ name: name, label: homeMoney(t) + " one-time", monthly: 0 });
            if (qInP) { m.pipeOnceP += t; m.pipeRowsP.push({ name: name, label: homeMoney(t) + " one-time", monthly: 0 }); }
          }
        }
      }
    });
    Object.keys(byCust).forEach(function (k) { var c = byCust[k]; if (c.paid > 0 || c.recurring > 0) m.inRows.push(c); });
    m.inRows.sort(function (a, b) { return (b.paid + b.recurring) - (a.paid + a.recurring); });
    // Crew payouts: a work order counts once, at its whole-job pay.
    // A completed visit inside the log counts as that job's payout;
    // an open or accepted job's pay is committed, not yet out.
    (woOrders || []).forEach(function (r) {
      var w = r.d || {};
      var pay = homeParsePay(w.payAgreed || w.pay);
      if (!pay) return;
      var log = Array.isArray(w.visitLog) ? w.visitLog : [];
      var hasVisit = log.some(function (e) { return e && e.completedAt; });
      var q = signedByWo[r.id];
      var cname = w.customerName || w.customer || (q && q.customerName) || "";
      var doneJob = w.status === "done" || w.status === "review" || hasVisit || w.completedAt;
      var browardJob = /eugenia/i.test(String(w.title || "") + " " + cname);
      // v139: "paid out" means the vendor was actually paid
      // (vendorPayStatus "paid", or a recorded vendorPaidAmount).
      // Work done but vendor unpaid is EARNED, NOT YET PAID and is
      // tracked separately; open/accepted work not yet done stays
      // committed. Before v139 any finished job counted as paid out.
      var paidAmt = w.vendorPayStatus === "paid" ? pay : Math.min(pay, Number(w.vendorPaidAmount) || 0);
      var restAmt = pay - paidAmt;
      var isPaidOut = paidAmt > 0;
      var isEarned = restAmt > 0 && doneJob;
      var isDueOut = restAmt > 0 && !doneJob && (w.status === "accepted" || w.status === "open" || w.status === "scheduled"); // v139: scheduled work with agreed pay is committed too
      if (!isPaidOut && !isEarned && !isDueOut) return;
      if (isPaidOut) m.outPaid += paidAmt;
      if (isEarned) m.outEarned += restAmt;
      if (isDueOut) m.outDue += restAmt;
      var lastVisitMs = 0;
      log.forEach(function (e) { var vm = tsMs(e && e.completedAt); if (vm > lastVisitMs) lastVisitMs = vm; });
      var paidMs = tsMs(w.vendorPaidAt) || tsMs(w.completedAt) || lastVisitMs || tsMs(w.updatedAt) || tsMs(w.createdAt);
      var earnMs = tsMs(w.completedAt) || lastVisitMs || tsMs(w.updatedAt) || tsMs(w.createdAt);
      var dueMs = tsMs(w.createdAt) || tsMs(w.updatedAt);
      if (isPaidOut && inPeriod(paidMs)) m.outPaidP += paidAmt;
      if (isEarned && inPeriod(earnMs)) m.outEarnedP += restAmt;
      if (isDueOut && inPeriod(dueMs)) m.outDueP += restAmt;
      m.inRows.forEach(function (c) {
        // Match on full name, first name, or a title that names the
        // customer (work orders do not all carry a customer field).
        var hit = (cname && c.name.toLowerCase() === String(cname).toLowerCase()) ||
          String(w.title || "").toLowerCase().indexOf(c.name.toLowerCase()) >= 0 ||
          String(w.title || "").toLowerCase().indexOf(c.name.split(" ")[0].toLowerCase()) >= 0;
        if (hit) {
          if (isPaidOut) { c.outPaid = (c.outPaid || 0) + paidAmt; if (inPeriod(paidMs)) c.outPaidP = (c.outPaidP || 0) + paidAmt; }
          if (isEarned) { c.outEarned = (c.outEarned || 0) + restAmt; if (inPeriod(earnMs)) c.outEarnedP = (c.outEarnedP || 0) + restAmt; }
          if (isDueOut) { c.outDue = (c.outDue || 0) + restAmt; if (inPeriod(dueMs)) c.outDueP = (c.outDueP || 0) + restAmt; }
          if (browardJob) c.broward = true;
        }
      });
    });
    m.marginTotal = m.collectedTotal - m.outPaid;
    m.marginMonth = m.collectedMonth - m.outPaid;
    // v109: period margin and pending. Pending is committed crew pay
    // plus unsigned live quotes (one-time totals plus the monthly
    // equivalent of biweekly quotes) plus signed but unpaid quotes,
    // all inside the selected period.
    m.marginP = m.collected - m.outPaidP;
    m.pendingP = m.outDueP + m.outEarnedP + m.pipeOnceP + m.pipeRecurringP + m.signedNoPayP; // v139: earned-not-yet-paid crew money is pending too
    m.recurringOut = 0; m.recurringNatasha = 0;
    m.inRows.forEach(function (c) {
      if (c.annual) { c.recOut = 120; m.recurringOut += 120; }
      else if (c.broward) { c.recOut = 65 * 2; m.recurringOut += c.recOut; }
      else c.recOut = 0;
      c.recMargin = c.recurring - (c.recOut || 0);
      c.natasha = c.broward ? c.recMargin * 0.3 : 0;
      if (c.broward) m.recurringNatasha += c.natasha;
      c.keeps = c.recMargin - c.natasha;
    });
    m.recurringMargin = m.recurring - m.recurringOut;
    m.recurringKeeps = m.recurringMargin - m.recurringNatasha;
    m.signedCount = m.inRows.length;
    m.doneCount = (woOrders || []).filter(function (r) { return (r.d || {}).status === "done"; }).length;
    return m;
  }
  function renderHomeMoney() {
    var box = $("home-money"); if (!box) return;
    try {
      var m = homeMoneyCalc(homeMoneyPeriod);
      if (!m.loaded) { box.innerHTML = '<p style="font-size:.9rem;padding:8px 0;color:#7a7668">Loading the money…</p>'; return; }
      var gradIn = "linear-gradient(90deg,#1e8a4f,#177245)", gradOut = "linear-gradient(90deg,#c98a2b,#a87e14)", gradKeep = "linear-gradient(90deg,#ffd968,#d9ab2b)";
      var maxIn = Math.max.apply(null, m.inRows.map(function (c) { return c.paidP; }).concat([1]));
      var inBars = "";
      m.inRows.forEach(function (c) { if (c.paidP > 0) inBars += homeBar(esc(c.name), homeMoney(c.paidP), c.paidP / maxIn * 100, gradIn); });
      if (!inBars) inBars = '<p style="font-size:.9rem;padding:8px 0;color:#7a7668">No payments collected in this period yet.</p>';
      var recRows = "";
      m.inRows.forEach(function (c) { if (c.recurring > 0) recRows += homeBar(esc(c.name) + " recurring", homeMoney(c.recurring) + "/mo", c.recurring / Math.max(1, m.recurring) * 100, gradIn); });
      var outHtml = homeBar("Paid out to crews", homeMoney(m.outPaidP), m.collected ? m.outPaidP / m.collected * 100 : 1, gradOut);
      if (m.outEarnedP > 0) outHtml += homeBar("Earned by crews, not yet paid", homeMoney(m.outEarnedP), m.collected ? m.outEarnedP / m.collected * 100 : 1, gradOut);
      if (m.outDueP > 0) outHtml += homeBar("Committed, not yet out", homeMoney(m.outDueP), m.collected ? m.outDueP / m.collected * 100 : 1, gradOut);
      m.inRows.forEach(function (c) {
        var bits = [];
        if (c.outPaidP) bits.push(homeMoney(c.outPaidP) + " paid out");
        if (c.outEarnedP) bits.push(homeMoney(c.outEarnedP) + " earned, not yet paid");
        if (c.outDueP) bits.push(homeMoney(c.outDueP) + " committed");
        if (bits.length) outHtml += '<div class="home-bar-row"><span>' + esc(c.name) + '</span><span style="color:#7a7668">' + bits.join(" · ") + '</span></div>';
      });
      var keepHtml = homeBar("Margin kept in this period (money in minus crew paid out)", homeMoney(m.marginP), m.collected ? m.marginP / m.collected * 100 : 1, gradKeep);
      keepHtml += homeBar("Recurring kept per month", homeMoney(m.recurringKeeps) + "/mo", m.recurring ? m.recurringKeeps / m.recurring * 100 : 1, gradKeep);
      m.inRows.forEach(function (c) {
        if (!c.recurring) return;
        var note = "PrimeGuard keeps " + homeMoney(c.keeps) + "/mo";
        if (c.broward) note = "after crew " + homeMoney(c.recOut) + "/mo and Natasha's 30% (" + homeMoney(c.natasha) + "/mo), PrimeGuard keeps " + homeMoney(c.keeps) + "/mo";
        else if (c.annual) note = "after crew " + homeMoney(c.recOut) + "/mo, PrimeGuard keeps " + homeMoney(c.keeps) + "/mo";
        keepHtml += '<div class="home-bar-row"><span>' + esc(c.name) + '</span><span style="color:#7a7668">' + note + '</span></div>';
      });
      var pipeHtml = "";
      if (m.pipeRows.length) {
        m.pipeRows.forEach(function (p) {
          pipeHtml += '<div class="home-bar-row"><span>' + esc(p.name) + '</span><span><strong>' + esc(p.label) + '</strong>' + (p.monthly ? ' <span style="color:#7a7668">(' + homeMoney(p.monthly) + '/mo if signed)</span>' : "") + '</span></div>';
        });
        pipeHtml += '<p style="font-size:.78rem;color:#7a7668;margin-top:8px">Pipeline only. None of this counts as money in until they sign and pay.</p>';
      } else pipeHtml = '<p style="font-size:.9rem;padding:8px 0;color:#7a7668">No live quotes out right now.</p>';
      // v109: period-filtered pipeline rows for the selected period.
      var pipeHtmlP = "";
      if (m.pipeRowsP.length) {
        m.pipeRowsP.forEach(function (p) {
          pipeHtmlP += '<div class="home-bar-row"><span>' + esc(p.name) + '</span><span><strong>' + esc(p.label) + '</strong>' + (p.monthly ? ' <span style="color:#7a7668">(' + homeMoney(p.monthly) + '/mo if signed)</span>' : "") + '</span></div>';
        });
        pipeHtmlP += '<p style="font-size:.78rem;color:#7a7668;margin-top:8px">Pipeline only. None of this counts as money in until they sign and pay.</p>';
      } else pipeHtmlP = '<p style="font-size:.9rem;padding:8px 0;color:#7a7668">No live quotes out in this period.</p>';
      // v109 controls: period selector + Totals / By person toggle.
      // Totals is the default view (Edwin, Nov 10, 2026: home is
      // totals at a glance, the by-person breakdown is the extra).
      function hmOpts(sel, pairs) {
        return pairs.map(function (p) { return '<option value="' + p[0] + '"' + (sel === p[0] ? " selected" : "") + ">" + p[1] + "</option>"; }).join("");
      }
      var selStyle = "font:inherit;font-size:.85rem;padding:5px 8px;border:1px solid #ddd;border-radius:8px";
      var controlsHtml =
        '<div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-bottom:12px">' +
        '<label style="font-size:.8rem;color:#7a7668">Period <select id="home-money-period" style="' + selStyle + '">' +
        hmOpts(homeMoneyPeriod, [["day", "Today"], ["week", "This week"], ["month", "This month"], ["lastmonth", "Last month"], ["quarter", "This quarter"], ["all", "All time"]]) + "</select></label>" +
        '<label style="font-size:.8rem;color:#7a7668">View <select id="home-money-view" style="' + selStyle + '">' +
        hmOpts(homeMoneyView, [["totals", "Totals"], ["byperson", "By person"]]) + "</select></label></div>";
      function hmCard(label, valueHtml) {
        return '<div style="flex:1;min-width:130px"><div style="font-size:.72rem;color:#7a7668;text-transform:uppercase;letter-spacing:.04em">' + label + '</div><div style="font-family:Sora,sans-serif;font-weight:800;font-size:1.5rem">' + valueHtml + "</div></div>";
      }
      // Totals view: four at-a-glance cards plus total bars and the
      // pending breakdown. No customer names anywhere in this view.
      var pendBits = [];
      if (m.outDueP) pendBits.push(homeMoney(m.outDueP) + " crew payouts committed");
      if (m.pipeOnceP + m.pipeRecurringP) pendBits.push(homeMoney(m.pipeOnceP + m.pipeRecurringP) + " in unsigned quotes");
      if (m.signedNoPayP) pendBits.push(homeMoney(m.signedNoPayP) + " signed, not yet paid");
      var totalsHtml =
        '<div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:12px">' +
        hmCard("Money in: " + m.periodLabel, homeMoney(m.collected)) +
        hmCard("Crew payouts out", homeMoney(m.outPaidP)) +
        hmCard("Margin kept", homeMoney(m.marginP)) +
        hmCard("Pending", homeMoney(m.pendingP)) +
        "</div>" +
        '<div class="home-kick">Totals: ' + esc(m.periodLabel) + "</div>" +
        homeBar("Money in", homeMoney(m.collected), m.collected ? 100 : 1, gradIn) +
        homeBar("Paid out to crews", homeMoney(m.outPaidP), m.collected ? m.outPaidP / m.collected * 100 : 1, gradOut) +
        (m.outDueP > 0 ? homeBar("Committed, not yet out", homeMoney(m.outDueP), m.collected ? m.outDueP / m.collected * 100 : 1, gradOut) : "") +
        homeBar("Margin kept", homeMoney(m.marginP), m.collected ? m.marginP / m.collected * 100 : 1, gradKeep) +
        homeBar("Recurring base", homeMoney(m.recurring) + "/mo", Math.min(100, m.recurring / 10000 * 100), gradIn) +
        homeBar("Recurring kept per month", homeMoney(m.recurringKeeps) + "/mo", m.recurring ? m.recurringKeeps / m.recurring * 100 : 1, gradKeep) +
        (pendBits.length ? '<div class="home-bar-row"><span>Pending breakdown</span><span style="color:#7a7668">' + pendBits.join(" · ") + "</span></div>" : '<p style="font-size:.9rem;padding:8px 0;color:#7a7668">Nothing pending in this period.</p>') +
        '<div class="home-kick" style="margin-top:10px">In the pipeline (not collected)</div>' + pipeHtmlP;
      // By person view: the pre-v109 per-customer breakdown, now fed
      // by the selected period's per-person numbers.
      var personHtml =
        '<div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:12px">' +
        hmCard("Collected: " + m.periodLabel, homeMoney(m.collected)) +
        hmCard("Collected all time", homeMoney(m.collectedTotal)) +
        hmCard("Recurring base", homeMoney(m.recurring) + '<span style="font-size:.8rem;color:#7a7668">/mo</span>') +
        "</div>" +
        '<div class="home-kick">Money in</div>' + inBars + recRows +
        '<div class="home-kick" style="margin-top:10px">Crew payouts</div>' + outHtml +
        '<div class="home-kick" style="margin-top:10px">Margin kept</div>' + keepHtml +
        '<div class="home-kick" style="margin-top:10px">In the pipeline (not collected)</div>' + pipeHtmlP;
      box.innerHTML = controlsHtml + (homeMoneyView === "byperson" ? personHtml : totalsHtml);
      var psEl = $("home-money-period"), vsEl = $("home-money-view");
      if (psEl) psEl.addEventListener("change", function () { homeMoneyPeriod = psEl.value; renderHomeMoney(); });
      if (vsEl) vsEl.addEventListener("change", function () { homeMoneyView = vsEl.value; renderHomeMoney(); });
    } catch (e) { if (window.console) console.warn("Home money skipped:", e); }
  }
  // Safety wrapper (Oct 18 freeze lesson): Home renders inside the other
  // tabs' renderers; a Home bug must NEVER take the whole admin down.
  function renderHomeDash() {
    try { renderHomeDashReal(); } catch (e) { if (window.console) console.warn("Home dash skipped:", e); }
  }
  function renderHomeDashReal() {
    var sub = $("home-goal-sub"); if (!sub) return;
    try { loadGoalMeter(); } catch (e) {}
    var c = homeStageCounts();
    var signed = (custRows || []).filter(function (r) { return (r.d || {}).annualContract === "signed"; }).length;
    var review = (woOrders || []).filter(function (r) { return (r.d || {}).status === "review"; });
    var done = (woOrders || []).filter(function (r) { return (r.d || {}).status === "done"; }).length;
    // v106: the goal bar runs on REAL recurring dollars from the
    // money panel math (signed customers), not a customer count.
    var hm = homeMoneyCalc();
    var pct = Math.round(hm.recurring / 10000 * 1000) / 10;
    // v134 (Edwin, Dec 7, 2026): the hero goal bar runs on money
    // COLLECTED this month (paid quotes, bucketed by paidAt), so the
    // bar moves up every time a payment lands and is recorded paid.
    // Recurring revenue stays in the sub text and the bars below.
    // v135: when the bank-synced settings/goal_meter doc is current
    // for this month, its figure wins over the quote-based one and
    // the pct line says so ("bank synced").
    var goalCollected = hm.bankSynced ? hm.bankCollectedMonth : hm.collectedMonth;
    var goalPct = Math.round(goalCollected / 10000 * 1000) / 10;
    sub.textContent = hm.signedCount + (hm.signedCount === 1 ? " paying customer" : " paying customers") + " · " + homeMoney(hm.recurring) + " a month recurring · " + done + (done === 1 ? " job" : " jobs") + " completed · " + c.total + " active leads";
    if ($("home-goal-bar")) $("home-goal-bar").style.width = Math.max(1, Math.min(100, goalPct)) + "%";
    if ($("home-goal-pct")) $("home-goal-pct").textContent = goalPct + "% there: " + homeMoney(goalCollected) + " collected this month of the $10,000 goal" + (hm.bankSynced ? " (bank synced)" : "") + " · " + homeMoney(hm.recurring) + " a month recurring";
    if ($("home-donut")) $("home-donut").innerHTML = homeDonutSvg(c);
    if ($("home-legend")) $("home-legend").innerHTML =
      '<div class="home-legend"><span><span class="home-dot" style="background:#0e7c86"></span>New</span><strong>' + c.new + '</strong></div>' +
      '<div class="home-legend"><span><span class="home-dot" style="background:#d9ab2b"></span>Contacted</span><strong>' + c.contacted + '</strong></div>' +
      '<div class="home-legend"><span><span class="home-dot" style="background:#e8cf8f"></span>Quoted</span><strong>' + c.quoted + '</strong></div>' +
      '<div class="home-legend"><span><span class="home-dot" style="background:#0b3b42"></span>Signed / other</span><strong>' + c.rest + '</strong></div>';
    var bars = homeBar("Recurring revenue", homeMoney(hm.recurring) + " of $10,000/mo", pct, "linear-gradient(90deg,#ffd968,#d9ab2b)");
    var need = Math.max(0, Math.ceil((10000 - hm.recurring) / 150));
    bars += homeBar("Customers to go", "about " + need + " more at $150/mo", Math.min(100, hm.signedCount / Math.max(1, hm.signedCount + need) * 100), "linear-gradient(90deg,#0e7c86,#0b5560)");
    bars += homeBar("Jobs completed", String(done), done ? Math.min(100, done * 10) : 1, "linear-gradient(90deg,#0e7c86,#0b5560)");
    if (homeExtra.vendApproved != null) bars += homeBar("Crew approved", homeExtra.vendApproved + " of " + homeExtra.vendTotal + " registered", homeExtra.vendTotal ? homeExtra.vendApproved / homeExtra.vendTotal * 100 : 1, "linear-gradient(90deg,#0e7c86,#0b5560)");
    bars += '<p style="font-size:.78rem;color:#7a7668">Every signed customer moves the gold bar. The money panel below shows what came in, what went to crews, and what PrimeGuard kept.</p>';
    if ($("home-bars")) $("home-bars").innerHTML = bars;
    renderHomeMoney();
    var rows = "";
    function needRow(n, color, title, s2, tab, jump) {
      return '<button class="home-row" type="button" data-atab="' + tab + '"' + (jump ? ' data-homejump="' + jump + '"' : "") + '><span class="n" style="color:' + color + '">' + n + '</span><span class="who"><span class="t">' + title + '</span><br><span class="s">' + s2 + '</span></span><span class="go">&#8250;</span></button>';
    }
    if (review.length) {
      var r0 = review[0].d || {};
      rows += needRow(review.length, "#c0392b", "Job" + (review.length > 1 ? "s" : "") + " in review" + ((r0.customerName || r0.customer) ? ": " + esc(r0.customerName || r0.customer) : ""), esc(r0.title || "Work order") + " · check the photos, tap Done, then pay the crew", "work", "work_order|" + review[0].id);
    }
    if (c.unseen) rows += needRow(c.unseen, "#a87e14", "New hot leads to look at", "Fresh inquiries waiting for a first touch", "hotleads");
    if (homeExtra.quotesPending) rows += needRow(homeExtra.quotesPending, "#a87e14", "Vendor quotes to review", "Build the customer quote so it can go out for signing", "quotes");
    if (homeExtra.tasksDue) rows += needRow(homeExtra.tasksDue, "#0e5560", "Tasks due or overdue", "Yours and the team's open items for today", "followups");
    if (!rows) rows = '<p style="font-size:.9rem;padding:10px 0;color:#7a7668">All caught up. Nothing is waiting on a tap right now.</p>';
    if ($("home-needs")) $("home-needs").innerHTML = rows;

    /* ---- v5 sections ---- */
    var todayKey = localDateKey(new Date());
    // Today: open tasks due today or overdue, review jobs
    var todayHtml = "";
    if (homeExtra.openTasks) {
      var dueToday = homeExtra.openTasks.filter(function (t) { return t.dueDate === todayKey; });
      var overdue = homeExtra.openTasks.filter(function (t) { return t.dueDate && t.dueDate < todayKey; });
      dueToday.slice(0, 3).forEach(function (t) {
        todayHtml += homeRowBtn("followups", '<span class="n" style="color:#a87e14">!</span>', "Task due: " + esc(t.title), t.assigneeName ? "Assigned: " + esc(t.assigneeName) : "", t.id ? "task|" + (t.src || "task") + "|" + t.id : "");
      });
      if (overdue.length) todayHtml += homeRowBtn("followups", '<span class="n" style="color:#c0392b">' + overdue.length + "</span>", "Overdue task" + (overdue.length > 1 ? "s" : ""), esc(overdue[0].title) + (overdue.length > 1 ? " and " + (overdue.length - 1) + " more" : ""));
      if (!dueToday.length && !overdue.length) todayHtml += '<p style="font-size:.9rem;padding:8px 0;color:#7a7668">No tasks due today. Clean slate.</p>';
    } else {
      todayHtml = '<p style="font-size:.9rem;padding:8px 0;color:#7a7668">Loading tasks…</p>';
    }
    if (review.length) {
      var rr = review[0].d || {};
      todayHtml += homeRowBtn("work", '<span class="n" style="color:#c0392b">' + review.length + "</span>", "Job in review: " + esc(rr.customerName || rr.customer || rr.title || "Work order"), "Check the photos and tap Done", "work_order|" + review[0].id);
    }
    if ($("home-today")) $("home-today").innerHTML = todayHtml;
    var tk = $("home-today-kick");
    if (tk) tk.textContent = "Today · " + new Date().toLocaleDateString([], { weekday: "long", month: "short", day: "numeric" });

    // Week ahead: open tasks + vendor W-9 deadlines in the next 7 days
    var weekHtml = "";
    var winEnd = localDateKey(new Date(Date.now() + 6 * 86400000));
    var dayItems = {};
    function addDay(key, text, tab, jump) { if (!dayItems[key]) dayItems[key] = []; dayItems[key].push({ text: text, tab: tab, jump: jump || "" }); }
    if (homeExtra.openTasks) homeExtra.openTasks.forEach(function (t) {
      if (t.dueDate && t.dueDate >= todayKey && t.dueDate <= winEnd) addDay(t.dueDate, esc(t.title), "followups", t.id ? "task|" + (t.src || "task") + "|" + t.id : "");
    });
    if (homeExtra.vendorRows) homeExtra.vendorRows.forEach(function (v) {
      var st = String(v.w9Status || "pending");
      if (st === "received" || st === "submitted" || st === "approved") return;
      if (!v.w9Due) return;
      var dk = String(v.w9Due).slice(0, 10);
      if (dk >= todayKey && dk <= winEnd) addDay(dk, "W-9 deadline: " + esc(v.business || v.name || "Vendor"), "vendors", v.id ? "vendor|" + v.id : "");
    });
    var dayKeys = Object.keys(dayItems).sort();
    if (dayKeys.length) {
      weekHtml = dayKeys.map(function (k) {
        return dayItems[k].map(function (it, i) {
          return '<button class="home-day" type="button" data-atab="' + it.tab + '"' + (it.jump ? ' data-homejump="' + it.jump + '"' : "") + '><span class="dt">' + (i === 0 ? homeDayLabel(k, todayKey) : "") + "</span><span>" + it.text + "</span></button>";
        }).join("");
      }).join("");
    } else if (homeExtra.openTasks) {
      weekHtml = '<p style="font-size:.9rem;padding:8px 0;color:#7a7668">Nothing dated in the next 7 days.</p>';
    } else {
      weekHtml = '<p style="font-size:.9rem;padding:8px 0;color:#7a7668">Loading…</p>';
    }
    if ($("home-week")) $("home-week").innerHTML = weekHtml;

    // Crew papers
    var crewHtml = "";
    if (homeExtra.vendorRows) {
      var approved = homeExtra.vendorRows.filter(function (v) { return (v.status || (v.verified ? "approved" : "pending")) === "approved" && !v.archivedAt; });
      approved.sort(function (a, b) {
        function score(v) { var w = ["received", "submitted", "approved"].indexOf(String(v.w9Status || "")) >= 0 ? 0 : 1; var p = v.payoutMethod ? 0 : 1; return w + p; }
        return score(a) - score(b);
      });
      if (!approved.length) crewHtml = '<p style="font-size:.9rem;padding:8px 0;color:#7a7668">No approved crew yet.</p>';
      approved.slice(0, 5).forEach(function (v) {
        var w9ok = ["received", "submitted", "approved"].indexOf(String(v.w9Status || "")) >= 0;
        var chips = "";
        if (w9ok && v.payoutMethod) chips = '<span class="home-pill home-pill-green">Ready ✓</span>';
        else {
          if (!w9ok) chips += '<span class="home-pill home-pill-gold">W-9' + (v.w9Due ? " due " + (homeParseDay(v.w9Due) ? homeParseDay(v.w9Due).toLocaleDateString([], { month: "short", day: "numeric" }) : "") : " open") + "</span> ";
          if (!v.payoutMethod) chips += '<span class="home-pill home-pill-gold">Payout not set</span>';
        }
        crewHtml += '<button class="home-row" type="button" data-atab="vendors"' + (v.id ? ' data-homejump="vendor|' + v.id + '"' : "") + '><span class="who"><span class="t">' + esc(v.name || "") + (v.business ? " · " + esc(v.business) : "") + '</span><br><span class="s">' + esc((v.services || []).join(", ") || "Crew") + '</span></span><span class="home-amt">' + chips + "</span></button>";
      });
    } else crewHtml = '<p style="font-size:.9rem;padding:8px 0;color:#7a7668">Loading…</p>';
    if ($("home-crew")) $("home-crew").innerHTML = crewHtml;

    // Money owed: jobs in review carry the crew pay
    var owedHtml = "", owedTotal = 0, owedAny = false;
    review.forEach(function (r) {
      var d = r.d || {};
      var payTxt = String(d.payAgreed || d.pay || "");
      var m = payTxt.replace(",", "").match(/\$?\s*(\d+(?:\.\d{1,2})?)/);
      var amt = m ? parseFloat(m[1]) : 0;
      if (amt) { owedTotal += amt; owedAny = true; }
      owedHtml += '<button class="home-row" type="button" data-atab="work" data-homejump="work_order|' + r.id + '"><span class="who"><span class="t">' + esc(d.vendorBusiness || d.customerName || d.customer || "Crew") + '</span><br><span class="s">' + esc(d.customerName || d.customer || "") + (d.title ? " · " + esc(d.title) : "") + " · pays when you tap Done</span></span>" + '<span class="home-amt">' + (amt ? "$" + amt : esc(payTxt)) + "</span></button>";
    });
    if (!review.length) owedHtml = '<p style="font-size:.9rem;padding:8px 0;color:#7a7668">Nothing waiting. Crew payouts appear here the moment a job lands in review.</p>';
    else if (owedAny) owedHtml += '<div class="home-row" style="cursor:default"><span class="who"><span class="t">Total waiting</span></span><span class="home-amt">$' + owedTotal + "</span></div>";
    if ($("home-owed")) $("home-owed").innerHTML = owedHtml;

    // Follow-up radar: leads going cold
    var cold = (hlLeads || []).filter(function (r) {
      var d = r.d || {};
      if (d.convertedWorkOrderId || d.customerId) return false;
      var st = hlStageValue(d);
      if (st !== "new" && st !== "contacted" && st !== "quoted") return false;
      return hlIdleDays(d) >= 3;
    }).sort(function (a, b) { return hlIdleDays(b.d) - hlIdleDays(a.d); });
    var radarHtml = "";
    if (!cold.length) radarHtml = '<p style="font-size:.9rem;padding:8px 0;color:#7a7668">Nobody is going cold. Every open lead was touched in the last 3 days.</p>';
    cold.slice(0, 4).forEach(function (r) {
      var d = r.d || {}, days = hlIdleDays(d);
      radarHtml += '<button class="home-row" type="button" data-atab="hotleads" data-homejump="hot_lead|' + r.id + '"><span class="who"><span class="t">' + esc(d.name || "Lead") + '</span><br><span class="s">' + esc(d.service || "") + (d.area ? " · " + esc(d.area) : "") + (d.source ? " · via " + esc(d.source) : "") + '</span></span><span class="home-amt"><span class="home-pill ' + (days >= 7 ? "home-pill-red" : "home-pill-gold") + '">' + days + " days quiet</span></span></button>";
    });
    if ($("home-radar")) $("home-radar").innerHTML = radarHtml;

    homeBindRows($("atab-home"));
    var homeSec = $("atab-home");
    if (homeSec && !homeSec.dataset.qaBound) {
      homeSec.dataset.qaBound = "1";
      homeSec.querySelectorAll("[data-homeact]").forEach(function (b) {
        b.addEventListener("click", function () {
          var act = b.getAttribute("data-homeact");
          var tab = act === "lead" ? "hotleads" : (act === "task" ? "followups" : "work");
          var nav = document.querySelector('#pgNavDrawer [data-atab="' + tab + '"]');
          if (nav) nav.click();
          if (act === "lead") { var lb = $("hl-add"); if (lb) setTimeout(function () { lb.click(); }, 60); }
          if (act === "task") { var tb = $("tk-add"); if (tb) setTimeout(function () { tb.click(); }, 60); }
        });
      });
    }
    if (Date.now() - homeExtraAt > 30000) {
      homeExtraAt = Date.now();
      db.collection("quotes").where("status", "==", "pending").limit(50).get().then(function (qs) { homeExtra.quotesPending = qs.size; renderHomeDash(); }).catch(function () {});
      db.collection("tasks").where("done", "==", false).limit(200).get().then(function (qs) {
        var today = localDateKey(new Date()), n = 0, list = [];
        qs.forEach(function (d) { var t = d.data(); if (t.dueDate && t.dueDate <= today) n++; list.push({ id: d.id, src: "task", title: t.title || "Task", dueDate: t.dueDate || "", assigneeName: t.assigneeName || "" }); });
        homeExtra.tasksDue = n; homeExtra.openTasks = list; renderHomeDash();
      }).catch(function () {});
      db.collection("item_notes").where("followUpDone", "==", false).limit(200).get().then(function (qs) {
        var extra = [];
        qs.forEach(function (d) { var t = d.data(); if (t.followUpOn) extra.push({ id: d.id, src: "note", title: (t.entityLabel || "Follow-up") + (t.text ? ": " + String(t.text).slice(0, 60) : ""), dueDate: t.followUpOn, assigneeName: "" }); });
        if (extra.length) {
          homeExtra.openTasks = (homeExtra.openTasks || []).concat(extra);
          var today = localDateKey(new Date());
          homeExtra.tasksDue = homeExtra.openTasks.filter(function (t) { return t.dueDate && t.dueDate <= today; }).length;
          renderHomeDash();
        }
      }).catch(function () {});
      db.collection("vendors").limit(60).get().then(function (qs) {
        var ap = 0, rows = [];
        qs.forEach(function (d) { var v = d.data(); rows.push(Object.assign({ id: d.id }, v)); if ((v.status || (v.verified ? "approved" : "pending")) === "approved") ap++; });
        homeExtra.vendApproved = ap; homeExtra.vendTotal = qs.size; homeExtra.vendorRows = rows; renderHomeDash();
      }).catch(function () {});
    }
  }

  var hlNoteId = null, hlNoteData = null, hlOutcome = "";
  var hlContactEditing = false; // v146: contact header card in the lead detail is in edit mode
  var hlEditId = null;
  var hlPendingPhotos = []; // compressed photos picked in the lead form, not yet uploaded
  var hlConvertId = null;
  // Same category options as the work-order form's #wo-category select.
  var HL_WO_CATEGORIES = ["Lawn care", "Tree trimming", "Tree removal", "Stump grinding", "Cleanups", "Planting", "Pressure washing", "Handyman"];

  function hlStageMeta(stage) {
    for (var i = 0; i < HL_STAGES.length; i++) if (HL_STAGES[i][0] === stage) return HL_STAGES[i];
    return HL_STAGES[0];
  }
  function hlTempMeta(temp) {
    for (var i = 0; i < HL_TEMPS.length; i++) if (HL_TEMPS[i][0] === temp) return HL_TEMPS[i];
    return HL_TEMPS[0];
  }
  function leadTemp(d) { return hlTempMeta((d && d.temperature) || "")[0]; }
  function hlTempRank(d) {
    var t = leadTemp(d);
    return t === "hot" ? 0 : (t === "warm" ? 1 : 2);
  }
  function hlStageHeatRank(d) {
    var r = HL_STAGE_HEAT[hlStageValue(d)];
    return r == null ? 3 : r;
  }
  function timeAgo(ms) {
    if (!ms) return "";
    var s = Math.max(0, Math.floor((Date.now() - ms) / 1000));
    if (s < 60) return "just now";
    var m = Math.floor(s / 60);
    if (m < 60) return m + "m ago";
    var h = Math.floor(m / 60);
    if (h < 24) return h + "h ago";
    var d = Math.floor(h / 24);
    if (d < 30) return d + "d ago";
    return new Date(ms).toLocaleDateString([], { month: "short", day: "numeric" });
  }
  function updateHotLeadBadges() {
    var unseen = 0;
    hlLeads.forEach(function (it) { if (!it.d.seen) unseen++; });
    var db2 = $("pg-nav-b-hotleads");
    if (db2) { db2.textContent = unseen; db2.style.display = unseen ? "" : "none"; }
    var bb = $("pgBellBadge");
    if (bb) { bb.textContent = unseen; bb.classList.toggle("hidden", !unseen); }
    return unseen;
  }
  function loadHotLeads() {
    var box = $("ad-hl-list");
    if (!box) return;
    liveOn("hl", db.collection("hot_leads").orderBy("createdAt", "desc").limit(100), function (qs) {
      hlLeads = [];
      qs.forEach(function (d) { hlLeads.push({ id: d.id, d: d.data() }); });
      renderHotLeads();
      updateHotLeadBadges();
      renderBellPanel();
    }, function () {
      box.innerHTML = '<p style="color:var(--faint)">Hot leads could not load yet. The database rules update may still need to be published.</p>';
    });
  }
  function hlStageValue(d) { return hlStageMeta((d && d.stage) || "new")[0]; }
  // v117: the one combined Hot Leads filter (see hlFilter declaration).
  function hlFilterOk(d) {
    if (hlFilter === "all") return true;
    if (hlFilter === "cold") return hlStageValue(d) === "cold" || leadTemp(d) === "cold";
    if (hlFilter === "hot" || hlFilter === "warm") return leadTemp(d) === hlFilter;
    return hlStageValue(d) === hlFilter;
  }
  function hlFilterLabel(v) {
    if (v === "hot" || v === "warm") return hlTempMeta(v)[1];
    return hlStageMeta(v)[1];
  }
  function hlIdleMs(d) {
    var touchedMs = tsMs(d && d.updatedAt) || tsMs(d && d.createdAt);
    return touchedMs ? Math.max(0, Date.now() - touchedMs) : 0;
  }
  function hlIdleDays(d) { return Math.floor(hlIdleMs(d) / 86400000); }
  function hlAreaLabel(d) {
    if (!d) return "";
    if (d.area) return d.area;
    if (!d.address) return "";
    var parts = String(d.address).split(",").map(function (p) { return p.trim(); }).filter(Boolean);
    if (parts.length >= 3) return parts[1];
    if (parts.length === 2) return parts[1].replace(/\s+\b[A-Z]{2}\b(?:\s+\d{5}(?:-\d{4})?)?$/, "").trim();
    return "";
  }
  function hlExcerpt(text) {
    var clean = String(text || "").replace(/\s+/g, " ").trim();
    return clean.length > 140 ? clean.slice(0, 137).trim() + "..." : clean;
  }
  function renderHlFilterChips() {
    var wrap = $("ad-hl-filters");
    if (!wrap) return;
    var queueLeads = hlLeads.filter(function (it) { return !it.d.convertedWorkOrderId && !it.d.customerId; });
    var stageCounts = { all: queueLeads.length };
    HL_STAGES.forEach(function (s) { stageCounts[s[0]] = 0; });
    var tempCounts = { all: queueLeads.length, hot: 0, warm: 0, cold: 0 };
    queueLeads.forEach(function (it) {
      stageCounts[hlStageValue(it.d)]++;
      tempCounts[leadTemp(it.d)]++;
    });
    // v117: one combined chip row (see hlFilter). Stage chips first,
    // then Hot / Warm, then a single Cold that covers stage cold and
    // temperature cold together, counted once per lead.
    var coldCount = 0;
    queueLeads.forEach(function (it) { if (hlStageValue(it.d) === "cold" || leadTemp(it.d) === "cold") coldCount++; });
    var chipDefs = [["all", "All", stageCounts.all, ""]];
    HL_STAGES.forEach(function (s) { if (s[0] !== "cold") chipDefs.push([s[0], s[1], stageCounts[s[0]], " hl-stage-chip"]); });
    chipDefs.push(["hot", "Hot", tempCounts.hot, " hl-temp-chip-hot"]);
    chipDefs.push(["warm", "Warm", tempCounts.warm, " hl-temp-chip-warm"]);
    chipDefs.push(["cold", "Cold", coldCount, " hl-temp-chip-cold"]);
    var chipsHtml = chipDefs.map(function (df) {
      return '<button type="button" class="hl-chip' + df[3] + (hlFilter === df[0] ? " active" : "") +
        '" data-hlfilter="' + df[0] + '">' + esc(df[1]) + ' <span class="cnt">' + df[2] + "</span></button>";
    }).join("");
    wrap.innerHTML = '<div class="hl-filter-row hl-combined-filter-row" aria-label="Filter hot leads">' + chipsHtml + "</div>" +
      '<div class="hl-filter-row pg-sort-row" aria-label="Sort hot leads"><label for="ad-hl-sort">Sort leads</label>' +
      '<select id="ad-hl-sort" class="cust-sort-sel" aria-label="Sort hot leads">' +
      HL_SORTS.map(function (s) {
        return '<option value="' + s[0] + '"' + (hlSort === s[0] ? " selected" : "") + ">" + s[1] + "</option>";
      }).join("") + "</select></div>";
    var hlSortSel = $("ad-hl-sort");
    if (hlSortSel) hlSortSel.addEventListener("change", function () {
      hlSort = hlSortSel.value || "hottest";
      try { localStorage.setItem("pgHlSort", hlSort); } catch (e) {}
      renderHotLeads();
    });
  }
  function hlStepperHtml(id, d) {
    var stage = hlStageValue(d);
    var pipeline = HL_STAGES.slice(0, 5);
    var current = -1;
    pipeline.forEach(function (s, i) { if (s[0] === stage) current = i; });
    var parts = [];
    pipeline.forEach(function (s, i) {
      var cls = stage === "cold" ? "" : (i < current ? " done" : (i === current ? " now" : ""));
      parts.push('<button type="button" class="hlq-step' + cls + '" data-hlstep="' + id + '" data-stage="' + s[0] + '" aria-label="Move to ' + esc(s[1]) + '">' + esc(s[1]) + "</button>");
      if (i < pipeline.length - 1) parts.push('<span class="hlq-step-line" aria-hidden="true"></span>');
    });
    if (stage === "cold") {
      parts.push('<span class="hlq-step-line" aria-hidden="true"></span><span class="hlq-step now hlq-cold-now">Cold</span>' +
        '<button type="button" class="hlq-park" data-hlrevive="' + id + '">Revive</button>');
    } else {
      parts.push('<span class="hlq-step-line" aria-hidden="true"></span><button type="button" class="hlq-park" data-hlpark="' + id + '">Park as Cold</button>');
    }
    return '<div class="hlq-stepper" aria-label="Lead stage">' + parts.join("") + "</div>";
  }
  function renderHotLeads() {
    renderHomeDash();
    var box = $("ad-hl-list");
    if (!box) return;
    renderHlFilterChips();
    if (!hlLeads.length) {
      box.innerHTML = '<p style="color:var(--faint)">No hot leads yet. When a customer conversation gets serious, add it here with the Add lead button so the whole team can work it.</p>';
      return;
    }
    var visible = hlLeads.filter(function (it) {
      // Pipeline rule (Edwin, 2026-10-16): a record lives in ONE stage at a
      // time. Once a lead converts to a work order (or is promoted into the
      // CRM) it leaves the Hot Leads queue for good.
      if (it.d.convertedWorkOrderId || it.d.customerId) return false;
      return hlFilterOk(it.d) && pgSearchOk(pgListSearch.hotleads, [it.d.name, it.d.service, it.d.address, it.d.contact, it.d.phone, it.d.email, it.d.messengerThread, it.d.notes, it.d.source, hlStageMeta(hlStageValue(it.d))[1], hlAreaLabel(it.d)]);
    });
    // v110: the queue order is Edwin's sort pick (ad-hl-sort, persisted
    // in pgHlSort). "waiting" reproduces the pre-v110 behavior's core
    // (longest idle first); every mode ends in a stable newest-first
    // tie-break.
    visible.sort(function (a, b) {
      function hlNewestFirst(x, y) { return tsMs(y.d.createdAt) - tsMs(x.d.createdAt); }
      if (hlSort === "name" || hlSort === "name-desc") {
        var na = String(a.d.name || "").toLowerCase(), nb = String(b.d.name || "").toLowerCase();
        if (na !== nb) return (na < nb ? -1 : 1) * (hlSort === "name" ? 1 : -1);
        return hlNewestFirst(a, b);
      }
      if (hlSort === "newest") return hlNewestFirst(a, b);
      if (hlSort === "oldest") return -hlNewestFirst(a, b);
      if (hlSort === "waiting") {
        var idleRank = hlIdleMs(b.d) - hlIdleMs(a.d);
        if (idleRank) return idleRank;
        return hlNewestFirst(a, b);
      }
      if (hlSort === "stage") {
        var sa = hlStageMeta(hlStageValue(a.d))[1], sb = hlStageMeta(hlStageValue(b.d))[1];
        if (sa !== sb) return sa < sb ? -1 : 1;
      }
      // "hottest" (default), plus the "stage" tie-break: unseen first,
      // then temperature (hot, warm, cold), then stage heat (booked >
      // quoted > contacted > new > done > cold), then most recently
      // touched first.
      var unseenRank = (a.d.seen ? 1 : 0) - (b.d.seen ? 1 : 0);
      if (unseenRank) return unseenRank;
      var tempRank = hlTempRank(a.d) - hlTempRank(b.d);
      if (tempRank) return tempRank;
      var heatRank = hlStageHeatRank(a.d) - hlStageHeatRank(b.d);
      if (heatRank) return heatRank;
      var touchedRank = tsMs(b.d.updatedAt) - tsMs(a.d.updatedAt);
      if (touchedRank) return touchedRank;
      return hlNewestFirst(a, b);
    });
    box.innerHTML = "";
    if (!visible.length) {
      if (pgListSearch.hotleads.trim()) { box.innerHTML = pgSearchEmptyMsg("leads", pgListSearch.hotleads); return; }
      var labelParts = [];
      if (hlFilter !== "all") labelParts.push(hlFilterLabel(hlFilter).toLowerCase());
      box.innerHTML = '<p style="color:var(--faint)">No ' + esc(labelParts.join(" ")) + ' leads right now.</p>';
      return;
    }
    visible.forEach(function (it) {
      var d = it.d;
      var temp = leadTemp(d);
      var tm = hlTempMeta(temp);
      var idleDays = hlIdleDays(d);
      var idleCls = idleDays >= 7 ? " red" : (idleDays >= 3 ? " amber" : "");
      // v146: show the dedicated phone / email on the card too, when
      // they are not already inside the legacy contact text.
      // v149: a Team Scorecard claim on this lead owns it. The claim
      // comes from the scorecard_claims cache (the source of truth;
      // nothing is written to the lead doc). A signed-in non-admin
      // who is not the claimer gets a restricted card: no contact
      // details, no notes excerpt, no action buttons.
      var scClaim = tscLeadClaim(it.id);
      var scRestricted = tscLeadRestricted(it.id);
      var scName = scClaim ? (scClaim.d.personName || "a team member") : "";
      var cardContact = scRestricted ? "" : [d.contact || "",
        (d.phone && String(d.contact || "").indexOf(d.phone) === -1) ? d.phone : "",
        (d.email && String(d.contact || "").indexOf(d.email) === -1) ? d.email : ""].filter(Boolean).join(" · ");
      var serviceLine = [d.service || "", hlAreaLabel(d), cardContact].filter(Boolean).join(" · ");
      var excerpt = scRestricted ? "" : hlExcerpt(d.notes);
      var photoCount = Array.isArray(d.photos) ? d.photos.length : 0;
      var claim = pgLeadClaim(d);
      var lockedOther = pgLeadLockedByOther(d);
      var cardLocked = lockedOther || scRestricted;
      var claimChip = scClaim
        ? '<span class="pill p-acc" title="Claimed on the Team Scorecard">Claimed by ' + esc(scName) + "</span>"
        : (claim
        ? '<span class="pill p-acc" title="Claimed' + (pgLeadClaimWhen(claim) ? " since " + esc(pgLeadClaimWhen(claim)) : "") + '">🔒 Working: ' + esc(claim.name) + "</span>"
        : '<span class="pill p-open">Open</span>');
      var nameHtml = scRestricted
        ? '<span class="hlq-name">' + (d.seen ? "" : '<span class="hl-dot" title="Unseen"></span>') + esc(d.name || "Lead") + "</span>"
        : '<button type="button" class="hlq-name" data-hldetail="' + it.id + '">' +
          (d.seen ? "" : '<span class="hl-dot" title="Unseen"></span>') + esc(d.name || "Lead") + "</button>";
      // v149: the scorecard claim slot. A claimed lead names its
      // owner; an unclaimed lead offers the Claim button to anyone
      // with a scorecard seat, or explains the seat is missing.
      var scSlot;
      if (scClaim) scSlot = '<span class="hlq-owned">Claimed by ' + esc(scName) + "</span>";
      else if (tscMyPerson()) scSlot = '<button type="button" class="mini hlq-action hlq-action-ghost" data-tscclaimlead="' + it.id + '">Claim</button>';
      else scSlot = '<span class="hlq-owned">Edwin adds you under Team members before you can claim.</span>';
      var row = document.createElement("article");
      row.className = "hlq-card hlq-temp-" + temp;
      row.innerHTML =
        '<div class="hlq-head">' + nameHtml +
          '<span class="pill ' + tm[2] + '">' + esc(tm[1]) + "</span>" + claimChip + "</div>" +
        (serviceLine ? '<div class="hlq-service">' + esc(serviceLine) + (photoCount ? ' <span class="hl-photo-badge" title="Photos on this lead">📷 ' + photoCount + "</span>" : "") + "</div>" : "") +
        (excerpt ? '<p class="hlq-notes">' + esc(excerpt) + "</p>" : "") +
        (cardLocked
          ? '<div class="hlq-stepper" aria-label="Lead stage"><span class="hlq-step now">' + esc(hlStageMeta(hlStageValue(d))[1]) + "</span></div>"
          : hlStepperHtml(it.id, d)) +
        (scRestricted
          ? '<div class="hlq-actions"><span class="hlq-owned">Owned by ' + esc(scName) + "</span></div>"
          : '<div class="hlq-actions">' +
          '<button type="button" class="mini hlq-action hlq-action-primary" data-hlnotes="' + it.id + '">Notes</button>' +
          (lockedOther ? "" :
          '<button type="button" class="mini hlq-action hlq-action-ghost" data-taskfor="hot_lead|' + it.id + '">Task</button>' +
          (d.customerId
            ? '<button type="button" class="mini hlq-action hlq-action-ghost" data-hlviewcustomer="' + d.customerId + '">In CRM \u2713</button>'
            : '<button type="button" class="mini hlq-action hlq-action-ghost" data-hlmakecustomer="' + it.id + '">Add to CRM</button>') +
          '<button type="button" class="mini hlq-action hlq-action-ghost" data-callead="' + it.id + '">Calendar</button>' +
          (d.convertedWorkOrderId
            ? '<button type="button" class="mini hlq-action hlq-action-ghost" disabled>Converted ✓</button>'
            : '<button type="button" class="mini hlq-action hlq-action-ghost" data-hlconvert="' + it.id + '">Convert</button>')) +
          scSlot +
        "</div>") +
        '<div class="hlq-foot"><span class="hlq-idle' + idleCls + '">' + idleDays + 'd since touch</span>' +
          (cardLocked
            ? '<span class="hlq-manage"></span>'
            : '<span class="hlq-manage"><button type="button" class="hlq-manage-btn" data-hledit="' + it.id + '">Edit</button>' +
              (vdCanEdit() ? '<button type="button" class="hlq-manage-btn danger" data-hldel="' + it.id + '">Delete</button>' : "") + '</span>') +
          '<span class="hlq-source">' + esc(d.source || "Other") + "</span></div>";
      box.appendChild(row);
    });
  }
  function hlStageChanged(id, stage) {
    if (!pgLeadGate(hlLeadData(id))) { loadHotLeads(); return; }
    db.collection("hot_leads").doc(id).update({
      stage: stage,
      updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    }).then(function () {
      logActivity("hot_lead_stage");
      // Booked / done leads become CRM customers automatically (once —
      // makeCustomerFromLead no-ops when the lead already has customerId),
      // so the CRM's last-service tracking starts from real pipeline wins.
      if (stage === "booked" || stage === "done") {
        return makeCustomerFromLead(id).catch(function () {}).then(function () { loadHotLeads(); });
      }
      loadHotLeads();
    }).catch(function (e) { alert("Could not move lead: " + (e.message || e)); loadHotLeads(); });
  }

  /* ----- Hot lead claim & lock (v59) ----- */
  // One person works a lead at a time. claimedBy (email), claimedByName
  // and claimedAt (ISO string) live on the hot_leads doc; no claimedBy =
  // unclaimed and open to anyone. While a lead is claimed, only the
  // claimant can work it: stage moves, notes, convert, edit, tasks. The
  // owner (isAdmin) can release anyone's claim from the lead detail, but
  // that is administration, not working the lead.
  function pgLeadClaim(d) {
    if (!d || !d.claimedBy) return null;
    return {
      email: String(d.claimedBy),
      name: d.claimedByName || pgStaffName(d.claimedBy),
      atMs: tsMs(d.claimedAt)
    };
  }
  function pgLeadClaimMine(d) {
    var c = pgLeadClaim(d);
    if (!c || !me) return false;
    return c.email.toLowerCase() === String(me.email || "").toLowerCase();
  }
  function pgLeadLockedByOther(d) {
    var c = pgLeadClaim(d);
    return (c && !pgLeadClaimMine(d)) ? c : null;
  }
  // Central gate for every lead-work handler. True = the signed-in user
  // may work this lead; false = locked by someone else (message shown).
  function pgLeadGate(d) {
    var c = pgLeadLockedByOther(d);
    if (!c) return true;
    alert("This lead is locked by " + c.name + ". Only they can work it. They can release it from the lead, or the owner can release the claim.");
    return false;
  }
  function pgLeadClaimWhen(c) {
    return c && c.atMs ? new Date(c.atMs).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) : "";
  }
  function hlClaimCardHtml(id, d) {
    var c = pgLeadClaim(d);
    if (!c) {
      return '<div class="sr-card"><h4>Claim</h4>' +
        '<p class="sr-faint">Nobody is working this lead yet. Claim it to lock it to you: while you hold it, nobody else on the team can change it.</p>' +
        '<div class="sr-actions"><button class="btn btn-gold btn-sm" type="button" data-hlclaim="' + id + '">Work this lead</button></div></div>';
    }
    if (pgLeadClaimMine(d)) {
      return '<div class="sr-card"><h4>Claim</h4>' +
        '<p><strong>You are working this lead</strong>' + (pgLeadClaimWhen(c) ? " since " + esc(pgLeadClaimWhen(c)) : "") + ".</p>" +
        '<div class="sr-actions"><button class="mini" type="button" data-hlrelease="' + id + '">Release lead</button></div></div>';
    }
    var when = pgLeadClaimWhen(c);
    return '<div class="sr-card"><h4>🔒 Locked</h4>' +
      '<p><strong>Locked by ' + esc(c.name) + "</strong>" + (when ? " since " + esc(when) : "") + ". This lead is view-only for you: only " + esc(c.name) + " can work it.</p>" +
      (isAdmin ? '<div class="sr-actions"><button class="mini" type="button" data-hlrelease="' + id + '">Release claim (owner)</button></div>' : "") +
      "</div>";
  }
  function claimHotLead(id) {
    if (!me) return;
    var ref = db.collection("hot_leads").doc(id);
    ref.get().then(function (snap) {
      if (!snap.exists) return;
      var d = snap.data();
      var c = pgLeadClaim(d);
      if (c && !pgLeadClaimMine(d)) {
        alert("This lead was just claimed by " + c.name + ".");
        loadHotLeads();
        if (hlNoteId === id) openHotLeadNotes(id);
        return;
      }
      return ref.update({
        claimedBy: me.email,
        claimedByName: pgStaffName(me.email),
        claimedAt: new Date().toISOString(),
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      }).then(function () {
        logActivity("Claimed hot lead: " + (d.name || "lead"));
        loadHotLeads();
        if (hlNoteId === id) openHotLeadNotes(id);
      });
    }).catch(function (e) { alert("Could not claim lead: " + (e.message || e)); });
  }
  function releaseHotLead(id) {
    var ref = db.collection("hot_leads").doc(id);
    ref.get().then(function (snap) {
      if (!snap.exists) return;
      var d = snap.data();
      var c = pgLeadClaim(d);
      if (!c) return;
      if (!pgLeadClaimMine(d) && !isAdmin) {
        alert("Only " + c.name + " or the owner can release this claim.");
        return;
      }
      return ref.update({
        claimedBy: firebase.firestore.FieldValue.delete(),
        claimedByName: firebase.firestore.FieldValue.delete(),
        claimedAt: firebase.firestore.FieldValue.delete(),
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      }).then(function () {
        logActivity("Released claim on hot lead: " + (d.name || "lead"));
        loadHotLeads();
        if (hlNoteId === id) openHotLeadNotes(id);
      });
    }).catch(function (e) { alert("Could not release claim: " + (e.message || e)); });
  }

  /* ----- Add / edit lead form ----- */
  function openHotLeadForm(id) {
    if (id && !pgLeadGate(hlLeadData(id))) return;
    hlEditId = id || null;
    var d = null;
    if (id) { for (var i = 0; i < hlLeads.length; i++) if (hlLeads[i].id === id) { d = hlLeads[i].d; break; } }
    d = d || {};
    var srcOpts = HL_SOURCES.map(function (s) {
      return '<option value="' + s + '"' + ((d.source || "Marketplace") === s ? " selected" : "") + ">" + s + "</option>";
    }).join("");
    var stOpts = HL_STAGES.map(function (s) {
      return '<option value="' + s[0] + '"' + ((d.stage || "new") === s[0] ? " selected" : "") + ">" + s[1] + "</option>";
    }).join("");
    var tempOpts = HL_TEMPS.map(function (s) {
      return '<option value="' + s[0] + '"' + (leadTemp(d) === s[0] ? " selected" : "") + ">" + s[1] + "</option>";
    }).join("");
    $("hlFormBody").innerHTML = '<h3 id="hlFormTitle">' + (id ? "Edit lead" : "Add lead") + "</h3>" +
      '<form id="hlForm" class="aform" style="margin-top:10px">' +
      '<label>Name<input type="text" id="hl-f-name" required placeholder="Customer name" value="' + esc(d.name || "") + '"></label>' +
      '<label>Contact<input type="text" id="hl-f-contact" placeholder="Phone, Messenger name, or handle" value="' + esc(d.contact || "") + '"></label>' +
      '<div class="row2"><label>Phone<input type="text" id="hl-f-phone" placeholder="Add phone" value="' + esc(hlLeadPhone(d)) + '"></label>' +
      '<label>Email<input type="email" id="hl-f-email" placeholder="Add email" value="' + esc(hlLeadEmail(d)) + '"></label></div>' +
      '<div class="row2"><label>Source<select id="hl-f-source">' + srcOpts + "</select></label>" +
      '<label>Stage<select id="hl-f-stage">' + stOpts + "</select></label></div>" +
      '<div class="row2"><label>Temperature<select id="hl-f-temp">' + tempOpts + "</select></label>" +
      '<label>Service<input type="text" id="hl-f-service" placeholder="Lawn care, cleanup…" value="' + esc(d.service || "") + '"></label></div>' +
      '<label>Area<input type="text" id="hl-f-area" placeholder="Kendall, Richmond Heights…" value="' + esc(d.area || "") + '"></label>' +
      '<label>Full street address<input type="text" id="hl-f-address" placeholder="123 Main St, Miami, FL 33101" value="' + esc(d.address || "") + '"></label>' +
      '<label>Notes<textarea id="hl-f-notes" rows="3" placeholder="What they asked, what was quoted, what is next…">' + esc(d.notes || "") + "</textarea></label>" +
      '<label>Media links<textarea id="hl-f-media" rows="2" placeholder="One link per line: property videos, shared photo albums, Drive links the customer sent…">' + esc((Array.isArray(d.mediaLinks) ? d.mediaLinks : []).join("\n")) + "</textarea></label>" +
      '<label>Photos<input type="file" id="hl-f-photos" accept="image/*" multiple></label>' +
      '<div class="athumbs" id="hl-photo-preview"></div>' +
      '<p class="aerr hidden" id="hl-f-err"></p>' +
      '<div class="sr-actions"><button class="btn btn-gold" type="submit" id="hl-f-save">' + (id ? "Save changes" : "Add lead") + "</button></div>" +
      "</form>";
    $("hlFormModal").classList.remove("hidden");
    document.body.style.overflow = "hidden";
    $("hlForm").addEventListener("submit", saveHotLead);
    // Photo picking mirrors the work-order form exactly: canvas-compress to
    // max 1600px, JPEG 0.82, collect {filename, mimeType, data} for upload.
    hlPendingPhotos = [];
    var hlPrev = $("hl-photo-preview");
    (Array.isArray(d.photos) ? d.photos : []).forEach(function (u) {
      var im = document.createElement("img"); im.src = u; im.className = "hl-thumb-old"; im.alt = "lead photo";
      hlPrev.appendChild(im);
    });
    $("hl-f-photos").addEventListener("change", function (e) {
      hlPendingPhotos = [];
      hlPrev.querySelectorAll(".hl-thumb-new").forEach(function (n) { n.remove(); });
      Array.prototype.forEach.call(e.target.files, function (f) {
        var img = new Image();
        img.onload = function () {
          var max = 1600, r = Math.min(1, max / Math.max(img.width, img.height));
          var c = document.createElement("canvas");
          c.width = Math.round(img.width * r); c.height = Math.round(img.height * r);
          c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
          var url = c.toDataURL("image/jpeg", 0.82);
          hlPendingPhotos.push({ filename: f.name, mimeType: "image/jpeg", data: url.split(",")[1] });
          var th = document.createElement("img"); th.src = url; th.className = "hl-thumb-new";
          hlPrev.appendChild(th);
        };
        var fr = new FileReader();
        fr.onload = function () { img.src = fr.result; };
        fr.readAsDataURL(f);
      });
    });
  }
  function closeHotLeadForm() {
    $("hlFormModal").classList.add("hidden");
    document.body.style.overflow = "";
    hlEditId = null;
    hlPendingPhotos = [];
  }
  function saveHotLead(e) {
    e.preventDefault();
    var name = $("hl-f-name").value.trim();
    var err = $("hl-f-err"); err.classList.add("hidden");
    if (!name) { err.textContent = "Name is required."; err.classList.remove("hidden"); return; }
    if (hlEditId && !pgLeadGate(hlLeadData(hlEditId))) { err.textContent = "This lead is locked by another team member."; err.classList.remove("hidden"); return; }
    var mediaLinks = $("hl-f-media").value.split(/\n/).map(function (s) { return s.trim(); })
      .filter(function (s) { return !!s; });
    var hlPhoneVal = $("hl-f-phone").value.trim();
    var hlEmailVal = $("hl-f-email").value.trim();
    var fields = {
      name: name,
      contact: $("hl-f-contact").value.trim() || hlPhoneVal || hlEmailVal,
      phone: hlPhoneVal,
      email: hlEmailVal,
      source: $("hl-f-source").value,
      service: $("hl-f-service").value.trim(),
      area: $("hl-f-area").value.trim(),
      address: $("hl-f-address").value.trim(),
      stage: $("hl-f-stage").value,
      temperature: $("hl-f-temp").value,
      notes: $("hl-f-notes").value.trim(),
      mediaLinks: mediaLinks,
      updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    };
    var existingPhotos = [];
    if (hlEditId) {
      var cur = hlLeadData(hlEditId);
      if (cur && Array.isArray(cur.photos)) existingPhotos = cur.photos.slice();
    }
    var btn = $("hl-f-save"); btn.disabled = true;
    // Same photo store the work-order form uses: the compressed JPEGs are
    // POSTed to SITE_CONFIG.photoEndpoint, which returns hosted URLs that
    // land on the doc as `photos: [url, ...]`.
    var endpoint = (window.SITE_CONFIG && window.SITE_CONFIG.photoEndpoint) || "";
    var uploadP = (hlPendingPhotos.length && endpoint)
      ? fetch(endpoint, { method: "POST", mode: "cors", headers: { "Content-Type": "text/plain" },
          body: JSON.stringify({ type: "photo-upload", folder: "work-order-photos", photos: hlPendingPhotos }) })
        .then(function (r) { return r.json(); }).then(function (out) { return out.urls || []; })
      : Promise.resolve([]);
    var p = uploadP.then(function (urls) {
      if (hlEditId) {
        // Keep already-saved photos; append any newly uploaded ones.
        if (urls.length) fields.photos = existingPhotos.concat(urls);
        return db.collection("hot_leads").doc(hlEditId).update(fields).then(function () {
          logActivity("Edited hot lead: " + name);
        });
      }
      fields.photos = urls || [];
      fields.seen = false;
      fields.createdBy = me ? me.email : "";
      fields.createdAt = firebase.firestore.FieldValue.serverTimestamp();
      return db.collection("hot_leads").add(fields).then(function () {
        logActivity("Added hot lead: " + name);
      });
    });
    p.then(function () {
      closeHotLeadForm();
      loadHotLeads();
    }).catch(function (e2) {
      err.textContent = "Could not save: " + (e2.message || e2);
      err.classList.remove("hidden");
    }).finally(function () { btn.disabled = false; });
  }
  function hlLeadData(id) {
    for (var i = 0; i < hlLeads.length; i++) if (hlLeads[i].id === id) return hlLeads[i].d;
    return null;
  }
  var hlAddBtn = $("hl-add");
  if (hlAddBtn) hlAddBtn.addEventListener("click", function () { openHotLeadForm(null); });

  function deleteHotLead(id) {
    // v115 (Edwin, Nov 25, 2026): staff may delete leads and customers,
    // not just the owner. Rules already allowed staff writes here; the
    // dashboard UI was the only gate.
    if (!vdCanEdit()) return;
    var name = "this lead";
    for (var i = 0; i < hlLeads.length; i++) if (hlLeads[i].id === id) { name = hlLeads[i].d.name || name; break; }
    if (!confirm("Delete hot lead " + name + "? This cannot be undone.")) return;
    db.collection("hot_leads").doc(id).delete().then(function () {
      logActivity("Deleted hot lead: " + name);
      loadHotLeads();
      // v122: a delete started from the lead detail view closes it too.
      if (hlNoteId === id) closeHotLeadNotes();
    }).catch(function (e) { alert("Could not delete lead: " + (e.message || e)); });
  }

  /* ----- Calls & notes for a lead (item_notes, entityType "hot_lead") ----- */
  /* ----- Photo manager (v87, Edwin 2026-10-19): per-photo delete + add on
     the lead file, mirrored to the converted work order so the whole
     property record stays together in one place. ----- */
  // v157 part 5 (Natasha approved the sample look on Dec 23,
  // 2026): the site-visit photo timestamp stamp. pgPhotoTakenAt
  // picks the capture time: the file's lastModified when it is
  // plausible (set, and not more than a day in the future), else
  // the moment of selection. pgFormatStampTime renders it as
  // "Dec 23, 2026 · 3:16 PM". pgStampPhotoTime draws it bottom
  // left exactly like the approved sample: white bold sans at
  // 3.2% of the image width, padding 2% of the width, on a subtle
  // semi-transparent black rounded backing with a soft shadow.
  function pgPhotoTakenAt(file) {
    var now = Date.now();
    var lm = file && file.lastModified ? Number(file.lastModified) : 0;
    if (isFinite(lm) && lm > 0 && lm <= now + 24 * 60 * 60 * 1000) return new Date(lm);
    return new Date(now);
  }
  function pgFormatStampTime(d) {
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) +
      " · " + d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  }
  function pgStampPhotoTime(ctx, w, h, when) {
    if (!ctx || !w || !h) return;
    var text = pgFormatStampTime(when || new Date());
    var fontPx = Math.max(12, Math.round(w * 0.032));
    var pad = Math.round(w * 0.02);
    ctx.save();
    try {
      ctx.font = "700 " + fontPx + "px system-ui, -apple-system, \"Segoe UI\", Roboto, Helvetica, Arial, sans-serif";
      var tw = ctx.measureText ? ctx.measureText(text).width : text.length * fontPx * 0.6;
      var bw = Math.ceil(tw + pad * 1.2);
      var bh = Math.ceil(fontPx * 1.7);
      var x = pad, y = h - pad - bh;
      var rad = Math.min(bh / 2, Math.max(4, Math.round(fontPx * 0.45)));
      ctx.shadowColor = "rgba(0, 0, 0, 0.45)";
      ctx.shadowBlur = Math.round(fontPx * 0.35);
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = Math.round(fontPx * 0.06);
      ctx.fillStyle = "rgba(0, 0, 0, 0.55)";
      ctx.beginPath();
      if (typeof ctx.roundRect === "function") ctx.roundRect(x, y, bw, bh, rad);
      else {
        ctx.moveTo(x + rad, y);
        ctx.lineTo(x + bw - rad, y); ctx.quadraticCurveTo(x + bw, y, x + bw, y + rad);
        ctx.lineTo(x + bw, y + bh - rad); ctx.quadraticCurveTo(x + bw, y + bh, x + bw - rad, y + bh);
        ctx.lineTo(x + rad, y + bh); ctx.quadraticCurveTo(x, y + bh, x, y + bh - rad);
        ctx.lineTo(x, y + rad); ctx.quadraticCurveTo(x, y, x + rad, y);
        ctx.closePath();
      }
      ctx.fill();
      ctx.shadowColor = "rgba(0, 0, 0, 0)";
      ctx.shadowBlur = 0;
      ctx.shadowOffsetY = 0;
      ctx.fillStyle = "#ffffff";
      ctx.textBaseline = "middle";
      ctx.fillText(text, x + pad * 0.6, y + bh / 2 + 1);
    } finally { ctx.restore(); }
  }
  function pgCompressPhotoFile(file, opts) {
    // v157 part 5: opts.stamp is opt-in from the site-visit photo
    // intake. v160: the work order photo intakes opt in too (the
    // WO detail Add photos path, via addWoPhotos, and the WO form
    // stamps inline with the same helpers). Every other caller
    // (hot lead photos) passes nothing and keeps the exact
    // pre-v157 behavior, byte for byte.
    var stamp = !!(opts && opts.stamp);
    return new Promise(function (resolve, reject) {
      var img = new Image();
      img.onload = function () {
        try {
          var max = 1600, r = Math.min(1, max / Math.max(img.width, img.height));
          var c = document.createElement("canvas");
          c.width = Math.round(img.width * r); c.height = Math.round(img.height * r);
          var ctx = c.getContext("2d");
          ctx.drawImage(img, 0, 0, c.width, c.height);
          if (stamp) pgStampPhotoTime(ctx, c.width, c.height, pgPhotoTakenAt(file));
          var url = c.toDataURL("image/jpeg", 0.82);
          resolve({ filename: file.name, mimeType: "image/jpeg", data: url.split(",")[1] });
        } catch (e) { reject(e); }
      };
      img.onerror = function () { reject(new Error("Could not read that photo.")); };
      var fr = new FileReader();
      fr.onload = function () { img.src = fr.result; };
      fr.onerror = function () { reject(new Error("Could not read that photo.")); };
      fr.readAsDataURL(file);
    });
  }
  function pgUploadOnePhoto(payload) {
    var endpoint = (window.SITE_CONFIG && window.SITE_CONFIG.photoEndpoint) || "";
    if (!endpoint) return Promise.reject(new Error("Photo upload is not configured."));
    // One photo per POST: the proven reliable pattern (a 9-photo batch
    // timed out against the Apps Script endpoint on 2026-10-19).
    return fetch(endpoint, { method: "POST", mode: "cors", headers: { "Content-Type": "text/plain" },
      body: JSON.stringify({ type: "photo-upload", folder: "work-order-photos", photos: [payload] }) })
      .then(function (r) { return r.json(); })
      .then(function (out) { return (out.urls && out.urls[0]) || null; });
  }
  function pgLeadPhotosHtml(photos, locked, prefix) {
    photos = Array.isArray(photos) ? photos : [];
    var cells = photos.map(function (u) {
      return '<span class="pg-photo-cell">' +
        '<button type="button" class="woq-thumb-btn" data-wophoto="' + esc(woPhotoBigUrl(u)) + '" data-wophotoorig="' + esc(u) + '" aria-label="View photo full size"><img src="' + esc(u) + '" alt="property photo" loading="lazy"></button>' +
        (locked ? "" : '<button type="button" class="pg-photo-x" data-pgphotodel="' + esc(u) + '" aria-label="Remove this photo" title="Remove this photo">×</button>') +
        "</span>";
    }).join("");
    return '<div class="sr-card"><h4>Photos (' + photos.length + ')</h4>' +
      (photos.length ? '<div class="sr-photos">' + cells + "</div>" : '<p class="sr-faint">No photos on this file yet.</p>') +
      (locked ? "" :
        '<div class="pg-photo-tools"><label class="btn btn-ghost btn-sm" for="' + prefix + '-photo-add">Add photos</label>' +
        '<input type="file" id="' + prefix + '-photo-add" accept="image/*" multiple class="hidden">' +
        '<span class="pg-photo-status" id="' + prefix + '-photo-status"></span></div>') +
      "</div>";
  }
  function pgMirrorWoPhotos(leadData, fn) {
    var woId = leadData && leadData.convertedWorkOrderId;
    if (!woId) return Promise.resolve();
    return fn(db.collection("work_orders").doc(woId)).catch(function () { /* mirror is best-effort; the lead is the source of truth */ });
  }
  function pgWireLeadPhotos(box, leadId, leadData, prefix, rerender) {
    if (!box || !leadId) return;
    var status = document.getElementById(prefix + "-photo-status");
    function say(msg) { if (status) status.textContent = msg; }
    box.querySelectorAll("[data-pgphotodel]").forEach(function (b) {
      b.addEventListener("click", function (ev) {
        ev.preventDefault(); ev.stopPropagation();
        var url = b.getAttribute("data-pgphotodel");
        if (!window.confirm("Remove this photo from the file?")) return;
        b.disabled = true; say("Removing...");
        var rm = firebase.firestore.FieldValue.arrayRemove(url);
        db.collection("hot_leads").doc(leadId).update({ photos: rm, updatedAt: firebase.firestore.FieldValue.serverTimestamp() })
          .then(function () { return pgMirrorWoPhotos(leadData, function (ref) { return ref.update({ photos: rm }); }); })
          .then(function () { logActivity("Removed a photo from lead " + ((leadData && leadData.name) || "")); rerender(); })
          .catch(function (e) { say("Could not remove: " + (e.message || e)); b.disabled = false; });
      });
    });
    var input = document.getElementById(prefix + "-photo-add");
    if (input) input.addEventListener("change", function () {
      var files = Array.prototype.slice.call(input.files || []);
      if (!files.length) return;
      input.disabled = true;
      var done = 0, urls = [];
      var chain = Promise.resolve();
      files.forEach(function (f) {
        chain = chain.then(function () {
          say("Uploading " + (done + 1) + " of " + files.length + "...");
          return pgCompressPhotoFile(f).then(pgUploadOnePhoto).then(function (u) { if (u) urls.push(u); done++; });
        });
      });
      chain.then(function () {
        if (!urls.length) throw new Error("No photos uploaded.");
        var un = firebase.firestore.FieldValue.arrayUnion.apply(null, urls);
        return db.collection("hot_leads").doc(leadId).update({ photos: un, updatedAt: firebase.firestore.FieldValue.serverTimestamp() })
          .then(function () { return pgMirrorWoPhotos(leadData, function (ref) { return ref.update({ photos: un }); }); });
      }).then(function () {
        logActivity("Added " + urls.length + " photo(s) to lead " + ((leadData && leadData.name) || ""));
        rerender();
      }).catch(function (e) { say("Could not add: " + (e.message || e)); input.disabled = false; });
    });
  }

  // v133 (Edwin, Dec 7, 2026): notes render like a document, not a
  // data dump. Section headers (an optional emoji plus ALL CAPS words,
  // e.g. "PROPERTY") become bold subheads, bullet and numbered lines
  // become real list rows, "Label: value" lines bold the label, and
  // blank lines space the sections. Everything is escaped first, so
  // note text can never inject markup.
  function fmtNotes(text) {
    var lines = String(text || "").split(/\r?\n/);
    var out = "";
    lines.forEach(function (raw) {
      var line = raw.replace(/\s+$/, "");
      if (!line.trim()) { out += '<div class="pg-note-gap"></div>'; return; }
      var t = line.trim();
      var isHeader = /^(\S+\s+)?[A-Z][A-Z0-9 &/\-']{1,40}$/.test(t) && /[A-Z]{2,}/.test(t) && !/[a-z]/.test(t.replace(/^\S+\s+/, ""));
      if (isHeader) { out += '<div class="pg-note-h">' + esc(t) + "</div>"; return; }
      if (/^•\s+/.test(t)) { out += '<div class="pg-note-li">' + esc(t) + "</div>"; return; }
      if (/^\d+\.\s+/.test(t)) { out += '<div class="pg-note-li">' + esc(t) + "</div>"; return; }
      var m = /^([A-Za-z][A-Za-z /&'-]{1,30}):\s+(.+)$/.exec(t);
      if (m) { out += '<div class="pg-note-p"><strong>' + esc(m[1]) + ":</strong> " + esc(m[2]) + "</div>"; return; }
      out += '<div class="pg-note-p">' + esc(t) + "</div>";
    });
    return '<div class="pg-notes">' + out + "</div>";
  }

  /* ----- Lead contact header (v146, Edwin, Dec 15, 2026) -----
     The top of the lead detail carries one organized, editable
     contact card: customer name, phone, email, property address,
     lead source and the Marketplace thread reference. Phone and
     email often arrive after the lead is created, so every field
     can be filled in or corrected right here and saves to the
     hot_leads record. Field mapping (the fields the records
     already use): name -> name, phone -> phone, email -> email,
     address -> address, source -> source, thread ->
     messengerThread. Older leads keep the phone or email inside
     the legacy combined contact field; the card reads it from
     there, and when that exact value is edited here, contact is
     kept in sync so the list card and Make customer keep seeing
     the same details. */
  function hlLeadPhone(d) {
    if (!d) return "";
    if (d.phone) return String(d.phone);
    var c = String(d.contact || "").trim();
    // A bare phone number sitting in the legacy contact field.
    if (c && !/@/.test(c) && /^[\d\s()+\-.]+$/.test(c) && c.replace(/\D/g, "").length >= 7) return c;
    return "";
  }
  function hlLeadEmail(d) {
    if (!d) return "";
    if (d.email) return String(d.email);
    var c = String(d.contact || "").trim();
    return /@/.test(c) ? c : "";
  }
  function hlContactRow(label, value) {
    return '<p><strong>' + label + ":</strong> " + (value ? esc(value) : '<span class="sr-faint">Not added yet</span>') + "</p>";
  }
  function hlContactCardHtml(id, d, lockedOther) {
    var h = '<div class="sr-card"><h4>Contact details</h4>';
    if (hlContactEditing && !lockedOther) {
      var srcList = HL_SOURCES.concat(["Facebook Page", "Facebook Marketplace"]);
      h += '<div class="aform">' +
        '<label>Customer name<input type="text" id="hlc-name" placeholder="Customer name" value="' + esc(d.name || "") + '"></label>' +
        '<div class="row2"><label>Phone<input type="text" id="hlc-phone" placeholder="Add phone" value="' + esc(hlLeadPhone(d)) + '"></label>' +
        '<label>Email<input type="email" id="hlc-email" placeholder="Add email" value="' + esc(hlLeadEmail(d)) + '"></label></div>' +
        '<label>Property address<input type="text" id="hlc-address" placeholder="Add property address" value="' + esc(d.address || "") + '"></label>' +
        '<div class="row2"><label>Lead source<input type="text" id="hlc-source" list="hlc-source-list" placeholder="Add source" value="' + esc(d.source || "") + '">' +
        '<datalist id="hlc-source-list">' + srcList.map(function (s) { return '<option value="' + esc(s) + '"></option>'; }).join("") + "</datalist></label>" +
        '<label>Marketplace thread<input type="text" id="hlc-thread" placeholder="Add thread reference" value="' + esc(d.messengerThread || "") + '"></label></div>' +
        '<p class="aerr hidden" id="hlc-err"></p>' +
        '<div class="sr-actions"><button class="btn btn-gold btn-sm" type="button" data-hlcsave="' + esc(id) + '">Save contact info</button>' +
        '<button class="mini" type="button" data-hlccancel="' + esc(id) + '">Cancel</button></div></div>';
    } else {
      h += hlContactRow("Name", d.name || "") +
        hlContactRow("Phone", hlLeadPhone(d)) +
        hlContactRow("Email", hlLeadEmail(d)) +
        hlContactRow("Address", d.address || "") +
        hlContactRow("Source", d.source || "") +
        '<p><strong>Marketplace thread:</strong> ' + (d.messengerThread
          ? (/^https?:\/\//i.test(d.messengerThread)
            ? '<a href="' + esc(d.messengerThread) + '" target="_blank" rel="noopener">' + esc(d.messengerThread) + "</a>"
            : esc(d.messengerThread))
          : '<span class="sr-faint">Not added yet</span>') + "</p>" +
        (lockedOther ? "" : '<div class="sr-actions"><button class="mini" type="button" data-hlcedit="' + esc(id) + '">Edit contact info</button></div>');
    }
    return h + "</div>";
  }
  function renderHlContactCard() {
    var slot = $("hlContactCard");
    if (!slot || !hlNoteId || !hlNoteData) return;
    slot.innerHTML = hlContactCardHtml(hlNoteId, hlNoteData, pgLeadLockedByOther(hlNoteData));
    var editBtn = slot.querySelector("[data-hlcedit]");
    if (editBtn) editBtn.addEventListener("click", function () { hlContactEditing = true; renderHlContactCard(); });
    var cancelBtn = slot.querySelector("[data-hlccancel]");
    if (cancelBtn) cancelBtn.addEventListener("click", function () { hlContactEditing = false; renderHlContactCard(); });
    var saveBtn = slot.querySelector("[data-hlcsave]");
    if (saveBtn) saveBtn.addEventListener("click", function () { saveHlContact(hlNoteId); });
  }
  function saveHlContact(id) {
    if (!id || !hlNoteData) return;
    if (!pgLeadGate(hlNoteData)) return;
    var err = $("hlc-err"); if (err) err.classList.add("hidden");
    var name = $("hlc-name").value.trim();
    if (!name) { if (err) { err.textContent = "Name is required."; err.classList.remove("hidden"); } return; }
    var d = hlNoteData;
    var phone = $("hlc-phone").value.trim();
    var email = $("hlc-email").value.trim();
    var fields = {
      name: name,
      phone: phone,
      email: email,
      address: $("hlc-address").value.trim(),
      source: $("hlc-source").value.trim(),
      messengerThread: $("hlc-thread").value.trim(),
      updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    };
    // Keep the legacy combined contact field in sync when it was
    // empty or was simply holding the phone or email being edited.
    var contact = String(d.contact || "");
    var oldPhone = hlLeadPhone(d), oldEmail = hlLeadEmail(d);
    if (!contact) fields.contact = phone || email || "";
    else if (oldPhone && contact === oldPhone) fields.contact = phone;
    else if (oldEmail && contact === oldEmail) fields.contact = email;
    var btn = document.querySelector("[data-hlcsave]");
    if (btn) btn.disabled = true;
    db.collection("hot_leads").doc(id).update(fields).then(function () {
      logActivity("Edited lead contact info: " + name);
      Object.keys(fields).forEach(function (k) { if (k !== "updatedAt") hlNoteData[k] = fields[k]; });
      hlContactEditing = false;
      loadHotLeads();
      openHotLeadNotes(id);
    }).catch(function (e2) {
      if (btn) btn.disabled = false;
      if (err) { err.textContent = "Could not save: " + (e2.message || e2); err.classList.remove("hidden"); }
    });
  }

  function openHotLeadNotes(id) {
    db.collection("hot_leads").doc(id).get().then(function (snap) {
      if (!snap.exists) return;
      var d = snap.data();
      hlNoteId = id; hlNoteData = d; hlOutcome = ""; hlContactEditing = false;
      var st = hlStageMeta(d.stage || "new");
      var tm = hlTempMeta(leadTemp(d));
      var whenMs = tsMs(d.createdAt);
      var photos = Array.isArray(d.photos) ? d.photos : [];
      var mediaLinks = Array.isArray(d.mediaLinks) ? d.mediaLinks : [];
      var convMs = tsMs(d.convertedAt);
      var lockedOther = pgLeadLockedByOther(d);
      var fullDate = function (ms) { return ms ? new Date(ms).toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" }) : "-"; };
      var hlToolsEntity = { label: d.name || "Lead", area: d.area || hlAreaLabel(d), address: d.address || "", service: d.service || "" };
      var h = '<h3 id="hlNoteTitle">' + esc(d.name || "Lead") + "</h3>" +
        '<p class="sr-meta"><span class="pill ' + st[2] + '">' + esc(st[1]) + '</span><span class="pill ' + tm[2] + '">' + esc(tm[1]) + '</span>' +
        // v112: quick temperature set right in the lead detail header
        // (was only in the full edit form). Saves on change via the
        // delegated data-hltemp handler; disabled on locked leads.
        '<select class="pg-temp-sel" data-hltemp="' + esc(id) + '"' + (lockedOther ? " disabled" : "") + ' title="Set lead temperature" style="padding:3px 6px;border:1px solid var(--m-line,#ddd);border-radius:8px;font:inherit;font-size:.8rem;vertical-align:middle">' +
        HL_TEMPS.map(function (t) { return '<option value="' + t[0] + '"' + (leadTemp(d) === t[0] ? " selected" : "") + ">" + t[1] + "</option>"; }).join("") +
        '</select><span class="pg-temp-msg" style="color:#177245;font-size:.8rem;font-weight:600"></span>' +
        '<span class="pill p-acc">' + esc(d.source || "Other") + "</span><span>" +
        esc(d.service || "") + (d.area ? " · " + esc(d.area) : "") + (d.contact ? " · " + esc(d.contact) : "") +
        (d.address ? " · " + esc(d.address) : "") +
        (whenMs ? " · added " + esc(new Date(whenMs).toLocaleDateString([], { month: "short", day: "numeric" })) : "") + "</span></p>" +
        // v146: organized editable contact header (name, phone,
        // email, address, source, Marketplace thread), rendered by
        // renderHlContactCard into this slot.
        '<div id="hlContactCard"></div>' +
        // v122 (Edwin, Dec 1, 2026): a real Delete button inside the lead
        // record itself. Before this, delete lived only as a small text
        // button in the list card footer, so staff working inside the
        // record had no way to remove a dead lead. Same confirm and
        // deleteHotLead path as the list button (delegated data-hldel).
        (vdCanEdit() && !lockedOther
          ? '<div class="sr-actions" style="margin:0 0 12px"><button class="btn btn-ghost btn-sm" type="button" data-hldel="' + id + '" style="border-color:#a33;color:#e88">Delete lead</button></div>'
          : "") +
        hlClaimCardHtml(id, d) +
        pgJobToolsHtml(hlToolsEntity) +
        (d.notes ? '<div class="sr-card"><h4>Lead notes</h4>' + fmtNotes(d.notes) + "</div>" : "") +
        pgLeadPhotosHtml(photos, !!lockedOther, "hl") +
        (mediaLinks.length ? '<div class="sr-card"><h4>Media links (' + mediaLinks.length + ')</h4><p>' +
          mediaLinks.map(function (u, i) {
            if (!/^https?:\/\//i.test(u)) return esc(u);
            var kind = /\.(mp4|mov|webm)(\?|$)/i.test(u) ? "Video" : (/\.(jpe?g|png|gif|webp)(\?|$)/i.test(u) ? "Photo" : "Media");
            return '<a href="' + esc(u) + '" target="_blank" rel="noopener">' + kind + " link " + (i + 1) + "</a>";
          }).join("<br>") + "</p></div>" : "") +
        '<div class="sr-card"><h4>History</h4>' +
        '<p><strong>Added:</strong> ' + esc(fullDate(whenMs)) + (d.createdBy ? " by " + esc(d.createdBy) : "") + '</p>' +
        '<p><strong>Stage:</strong> ' + esc(st[1]) + '</p>' +
        '<p><strong>Temperature:</strong> ' + esc(tm[1]) + '</p>' +
        '<p><strong>Photos:</strong> ' + photos.length + ' · <strong>Media links:</strong> ' + mediaLinks.length + '</p>' +
        (d.convertedWorkOrderId
          ? '<p><strong>Quote request:</strong> converted' + (convMs ? " " + esc(fullDate(convMs)) : "") + '</p>' +
            '<div class="sr-actions"><button class="mini" type="button" data-hlviewwo="' + id + '">Open work order</button></div>'
          : (lockedOther ? "" : '<div class="sr-actions"><button class="mini" type="button" data-hlconvert="' + id + '">Convert to work order</button></div>')) +
        (d.customerId
          ? '<p style="margin-top:8px"><strong>Customer:</strong> CRM record on file</p>' +
            '<div class="sr-actions"><button class="mini" type="button" data-hlviewcustomer="' + esc(d.customerId) + '">Open customer record</button></div>'
          : (lockedOther ? "" : '<div class="sr-actions" style="margin-top:8px"><button class="mini" type="button" data-hlmakecustomer="' + id + '">Make customer</button></div>')) +
        "</div>" +
        (lockedOther
          ? '<div class="sr-card"><h4>Calls & notes</h4>' +
            '<p class="sr-faint">🔒 ' + esc(lockedOther.name) + ' is working this lead. The call history below is view-only.</p>' +
            '<div class="sr-comments" id="hlnNotes" style="margin-top:14px"></div></div>'
          : '<div class="sr-card"><h4>Calls & notes</h4>' +
        '<p class="sr-faint">Log every call and update here. Notes are a permanent team record with your name and the time on them.</p>' +
        '<div class="outcome-grid" id="hlOutcomes">' +
        CALL_OUTCOMES.map(function (o) {
          return '<button type="button" class="outcome-btn" data-hloutcome="' + o[0] + '">' + o[1] + "</button>";
        }).join("") + "</div>" +
        '<div class="note-form"><label>Notes<textarea id="hlnText" rows="3" placeholder="What happened on the call, what they said, what is next…"></textarea></label>' +
        '<label>Follow-up date (optional)<input type="date" id="hlnFollow"></label></div>' +
        '<div class="sr-actions"><button class="btn btn-gold btn-sm" id="hlnSave" type="button">Save call / note</button></div>' +
        '<p class="aok hidden" id="hlnOk" style="margin-top:10px">Saved.</p>' +
        '<p class="aerr hidden" id="hlnErr" style="margin-top:10px"></p>' +
        '<div class="sr-comments" id="hlnNotes" style="margin-top:14px"></div></div>');
      var box = $("hlNoteBody");
      box.innerHTML = h;
      renderHlContactCard();
      box.querySelectorAll("[data-hloutcome]").forEach(function (b) {
        b.addEventListener("click", function () {
          hlOutcome = hlOutcome === b.getAttribute("data-hloutcome") ? "" : b.getAttribute("data-hloutcome");
          box.querySelectorAll("[data-hloutcome]").forEach(function (x) {
            x.classList.toggle("active", x.getAttribute("data-hloutcome") === hlOutcome);
          });
        });
      });
      var hlnSaveBtn = $("hlnSave");
      if (hlnSaveBtn) hlnSaveBtn.addEventListener("click", saveHotLeadNote);
      wireJobTools(box, hlToolsEntity, function () { closeHotLeadNotes(); });
      if (!lockedOther) pgWireLeadPhotos(box, id, d, "hl", function () { openHotLeadNotes(id); });
      $("hlNoteModal").classList.remove("hidden");
      document.body.style.overflow = "hidden";
      loadItemNotes("hot_lead", id, $("hlnNotes"));
    });
  }
  function closeHotLeadNotes() {
    $("hlNoteModal").classList.add("hidden");
    document.body.style.overflow = "";
    hlNoteId = null; hlNoteData = null; hlOutcome = ""; hlContactEditing = false;
  }
  function saveHotLeadNote() {
    if (!hlNoteId) return;
    if (!pgLeadGate(hlNoteData)) return;
    var text = $("hlnText").value.trim();
    var err = $("hlnErr"); err.classList.add("hidden");
    if (!hlOutcome && !text) { err.textContent = "Pick a call outcome or write a note first."; err.classList.remove("hidden"); return; }
    var btn = $("hlnSave"); btn.disabled = true;
    var label = (hlNoteData && hlNoteData.name) || "Lead";
    saveItemNote({
      entityType: "hot_lead", entityId: hlNoteId, entityLabel: label,
      kind: hlOutcome ? "call" : "note", outcome: hlOutcome, text: text,
      followUpOn: $("hlnFollow").value || null
    }).then(function () {
      logActivity((hlOutcome ? "Logged a call (" + outcomeLabel(hlOutcome) + ") with lead " : "Added a note on lead ") + label);
      $("hlnOk").classList.remove("hidden");
      $("hlnText").value = ""; $("hlnFollow").value = "";
      hlOutcome = "";
      document.querySelectorAll("[data-hloutcome]").forEach(function (x) { x.classList.remove("active"); });
      loadItemNotes("hot_lead", hlNoteId, $("hlnNotes"));
      loadFollowUps();
    }).catch(function (e) {
      err.textContent = "Could not save: " + (e.message || e);
      err.classList.remove("hidden");
    }).finally(function () { btn.disabled = false; });
  }

  /* ----- Convert a lead into a work order ----- */
  // Creates a work_orders doc with kind "quote_request" through the exact
  // same doc shape the work-order create form saves (see the ad-woform
  // submit handler), carrying the lead's photos (same hosted URL strings),
  // videos (from the lead's mediaLinks), details and contact info.
  // vendorNotifyPending stays false at convert time: notifying vendors is
  // now a separate, explicit step on the work order — staff pick a target
  // and review an exact preview before anything is queued (see woSendHtml
  // / openWoSendPreview below).
  function gotoWorkOrders() {
    var btn = document.querySelector('#pgNavDrawer [data-atab="work"]');
    if (btn) btn.click();
  }
  function openHotLeadConvert(id) {
    var d = hlLeadData(id);
    if (!d || d.convertedWorkOrderId) return;
    if (!pgLeadGate(d)) return;
    hlConvertId = id;
    var links = Array.isArray(d.mediaLinks) ? d.mediaLinks : [];
    var photos = Array.isArray(d.photos) ? d.photos : [];
    var catOpts = HL_WO_CATEGORIES.map(function (c) {
      return '<option value="' + c + '"' + ((d.service || "").toLowerCase() === c.toLowerCase() ? " selected" : "") + ">" + c + "</option>";
    }).join("");
    var det = [];
    if (d.notes) det.push(d.notes);
    if (links.length) det.push("Media links:\n" + links.join("\n"));
    if (d.contact) det.push("Contact: " + d.contact);
    if (d.address) det.push("Address: " + d.address);
    // Same assignment options loadVendorOptions() built for the WO form:
    // "broadcast" plus one option per non-archived vendor (value = vendor id).
    var assignHtml = $("wo-assign") ? $("wo-assign").innerHTML
      : '<option value="broadcast">All vendors (broadcast)</option>';
    $("hlConvertBody").innerHTML = '<h3 id="hlConvertTitle">Convert to work order</h3>' +
      '<p class="sr-faint" style="margin-top:6px">Creates a work order for ' + esc(d.name || "this lead") +
      ' with everything saved on the lead attached: photos, media links, contact info and notes. Vendors are not notified yet: sending it out is a separate step on the work order when you are ready.</p>' +
      '<form id="hlConvertForm" class="aform" style="margin-top:10px">' +
      '<label>Title<input type="text" id="hl-cv-title" required value="' + esc((d.name || "Lead") + " - " + (d.service || "Service")) + '"></label>' +
      '<div class="row2"><label>Category<select id="hl-cv-category">' + catOpts + "</select></label>" +
      '<label>Area<input type="text" id="hl-cv-area" value="' + esc(d.area || "") + '"></label></div>' +
      '<label>Address<input type="text" id="hl-cv-address" value="' + esc(d.address || "") + '"></label>' +
      '<label>Details<textarea id="hl-cv-details" rows="5">' + esc(det.join("\n\n")) + "</textarea></label>" +
      '<div class="row2"><label>Pay (optional)<input type="text" id="hl-cv-pay" placeholder="$280 or per job"></label>' +
      '<label>Send to<select id="hl-cv-assign">' + assignHtml + "</select></label></div>" +
      (photos.length ? '<label>Photos from the lead (' + photos.length + ')</label><div class="athumbs">' +
        photos.map(function (u) { return '<img src="' + esc(u) + '" alt="lead photo">'; }).join("") + "</div>" : "") +
      '<p class="aerr hidden" id="hl-cv-err"></p>' +
      '<div class="sr-actions"><button class="btn btn-gold" type="submit" id="hl-cv-save">Create work order</button></div>' +
      "</form>";
    $("hlConvertModal").classList.remove("hidden");
    document.body.style.overflow = "hidden";
    $("hlConvertForm").addEventListener("submit", submitHotLeadConvert);
  }
  function closeHotLeadConvert() {
    $("hlConvertModal").classList.add("hidden");
    if ($("hlNoteModal").classList.contains("hidden") && $("hlFormModal").classList.contains("hidden")) {
      document.body.style.overflow = "";
    }
    hlConvertId = null;
  }
  function submitHotLeadConvert(e) {
    e.preventDefault();
    if (!hlConvertId) return;
    var d = hlLeadData(hlConvertId);
    if (!d) return;
    if (!pgLeadGate(d)) return;
    var err = $("hl-cv-err"); err.classList.add("hidden");
    var title = $("hl-cv-title").value.trim();
    if (!title) { err.textContent = "Title is required."; err.classList.remove("hidden"); return; }
    var assignVal = $("hl-cv-assign").value;
    var btn = $("hl-cv-save"); btn.disabled = true; btn.textContent = "Creating...";
    var leadId = hlConvertId, leadName = d.name || "lead";
    // Doc shape mirrors the work-order create form's save() exactly, plus
    // the lead link (sourceLeadId/sourceLeadName), the street address the
    // calendar bridge already reads (w.address), and the notify flag.
    var wo = {
      title: title,
      kind: "quote_request",
      category: $("hl-cv-category").value,
      area: $("hl-cv-area").value.trim(),
      details: $("hl-cv-details").value.trim(),
      pay: $("hl-cv-pay").value.trim(),
      // Conversions start PRIVATE (Edwin, 2026-10-16): no vendor sees a
      // work order until the office sends it (Preview & send stamps
      // broadcast from the chosen target) or posts it as available work.
      broadcast: false,
      vendorId: assignVal === "broadcast" ? null : assignVal,
      vendorBusiness: null,
      status: "open",
      photos: (Array.isArray(d.photos) ? d.photos : []).slice(),
      videos: (Array.isArray(d.mediaLinks) ? d.mediaLinks : []).slice(),
      address: $("hl-cv-address").value.trim(),
      sourceLeadId: leadId,
      sourceLeadName: leadName,
      vendorNotifyPending: false,
      vendorNotifyTarget: assignVal === "broadcast" ? "broadcast" : assignVal,
      createdBy: me ? me.email : "",
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    };
    if (wo.vendorId) {
      var opt = $("hl-cv-assign").selectedOptions[0];
      if (opt) wo.vendorBusiness = opt.textContent.split(" - ")[0];
    }
    geocodeAddress(wo.address).then(function (g) {
      if (g) { wo.propertyLat = g.lat; wo.propertyLng = g.lng; }
      return addWorkOrderWithTicket(wo);
    }).then(function (ref) {
      return db.collection("hot_leads").doc(leadId).update({
        stage: "quoted",
        convertedWorkOrderId: ref.id,
        convertedAt: firebase.firestore.FieldValue.serverTimestamp(),
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      });
    }).then(function () {
      logActivity("Converted hot lead " + leadName + " to work order");
      $("hlConvertBody").innerHTML = '<h3>Work order created ✓</h3>' +
        '<p style="margin-top:8px">The work order for ' + esc(leadName) +
        ' is ready with the lead photos and details attached. Vendors have not been notified yet: open the work order and use "Send to vendors" when it is ready to go out. The lead is now at the Quoted stage with the full history kept.</p>' +
        '<div class="sr-actions" style="margin-top:14px">' +
        '<button class="btn btn-gold btn-sm" type="button" id="hl-cv-view">Open work orders</button>' +
        '<button class="btn btn-ghost btn-sm" type="button" id="hl-cv-done">Done</button></div>';
      $("hl-cv-view").addEventListener("click", function () {
        closeHotLeadConvert(); closeHotLeadNotes(); gotoWorkOrders();
      });
      $("hl-cv-done").addEventListener("click", function () {
        var reopen = leadId;
        closeHotLeadConvert();
        loadHotLeads();
        if (!$("hlNoteModal").classList.contains("hidden")) openHotLeadNotes(reopen);
      });
      loadHotLeads();
      loadWorkOrders();
    }).catch(function (e2) {
      err.textContent = "Could not convert: " + (e2.message || e2);
      err.classList.remove("hidden");
    }).finally(function () {
      var b = $("hl-cv-save");
      if (b) { b.disabled = false; b.textContent = "Create work order"; }
    });
  }

  /* ----- Notification bell -----
     Two-stage items (Edwin, 2026-11-06): the first tap on a bell
     item expands it in place with the lead's details; the "Open
     lead" button inside the expanded view is what navigates (via
     markLeadSeen). Tapping the header of an expanded item just
     collapses it again. Same expand-first pattern he asked for on
     phone push notifications. */
  function bellStageLabel(key) {
    for (var i = 0; i < HL_STAGES.length; i++) if (HL_STAGES[i][0] === key) return HL_STAGES[i][1];
    return key || "";
  }
  function bellTempLabel(key) {
    for (var i = 0; i < HL_TEMPS.length; i++) if (HL_TEMPS[i][0] === key) return HL_TEMPS[i][1];
    return "";
  }
  function renderBellPanel() {
    var list = $("pgBellList");
    if (!list) return;
    var unseen = hlLeads.filter(function (it) { return !it.d.seen; });
    if (!unseen.length) {
      list.innerHTML = '<p class="pg-bell-empty">No new leads. You are all caught up.</p>';
      return;
    }
    list.innerHTML = "";
    unseen.forEach(function (it) {
      var d = it.d;
      var wrap = document.createElement("div");
      wrap.className = "pg-bell-item";
      var rows = [];
      if (d.address) rows.push(["Address", d.address]);
      if (d.contact) rows.push(["Contact", d.contact]);
      if (d.source) rows.push(["Source", d.source]);
      var st = bellStageLabel(d.stage); if (st) rows.push(["Stage", st]);
      // v112: temperature is a quick-set control here, not read-only
      // text: a color pill plus a Hot/Warm/Cold select that saves on
      // change (delegated handler, data-hltemp). Disabled when the
      // lead is locked by another team member.
      var tmBell = hlTempMeta(leadTemp(d));
      var tempRowHtml = '<div class="pg-bell-row"><span>Temperature</span>' +
        '<span style="display:inline-flex;gap:6px;align-items:center">' +
        '<span class="pill ' + tmBell[2] + '">' + esc(tmBell[1]) + "</span>" +
        '<select class="pg-temp-sel" data-hltemp="' + esc(it.id) + '"' + (pgLeadLockedByOther(d) ? " disabled" : "") +
        ' style="padding:4px 6px;border:1px solid var(--m-line,#ddd);border-radius:8px;font:inherit;font-size:.82rem">' +
        HL_TEMPS.map(function (t) { return '<option value="' + t[0] + '"' + (leadTemp(d) === t[0] ? " selected" : "") + ">" + t[1] + "</option>"; }).join("") +
        '</select><span class="pg-temp-msg" style="color:#177245;font-size:.8rem;font-weight:600"></span></span></div>';
      var ph = (d.photos || []).length, vd = (d.mediaLinks || []).length;
      if (ph || vd) rows.push(["Media", (ph ? ph + " photo" + (ph === 1 ? "" : "s") : "") + (ph && vd ? " · " : "") + (vd ? vd + " video" + (vd === 1 ? "" : "s") : "")]);
      var rowsHtml = rows.map(function (r) {
        return '<div class="pg-bell-row"><span>' + esc(r[0]) + '</span><strong>' + esc(r[1]) + '</strong></div>';
      }).join("");
      var notesHtml = d.notes ? '<p class="pg-bell-notes">' + esc(hlExcerpt(d.notes)) + '</p>' : "";
      wrap.innerHTML =
        '<div class="pg-bell-head"><div class="pg-bell-main"><strong>' + esc(d.name || "Lead") + '</strong><small>' +
          esc(d.service || "") + (d.area ? " · " + esc(d.area) : "") + " · " + esc(timeAgo(tsMs(d.createdAt))) + '</small></div>' +
          '<span class="pg-bell-chev" aria-hidden="true">▾</span></div>' +
        '<div class="pg-bell-detail hidden">' + rowsHtml + tempRowHtml + notesHtml +
          '<button type="button" class="pg-bell-open">Open lead →</button></div>';
      var detail = wrap.querySelector(".pg-bell-detail");
      wrap.querySelector(".pg-bell-head").addEventListener("click", function () {
        var willOpen = detail.classList.contains("hidden");
        var all = list.querySelectorAll(".pg-bell-detail");
        for (var i = 0; i < all.length; i++) all[i].classList.add("hidden");
        var chevs = list.querySelectorAll(".pg-bell-chev");
        for (var j = 0; j < chevs.length; j++) chevs[j].classList.remove("open");
        if (willOpen) {
          detail.classList.remove("hidden");
          wrap.querySelector(".pg-bell-chev").classList.add("open");
        }
      });
      wrap.querySelector(".pg-bell-open").addEventListener("click", function (ev) {
        ev.stopPropagation();
        markLeadSeen(it.id);
      });
      list.appendChild(wrap);
    });
  }
  function setBellOpen(open) {
    var p = $("pgBellPanel");
    if (p) p.classList.toggle("hidden", !open);
  }
  function bellIsOpen() {
    var p = $("pgBellPanel");
    return !!(p && !p.classList.contains("hidden"));
  }
  var bellBtn = $("pgBell");
  if (bellBtn) bellBtn.addEventListener("click", function () {
    if (!bellIsOpen()) renderBellPanel();
    setBellOpen(!bellIsOpen());
  });
  var bellAllBtn = $("pgBellAll");
  if (bellAllBtn) bellAllBtn.addEventListener("click", function () { markAllLeadsSeen(); });
  document.addEventListener("click", function (e) {
    if (!bellIsOpen()) return;
    var wrap = document.querySelector(".pg-bell-wrap");
    if (wrap && !wrap.contains(e.target)) setBellOpen(false);
  });
  function markLeadSeen(id) {
    db.collection("hot_leads").doc(id).update({
      seen: true,
      updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    }).then(function () {
      loadHotLeads();
    }).catch(function () {});
    setBellOpen(false);
    var btn = document.querySelector('#pgNavDrawer [data-atab="hotleads"]');
    if (btn) btn.click();
    // Edwin's rule: a notification click opens the exact record it is
    // about, so the bell item opens this lead, not just the list.
    openHotLeadNotes(id);
  }
  function markAllLeadsSeen() {
    var unseen = hlLeads.filter(function (it) { return !it.d.seen; });
    if (!unseen.length) { setBellOpen(false); return; }
    var batch = db.batch();
    unseen.forEach(function (it) {
      batch.update(db.collection("hot_leads").doc(it.id), {
        seen: true,
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      });
    });
    batch.commit().then(function () {
      logActivity("Marked all hot leads seen");
      setBellOpen(false);
      loadHotLeads();
    }).catch(function () {});
  }

  /* ---------- CRM: customers ---------- */
  // One record per real customer, promoted from hot leads (button on the
  // lead, or automatically when a lead is booked/done) or added by hand.
  // lastServiceAt is the field the team works from: it drives the card's
  // big "Last service" line and the days-since chip behind the
  // annual-contract push. Notes reuse the item_notes plumbing with
  // entityType "customer". NOTE: this is the staff CRM collection; the
  // portal's per-user docs live in the same collection keyed by uid and
  // are never listed here (they carry no name/createdBy CRM shape and the
  // list query below only renders docs the CRM created — see leadId /
  // createdBy fields — plus any staff-added records).
  var custRows = []; // cached { id, d } rows from the last loadCustomers()
  var custId = null, custData = null, custOutcome = "";
  var custTlSort = "new", custHistSort = "new", custTaskSort = "due";
  var custTlEvs = null, custHistFound = null;
  var custVisitRows = {}; // "woId:visitIndex" -> { wid, entry } for the service-history visit rows (v56)
  var custEditId = null;
  // Customers filter panel state (slide-over, applies live). quick is a
  // single preset; sources is a list of source keys ("__none__" = blank
  // source); the rest are single-pick buckets. custSort orders the list.
  var custFilters = { quick: "all", sources: [], lastService: "any", jobs: "any", annual: "any" };
  var custSort = "recent_service";
  var custHotLeads = []; // hot_leads data cached by loadCustomers() for the numbers strip

  function custLastMs(d) { return tsMs(d && d.lastServiceAt); }
  function custDaysSince(d) {
    var ms = custLastMs(d);
    return ms ? Math.floor((Date.now() - ms) / 86400000) : null;
  }
  // Win-back: serviced before, 30+ days since, and no signed annual
  // contract. Annual-contract-ready is the narrower slice the per-card
  // gold chip flags: 30+ days since service and contract still "none".
  function custIsWinBack(d) {
    var days = custDaysSince(d);
    return days != null && days >= 30 && (d.annualContract || "none") !== "signed";
  }
  function custIsAnnualReady(d) {
    var days = custDaysSince(d);
    return days != null && days >= 30 && (d.annualContract || "none") === "none";
  }
  function custContactLine(d) {
    if (!d) return "";
    if (d.contact) return d.contact;
    return [d.phone || "", d.email || ""].filter(Boolean).join(" · ");
  }
  function custRowData(id) {
    for (var i = 0; i < custRows.length; i++) if (custRows[i].id === id) return custRows[i].d;
    return null;
  }

  function loadCustomers() {
    var box = $("ad-cust-list");
    if (!box) return;
    function renderFromCache() {
      var qs = liveCache["cust"];
      if (!qs) return;
      custRows = [];
      qs.forEach(function (doc) {
        var d = doc.data();
        // CRM records only: portal profile docs (keyed by uid, no CRM
        // fields) are skipped so the list stays a clean customer book.
        if (!d || (!d.name && !d.leadId && !d.createdBy)) return;
        custRows.push({ id: doc.id, d: d });
      });
      // Most recently serviced first; never-serviced at the bottom.
      custRows.sort(function (a, b) {
        var am = custLastMs(a.d), bm = custLastMs(b.d);
        if (am && bm) return bm - am;
        if (am) return -1;
        if (bm) return 1;
        return tsMs(b.d.createdAt) - tsMs(a.d.createdAt);
      });
      // A live read of hot_leads feeds the numbers strip on this page
      // (leads this month, top source, lead -> job conversion). Best
      // effort: if it has not landed yet, the strip just shows the
      // customer counts.
      custHotLeads = [];
      var hqs = liveCache["custhl"];
      if (hqs) hqs.forEach(function (doc) { custHotLeads.push(doc.data()); });
      renderCustomers();
      renderHomeDash();
    }
    liveOn("custhl", db.collection("hot_leads").limit(500), function () { renderFromCache(); }, function () { renderFromCache(); });
    liveOn("cust", db.collection("customers").limit(200), function () { renderFromCache(); }, function () {
      box.innerHTML = '<p style="color:var(--faint)">CRM could not load yet. The database rules update may still need to be published.</p>';
    });
  }

  /* ----- Customers page: numbers strip + win-back filters ----- */
  function renderCustStats() {
    var box = $("ad-cust-stats");
    if (!box) return;
    var repeats = 0;
    custRows.forEach(function (it) { if ((it.d.totalJobs || 0) >= 2) repeats++; });
    var nowD = new Date();
    var leadsMonth = 0, converted = 0;
    var srcCounts = {}, srcOrder = [];
    custHotLeads.forEach(function (d) {
      var ms = tsMs(d && d.createdAt);
      if (ms) {
        var cd = new Date(ms);
        if (cd.getFullYear() === nowD.getFullYear() && cd.getMonth() === nowD.getMonth()) leadsMonth++;
      }
      if (d && d.convertedWorkOrderId) converted++;
      var src = (d && d.source) || "Other";
      if (!(src in srcCounts)) { srcCounts[src] = 0; srcOrder.push(src); }
      srcCounts[src]++;
    });
    // Top source renders name and count on separate lines (the .vsrc
    // class shrinks the name) so a long source like "Marketplace" can
    // never overflow its tile on a phone.
    var topName = "—", topCount = "";
    if (custHotLeads.length) {
      var best = "";
      srcOrder.forEach(function (s) { if (!best || srcCounts[s] > srcCounts[best]) best = s; });
      topName = best;
      topCount = srcCounts[best] + (srcCounts[best] === 1 ? " lead" : " leads");
    }
    var conv = custHotLeads.length ? Math.round(100 * converted / custHotLeads.length) + "%" : "—";
    box.innerHTML = '<section class="astats">' +
      '<div class="astat"><div class="l">Total customers</div><div class="v">' + custRows.length + "</div></div>" +
      '<div class="astat"><div class="l">Repeat customers</div><div class="v">' + repeats + "</div></div>" +
      '<div class="astat"><div class="l">Leads this month</div><div class="v">' + leadsMonth + "</div></div>" +
      '<div class="astat"><div class="l">Top source</div><div class="v vsrc">' + esc(topName) + '</div>' + (topCount ? '<div class="vsub">' + esc(topCount) + "</div>" : "") + "</div>" +
      '<div class="astat"><div class="l">Lead → job conversion</div><div class="v">' + conv + "</div></div></section>";
  }
  /* ----- Customers filter toolbar + slide-over panel ----- */
  var CUST_SORTS = [
    ["recent_service", "Sort: Recent service"],
    ["longest_waiting", "Sort: Longest waiting"],
    ["name", "Sort: Name A–Z"],
    ["most_jobs", "Sort: Most jobs"],
    ["newest", "Sort: Newest added"]
  ];
  function custActiveFilterCount() {
    var n = 0;
    if (custFilters.quick !== "all") n++;
    n += custFilters.sources.length;
    if (custFilters.lastService !== "any") n++;
    if (custFilters.jobs !== "any") n++;
    if (custFilters.annual !== "any") n++;
    return n;
  }
  function renderCustToolbar(visibleCount) {
    var wrap = $("ad-cust-filters");
    if (!wrap) return;
    var n = custActiveFilterCount();
    var opts = CUST_SORTS.map(function (s) {
      return '<option value="' + s[0] + '"' + (custSort === s[0] ? " selected" : "") + ">" + s[1] + "</option>";
    }).join("");
    wrap.innerHTML =
      '<button type="button" class="btn btn-ghost btn-sm" id="cust-filters-btn">Filters' +
        (n ? ' <span class="cust-fbtn-cnt">' + n + "</span>" : "") + "</button>" +
      '<select id="ad-cust-sort" class="cust-sort-sel" aria-label="Sort customers">' + opts + "</select>" +
      '<span class="cust-res-count">' +
        (visibleCount === custRows.length
          ? visibleCount + (visibleCount === 1 ? " customer" : " customers")
          : visibleCount + " of " + custRows.length + " customers") + "</span>";
    $("cust-filters-btn").addEventListener("click", openCustFilterPanel);
    $("ad-cust-sort").addEventListener("change", function () {
      custSort = this.value;
      renderCustomers();
    });
  }
  function custSourceKey(d) {
    var src = ((d && d.source) || "").trim();
    return src || "__none__";
  }
  function custMatchesFilters(d) {
    // Quick preset first (win-back / annual reuse the card predicates).
    if (custFilters.quick === "winback" && !custIsWinBack(d)) return false;
    if (custFilters.quick === "annual" && !custIsAnnualReady(d)) return false;
    if (custFilters.quick === "never" && custLastMs(d)) return false;
    if (custFilters.quick === "nojobs" && (d.totalJobs || 0) > 0) return false;
    // Source: any checked = the customer's source must be among them.
    if (custFilters.sources.length && custFilters.sources.indexOf(custSourceKey(d)) === -1) return false;
    // Last service window, by whole days since lastServiceAt.
    var days = custDaysSince(d);
    if (custFilters.lastService === "w30" && (days == null || days > 30)) return false;
    if (custFilters.lastService === "d31_60" && (days == null || days < 31 || days > 60)) return false;
    if (custFilters.lastService === "d60plus" && (days == null || days <= 60)) return false;
    if (custFilters.lastService === "never" && days != null) return false;
    // Jobs buckets.
    var jobs = d.totalJobs || 0;
    if (custFilters.jobs === "0" && jobs !== 0) return false;
    if (custFilters.jobs === "1" && jobs !== 1) return false;
    if (custFilters.jobs === "2plus" && jobs < 2) return false;
    // Annual contract status.
    if (custFilters.annual !== "any" && (d.annualContract || "none") !== custFilters.annual) return false;
    return true;
  }
  function custSortRows(rows) {
    var arr = rows.slice();
    if (custSort === "longest_waiting") {
      // Follow-up gold first: never-serviced, then longest since service.
      arr.sort(function (a, b) {
        var am = custLastMs(a.d), bm = custLastMs(b.d);
        if (!am && !bm) return tsMs(b.d.createdAt) - tsMs(a.d.createdAt);
        if (!am) return -1;
        if (!bm) return 1;
        return am - bm;
      });
    } else if (custSort === "name") {
      arr.sort(function (a, b) { return String(a.d.name || "").localeCompare(String(b.d.name || "")); });
    } else if (custSort === "most_jobs") {
      arr.sort(function (a, b) {
        return ((b.d.totalJobs || 0) - (a.d.totalJobs || 0)) || ((custLastMs(b.d) || 0) - (custLastMs(a.d) || 0));
      });
    } else if (custSort === "newest") {
      arr.sort(function (a, b) { return tsMs(b.d.createdAt) - tsMs(a.d.createdAt); });
    } else { // recent_service: newest service first, never-serviced last
      arr.sort(function (a, b) {
        var am = custLastMs(a.d), bm = custLastMs(b.d);
        if (am && bm) return bm - am;
        if (am) return -1;
        if (bm) return 1;
        return tsMs(b.d.createdAt) - tsMs(a.d.createdAt);
      });
    }
    return arr;
  }
  function syncCustFilterPanel() {
    var panel = $("custFilterPanel");
    if (!panel) return;
    var setRadio = function (name, val) {
      var inputs = panel.querySelectorAll('input[name="' + name + '"]');
      for (var i = 0; i < inputs.length; i++) inputs[i].checked = inputs[i].value === val;
    };
    setRadio("cust-quick", custFilters.quick);
    setRadio("cust-lastsvc", custFilters.lastService);
    setRadio("cust-jobsf", custFilters.jobs);
    setRadio("cust-annualf", custFilters.annual);
    var boxes = panel.querySelectorAll("input[data-custsrc]");
    for (var j = 0; j < boxes.length; j++) boxes[j].checked = custFilters.sources.indexOf(boxes[j].dataset.custsrc) !== -1;
  }
  function refreshCustFilterPanel() {
    // Counts for the quick views + the dynamic source checkbox list,
    // rebuilt from the loaded customers every time the panel opens.
    var counts = { all: custRows.length, winback: 0, annual: 0, never: 0, nojobs: 0 };
    var srcMap = {}, srcOrder = [];
    custRows.forEach(function (it) {
      var d = it.d;
      if (custIsWinBack(d)) counts.winback++;
      if (custIsAnnualReady(d)) counts.annual++;
      if (!custLastMs(d)) counts.never++;
      if (!((d.totalJobs || 0) > 0)) counts.nojobs++;
      var key = custSourceKey(d);
      if (!(key in srcMap)) { srcMap[key] = 0; srcOrder.push(key); }
      srcMap[key]++;
    });
    var spans = document.querySelectorAll("[data-custqcnt]");
    for (var i = 0; i < spans.length; i++) spans[i].textContent = counts[spans[i].dataset.custqcnt] != null ? counts[spans[i].dataset.custqcnt] : "";
    var sl = $("cust-src-list");
    if (sl) {
      sl.innerHTML = srcOrder.length ? srcOrder.map(function (k) {
        return '<label class="cfp-row"><input type="checkbox" data-custsrc="' + esc(k) + '"' +
          (custFilters.sources.indexOf(k) !== -1 ? " checked" : "") +
          '> <span class="cfp-lbl">' + esc(k === "__none__" ? "(No source)" : k) + '</span>' +
          ' <span class="cfp-cnt">' + srcMap[k] + "</span></label>";
      }).join("") : '<p class="cfp-empty">No sources yet.</p>';
    }
    syncCustFilterPanel();
  }
  function wireCustFilterPanel() {
    var panel = $("custFilterPanel");
    if (!panel || panel.dataset.wired) return;
    panel.dataset.wired = "1";
    panel.addEventListener("change", function (e) {
      var t = e.target;
      if (t.name === "cust-quick") custFilters.quick = t.value;
      else if (t.name === "cust-lastsvc") custFilters.lastService = t.value;
      else if (t.name === "cust-jobsf") custFilters.jobs = t.value;
      else if (t.name === "cust-annualf") custFilters.annual = t.value;
      else if (t.dataset && t.dataset.custsrc) {
        var k = t.dataset.custsrc, i = custFilters.sources.indexOf(k);
        if (t.checked && i === -1) custFilters.sources.push(k);
        if (!t.checked && i !== -1) custFilters.sources.splice(i, 1);
      } else return;
      renderCustomers(); // filters apply live
    });
    $("custFilterClose").addEventListener("click", closeCustFilterPanel);
    $("custFilterDone").addEventListener("click", closeCustFilterPanel);
    $("custFilterBackdrop").addEventListener("click", closeCustFilterPanel);
    $("custFilterClear").addEventListener("click", function () {
      custFilters = { quick: "all", sources: [], lastService: "any", jobs: "any", annual: "any" };
      refreshCustFilterPanel();
      renderCustomers();
    });
  }
  function openCustFilterPanel() {
    wireCustFilterPanel();
    refreshCustFilterPanel();
    var p = $("custFilterPanel"), b = $("custFilterBackdrop");
    if (p) p.classList.add("open");
    if (b) b.classList.add("open");
  }
  function closeCustFilterPanel() {
    var p = $("custFilterPanel"), b = $("custFilterBackdrop");
    if (p) p.classList.remove("open");
    if (b) b.classList.remove("open");
  }

  function renderCustomers() {
    var box = $("ad-cust-list");
    if (!box) return;
    renderCustStats();
    if (!custRows.length) {
      renderCustToolbar(0);
      box.innerHTML = '<p style="color:var(--faint)">No customers yet. Promote a lead with "Make customer" on the lead detail, or add one with the Add customer button.</p>';
      return;
    }
    // Filter panel pipeline: quick preset + source / last-service /
    // jobs / annual-contract buckets, then the chosen sort.
    var visible = custSortRows(custRows.filter(function (it) {
      return custMatchesFilters(it.d) && pgSearchOk(pgListSearch.customers, [it.d.name, custContactLine(it.d), it.d.phone, it.d.email, it.d.address, it.d.source, it.d.notes]);
    }));
    renderCustToolbar(visible.length);
    box.innerHTML = "";
    if (!visible.length) {
      box.innerHTML = '<p style="color:var(--faint)">' +
        (custActiveFilterCount() || pgListSearch.customers.trim()
          ? "No customers match the current filters. Open Filters and tap Clear all to see everyone."
          : "No customers to show.") + "</p>";
      return;
    }
    visible.forEach(function (it) {
      var d = it.d;
      var lastMs = custLastMs(d);
      var days = custDaysSince(d);
      var contract = d.annualContract || "none";
      var lastLine = lastMs
        ? "Last service: " + new Date(lastMs).toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" }) + (d.lastServiceLabel ? " · " + d.lastServiceLabel : "")
        : "No service yet";
      var chips = [];
      chips.push('<span class="pill p-acc">' + (d.totalJobs || 0) + " jobs</span>");
      if (days != null) {
        var dcls = days >= 60 ? "p-rev" : (days >= 30 ? "p-pend" : "p-done");
        chips.push('<span class="pill ' + dcls + '">' + days + "d ago</span>");
      }
      if (d.totalSpent != null) chips.push('<span class="pill p-done">$' + esc(d.totalSpent) + " spent</span>");
      if (contract === "signed") chips.push('<span class="pill p-done">Annual contract ✓</span>');
      else if (contract === "offered") chips.push('<span class="pill p-pend">Annual contract offered</span>');
      else if (days != null && days >= 30) chips.push('<span class="pill p-pend">Ready for annual-contract follow-up</span>');
      var contactLine = [custContactLine(d), d.address || ""].filter(Boolean).join(" · ");
      var row = document.createElement("article");
      row.className = "hlq-card";
      row.style.borderLeftColor = "#c9a227";
      row.innerHTML =
        '<div class="hlq-head"><button type="button" class="hlq-name" data-custdetail="' + it.id + '">' + esc(d.name || "Customer") + "</button>" +
          '<div class="cust-lastsvc' + (lastMs ? "" : " none") + '">' + esc(lastLine) + "</div></div>" +
        (contactLine ? '<div class="hlq-service">' + esc(contactLine) + "</div>" : "") +
        '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:9px">' + chips.join("") + "</div>" +
        '<div class="hlq-actions">' +
          '<button type="button" class="mini hlq-action hlq-action-primary" data-custnotes="' + it.id + '">Notes</button>' +
          '<button type="button" class="mini hlq-action" data-custtask="' + it.id + '">Task</button>' +
          (d.email ? '<a class="mini hlq-action" href="mailto:' + esc(d.email) + '" data-custemail="' + it.id + '">Email</a>' : "") +
          '<button type="button" class="mini hlq-action hlq-action-ghost" data-custedit="' + it.id + '">Edit</button>' +
        "</div>" +
        '<div class="hlq-foot"><span class="hlq-source">' + esc(d.source || "") + "</span>" +
          '<span class="hlq-manage">' + (vdCanEdit() ? '<button type="button" class="hlq-manage-btn danger" data-custdel="' + it.id + '">Delete</button>' : "") + "</span></div>";
      box.appendChild(row);
    });
  }

  /* ----- Add / edit customer ----- */
  function openCustomerForm(id) {
    custEditId = id || null;
    var d = id ? (custRowData(id) || {}) : {};
    var contractOpts = [["none", "None"], ["offered", "Offered"], ["signed", "Signed"]].map(function (o) {
      return '<option value="' + o[0] + '"' + ((d.annualContract || "none") === o[0] ? " selected" : "") + ">" + o[1] + "</option>";
    }).join("");
    $("custFormBody").innerHTML = '<h3 id="custFormTitle">' + (id ? "Edit customer" : "Add customer") + "</h3>" +
      '<form id="custForm" class="aform" style="margin-top:10px">' +
      '<label>Name<input type="text" id="cu-f-name" required placeholder="Customer name" value="' + esc(d.name || "") + '"></label>' +
      '<div class="row2"><label>Phone<input type="text" id="cu-f-phone" placeholder="(305) 555-0123" value="' + esc(d.phone || "") + '"></label>' +
      '<label>Email<input type="email" id="cu-f-email" placeholder="name@email.com" value="' + esc(d.email || "") + '"></label></div>' +
      '<label>Contact (display)<input type="text" id="cu-f-contact" placeholder="Phone · email as shown on the card" value="' + esc(d.contact || "") + '"></label>' +
      '<label>Address<input type="text" id="cu-f-address" placeholder="123 Main St, Miami, FL 33101" value="' + esc(d.address || "") + '"></label>' +
      '<div class="row2"><label>Source<input type="text" id="cu-f-source" placeholder="Hot lead, Referral, Website…" value="' + esc(d.source || "") + '"></label>' +
      '<label>Annual contract<select id="cu-f-contract">' + contractOpts + "</select></label></div>" +
      '<label>Notes<textarea id="cu-f-notes" rows="3" placeholder="Gate codes, preferences, anything the crew should know…">' + esc(d.notes || "") + "</textarea></label>" +
      '<p class="aerr hidden" id="cu-f-err"></p>' +
      '<div class="sr-actions"><button class="btn btn-gold" type="submit" id="cu-f-save">' + (id ? "Save changes" : "Add customer") + "</button></div>" +
      "</form>";
    $("custFormModal").classList.remove("hidden");
    document.body.style.overflow = "hidden";
    $("custForm").addEventListener("submit", saveCustomerForm);
  }
  function closeCustomerForm() {
    $("custFormModal").classList.add("hidden");
    if ($("custModal").classList.contains("hidden")) document.body.style.overflow = "";
    custEditId = null;
  }
  function saveCustomerForm(e) {
    e.preventDefault();
    var err = $("cu-f-err"); err.classList.add("hidden");
    var name = $("cu-f-name").value.trim();
    if (!name) { err.textContent = "Name is required."; err.classList.remove("hidden"); return; }
    var phone = $("cu-f-phone").value.trim(), email = $("cu-f-email").value.trim();
    var contact = $("cu-f-contact").value.trim() || [phone, email].filter(Boolean).join(" · ");
    var fields = {
      name: name, phone: phone, email: email, contact: contact,
      address: $("cu-f-address").value.trim(),
      source: $("cu-f-source").value.trim(),
      annualContract: $("cu-f-contract").value,
      notes: $("cu-f-notes").value.trim(),
      updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    };
    var btn = $("cu-f-save"); btn.disabled = true;
    var p;
    if (custEditId) {
      p = db.collection("customers").doc(custEditId).update(fields).then(function () {
        logActivity("Edited customer: " + name);
      });
    } else {
      fields.lastServiceAt = null;
      fields.lastServiceLabel = "";
      fields.totalJobs = 0;
      fields.totalSpent = null;
      fields.leadId = null;
      fields.createdBy = me ? me.email : "";
      fields.createdAt = firebase.firestore.FieldValue.serverTimestamp();
      p = db.collection("customers").add(fields).then(function () {
        logActivity("Added customer: " + name);
      });
    }
    p.then(function () {
      var reopen = custId;
      closeCustomerForm();
      loadCustomers();
      if (reopen) openCustomer(reopen);
    }).catch(function (e2) {
      err.textContent = "Could not save: " + (e2.message || e2);
      err.classList.remove("hidden");
    }).finally(function () { btn.disabled = false; });
  }
  var custAddBtn = $("cust-add");
  if (custAddBtn) custAddBtn.addEventListener("click", function () { openCustomerForm(null); });

  function deleteCustomer(id) {
    if (!vdCanEdit()) return;
    var d = custRowData(id);
    var name = (d && d.name) || "this customer";
    if (!confirm("Delete customer " + name + "? This cannot be undone.")) return;
    db.collection("customers").doc(id).delete().then(function () {
      logActivity("Deleted customer: " + name);
      loadCustomers();
      // v122: a delete started from the customer detail view closes it too.
      if (custId === id) closeCustomer();
    }).catch(function (e) { alert("Could not delete customer: " + (e.message || e)); });
  }

  /* ----- Promote a hot lead into a CRM customer (idempotent) ----- */
  function makeCustomerFromLead(leadId) {
    var d = hlLeadData(leadId);
    if (!d) return Promise.resolve(null);
    if (d.customerId) return Promise.resolve(d.customerId);
    var contact = d.contact || "";
    // v146: dedicated phone / email fields (editable in the lead
    // contact header) win; the legacy contact field is the fallback.
    var email = d.email || "", phone = d.phone || "";
    if (!email && /@/.test(contact)) email = contact;
    if (!phone && contact && !/@/.test(contact)) phone = contact;
    var fields = {
      name: d.name || "Customer", contact: contact, email: email, phone: phone,
      address: d.address || "", source: "Hot lead", notes: d.notes || "",
      lastServiceAt: null, lastServiceLabel: "", totalJobs: 0, totalSpent: null,
      leadId: leadId, annualContract: "none",
      createdBy: me ? me.email : "",
      createdAt: firebase.firestore.FieldValue.serverTimestamp(),
      updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    };
    return db.collection("customers").add(fields).then(function (ref) {
      return db.collection("hot_leads").doc(leadId).update({
        customerId: ref.id,
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      }).then(function () {
        logActivity("Created customer record from hot lead: " + fields.name);
        for (var i = 0; i < hlLeads.length; i++) if (hlLeads[i].id === leadId) hlLeads[i].d.customerId = ref.id;
        loadCustomers();
        return ref.id;
      });
    });
  }

  /* ----- Promote a work order's customer into the CRM (idempotent) ----- */
  function makeCustomerFromWO(woId) {
    var w = null;
    for (var i = 0; i < woOrders.length; i++) if (woOrders[i].id === woId) w = woOrders[i].d;
    if (!w) return Promise.resolve(null);
    if (w.customerId) return Promise.resolve(w.customerId);
    function linkBack(custId) {
      if (!custId) return null;
      return db.collection("work_orders").doc(woId).update({
        customerId: custId,
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      }).then(function () {
        for (var j = 0; j < woOrders.length; j++) if (woOrders[j].id === woId) woOrders[j].d.customerId = custId;
        return custId;
      });
    }
    // Richest path: the WO came from a hot lead, promote the lead so the
    // customer carries the lead's contact info and history link.
    if (w.sourceLeadId) {
      return makeCustomerFromLead(w.sourceLeadId).then(linkBack);
    }
    var bits = [w.customerContact || w.contact || "", w.customerPhone || w.phone || "", w.customerEmail || w.email || ""];
    var email = "", phone = "";
    bits.forEach(function (b) { if (!b) return; if (/@/.test(b) && !email) email = b; else if (!phone && !/@/.test(b)) phone = b; });
    var fields = {
      name: woCustomerName(w) || w.title || "Customer",
      contact: bits.filter(Boolean).join(" \u00b7 "), email: email, phone: phone,
      address: w.address || "", source: "Work order", notes: w.details || "",
      lastServiceAt: null, lastServiceLabel: "", totalJobs: 0, totalSpent: null,
      leadId: null, annualContract: "none",
      createdBy: me ? me.email : "",
      createdAt: firebase.firestore.FieldValue.serverTimestamp(),
      updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    };
    return db.collection("customers").add(fields).then(function (ref) {
      logActivity("Created customer record from work order: " + fields.name);
      loadCustomers();
      return linkBack(ref.id);
    });
  }

  /* ----- Review-request task, auto-created when a job completes ----- */
  // One Tasks-page item per completed job, linked to the customer, so the
  // team asks for a Google review while the work is fresh. Best effort by
  // design: every failure is swallowed — this must never block or break
  // work-order completion. Dedupe: skip when an OPEN task for the same
  // customer with the same review title was already created in the last
  // 7 days (a second job inside a week does not need a second ask).
  function createReviewRequestTask(custId, cd) {
    try {
      if (!custId || !cd) return Promise.resolve();
      var custName = cd.name || "Customer";
      var title = "Ask " + custName + " for a Google review";
      var firstName = String(custName).trim().split(/\s+/)[0] || custName;
      var weekAgo = Date.now() - 7 * 86400000;
      return db.collection("tasks").where("entityId", "==", custId).limit(50).get()
        .then(function (qs) {
          var dupe = false;
          qs.forEach(function (doc) {
            var t = doc.data();
            if (!t || t.done) return;
            if (typeof t.title !== "string" || t.title.indexOf(title) !== 0) return;
            if (tsMs(t.createdAt) >= weekAgo) dupe = true;
          });
          if (dupe) return;
          return db.collection("tasks").add({
            title: title,
            details: "The job is done — strike while it's fresh.\n" +
              "1. First ask how everything went. If they're happy, send the review link with this message:\n" +
              "\"Hi " + firstName + ", thanks for choosing PrimeGuard! If you're happy with the work, a quick Google review helps a small local business like ours more than you'd think: {REVIEW LINK}\"\n" +
              "2. If they're NOT happy, don't send the link — call Edwin first.",
            dueDate: localDateKey(new Date()),
            assigneeEmail: "",
            entityType: "customer",
            entityId: custId,
            entityName: custName,
            done: false,
            createdBy: "System (job completed)",
            createdAt: firebase.firestore.FieldValue.serverTimestamp(),
            doneAt: null
          });
        })
        .catch(function () {});
    } catch (e) {
      return Promise.resolve();
    }
  }

  /* ----- Completing a work order stamps the linked customer ----- */
  // Linkage: work_orders.customerId when present, else the customer whose
  // leadId matches the work order's sourceLeadId (the convert path).
  function custServicedFromWorkOrder(w) {
    if (!w) return Promise.resolve();
    function apply(ref, cd, custId) {
      return ref.update({
        lastServiceAt: firebase.firestore.Timestamp.fromDate(new Date()),
        lastServiceLabel: w.category || w.title || "Service visit",
        totalJobs: (cd.totalJobs || 0) + 1,
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      }).then(function () {
        // Fire-and-forget: queue the review ask on the Tasks page. Its
        // own errors are swallowed inside, so completion never waits on
        // or breaks because of it.
        try {
          var p = createReviewRequestTask(custId, cd);
          if (p && p.catch) p.catch(function () {});
        } catch (e) {}
      });
    }
    if (w.customerId) {
      var ref = db.collection("customers").doc(w.customerId);
      return ref.get().then(function (s) { if (s.exists) return apply(ref, s.data(), w.customerId); }).catch(function () {});
    }
    if (w.sourceLeadId) {
      return db.collection("customers").where("leadId", "==", w.sourceLeadId).limit(1).get()
        .then(function (qs) {
          if (qs.empty) return;
          var doc = qs.docs[0];
          return apply(doc.ref, doc.data(), doc.id);
        }).catch(function () {});
    }
    return Promise.resolve();
  }

  /* ----- Customer detail: service history, log service, calls & notes ----- */
  function openCustomer(id) {
    db.collection("customers").doc(id).get().then(function (snap) {
      if (!snap.exists) return;
      var d = snap.data();
      custId = id; custData = d; custOutcome = "";
      var lastMs = custLastMs(d);
      var days = custDaysSince(d);
      var fullDate = function (ms) { return ms ? new Date(ms).toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" }) : "-"; };
      var contractOpts = [["none", "None"], ["offered", "Offered"], ["signed", "Signed"]].map(function (o) {
        return '<option value="' + o[0] + '"' + ((d.annualContract || "none") === o[0] ? " selected" : "") + ">" + o[1] + "</option>";
      }).join("");
      var selStyle = 'style="margin-top:6px;width:100%;padding:11px 13px;border-radius:10px;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.04);color:var(--text);font-size:.95rem;font-family:inherit;color-scheme:dark"';
      var custPhone = d.phone || "", custEmail = d.email || "";
      if (!custPhone || !custEmail) {
        String(d.contact || "").split(/[\u00b7,;]/).forEach(function (part) {
          var p = part.trim(); if (!p) return;
          if (/@/.test(p)) { if (!custEmail) custEmail = p; }
          else if (/\d{3}/.test(p)) { if (!custPhone) custPhone = p; }
        });
      }
      var contractLabel = { none: "No contract", offered: "Contract offered", signed: "Contract signed" }[d.annualContract || "none"];
      var sinceMs = tsMs(d.createdAt);
      var kvRow = function (k, v) { return v ? '<div class="cust-kv"><span>' + k + '</span><strong>' + v + "</strong></div>" : ""; };
      var h = '<h3 id="custTitle">' + esc(d.name || "Customer") + "</h3>" +
        '<p class="sr-meta">' + (d.source ? '<span class="pill p-acc">' + esc(d.source) + "</span>" : "") +
        '<span class="pill">' + esc(contractLabel) + "</span>" +
        "<span>" + esc([custContactLine(d), d.address || ""].filter(Boolean).join(" · ")) + "</span></p>" +
        '<div class="sr-actions" style="margin:2px 0 12px">' +
        '<button class="btn btn-gold btn-sm" id="cust-task-btn-top" type="button">Create task</button>' +
        (custPhone ? '<a class="btn btn-ghost btn-sm" href="tel:' + esc(custPhone.replace(/[^0-9+]/g, "")) + '">Call</a>' +
          '<a class="btn btn-ghost btn-sm" href="sms:' + esc(custPhone.replace(/[^0-9+]/g, "")) + '">Text</a>' : "") +
        (custEmail ? '<a class="btn btn-ghost btn-sm" href="mailto:' + esc(custEmail) + '">Email</a>' : "") +
        '<button class="btn btn-ghost btn-sm" id="cust-edit-top" type="button">Edit</button>' +
        // v122 (Edwin, Dec 1, 2026): Delete inside the customer record,
        // next to Edit. Before this it lived only in the list card footer.
        (vdCanEdit() ? '<button class="btn btn-ghost btn-sm" id="cust-delete-top" type="button" style="border-color:#a33;color:#e88">Delete</button>' : "") + '</div>' +
        '<div class="cust-strip">' +
        '<div class="cust-tile"><span class="cust-tile-v" id="cust-strip-value">…</span><span class="cust-tile-l" id="cust-strip-value-l">Value</span></div>' +
        '<div class="cust-tile"><span class="cust-tile-v">' + (d.totalJobs || 0) + '</span><span class="cust-tile-l">Jobs done</span></div>' +
        '<div class="cust-tile"><span class="cust-tile-v">' + (lastMs ? esc(fullDate(lastMs)) : "None yet") + '</span><span class="cust-tile-l">Last service</span></div>' +
        '<div class="cust-tile"><span class="cust-tile-v" id="cust-strip-next">…</span><span class="cust-tile-l">Next visit</span></div>' +
        "</div>" +
        '<div class="cust-grid"><div class="cust-main">' +
        '<div class="sr-card"><h4>Plan &amp; contract</h4><div id="cust-plan"><p class="sr-faint">Loading…</p></div>' +
        '<label style="display:block;margin-top:12px;font-size:.85rem;color:var(--muted)">Annual contract<select id="cust-annual" ' + selStyle + ">" + contractOpts + "</select></label></div>" +
        '<div class="sr-card"><h4 style="display:flex;justify-content:space-between;align-items:center;gap:8px">Timeline <button type="button" class="mini" id="cust-tl-sort">Oldest first</button></h4><div id="cust-timeline" class="cust-scrollbox"><p class="sr-faint">Loading…</p></div></div>' +
        '<div class="sr-card"><h4>Calls &amp; notes</h4>' +
        '<p class="sr-faint">Log every call and update here. Notes are a permanent team record with your name and the time on them.</p>' +
        '<div class="outcome-grid" id="custOutcomes">' +
        CALL_OUTCOMES.map(function (o) {
          return '<button type="button" class="outcome-btn" data-custoutcome="' + o[0] + '">' + o[1] + "</button>";
        }).join("") + "</div>" +
        '<div class="note-form"><label>Notes<textarea id="cnText" rows="3" placeholder="What happened on the call, what they said, what is next…"></textarea></label>' +
        '<label>Follow-up date (optional)<input type="date" id="cnFollow"></label></div>' +
        '<div class="sr-actions"><button class="btn btn-gold btn-sm" id="cnSave" type="button">Save call / note</button>' +
        '<button class="btn btn-ghost btn-sm" id="cust-task-btn" type="button">Create task</button></div>' +
        '<p class="aok hidden" id="cnOk" style="margin-top:10px">Saved.</p>' +
        '<p class="aerr hidden" id="cnErr" style="margin-top:10px"></p>' +
        '<div class="sr-comments" id="cnNotes" style="margin-top:14px"></div></div>' +
        '<div class="sr-card"><h4>Log a completed service</h4>' +
        '<p class="sr-faint">Log each finished visit here: it lands in the service history below as its own dated entry with its crew, notes, and photos, and stamps the last-service date the whole team works from.</p>' +
        '<div class="note-form"><div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">' +
        '<label>Date<input type="date" id="cust-svc-date" value="' + localDateKey(new Date()) + '"></label>' +
        '<label>Service<input type="text" id="cust-svc-label" placeholder="Lawn care visit" style="margin-top:6px;width:100%;padding:11px 13px;border-radius:10px;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.04);color:var(--text);font-size:.95rem;font-family:inherit"></label>' +
        '<label>Crew<input type="text" id="cust-svc-crew" placeholder="Who did the work" style="margin-top:6px;width:100%;padding:11px 13px;border-radius:10px;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.04);color:var(--text);font-size:.95rem;font-family:inherit"></label></div>' +
        '<label style="display:block;margin-top:12px">Notes<textarea id="cust-svc-note" rows="2" placeholder="What was done, anything to watch next time"></textarea></label>' +
        '<label style="display:block;margin-top:12px">Photo links (one per line)<textarea id="cust-svc-photos" rows="2" placeholder="https://..."></textarea></label></div>' +
        '<div class="sr-actions"><button class="btn btn-gold btn-sm" id="cust-svc-btn" type="button">Log service</button></div>' +
        '<p class="aerr hidden" id="cust-svc-err" style="margin-top:10px"></p></div>' +
        '<div class="sr-card"><h4 style="display:flex;justify-content:space-between;align-items:center;gap:8px">Service history <button type="button" class="mini" id="cust-hist-sort">Oldest first</button></h4><div id="cust-history" class="cust-scrollbox"><p class="sr-faint">Loading…</p></div></div>' +
        '</div><div class="cust-rail">' +
        '<div class="sr-card cust-contact-card"><h4>Contact</h4>' +
        '<div class="cust-contact-row"><span>Phone</span>' + (custPhone ? '<a href="tel:' + esc(custPhone.replace(/[^0-9+]/g, "")) + '">' + esc(custPhone) + "</a>" : '<strong class="cust-none">Not on file</strong>') + "</div>" +
        '<div class="cust-contact-row"><span>Email</span>' + (custEmail ? '<a href="mailto:' + esc(custEmail) + '">' + esc(custEmail) + "</a>" : '<strong class="cust-none">Not on file</strong>') + "</div>" +
        '<div class="cust-contact-meta">' +
        kvRow("Source", esc(d.source || "")) + kvRow("Customer since", sinceMs ? esc(fullDate(sinceMs)) : "") +
        kvRow("Last visit", days != null ? days + "d ago" : "") +
        kvRow("Marketing emails", typeof d.marketingOptIn === "boolean" ? (d.marketingOptIn ? "Yes" : "No") : "") + "</div></div>" +
        '<div class="sr-card"><h4>Tasks</h4>' +
        '<div class="sr-actions" style="margin:0 0 6px"><button class="btn btn-gold btn-sm" id="cust-tasks-new" type="button">Create task</button></div>' +
        '<p class="sr-faint" style="margin:0 0 4px">Create opens the Tasks page with this customer already linked.</p>' +
        '<label style="display:flex;gap:8px;align-items:center;font-size:.8rem;color:var(--muted);margin:0 0 6px">Sort <select id="cust-tasks-sort" class="cust-sortsel"><option value="due">Due soonest</option><option value="due-desc">Due latest</option><option value="az">A to Z</option><option value="new">Newest first</option></select></label>' +
        '<div id="cust-tasks" class="cust-scrollbox"><p class="sr-faint">Loading…</p></div></div>' +
        '<div class="sr-card"><h4>Property</h4>' +
        (d.address ? '<p style="margin:0 0 8px">' + esc(d.address) + '</p><a class="btn btn-ghost btn-sm" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&amp;query=' + esc(encodeURIComponent(d.address)) + '">Open in Maps</a>' : '<p class="sr-faint">No address on file yet.</p>') +
        (d.leadId ? '<p class="sr-faint" style="margin-top:8px">Came in as a hot lead; the full lead history is in the timeline.</p>' : "") + "</div>" +
        '<div id="cust-lead-photos"></div>' +
        (d.notes ? '<div class="sr-card"><h4>Customer notes</h4>' + fmtNotes(d.notes) + "</div>" : "") +

        "</div></div>";
      var box = $("custBody");
      box.innerHTML = h;
      box.querySelectorAll("[data-custoutcome]").forEach(function (b) {
        b.addEventListener("click", function () {
          custOutcome = custOutcome === b.getAttribute("data-custoutcome") ? "" : b.getAttribute("data-custoutcome");
          box.querySelectorAll("[data-custoutcome]").forEach(function (x) {
            x.classList.toggle("active", x.getAttribute("data-custoutcome") === custOutcome);
          });
        });
      });
      $("cust-annual").addEventListener("change", function () {
        var val = this.value;
        db.collection("customers").doc(id).update({
          annualContract: val,
          updatedAt: firebase.firestore.FieldValue.serverTimestamp()
        }).then(function () {
          logActivity("Set annual contract (" + val + ") for customer " + (d.name || ""));
          loadCustomers();
        }).catch(function (e) { alert("Could not save: " + (e.message || e)); });
      });
      $("cust-svc-btn").addEventListener("click", logCustomerService);
      $("cnSave").addEventListener("click", saveCustomerNote);
      $("cust-task-btn-top").addEventListener("click", function () {
        openTaskForm({ entityType: "customer", entityId: id, entityName: d.name || "Customer" });
      });
      $("cust-task-btn").addEventListener("click", function () {
        openTaskForm({ entityType: "customer", entityId: id, entityName: d.name || "Customer" });
      });
      $("custModal").classList.remove("hidden");
      document.body.style.overflow = "hidden";
      loadItemNotes("customer", id, $("cnNotes"));
      loadCustomerHistory(id, d);
      var editTop = $("cust-edit-top");
      if (editTop) editTop.addEventListener("click", function () { openCustomerForm(id); });
      var delTop = $("cust-delete-top");
      if (delTop) delTop.addEventListener("click", function () { deleteCustomer(id); });
      var tasksNew = $("cust-tasks-new");
      if (tasksNew) tasksNew.addEventListener("click", function () {
        var nm = d.name || "Customer";
        closeCustomer();
        var navBtn = document.querySelector('#pgNavDrawer [data-atab="followups"]');
        if (navBtn) navBtn.click();
        openTaskForm({ entityType: "customer", entityId: id, entityName: nm });
      });
      var tlSortBtn = $("cust-tl-sort");
      if (tlSortBtn) tlSortBtn.addEventListener("click", function () {
        custTlSort = custTlSort === "new" ? "old" : "new";
        tlSortBtn.textContent = custTlSort === "new" ? "Oldest first" : "Newest first";
        renderCustTimeline();
      });
      var histSortBtn = $("cust-hist-sort");
      if (histSortBtn) histSortBtn.addEventListener("click", function () {
        custHistSort = custHistSort === "new" ? "old" : "new";
        histSortBtn.textContent = custHistSort === "new" ? "Oldest first" : "Newest first";
        renderCustHistory();
      });
      var taskSortSel = $("cust-tasks-sort");
      if (taskSortSel) taskSortSel.addEventListener("change", function () {
        custTaskSort = taskSortSel.value;
        if (custId) loadCustOpenTasks(custId, custData || {});
      });
      loadCustProfileExtras(id, d);
      loadCustLeadPhotos(id, d);
      loadCustOpenTasks(id, d);
    });
  }

  function loadCustLeadPhotos(forCustId, custData) {
    var box = $("cust-lead-photos");
    if (!box) return;
    var leadId = custData && custData.leadId;
    if (!leadId) { box.innerHTML = ""; return; }
    db.collection("hot_leads").doc(leadId).get().then(function (snap) {
      if (!snap.exists || custId !== forCustId) return;
      var ld = snap.data() || {};
      var locked = !!pgLeadLockedByOther(ld);
      box.innerHTML = pgLeadPhotosHtml(ld.photos, locked, "cust");
      if (!locked) pgWireLeadPhotos(box, leadId, ld, "cust", function () { loadCustLeadPhotos(forCustId, custData); });
    }).catch(function () { box.innerHTML = ""; });
  }
  function closeCustomer() {
    $("custModal").classList.add("hidden");
    document.body.style.overflow = "";
    custId = null; custData = null; custOutcome = "";
  }
  function renderCustTimeline() {
    var tlBox = $("cust-timeline");
    if (!tlBox) return;
    var evs = (custTlEvs || []).slice();
    evs.sort(function (a, b) { return custTlSort === "new" ? b.ms - a.ms : a.ms - b.ms; });
    tlBox.innerHTML = evs.length ? evs.slice(0, 40).map(function (e) {
      return '<div class="tl-item"><span class="tl-ic">' + e.icon + '</span><div class="tl-tx"><p>' + esc(e.text) + '</p><small>' + esc(new Date(e.ms).toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" })) + "</small></div></div>";
    }).join("") : '<p class="sr-faint">Nothing yet. Jobs, quotes, calls, and notes will land here in order.</p>';
  }
  function loadCustomerHistory(id, d) {
    var box = $("cust-history");
    if (!box) return;
    var found = {};
    function collect(qs) { qs.forEach(function (doc) { found[doc.id] = doc.data(); }); }
    var ps = [];
    if (d.leadId) {
      ps.push(db.collection("work_orders").where("sourceLeadId", "==", d.leadId).limit(50).get().then(collect).catch(function () {}));
    }
    ps.push(db.collection("work_orders").where("customerId", "==", id).limit(50).get().then(collect).catch(function () {}));
    Promise.all(ps).then(function () { custHistFound = found; renderCustHistory(); });
  }
  function renderCustHistory() {
    var box = $("cust-history");
    if (!box || !custHistFound) return;
    var found = custHistFound;
    var ids = Object.keys(found);
    if (!ids.length) {
      box.innerHTML = '<p class="sr-faint">No linked work orders yet. Jobs converted from this customer\'s lead will show up here.</p>';
      return;
    }
    // Flatten to one row per performed visit: a work order WITH a
    // visitLog gets one tappable row per visit entry (its own date, crew,
    // and photo count); a work order without one keeps the legacy row.
    custVisitRows = {};
    var rows = [];
    ids.forEach(function (wid) {
      var w = found[wid];
      var log = Array.isArray(w.visitLog) ? w.visitLog.filter(function (e) { return e && typeof e === "object"; }) : [];
      if (log.length) {
        log.forEach(function (entry, idx) {
          var key = wid + ":" + idx;
          custVisitRows[key] = { wid: wid, entry: entry };
          rows.push({ ms: custDateMs(entry.visitDate) || custDateMs(entry.completedAt) || tsMs(w.createdAt), wid: wid, entry: entry, key: key });
        });
      } else {
        var woKey = wid + ":wo";
        custVisitRows[woKey] = { wid: wid, entry: null };
        rows.push({ ms: custDateMs(w.serviceDate) || custDateMs(w.scheduledFor) || custDateMs(w.planLastDone) || tsMs(w.updatedAt) || tsMs(w.createdAt), wid: wid, entry: null, key: woKey });
      }
    });
    rows.sort(function (a, b) { return custHistSort === "new" ? b.ms - a.ms : a.ms - b.ms; });
    box.innerHTML = rows.map(function (r) {
      var w = found[r.wid];
      if (!r.entry) {
        var whenMs = r.ms;
        var woMediaSet = {};
        (Array.isArray(w.photos) ? w.photos : []).concat(Array.isArray(w.beforePhotos) ? w.beforePhotos : [], Array.isArray(w.afterPhotos) ? w.afterPhotos : []).forEach(function (u) { if (typeof u === "string" && /^https?:\/\//i.test(u)) woMediaSet[u] = true; });
        var woPhotoCount = Object.keys(woMediaSet).length;
        var woStatusWord = (w.status === "review" || w.status === "done") ? "Completed" : String(w.status || "").replace(/_/g, " ");
        return '<div class="sr-comment" data-custvisit="' + esc(r.key) + '" role="button" tabindex="0" title="View this visit" style="cursor:pointer"><strong>' + esc(w.title || "Work order") + "</strong><span>" +
          esc(woStatusWord) +
          (whenMs ? " · " + esc(new Date(whenMs).toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" })) : "") +
          (w.vendorBusiness ? " · " + esc(w.vendorBusiness) : "") +
          " \u00b7 " + woPhotoCount + (woPhotoCount === 1 ? " photo" : " photos") +
          ' <span style="color:var(--gold-bright);font-weight:700">View ›</span></span>' +
          (w.details ? "<p>" + esc(hlExcerpt(w.details)) + "</p>" : "") + "</div>";
      }
      var e = r.entry;
      var vMs = custDateMs(e.visitDate) || custDateMs(e.completedAt);
      var vPhotos = Array.isArray(e.photos) ? e.photos.filter(function (u) { return typeof u === "string" && /^https?:\/\//i.test(u); }) : [];
      var vMediaSet = {}; vPhotos.forEach(function (u) { vMediaSet[u] = true; });
      (Array.isArray(e.beforePhotos) ? e.beforePhotos : []).concat(Array.isArray(e.afterPhotos) ? e.afterPhotos : []).forEach(function (u) { if (typeof u === "string" && /^https?:\/\//i.test(u)) vMediaSet[u] = true; });
      var vPhotoCount = Object.keys(vMediaSet).length;
      var vVidSet = {}; (Array.isArray(e.videos) ? e.videos : []).concat(Array.isArray(e.beforeVideos) ? e.beforeVideos : [], Array.isArray(e.afterVideos) ? e.afterVideos : []).forEach(function (u) { if (typeof u === "string") vVidSet[u] = true; });
      var vVidCount = Object.keys(vVidSet).length;
      var statusWord = (w.status === "review" || w.status === "done") ? "Completed" : String(w.status || "Completed").replace(/_/g, " ");
      return '<div class="sr-comment" data-custvisit="' + esc(r.key) + '" role="button" tabindex="0" title="View this visit" style="cursor:pointer"><strong>' + esc(e.title || w.title || "Work order") + "</strong><span>" +
        esc(statusWord) +
        (vMs ? " · " + esc(new Date(vMs).toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" })) : "") +
        (e.vendorBusiness || w.vendorBusiness ? " · " + esc(e.vendorBusiness || w.vendorBusiness) : "") +
        " \u00b7 " + vPhotoCount + (vPhotoCount === 1 ? " photo" : " photos") + (vVidCount ? " \u00b7 " + vVidCount + (vVidCount === 1 ? " video" : " videos") : "") +
        ' <span style="color:var(--gold-bright);font-weight:700">View ›</span></span></div>';
    }).join("");
  }
  /* ----- Visit detail (v56): one performed visit, only its own photos ----- */
  // Opens in the shared #pgVmModal shell (ensurePgVmModal/closePgVmModal,
  // the same modal the vendor browser uses) and its photos reuse the
  // #pgLightbox via the same data-wophoto buttons as the work order detail.
  function openCustVisitDetail(key) {
    var rec = custVisitRows[key];
    if (!rec || !custHistFound) return;
    var w = custHistFound[rec.wid] || {};
    var e = rec.entry || {
      visitDate: w.serviceDate || w.scheduledFor || w.planLastDone || w.completedAt || w.updatedAt || w.createdAt || "",
      vendorBusiness: w.vendorBusiness || "",
      photos: Array.isArray(w.photos) ? w.photos : [],
      beforePhotos: Array.isArray(w.beforePhotos) ? w.beforePhotos : [],
      afterPhotos: Array.isArray(w.afterPhotos) ? w.afterPhotos : [],
      videos: Array.isArray(w.videos) ? w.videos : [],
      beforeVideos: Array.isArray(w.beforeVideos) ? w.beforeVideos : [],
      afterVideos: Array.isArray(w.afterVideos) ? w.afterVideos : [],
      note: ""
    };
    ensurePgVmModal();
    var vMs = custDateMs(e.visitDate) || custDateMs(e.completedAt);
    var dateStr = vMs ? new Date(vMs).toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" }) : "";
    var statusWord = (w.status === "review" || w.status === "done") ? "Completed" : String(w.status || "").replace(/_/g, " ");
    var pay = w.pay || w.payAgreed || "";
    var photos = Array.isArray(e.photos) ? e.photos.filter(function (u) { return typeof u === "string" && /^https?:\/\//i.test(u); }) : [];
    var mBp = (Array.isArray(e.beforePhotos) ? e.beforePhotos : []).filter(function (u) { return typeof u === "string" && /^https?:\/\//i.test(u); });
    var mAp = (Array.isArray(e.afterPhotos) ? e.afterPhotos : []).filter(function (u) { return typeof u === "string" && /^https?:\/\//i.test(u); });
    var mBv = (Array.isArray(e.beforeVideos) ? e.beforeVideos : []).filter(function (u) { return typeof u === "string" && /^https?:\/\//i.test(u); });
    var mAv = (Array.isArray(e.afterVideos) ? e.afterVideos : []).filter(function (u) { return typeof u === "string" && /^https?:\/\//i.test(u); });
    var mGv = (Array.isArray(e.videos) ? e.videos : []).filter(function (u) { return typeof u === "string" && /^https?:\/\//i.test(u) && mBv.indexOf(u) < 0 && mAv.indexOf(u) < 0; });
    var mFiled = {}; mBp.concat(mAp).forEach(function (u) { mFiled[u] = true; });
    var mRest = photos.filter(function (u) { return !mFiled[u]; });
    var ctxRow = function (k, v) { return v ? '<div class="pgvb-ctxi"><span class="k">' + k + '</span><span class="v">' + v + "</span></div>" : ""; };
    var h = '<h3 id="pgVmTitle">' + esc(e.title || w.title || "Work order") + "</h3>" +
      '<div class="pgvb-ctx">' +
      ctxRow("Visit date", esc(dateStr)) +
      ctxRow("Crew", esc(e.vendorBusiness || w.vendorBusiness || "")) +
      ctxRow("Address", esc(w.address || "")) +
      ctxRow("Status", esc(statusWord)) +
      ctxRow("Pay", pay ? esc(String(pay)) : "") +
      "</div>";
    if (e.note) h += '<div class="woq-dblock"><h4>Summary of this visit</h4><p>' + esc(e.note).replace(/\n/g, "<br>") + "</p></div>";
    var noteBits = [];
    if (w.details) noteBits.push(esc(w.details).replace(/\n/g, "<br>"));
    if (noteBits.length) h += '<div class="woq-dblock"><h4>Work order details</h4><p>' + noteBits.join("<br>") + "</p></div>";
    function mThumbs(urls) {
      return '<div class="athumbs woq-thumbs">' + urls.map(function (u) { return '<button type="button" class="woq-thumb-btn" data-wophoto="' + esc(woPhotoBigUrl(u)) + '" data-wophotoorig="' + esc(u) + '" aria-label="View photo full size"><img src="' + esc(u) + '" alt="visit photo"></button>'; }).join("") + "</div>";
    }
    function mVids(urls) {
      if (!urls.length) return "";
      return '<div style="margin:6px 0">' + urls.map(function (u) { return '<a class="mini" href="' + esc(u) + '" target="_blank" rel="noopener" style="margin-right:6px">&#9654; Watch video</a>'; }).join("") + "</div>";
    }
    var mAny = mBp.length + mAp.length + mRest.length + mBv.length + mAv.length + mGv.length;
    if (mAny) {
      if (mBp.length || mBv.length) h += '<div class="woq-dblock"><h4>Before (' + mBp.length + ')</h4>' + (mBp.length ? mThumbs(mBp) : "") + mVids(mBv) + "</div>";
      if (mAp.length || mAv.length) h += '<div class="woq-dblock"><h4>After (' + mAp.length + ')</h4>' + (mAp.length ? mThumbs(mAp) : "") + mVids(mAv) + "</div>";
      if (mRest.length) h += '<div class="woq-dblock"><h4>' + (mBp.length || mAp.length ? "More photos" : "Photos from this visit") + ' (' + mRest.length + ')</h4>' + mThumbs(mRest) + "</div>";
      if (mGv.length) h += '<div class="woq-dblock"><h4>Videos</h4>' + mVids(mGv) + "</div>";
    } else {
      h += '<p class="sr-faint">No photos were attached to this visit.</p>';
    }
    $("pgVmBody").innerHTML = h;
    $("pgVmModal").classList.remove("hidden");
  }
  /* ----- Collapsible info cards (v127): every .sr-card, everywhere ----- */
  // Any card with an h4 header gets a chevron that folds its body away.
  // State is remembered per screen + card title. A MutationObserver wires
  // cards as they render, so every current and future screen is covered.
  var pgCollapsedCards = {};
  try { pgCollapsedCards = JSON.parse(localStorage.getItem("pg_collapsed_cards") || "{}") || {}; } catch (e) { pgCollapsedCards = {}; }
  var pgCollWiring = false;
  function pgSaveCollapsed() { try { localStorage.setItem("pg_collapsed_cards", JSON.stringify(pgCollapsedCards)); } catch (e) {} }
  function pgWireCollapsible(card) {
    if (!card || card.getAttribute("data-pgcoll")) return;
    var h = null;
    // v138 (Edwin, Dec 7, 2026): home page cards (.home-card, H3 header,
    // or the .home-kick line when there is no H3) fold the same way as
    // the .sr-card info cards have since v127.
    var isHome = card.classList && card.classList.contains("home-card");
    for (var i = 0; i < card.children.length; i++) {
      var ch = card.children[i];
      if (ch.tagName === "H4" || (isHome && ch.tagName === "H3")) { h = ch; break; }
    }
    if (!h && isHome) {
      for (var k = 0; k < card.children.length; k++) { if (card.children[k].classList && card.children[k].classList.contains("home-kick")) { h = card.children[k]; break; } }
    }
    if (!h) return;
    card.setAttribute("data-pgcoll", "1");
    var scope = "";
    var p = card.parentElement;
    while (p) { if (p.id) { scope = p.id; break; } p = p.parentElement; }
    var key = scope + "|" + (h.textContent || "card").trim().slice(0, 60);
    var body = document.createElement("div");
    body.className = "pg-coll-body";
    var nodes = [];
    for (var j = 0; j < card.childNodes.length; j++) { if (card.childNodes[j] !== h) nodes.push(card.childNodes[j]); }
    nodes.forEach(function (n) { body.appendChild(n); });
    card.appendChild(body);
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "mini pg-coll-btn";
    btn.setAttribute("aria-label", "Expand or collapse this card");
    btn.style.marginLeft = "8px";
    h.appendChild(btn);
    function apply() {
      var closed = !!pgCollapsedCards[key];
      body.style.display = closed ? "none" : "";
      btn.textContent = closed ? "\u25b8" : "\u25be";
    }
    btn.addEventListener("click", function (ev) { ev.stopPropagation(); pgCollapsedCards[key] = !pgCollapsedCards[key]; pgSaveCollapsed(); apply(); });
    apply();
  }
  function pgWireCollapsibles() {
    if (pgCollWiring) return;
    pgCollWiring = true;
    try { document.querySelectorAll(".sr-card, .home-card").forEach(pgWireCollapsible); } catch (e) {}
    pgCollWiring = false;
  }
  if (window.MutationObserver && document.body) {
    var pgCollTimer = null;
    new MutationObserver(function () {
      if (pgCollWiring) return;
      if (pgCollTimer) clearTimeout(pgCollTimer);
      pgCollTimer = setTimeout(pgWireCollapsibles, 150);
    }).observe(document.body, { childList: true, subtree: true });
  }
  /* ----- Two Column Pro profile: plan, timeline, tasks (v45) ----- */
  function custDateMs(v) {
    if (v == null) return 0;
    if (typeof v.toDate === "function") { try { return v.toDate().getTime(); } catch (e) { return 0; } }
    if (typeof v === "object" && typeof v.seconds === "number") return v.seconds * 1000;
    if (typeof v === "string" || typeof v === "number") { var t = new Date(v).getTime(); return isNaN(t) ? 0 : t; }
    return 0;
  }
  function custLinkedWOs(id, d) {
    var found = {};
    function collect(qs) { qs.forEach(function (doc) { found[doc.id] = doc.data(); }); }
    var ps = [];
    if (d.leadId) ps.push(db.collection("work_orders").where("sourceLeadId", "==", d.leadId).limit(50).get().then(collect).catch(function () {}));
    ps.push(db.collection("work_orders").where("customerId", "==", id).limit(50).get().then(collect).catch(function () {}));
    return Promise.all(ps).then(function () {
      return Object.keys(found).map(function (wid) { return { id: wid, w: found[wid] }; });
    });
  }
  function custNextVisit(wos) {
    var now = new Date(); now.setHours(0, 0, 0, 0);
    var best = null;
    function consider(ms, w) { if (ms && ms >= now.getTime() && (!best || ms < best.ms)) best = { ms: ms, w: w }; }
    (wos || []).forEach(function (row) {
      var w = row.w;
      var anchorMs = custDateMs(w.planAnchor);
      var count = parseInt(w.visitCount, 10) || 0;
      if (anchorMs && count > 1) {
        var step = (w.cadence === "weekly" ? 7 : 14) * 86400000;
        var tMs = custDateMs(w.scheduledFor);
        var tod = tMs ? (tMs - anchorMs) % 86400000 : 0;
        for (var i = 0; i < count; i++) consider(anchorMs + i * step + tod, w);
      } else {
        ["scheduledFor", "scheduledDate", "serviceDate", "appointmentDate", "date"].forEach(function (f) { consider(custDateMs(w[f]), w); });
      }
    });
    return best;
  }
  function loadCustProfileExtras(id, d) {
    custLinkedWOs(id, d).then(function (wos) {
      var next = custNextVisit(wos);
      var nxEl = $("cust-strip-next");
      if (nxEl) nxEl.textContent = next ? new Date(next.ms).toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" }) : "Not scheduled";
      var email = String(d.email || (/@/.test(d.contact || "") ? d.contact : "") || "").toLowerCase();
      var quotes = {}, qps = [];
      function qcollect(qs) { qs.forEach(function (doc) { quotes[doc.id] = doc.data(); }); }
      if (email) {
        qps.push(db.collection("customer_quotes").where("customerEmail", "==", email).limit(25).get().then(qcollect).catch(function () {}));
        qps.push(db.collection("customer_quotes").where("contact", "==", email).limit(25).get().then(qcollect).catch(function () {}));
      }
      wos.forEach(function (row) {
        qps.push(db.collection("customer_quotes").where("workOrderId", "==", row.id).limit(5).get().then(qcollect).catch(function () {}));
      });
      return Promise.all(qps).then(function () { return { wos: wos, next: next, quotes: Object.keys(quotes).map(function (q) { return quotes[q]; }) }; });
    }).then(function (ctx) {
      if (!ctx) return;
      var quotes = ctx.quotes.slice().sort(function (a, b) { return custDateMs(b.createdAt) - custDateMs(a.createdAt); });
      var signed = quotes.filter(function (q) { return q.status === "signed"; });
      var valEl = $("cust-strip-value"), valL = $("cust-strip-value-l");
      if (valEl) {
        if (signed.length) {
          valEl.textContent = "$" + signed.reduce(function (s, q) { return s + (Number(q.total) || 0); }, 0).toLocaleString();
          if (valL) valL.textContent = "Contract value";
        } else if (quotes.length) {
          valEl.textContent = "$" + (Number(quotes[0].total) || 0).toLocaleString();
          if (valL) valL.textContent = "Quoted (unsigned)";
        } else { valEl.textContent = "No quote yet"; if (valL) valL.textContent = "Value"; }
      }
      var planBox = $("cust-plan");
      if (planBox) {
        var rows = [];
        var planWO = ctx.wos.map(function (r) { return r.w; }).filter(function (w) { return w.planAnchor || w.cadence; })[0];
        if (planWO) {
          rows.push('<div class="cust-kv"><span>Plan</span><strong>' + esc((planWO.cadence === "weekly" ? "Weekly" : "Biweekly") + " · " + (planWO.visitCount || "?") + " visits") + "</strong></div>");
          rows.push('<div class="cust-kv"><span>Crew</span><strong>' + esc(planWO.vendorBusiness || "Not assigned") + "</strong></div>");
        }
        if (quotes.length) {
          var q0 = quotes[0];
          rows.push('<div class="cust-kv"><span>Latest quote</span><strong>' + esc((q0.service || "Service") + " · $" + (Number(q0.total) || 0).toLocaleString()) + "</strong></div>");
          rows.push('<div class="cust-kv"><span>Quote status</span><strong>' + esc(q0.status === "signed" ? "Signed" : "Awaiting signature") + "</strong></div>");
        }
        if (signed.length) {
          var sq = signed[0];
          var sqMs = custDateMs(sq.signedAt);
          rows.push('<div class="cust-kv"><span>Signed</span><strong>' + esc((sq.signedName || "Customer") + (sqMs ? " \u00b7 " + new Date(sqMs).toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" }) : "")) + "</strong></div>");
          if (sq.agreementDriveUrl) rows.push('<div class="cust-kv"><span>Agreement</span><strong><a href="' + esc(sq.agreementDriveUrl) + '" target="_blank" rel="noopener" style="color:var(--gold-bright)">View signed agreement (PDF)</a></strong></div>');
        }
        if (ctx.next) rows.push('<div class="cust-kv"><span>Next visit</span><strong>' + esc(new Date(ctx.next.ms).toLocaleDateString([], { weekday: "short", month: "short", day: "numeric", year: "numeric" })) + "</strong></div>");
        planBox.innerHTML = rows.length ? rows.join("") : '<p class="sr-faint">No plan on file yet. When a quote is built and signed, the plan shows up here.</p>';
      }
      var tlBox = $("cust-timeline");
      if (tlBox) {
        var evs = [];
        ctx.wos.forEach(function (row) {
          var w = row.w, cms = custDateMs(w.createdAt);
          if (cms) evs.push({ ms: cms, icon: "\U0001F6E0", text: "Work order created: " + (w.title || "Job") + " · " + String(w.status || "").replace(/_/g, " ") });
          var sms = custDateMs(w.scheduledFor);
          if (sms) evs.push({ ms: sms, icon: "\U0001F4C5", text: "Visit scheduled: " + (w.title || "Service") + (w.vendorBusiness ? " · " + w.vendorBusiness : "") });
        });
        quotes.forEach(function (q) {
          var cms2 = custDateMs(q.createdAt);
          if (cms2) evs.push({ ms: cms2, icon: "\U0001F4C4", text: "Quote sent: " + (q.service || "Service") + " · $" + (Number(q.total) || 0).toLocaleString() });
          var sms2 = custDateMs(q.signedAt);
          if (sms2) evs.push({ ms: sms2, icon: "\u270D", text: "Quote signed by " + (q.signedName || "customer") });
        });
        var keys = ["customer:" + id];
        if (d.leadId) keys.push("hot_lead:" + d.leadId);
        ctx.wos.forEach(function (row) { keys.push("work_order:" + row.id); });
        var nps = keys.map(function (k) {
          return db.collection("item_notes").where("entityKey", "==", k).limit(50).get().then(function (qs) {
            qs.forEach(function (doc) {
              var n = doc.data(), nms = custDateMs(n.createdAt);
              if (nms) evs.push({ ms: nms, icon: n.kind === "call" ? "\U0001F4DE" : "\U0001F4DD", text: (n.kind === "call" ? "Call" + (n.outcome ? " (" + outcomeLabel(n.outcome) + ")" : "") + ": " : "Note: ") + String(n.text || "").slice(0, 140) });
            });
          }).catch(function () {});
        });
        Promise.all(nps).then(function () { custTlEvs = evs; renderCustTimeline(); });
      }
    }).catch(function () {});
  }
  function loadCustOpenTasks(id, d) {
    var box = $("cust-tasks");
    if (!box) return;
    var found = {};
    function collect(qs) { qs.forEach(function (doc) { found[doc.id] = doc.data(); }); }
    var ps = [db.collection("tasks").where("entityId", "==", id).limit(50).get().then(collect).catch(function () {})];
    if (d.leadId) ps.push(db.collection("tasks").where("entityId", "==", d.leadId).limit(50).get().then(collect).catch(function () {}));
    Promise.all(ps).then(function () {
      var all = Object.keys(found).map(function (tid) { return { id: tid, t: found[tid] }; });
      var rows = all.filter(function (r) { return !r.t.done; });
      rows.sort(function (a, b) {
        if (custTaskSort === "due-desc") return String(b.t.dueDate || "0000") < String(a.t.dueDate || "0000") ? -1 : 1;
        if (custTaskSort === "az") return String(a.t.title || "").toLowerCase() < String(b.t.title || "").toLowerCase() ? -1 : 1;
        if (custTaskSort === "new") return custDateMs(b.t.createdAt) - custDateMs(a.t.createdAt);
        return String(a.t.dueDate || "9999") < String(b.t.dueDate || "9999") ? -1 : 1;
      });
      var todayKey = localDateKey(new Date());
      function taskMeta(t) {
        var bits = [];
        if (t.dueDate) bits.push("Due " + fmtFollowDate(t.dueDate) + (t.dueTime ? " \u00b7 " + fmtTaskTime(t.dueTime) : ""));
        if (t.assigneeEmail) bits.push(pgTaskAssigneeLabel(t));
        return bits.join(" \u00b7 ");
      }
      var html = "";
      if (!rows.length) html += '<p class="sr-faint">No open tasks for this customer.</p>';
      html += rows.map(function (r) {
        var overdue = r.t.dueDate && r.t.dueDate < todayKey;
        return '<div class="cust-task-row"><div class="cust-task-tx"><strong>' + esc(r.t.title || "Task") + "</strong>" +
          (taskMeta(r.t) ? "<small" + (overdue ? ' style="color:#d66"' : "") + ">" + esc(taskMeta(r.t)) + (overdue ? " \u00b7 overdue" : "") + "</small>" : "") + '</div>' +
          '<button type="button" class="mini" data-taskdone="' + r.id + '">\u2713 Done</button></div>';
      }).join("");
      // v86: no "Recently done" list here anymore. Completed tasks
      // disappear everywhere they were listed (Edwin, Oct 19); the docs
      // stay in Firestore with done=true, this is display only.
      box.innerHTML = html;
      box.querySelectorAll("[data-taskdone]").forEach(function (b) {
        b.addEventListener("click", function () { setTimeout(function () { if (custId) loadCustOpenTasks(custId, custData || {}); }, 700); });
      });
    });
  }

  function logCustomerService() {
    if (!custId) return;
    var err = $("cust-svc-err"); err.classList.add("hidden");
    var key = $("cust-svc-date").value || localDateKey(new Date());
    var label = $("cust-svc-label").value.trim() || "Service visit";
    var crew = $("cust-svc-crew") ? $("cust-svc-crew").value.trim() : "";
    var noteText = $("cust-svc-note") ? $("cust-svc-note").value.trim() : "";
    var photoUrls = ($("cust-svc-photos") ? $("cust-svc-photos").value : "").split(/[\s,]+/).map(function (u) { return u.trim(); }).filter(function (u) { return /^https?:\/\//i.test(u); });
    var d = custData || {};
    var btn = $("cust-svc-btn"); btn.disabled = true;
    var entry = { visitDate: key, completedAt: key, title: label, vendorBusiness: crew, note: noteText, photos: photoUrls, manual: true };
    // The entry lands on the customer's most recent work order's visitLog;
    // a customer with no work order yet gets a manual-log work order so the
    // history has somewhere true to live.
    var targetId = null, targetMs = -1;
    if (custHistFound) {
      Object.keys(custHistFound).forEach(function (wid) {
        var w = custHistFound[wid] || {};
        var ms = tsMs(w.updatedAt) || tsMs(w.createdAt);
        if (ms >= targetMs) { targetMs = ms; targetId = wid; }
      });
    }
    var entryWrite;
    if (targetId) {
      entryWrite = db.collection("work_orders").doc(targetId).update({
        visitLog: firebase.firestore.FieldValue.arrayUnion(entry),
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      });
    } else {
      entryWrite = addWorkOrderWithTicket({
        title: label, kind: "manual_log", category: "Lawn care", status: "done",
        customerId: custId, customerName: d.name || "", address: d.address || "", area: d.area || "",
        visitLog: [entry], broadcast: false,
        createdAt: firebase.firestore.FieldValue.serverTimestamp(),
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      });
    }
    entryWrite.then(function () {
      return db.collection("customers").doc(custId).update({
        lastServiceAt: firebase.firestore.Timestamp.fromDate(new Date(key + "T12:00:00")),
        lastServiceLabel: label,
        totalJobs: (d.totalJobs || 0) + 1,
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      });
    }).then(function () {
      return saveItemNote({
        entityType: "customer", entityId: custId, entityLabel: d.name || "Customer",
        kind: "note", outcome: "", text: "Service logged: " + label + " on " + fmtFollowDate(key) + (crew ? " by " + crew : "") + (photoUrls.length ? " (" + photoUrls.length + (photoUrls.length === 1 ? " photo" : " photos") + ")" : ""),
        followUpOn: null
      });
    }).then(function () {
      logActivity("Logged a service for customer " + (d.name || ""));
      loadCustomers();
      openCustomer(custId);
    }).catch(function (e) {
      err.textContent = "Could not log: " + (e.message || e);
      err.classList.remove("hidden");
    }).finally(function () { btn.disabled = false; });
  }
  function saveCustomerNote() {
    if (!custId) return;
    var text = $("cnText").value.trim();
    var err = $("cnErr"); err.classList.add("hidden");
    if (!custOutcome && !text) { err.textContent = "Pick a call outcome or write a note first."; err.classList.remove("hidden"); return; }
    var btn = $("cnSave"); btn.disabled = true;
    var label = (custData && custData.name) || "Customer";
    saveItemNote({
      entityType: "customer", entityId: custId, entityLabel: label,
      kind: custOutcome ? "call" : "note", outcome: custOutcome, text: text,
      followUpOn: $("cnFollow").value || null
    }).then(function () {
      logActivity((custOutcome ? "Logged a call (" + outcomeLabel(custOutcome) + ") with customer " : "Added a note on customer ") + label);
      $("cnOk").classList.remove("hidden");
      $("cnText").value = ""; $("cnFollow").value = "";
      custOutcome = "";
      document.querySelectorAll("[data-custoutcome]").forEach(function (x) { x.classList.remove("active"); });
      loadItemNotes("customer", custId, $("cnNotes"));
      loadFollowUps();
    }).catch(function (e) {
      err.textContent = "Could not save: " + (e.message || e);
      err.classList.remove("hidden");
    }).finally(function () { btn.disabled = false; });
  }

  /* ---------- Work order notes modal ---------- */
  var woNoteId = null, woNoteTitle = "";
  function openWorkOrderNotes(id) {
    db.collection("work_orders").doc(id).get().then(function (snap) {
      if (!snap.exists) return;
      var w = snap.data();
      woNoteId = id; woNoteTitle = w.title || "Work order";
      var woToolsEntity = { label: woNoteTitle, area: w.area || "", address: w.address || "", service: w.category || "" };
      var box = $("woNoteBody");
      box.innerHTML = '<h3 id="woNoteTitle">' + esc(woNoteTitle) + "</h3>" +
        '<p class="sr-meta">' + pill(w.status) + " <span>" + esc(w.area || "") + " · " + esc(w.vendorBusiness || "broadcast") + "</span></p>" +
        ((w.area || w.address) ? pgJobToolsHtml(woToolsEntity) : "") +
        (w.details ? '<div class="sr-card"><h4>Job details</h4><p>' + esc(w.details).replace(/\n/g, "<br>") + "</p></div>" : "") +
        (w.kind === "quote_request" ? '<div class="sr-card"><h4>Send to vendors</h4><p class="sr-faint" style="margin-bottom:8px">Sends this work order out for vendor pricing (the background watch emails and pushes the vendor). Converting the lead did not send it.</p>' + woSendHtml(id, w) + "</div>" : "") +
        '<div class="sr-card"><h4>Crew assignment</h4>' + woAssignHtml(w, id) + "</div>" +
        '<div class="sr-card"><h4>Notes & updates</h4>' +
        '<div class="note-form"><label>New note<textarea id="wonText" rows="3" placeholder="What happened, what is next…"></textarea></label>' +
        '<label>Follow-up date (optional)<input type="date" id="wonFollow"></label></div>' +
        '<div class="sr-actions"><button class="btn btn-gold btn-sm" id="wonSave" type="button">Save note</button></div>' +
        '<p class="aok hidden" id="wonOk" style="margin-top:10px">Note saved.</p>' +
        '<p class="aerr hidden" id="wonErr" style="margin-top:10px"></p>' +
        '<div class="sr-comments" id="wonNotes" style="margin-top:14px"></div></div>';
      $("woNoteModal").classList.remove("hidden");
      document.body.style.overflow = "hidden";
      loadItemNotes("work_order", id, $("wonNotes"));
      $("wonSave").addEventListener("click", saveWorkOrderNote);
      if (w.area || w.address) wireJobTools(box, woToolsEntity, function () { closeWorkOrderNotes(); });
    });
  }
  function closeWorkOrderNotes() {
    $("woNoteModal").classList.add("hidden");
    document.body.style.overflow = "";
    woNoteId = null; woNoteTitle = "";
  }
  function saveWorkOrderNote() {
    if (!woNoteId) return;
    var text = $("wonText").value.trim();
    var err = $("wonErr"); err.classList.add("hidden");
    if (!text) { err.textContent = "Write the note first."; err.classList.remove("hidden"); return; }
    var btn = $("wonSave"); btn.disabled = true;
    saveItemNote({
      entityType: "work_order", entityId: woNoteId, entityLabel: woNoteTitle,
      kind: "note", outcome: "", text: text,
      followUpOn: $("wonFollow").value || null
    }).then(function () {
      logActivity("Added a note to work order: " + woNoteTitle);
      $("wonOk").classList.remove("hidden");
      $("wonText").value = ""; $("wonFollow").value = "";
      loadItemNotes("work_order", woNoteId, $("wonNotes"));
      loadFollowUps();
    }).catch(function (e) {
      err.textContent = "Could not save: " + (e.message || e);
      err.classList.remove("hidden");
    }).finally(function () { btn.disabled = false; });
  }

  /* ---------- Job tools: "Vendors for this job" + globe (Edwin, 2026-10-15) ---------- */
  // Shared by the hot-lead detail/notes modal and the work-order notes
  // modal. Given the entity being evaluated ({label, area, address,
  // service}), the tools row offers: (1) a vendor browser window listing
  // every approved/pending vendor as a designed card — searchable,
  // filterable by service category, sortable, badged for area/service
  // matches, with each vendor's distance from the job — and (2) a globe
  // button that opens the shared vendor Earth project with the job
  // address copied for paste-search (Earth projects cannot deep-link an
  // address).
  var PG_EARTH_URL = "https://earth.google.com/earth/d/1YGd8Uu_nKUiL_gTt5ErZoBf_ToK4e9--";
  var pgVmUnderlyingClose = null;

  function pgNorm(s) { return String(s == null ? "" : s).toLowerCase().trim(); }
  function pgAreaCandidates(entity) {
    var out = [];
    function push(x) {
      var n = pgNorm(x);
      if (n && out.indexOf(n) < 0) out.push(n);
    }
    push(entity.area);
    if (entity.address) {
      var parts = String(entity.address).split(",").map(function (p) { return p.trim(); }).filter(Boolean);
      if (parts.length >= 2) push(parts[1].replace(/\s+\b[A-Z]{2}\b(?:\s+\d{5}(?:-\d{4})?)?$/, "").trim());
    }
    return out;
  }
  function pgAreaHit(vendorAreas, candidates) {
    var hit = false;
    (vendorAreas || []).forEach(function (va) {
      var n = pgNorm(va);
      if (!n) return;
      candidates.forEach(function (c) {
        if (c.length < 3) return;
        if (n.indexOf(c) >= 0 || c.indexOf(n) >= 0) hit = true;
      });
    });
    return hit;
  }
  function pgServiceHit(vendorServices, serviceText) {
    var st = pgNorm(serviceText);
    if (!st) return false;
    var hit = false;
    (vendorServices || []).forEach(function (s) {
      var vs = pgNorm(s);
      if (vs && (vs.indexOf(st) >= 0 || st.indexOf(vs) >= 0)) hit = true;
    });
    return hit;
  }

  function pgTsMs(ts) {
    if (!ts) return 0;
    try {
      if (ts.toDate) return ts.toDate().getTime();
      if (ts.seconds) return ts.seconds * 1000;
      var t = new Date(ts).getTime();
      return isNaN(t) ? 0 : t;
    } catch (e) { return 0; }
  }
  function pgCrewOf(v) { return v.crewSize || v.crew || ""; }
  function pgOriginQuery(entity) {
    var addr = String((entity && entity.address) || "").trim();
    if (addr) return addr;
    var area = String((entity && entity.area) || "").trim();
    return area ? area + ", FL" : "";
  }
  function pgVendorPointQuery(v) {
    var addr = String((v && v.address) || "").trim();
    if (addr) return addr;
    var areas = (v && v.areas) || [];
    for (var i = 0; i < areas.length; i++) {
      var a = String(areas[i] || "").trim();
      if (a) return a + ", FL";
    }
    return "";
  }
  function pgCleanAddr(q) {
    return String(q || "").replace(/,?\s*(unit|apt\.?|apartment|suite|ste\.?|#)\s*[A-Za-z0-9-]+/gi, "").replace(/\s+,/g, ",").replace(/,\s*,/g, ", ").trim();
  }
  // Tries the full query, then the unit-stripped query, then the bare area,
  // so addresses with apartment/unit parts still resolve to a point.
  function pgGeocodeLoose(q, areaQ) {
    return pgGeocode(q).then(function (pt) {
      if (pt) return pt;
      var cleaned = pgCleanAddr(q);
      if (cleaned && cleaned !== q) return pgGeocode(cleaned).then(function (pt2) { return pt2 || (areaQ ? pgGeocode(areaQ) : null); });
      return areaQ ? pgGeocode(areaQ) : null;
    });
  }

  // Loads EVERY vendor who could take work (approved or pending; archived
  // and rejected stay out) and annotates each row with how it matches the
  // job: covers the area, does the service. Distance back to the job is
  // filled in later by the geocoder (row.dist; row.distState goes
  // "idle" -> "busy" -> "done").
  function pgLoadVendorRows(entity) {
    entity = entity || {};
    var candidates = pgAreaCandidates(entity);
    return db.collection("vendors").limit(100).get().then(function (qs) {
      var rows = [];
      qs.forEach(function (doc) {
        var v = doc.data();
        var st = vStatus(v);
        if (st !== "approved" && st !== "pending") return;
        rows.push({
          id: doc.id, v: v, status: st,
          areaMatch: !!candidates.length && pgAreaHit(v.areas, candidates),
          serviceMatch: pgServiceHit(v.services, entity.service),
          dist: null, distState: "idle", createdMs: pgTsMs(v.createdAt)
        });
      });
      return rows;
    });
  }

  // v24 contract kept for compatibility: approved vendors covering the
  // job's area, service matches first. The browser below works off
  // pgLoadVendorRows directly.
  window.pgVendorMatch = function (entity) {
    return pgLoadVendorRows(entity).then(function (rows) {
      return rows.filter(function (r) { return r.status === "approved" && r.areaMatch; })
        .sort(function (a, b) { return (b.serviceMatch ? 1 : 0) - (a.serviceMatch ? 1 : 0); });
    });
  };

  /* ----- Geocoding (Nominatim) + Haversine, cached ----- */
  var PG_GEO_LS_KEY = "pg_geo_cache_v1";
  var pgGeoMem = null;
  function pgGeoCacheLoad() {
    if (pgGeoMem) return pgGeoMem;
    pgGeoMem = {};
    try {
      var raw = localStorage.getItem(PG_GEO_LS_KEY);
      if (raw) { var parsed = JSON.parse(raw); if (parsed && typeof parsed === "object") pgGeoMem = parsed; }
    } catch (e) {}
    return pgGeoMem;
  }
  function pgGeoCacheSave() {
    try { localStorage.setItem(PG_GEO_LS_KEY, JSON.stringify(pgGeoMem)); } catch (e) {}
  }
  function pgGeoKey(q) { return String(q || "").toLowerCase().replace(/\s+/g, " ").trim(); }
  function pgGeoCached(query) {
    var cache = pgGeoCacheLoad(), key = pgGeoKey(query);
    return key && Object.prototype.hasOwnProperty.call(cache, key);
  }
  // Resolves to [lat, lon] or null. Hits (and misses) are cached in
  // localStorage keyed by the normalized query, so repeat opens are
  // instant; network failures are NOT cached, so a later open can retry.
  function pgGeocode(query) {
    var key = pgGeoKey(query);
    if (!key) return Promise.resolve(null);
    var cache = pgGeoCacheLoad();
    if (Object.prototype.hasOwnProperty.call(cache, key)) return Promise.resolve(cache[key]);
    var url = "https://nominatim.openstreetmap.org/search?format=json&limit=1&q=" + encodeURIComponent(query);
    return fetch(url, { headers: { "Accept": "application/json" } }).then(function (res) {
      if (!res.ok) throw new Error("geocode " + res.status);
      return res.json();
    }).then(function (arr) {
      var pt = null;
      if (arr && arr.length && isFinite(+arr[0].lat) && isFinite(+arr[0].lon)) pt = [+arr[0].lat, +arr[0].lon];
      cache[key] = pt; pgGeoCacheSave();
      return pt;
    }).catch(function () { return null; });
  }
  function pgHaversineMi(a, b) {
    var R = 3958.8, rad = Math.PI / 180;
    var dLat = (b[0] - a[0]) * rad, dLon = (b[1] - a[1]) * rad;
    var s = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(a[0] * rad) * Math.cos(b[0] * rad) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return R * 2 * Math.atan2(Math.sqrt(s), Math.sqrt(1 - s));
  }
  function pgDelay(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  function pgJobToolsHtml(entity) {
    var target = entity.address || entity.area || "";
    return '<div class="sr-actions" style="margin:2px 0 12px">' +
      '<button class="mini" type="button" data-pgvendors="1">Vendors for this job</button>' +
      '<button class="mini" type="button" data-pgglobe="1"' + (target ? ' title="' + esc(target) + '"' : "") + ">🌐 View on globe</button></div>";
  }
  function wireJobTools(scope, entity, closeUnderlyingFn) {
    if (!scope) return;
    var vb = scope.querySelector("[data-pgvendors]");
    if (vb) vb.addEventListener("click", function () {
      pgVmUnderlyingClose = closeUnderlyingFn || null;
      window.openJobVendorTools(entity);
    });
    var gb = scope.querySelector("[data-pgglobe]");
    if (gb) gb.addEventListener("click", function () { pgOpenGlobe(entity); });
  }
  function pgOpenGlobe(entity) {
    var target = String((entity && (entity.address || entity.area)) || "").trim();
    if (target) {
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          var p = navigator.clipboard.writeText(target);
          if (p && p.catch) p.catch(function () {});
        }
      } catch (e) {}
    }
    window.open(PG_EARTH_URL, "_blank", "noopener");
  }

  function ensurePgVmModal() {
    ensurePgVbStyles();
    if ($("pgVmModal")) return;
    var ov = document.createElement("div");
    ov.className = "modal-overlay hidden";
    ov.id = "pgVmModal";
    ov.innerHTML = '<div class="modal sr-modal" role="dialog" aria-modal="true" aria-labelledby="pgVmTitle">' +
      '<button type="button" class="pg-backbtn" id="pgVmBack" aria-label="Back">&#8249; Back</button>' +
      '<button class="modal-close" id="pgVmClose" aria-label="Close">×</button><div id="pgVmBody"></div></div>';
    document.body.appendChild(ov);
    ov.addEventListener("click", function (e) { if (e.target === ov) closePgVmModal(); });
    $("pgVmClose").addEventListener("click", closePgVmModal);
    $("pgVmBack").addEventListener("click", closePgVmModal);
  }
  function closePgVmModal() {
    var m = $("pgVmModal");
    if (m) m.classList.add("hidden");
  }
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") closePgVmModal();
  });

  /* ----- Vendor browser (v25): searchable, filterable, distance-aware ----- */
  // Replaces the v24 match list. Shows ALL approved + pending vendors as
  // designed cards, with live search, service-category chips, sorting
  // (closest / name / newest), match badges, and each vendor's distance
  // from the job geocoded in the background (never blocks the render).
  var pgVb = null; // {entity, rows, cats, search, cat, sort, origin, geoDone, seq}
  var pgVbStylesDone = false;

  function ensurePgVbStyles() {
    if (pgVbStylesDone) return;
    pgVbStylesDone = true;
    var s = document.createElement("style");
    s.id = "pgVbStyles";
    s.textContent =
      "#pgVmModal .modal{width:min(920px,100%)}" +
      "#pgVmBody{padding:26px 30px 30px;overflow-y:auto;min-height:0;flex:1 1 auto}" +
      "#pgVmBody h3{padding:0}" +
      "@media (max-width:640px){#pgVmBody{padding:20px 16px 24px}}" +
      ".pgvb-ctx{display:flex;flex-wrap:wrap;gap:12px 30px;background:rgba(255,255,255,.03);border:1px solid var(--line-soft);border-radius:14px;padding:14px 18px;margin:4px 0 16px}" +
      ".pgvb-ctxi{min-width:0}" +
      ".pgvb-ctxi .k{display:block;font-size:.64rem;font-weight:700;text-transform:uppercase;letter-spacing:.14em;color:var(--faint);margin-bottom:2px}" +
      ".pgvb-ctxi .v{font-weight:700;font-size:.95rem;color:var(--text)}" +
      ".pgvb-controls{display:flex;gap:10px;flex-wrap:wrap;margin-bottom:10px}" +
      ".pgvb-search{flex:1 1 230px;display:flex;align-items:center;border:1px solid var(--line);border-radius:999px;padding:0 16px;background:rgba(255,255,255,.04)}" +
      ".pgvb-search:focus-within{border-color:var(--gold);box-shadow:0 0 0 3px rgba(201,162,75,.18)}" +
      ".pgvb-search input{flex:1;min-width:0;border:0;background:transparent;color:var(--text);font:inherit;font-size:.92rem;padding:10px 0;outline:none}" +
      ".pgvb-sort{border:1px solid var(--line);border-radius:999px;background:rgba(255,255,255,.04);color:var(--text);font:inherit;font-size:.88rem;padding:10px 14px;cursor:pointer}" +
      ".pgvb-chips{display:flex;gap:8px;overflow-x:auto;padding:2px 2px 8px}" +
      ".pgvb-chip{flex:0 0 auto;padding:7px 14px;border-radius:999px;border:1px solid var(--line-soft);background:transparent;color:var(--muted);font:inherit;font-size:.8rem;font-weight:700;cursor:pointer;white-space:nowrap;transition:all .15s ease}" +
      ".pgvb-chip:hover{border-color:var(--gold);color:var(--gold-bright)}" +
      ".pgvb-chip.active{background:linear-gradient(135deg,#e8bd4e,#c9982f);color:#241a0c;border-color:transparent}" +
      ".pgvb-chip .cnt{opacity:.6;font-weight:400}" +
      ".pgvb-status{color:var(--faint);font-size:.82rem;margin:4px 0 12px}" +
      ".pgvb-foot{color:var(--faint);font-size:.8rem;margin:12px 0 0}" +
      ".pgvb-empty{border:1px dashed var(--line);border-radius:14px;padding:26px 20px;text-align:center;display:grid;gap:6px;justify-items:center;color:var(--muted)}" +
      ".pgvb-empty strong{color:var(--text);font-size:1rem}" +
      ".pgvb-empty span{font-size:.86rem}" +
      ".pgvb-empty .mini{margin-top:8px}" +
      ".pgvb-card{display:flex;gap:14px;align-items:flex-start;background:linear-gradient(180deg,rgba(255,255,255,.05),rgba(255,255,255,.015)),var(--card);border:1px solid var(--line);border-radius:14px;padding:16px 18px;margin-bottom:10px}" +
      ".pgvb-card.both{box-shadow:inset 3px 0 0 var(--gold)}" +
      ".pgvb-av{flex:0 0 auto;width:52px;height:52px;border-radius:50%;border:2px solid var(--gold);background:radial-gradient(circle at 32% 28%,rgba(245,197,66,.38),rgba(201,162,39,.10) 72%);color:var(--gold-bright);display:flex;align-items:center;justify-content:center;font-weight:800;font-size:1rem;letter-spacing:.02em}" +
      ".pgvb-main{flex:1;min-width:0}" +
      ".pgvb-toprow{display:flex;align-items:center;gap:10px;flex-wrap:wrap}" +
      ".pgvb-biz{font-weight:800;font-size:1rem;color:var(--text);line-height:1.25;overflow-wrap:anywhere}" +
      ".pgvb-contact{color:var(--muted);font-size:.84rem;margin-top:2px}" +
      ".pgvb-badges{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}" +
      ".pgvb-badge{font-size:.66rem;font-weight:700;letter-spacing:.06em;text-transform:uppercase;border-radius:999px;padding:3px 10px;background:rgba(201,162,39,.16);color:var(--gold-bright);border:1px solid rgba(201,162,39,.38)}" +
      ".pgvb-info{color:var(--muted);font-size:.85rem;margin-top:8px;display:flex;gap:4px 18px;flex-wrap:wrap}" +
      ".pgvb-info a{color:var(--gold-bright);text-decoration:none;font-weight:700}" +
      ".pgvb-svcs{display:flex;gap:6px;flex-wrap:wrap;margin-top:9px}" +
      ".pgvb-svc{font-size:.72rem;border:1px solid var(--line-soft);border-radius:999px;padding:3px 9px;color:var(--muted);background:rgba(255,255,255,.03)}" +
      ".pgvb-svc.more{color:var(--gold-bright);border-color:rgba(201,162,39,.38)}" +
      ".pgvb-areas{color:var(--faint);font-size:.78rem;margin-top:8px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}" +
      ".pgvb-side{flex:0 0 auto;min-width:94px;display:flex;flex-direction:column;align-items:flex-end;gap:10px;text-align:right}" +
      ".pgvb-dist .n{font-size:1.5rem;font-weight:800;color:var(--text);line-height:1;font-variant-numeric:tabular-nums}" +
      ".pgvb-dist .n small{font-size:.78rem;font-weight:700;color:var(--muted)}" +
      ".pgvb-dist .c{font-size:.62rem;text-transform:uppercase;letter-spacing:.12em;color:var(--faint);margin-top:3px}" +
      ".pgvb-dist.pend .n{color:var(--faint)}" +
      "@media (max-width:560px){.pgvb-card{flex-wrap:wrap}.pgvb-side{flex-direction:row;align-items:center;justify-content:space-between;width:100%;text-align:left}}" +
      ":root.pg-light .pgvb-card{background:#ffffff;border-color:#e7e4da;box-shadow:0 2px 12px rgba(20,20,20,.05)}" +
      ":root.pg-light .pgvb-ctx{background:#f6f5f1;border-color:#e5e2d8}" +
      ":root.pg-light .pgvb-search,:root.pg-light .pgvb-sort{background:#ffffff;border-color:#d8d4c8;color:#1b1b1b}" +
      ":root.pg-light .pgvb-search input{color:#1b1b1b}" +
      ":root.pg-light .pgvb-chip{background:#ffffff}" +
      ":root.pg-light .pgvb-svc{background:#f6f5f1}" +
      ":root.pg-light .pgvb-empty{border-color:#d8d4c8}";
    document.head.appendChild(s);
  }

  function pgInitials(name) {
    var words = String(name || "Vendor").replace(/\s+/g, " ").trim().split(" ").filter(Boolean);
    var first = words[0] || "V";
    var ini = first.charAt(0) + (words.length > 1 ? words[1].charAt(0) : (first.charAt(1) || ""));
    return ini.toUpperCase();
  }
  function pgVbCategories(rows) {
    var map = {};
    rows.forEach(function (r) {
      (r.v.services || []).forEach(function (sv) {
        var label = String(sv || "").replace(/\s+/g, " ").trim();
        if (!label) return;
        var key = label.toLowerCase();
        if (!map[key]) map[key] = { label: label, count: 0 };
        map[key].count++;
      });
    });
    return Object.keys(map).map(function (k) { return map[k]; }).sort(function (a, b) {
      return b.count - a.count || a.label.localeCompare(b.label);
    });
  }
  function pgRowHasCat(row, catLabel) {
    if (!catLabel) return true;
    var key = catLabel.toLowerCase();
    return (row.v.services || []).some(function (sv) {
      return String(sv || "").replace(/\s+/g, " ").trim().toLowerCase() === key;
    });
  }
  function pgVbCounts(state) {
    var cover = 0, svc = 0;
    state.rows.forEach(function (r) { if (r.areaMatch) cover++; if (r.serviceMatch) svc++; });
    return { total: state.rows.length, cover: cover, svc: svc };
  }
  function pgVbUpdateStatus(state) {
    var el = $("pgVbStatus");
    if (!el || pgVb !== state) return;
    var c = pgVbCounts(state);
    var txt = c.total + (c.total === 1 ? " vendor" : " vendors") +
      " · " + c.cover + " cover this area · " + c.svc + " do this service";
    if (!state.geoDone && pgOriginQuery(state.entity)) txt += " · measuring distances…";
    el.textContent = txt;
  }
  function pgVbVisibleRows(state) {
    var q = pgNorm(state.search);
    var rows = state.rows.filter(function (r) {
      if (!pgRowHasCat(r, state.cat)) return false;
      if (!q) return true;
      var v = r.v;
      var hay = pgNorm([v.business, v.name, v.phone, v.address,
        (v.services || []).join(" "), (v.areas || []).join(" ")].join(" "));
      return hay.indexOf(q) >= 0;
    });
    function byName(a, b) { return pgNorm(a.v.business || a.v.name).localeCompare(pgNorm(b.v.business || b.v.name)); }
    if (state.sort === "name") rows.sort(byName);
    else if (state.sort === "newest") rows.sort(function (a, b) { return b.createdMs - a.createdMs || byName(a, b); });
    else rows.sort(function (a, b) { // closest first; unknown distance last
      var da = a.dist == null ? Infinity : a.dist;
      var db = b.dist == null ? Infinity : b.dist;
      if (da !== db) return da - db;
      var ma = (a.areaMatch ? 1 : 0) + (a.serviceMatch ? 1 : 0);
      var mb = (b.areaMatch ? 1 : 0) + (b.serviceMatch ? 1 : 0);
      if (ma !== mb) return mb - ma;
      return byName(a, b);
    });
    return rows;
  }
  function pgVbDistHtml(row) {
    if (row.dist != null) return '<div class="n">' + row.dist.toFixed(1) + " <small>mi</small></div>" + '<div class="c">from job</div>';
    if (row.distState === "done") return '<div class="n">—</div><div class="c">from job</div>';
    return '<div class="n">…</div><div class="c">measuring</div>';
  }
  function pgVbPaintDist(row) {
    var el = document.querySelector('[data-pgvb-dist="' + row.id + '"]');
    if (!el) return;
    el.innerHTML = pgVbDistHtml(row);
    el.classList.toggle("pend", row.dist == null && row.distState !== "done");
  }
  function pgVbCardHtml(row) {
    var v = row.v;
    var biz = v.business || v.name || "Vendor";
    var crew = pgCrewOf(v);
    var digits = String(v.phone || "").replace(/\D/g, "");
    var svcs = (v.services || []).map(function (sv) { return String(sv || "").replace(/\s+/g, " ").trim(); }).filter(Boolean);
    var shown = svcs.slice(0, 4), extra = svcs.length - shown.length;
    var areas = (v.areas || []).filter(Boolean);
    var badges = "";
    if (row.areaMatch) badges += '<span class="pgvb-badge">Covers this area</span>';
    if (row.serviceMatch) badges += '<span class="pgvb-badge">Does this service</span>';
    var info = "";
    if (crew) info += "<span>Crew: " + esc(crew) + "</span>";
    var phoneDisp = v.phone;
    if (digits.length === 10) phoneDisp = "(" + digits.slice(0, 3) + ") " + digits.slice(3, 6) + "-" + digits.slice(6);
    else if (digits.length === 11 && digits.charAt(0) === "1") phoneDisp = "(" + digits.slice(1, 4) + ") " + digits.slice(4, 7) + "-" + digits.slice(7);
    if (v.phone) info += '<span>Call: <a href="tel:' + esc(digits) + '">' + esc(phoneDisp) + "</a></span>";
    if (v.equipment) info += "<span>" + esc(v.equipment) + "</span>";
    return '<div class="pgvb-card' + (row.areaMatch && row.serviceMatch ? " both" : "") + '">' +
      '<div class="pgvb-av">' + esc(pgInitials(biz)) + "</div>" +
      '<div class="pgvb-main">' +
        '<div class="pgvb-toprow"><span class="pgvb-biz">' + esc(biz) + "</span>" + pill(row.status) + "</div>" +
        (v.name && v.name !== biz ? '<div class="pgvb-contact">' + esc(v.name) + "</div>" : "") +
        (badges ? '<div class="pgvb-badges">' + badges + "</div>" : "") +
        (info ? '<div class="pgvb-info">' + info + "</div>" : "") +
        (shown.length ? '<div class="pgvb-svcs">' + shown.map(function (sv) { return '<span class="pgvb-svc">' + esc(sv) + "</span>"; }).join("") +
          (extra > 0 ? '<span class="pgvb-svc more">+' + extra + " more</span>" : "") + "</div>" : "") +
        (areas.length ? '<div class="pgvb-areas" title="' + esc(areas.join(", ")) + '">Areas: ' + esc(areas.join(", ")) + "</div>" : "") +
      "</div>" +
      '<div class="pgvb-side"><div class="pgvb-dist' + (row.dist == null && row.distState !== "done" ? " pend" : "") + '" data-pgvb-dist="' + row.id + '">' + pgVbDistHtml(row) + "</div>" +
      '<button class="mini" type="button" data-pgvmopen="' + row.id + '">Open</button></div></div>';
  }
  function pgVbRenderChips(state) {
    var box = $("pgVbChips");
    if (!box || pgVb !== state) return;
    var html = '<button type="button" class="pgvb-chip' + (!state.cat ? " active" : "") + '" data-pgvbcat="">All</button>';
    html += state.cats.map(function (c) {
      return '<button type="button" class="pgvb-chip' + (state.cat === c.label ? " active" : "") + '" data-pgvbcat="' + esc(c.label) + '">' + esc(c.label) + ' <span class="cnt">' + c.count + "</span></button>";
    }).join("");
    box.innerHTML = html;
    box.querySelectorAll("[data-pgvbcat]").forEach(function (b) {
      b.addEventListener("click", function () {
        state.cat = b.getAttribute("data-pgvbcat") || "";
        pgVbRenderChips(state);
        pgVbRenderList(state);
      });
    });
  }
  function pgVbRenderList(state) {
    var list = $("pgVbList");
    if (!list || pgVb !== state) return;
    var rows = pgVbVisibleRows(state);
    var foot = $("pgVbFoot");
    if (!state.rows.length) {
      list.innerHTML = '<div class="pgvb-empty"><strong>No vendors on file yet.</strong><span>When a vendor registers, they show up here automatically.</span></div>';
    } else if (!rows.length) {
      list.innerHTML = '<div class="pgvb-empty"><strong>No vendors match</strong><span>Try a different search or category.</span>' +
        '<button class="mini" type="button" id="pgVbClear">Clear filters</button></div>';
      var c = $("pgVbClear");
      if (c) c.addEventListener("click", function () {
        state.search = ""; state.cat = "";
        var si = $("pgVbSearch"); if (si) si.value = "";
        pgVbRenderChips(state); pgVbRenderList(state);
      });
    } else {
      list.innerHTML = rows.map(pgVbCardHtml).join("");
      list.querySelectorAll("[data-pgvmopen]").forEach(function (b) {
        b.addEventListener("click", function () {
          var vid = b.getAttribute("data-pgvmopen");
          closePgVmModal();
          if (pgVmUnderlyingClose) { var f = pgVmUnderlyingClose; pgVmUnderlyingClose = null; f(); }
          openVendor(vid);
        });
      });
    }
    if (foot) foot.textContent = state.rows.length
      ? "Showing " + rows.length + " of " + state.rows.length + (state.rows.length === 1 ? " vendor" : " vendors")
      : "";
  }
  function pgVbDistUpdated(state, row) {
    if (pgVb !== state) return;
    if (state.sort === "closest") pgVbRenderList(state);
    else pgVbPaintDist(row);
  }
  // Geocodes the job origin, then each vendor's point, sequentially and
  // cache-first (a short pause before uncached lookups keeps Nominatim
  // happy). Distances paint in as they land; nothing here blocks render.
  function pgVbGeocodeAll(state) {
    var originQ = pgOriginQuery(state.entity);
    if (!originQ) {
      state.rows.forEach(function (r) { r.distState = "done"; });
      state.geoDone = true;
      pgVbRenderList(state);
      return;
    }
    pgGeocode(originQ).then(function (origin) {
      if (pgVb !== state) return;
      state.origin = origin;
      var p = Promise.resolve();
      state.rows.forEach(function (row) {
        p = p.then(function () {
          if (pgVb !== state) return null;
          var q = pgVendorPointQuery(row.v);
          if (!q || !origin) { row.distState = "done"; row.dist = null; pgVbDistUpdated(state, row); return null; }
          row.distState = "busy"; pgVbPaintDist(row);
          var wait = pgGeoCached(q) ? 0 : 150;
          var areaQ = "";
          if (String(row.v.address || "").trim()) {
            var ars = row.v.areas || [];
            for (var ai = 0; ai < ars.length; ai++) { var av = String(ars[ai] || "").trim(); if (av) { areaQ = av + ", FL"; break; } }
          }
          return pgDelay(wait).then(function () { return pgGeocodeLoose(q, areaQ); }).then(function (pt) {
            row.distState = "done";
            row.dist = pt ? pgHaversineMi(origin, pt) : null;
            pgVbDistUpdated(state, row);
          });
        });
      });
      return p;
    }).then(function () {
      if (pgVb !== state) return;
      state.geoDone = true;
      pgVbUpdateStatus(state);
      if (state.sort === "closest") pgVbRenderList(state);
    }).catch(function () {});
  }

  window.openJobVendorTools = function (entity) {
    entity = entity || {};
    ensurePgVmModal();
    var hasOrigin = !!pgOriginQuery(entity);
    var prevSeq = pgVb ? pgVb.seq : 0;
    var state = pgVb = {
      entity: entity, rows: [], cats: [], search: "", cat: "",
      sort: hasOrigin ? "closest" : "name",
      origin: null, geoDone: !hasOrigin, seq: prevSeq + 1
    };
    var loc = entity.address || entity.area || "";
    $("pgVmBody").innerHTML =
      '<h3 id="pgVmTitle">Vendors for this job</h3>' +
      '<div class="pgvb-ctx">' +
        '<div class="pgvb-ctxi"><span class="k">Job</span><span class="v">' + esc(entity.label || "Job") + "</span></div>" +
        (entity.service ? '<div class="pgvb-ctxi"><span class="k">Service needed</span><span class="v">' + esc(entity.service) + "</span></div>" : "") +
        (loc ? '<div class="pgvb-ctxi"><span class="k">Location</span><span class="v">' + esc(loc) + "</span></div>" : "") +
      "</div>" +
      '<div class="pgvb-controls">' +
        '<label class="pgvb-search"><input type="search" id="pgVbSearch" placeholder="Search name, business, area, service…" autocomplete="off"></label>' +
        '<select class="pgvb-sort" id="pgVbSort" aria-label="Sort vendors">' +
          '<option value="closest"' + (state.sort === "closest" ? " selected" : "") + ">Closest first</option>" +
          '<option value="name"' + (state.sort === "name" ? " selected" : "") + ">Name A–Z</option>" +
          '<option value="newest"' + (state.sort === "newest" ? " selected" : "") + ">Newest first</option>" +
        "</select>" +
      "</div>" +
      '<div class="pgvb-chips" id="pgVbChips"></div>' +
      '<p class="pgvb-status" id="pgVbStatus">Loading vendors…</p>' +
      '<div id="pgVbList"><p class="sr-faint">Loading vendors…</p></div>' +
      '<p class="pgvb-foot" id="pgVbFoot"></p>';
    $("pgVmModal").classList.remove("hidden");
    $("pgVbSearch").addEventListener("input", function (e) { state.search = e.target.value; pgVbRenderList(state); });
    $("pgVbSort").addEventListener("change", function (e) { state.sort = e.target.value; pgVbRenderList(state); });
    pgLoadVendorRows(entity).then(function (rows) {
      if (pgVb !== state) return;
      state.rows = rows;
      state.cats = pgVbCategories(rows);
      pgVbRenderChips(state);
      pgVbUpdateStatus(state);
      pgVbRenderList(state);
      pgVbGeocodeAll(state);
    }).catch(function () {
      if (pgVb !== state) return;
      var list = $("pgVbList");
      if (list) list.innerHTML = '<p class="aerr">Could not load vendors. Try again.</p>';
      var st = $("pgVbStatus"); if (st) st.textContent = "";
    });
  };

  // v110 sort for the Referral codes list (persisted like pgWoSort).
  var refSort = "newest";
  try { var pgRefSortSaved = localStorage.getItem("pgRefSort"); if (pgRefSortSaved) refSort = pgRefSortSaved; } catch (e) {}
  var REF_SORTS = [
    ["newest", "Sort: Newest first"],
    ["oldest", "Sort: Oldest first"],
    ["name", "Sort: Name A–Z"],
    ["uses-desc", "Sort: Most uses"],
    ["uses-asc", "Sort: Fewest uses"]
  ];
  function loadReferrals() {
    var box = $("ad-ref-list");
    liveOn("refs", db.collection("referral_codes").orderBy("createdAt", "desc").limit(50), function (qs) {
      if (qs.empty) { box.innerHTML = '<p style="color:var(--faint)">No referral codes yet.</p>'; return; }
      var rows = [];
      qs.forEach(function (d) { rows.push({ id: d.id, r: d.data(), uses: 0 }); });
      // v110: fetch every code's use count first, then render once in
      // Edwin's sort order (ad-ref-sort, persisted in pgRefSort). The
      // pre-v110 code appended each row as its count landed, so the
      // on-screen order was whichever query finished first.
      Promise.all(rows.map(function (item) {
        return db.collection("service_requests").where("referralCode", "==", item.r.code || "").get().then(function (uses) {
          item.uses = uses.size;
        }).catch(function () {});
      })).then(function () {
        // v123: cache the counted rows and hand off to
        // renderReferrals, so the tab search re-renders without
        // repeating the per-code use-count .get() calls above.
        refRowsCache = rows;
        renderReferrals();
      });
    }, function () {
      box.innerHTML = '<p style="color:var(--faint)">Couldn\'t load referral codes.</p>';
    });
  }

  // v123: Referral codes render, split out of loadReferrals (see
  // the note there). The sort select still routes through
  // loadReferrals, exactly as before.
  var refRowsCache = null;
  function renderReferrals() {
    var box = $("ad-ref-list");
    if (!box || !refRowsCache) return;
    var rows = refRowsCache.slice();
        rows.sort(function (a, b) {
          function refNewestFirst(x, y) { return tsMs(y.r.createdAt) - tsMs(x.r.createdAt); }
          if (refSort === "oldest") return -refNewestFirst(a, b);
          if (refSort === "name") {
            var na = String(a.r.name || a.r.code || "").toLowerCase(), nb = String(b.r.name || b.r.code || "").toLowerCase();
            if (na !== nb) return na < nb ? -1 : 1;
            return refNewestFirst(a, b);
          }
          if (refSort === "uses-desc" || refSort === "uses-asc") {
            if (a.uses !== b.uses) return refSort === "uses-desc" ? b.uses - a.uses : a.uses - b.uses;
            return refNewestFirst(a, b);
          }
          return refNewestFirst(a, b); // "newest" (default) and any unknown value
        });
        box.innerHTML = "";
        var refBar = pgSortBar("ad-ref-sort", "Sort codes", REF_SORTS, refSort);
        box.appendChild(refBar);
        var refSortSel = refBar.querySelector("#ad-ref-sort");
        if (refSortSel) refSortSel.addEventListener("change", function () {
          refSort = refSortSel.value || "newest";
          try { localStorage.setItem("pgRefSort", refSort); } catch (e) {}
          loadReferrals();
        });
        var refShown = 0;
        rows.forEach(function (item) {
          if (!pgSearchOk(pgListSearch.referrals, [item.r.code, item.r.name, item.r.email])) return;
          refShown++;
          var r = item.r;
          var row = document.createElement("div"); row.className = "arow";
          var when = "";
          try { when = r.createdAt && r.createdAt.toDate ? r.createdAt.toDate().toLocaleDateString() : ""; } catch (e) {}
          row.innerHTML = '<div class="grow"><strong>' + esc(r.code || "") + "</strong><small>" +
            esc(r.name || "") + (r.email ? " · " + esc(r.email) : "") + (when ? " · " + esc(when) : "") + "</small></div>" +
            '<span class="pill ' + (item.uses ? "p-acc" : "p-open") + '">' + item.uses + (item.uses === 1 ? " use" : " uses") + "</span>";
          box.appendChild(row);
        });
        if (!refShown) {
          var refNp = document.createElement("p");
          refNp.style.color = "var(--faint)";
          refNp.textContent = 'No referral codes match "' + pgListSearch.referrals.trim() + '". Clear the search to see the full list.';
          box.appendChild(refNp);
        }
  }

  // ---------- Vendor review ----------
  var vdId = null, vdData = null, vdOutcome = "";
  function vStatus(v) { return v.status || (v.verified ? "approved" : "pending"); }
  // Vendor availability (v78): vendors/{id}.availability = { days:
  // [1..7] with 1 = Monday .. 7 = Sunday, active: bool }, set from the
  // vendor portal profile (v29). Missing field renders nothing.
  function vendorAvailText(v) {
    var av = v && v.availability;
    if (!av || typeof av !== "object") return "";
    if (av.active === false) return "Not accepting jobs";
    var names = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
    var days = (Array.isArray(av.days) ? av.days : []).filter(function (d) { return d >= 1 && d <= 7; })
      .map(function (d) { return names[d - 1]; });
    return days.length ? "Available: " + days.join(", ") : "";
  }
  function vendorAvailHtml(v) {
    var txt = vendorAvailText(v);
    if (!txt) return "";
    if (v.availability && v.availability.active === false) return '<span style="color:#e8a33d;font-weight:700">' + esc(txt) + "</span>";
    return esc(txt);
  }
  // ---------- Editable vendor profile (v82) ----------
  // Edwin's ask: click a vendor's name, open their profile, and edit
  // anything in it (contact, coverage, areas, availability, payout,
  // papers, office notes). The area/service lists below mirror the
  // vendor register form (vendor-register.html) so office edits save
  // the same strings vendors pick themselves.
  var VD_AREA_LIST = ["Aventura", "Bal Harbour", "Bay Harbor Islands", "Biscayne Park", "Coral Gables", "Country Walk", "Cutler Bay", "Deerfield Beach", "Doral", "El Portal", "Florida City", "Fontainebleau", "Golden Beach", "Hialeah", "Hialeah Gardens", "Homestead", "Indian Creek", "Kendall", "Kendall Lakes", "Key Biscayne", "Medley", "Miami", "Miami Beach", "Miami Gardens", "Miami Lakes", "Miami Shores", "Miami Springs", "Miramar", "North Bay Village", "North Miami", "North Miami Beach", "Opa-locka", "Palmetto Bay", "Pinecrest", "Richmond Heights", "South Miami", "Sunny Isles Beach", "Surfside", "Sweetwater", "Tamiami", "The Hammocks", "Virginia Gardens", "West Miami"];
  var VD_SERVICE_LIST = ["Lawn care", "Tree trimming", "Tree removal", "Stump grinding", "Cleanups", "Planting", "Pressure washing", "Handyman"];
  var VD_CREW_LIST = ["Just me", "2-3 people", "4-6 people", "7+ people"];
  // Same version string the vendor portal signs against
  // (AGREEMENTS_VERSION in vendor-dashboard.js / vendor.js).
  var VD_AGREEMENTS_VERSION = "2026-10-15";
  var VD_DAY_NAMES = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  // Working copies of the chip editors while the profile is open.
  var vdAreasEdit = [], vdServicesEdit = [];
  // Pure payload builders (no DOM, no firebase) so they can be unit
  // simulated: the writers below read the form, call a builder, then
  // stamp server timestamps onto the result.
  function vdProfilePayload(vals) {
    function clean(list) {
      var out = [];
      (Array.isArray(list) ? list : []).forEach(function (x) {
        var s = String(x == null ? "" : x).trim();
        if (s && out.indexOf(s) < 0) out.push(s);
      });
      return out;
    }
    var days = [];
    (Array.isArray(vals.availDays) ? vals.availDays : []).forEach(function (d) {
      d = Number(d);
      if (d >= 1 && d <= 7 && days.indexOf(d) < 0) days.push(d);
    });
    days.sort(function (a, b) { return a - b; });
    return {
      name: String(vals.name || "").trim(),
      business: String(vals.business || "").trim(),
      phone: String(vals.phone || "").trim(),
      email: String(vals.email || "").trim(),
      address: String(vals.address || "").trim(),
      crewSize: String(vals.crewSize || "").trim(),
      equipment: String(vals.equipment || "").trim(),
      insured: vals.insured === "yes" ? "yes" : "no",
      services: clean(vals.services),
      areas: clean(vals.areas),
      // Same shape the vendor portal writes: { days: [1..7], active }.
      availability: { days: days, active: vals.availActive !== false }
    };
  }
  function vdPayoutPayload(vals) {
    var m = String(vals.method || "");
    if (m !== "zelle" && m !== "ach" && m !== "check") m = "";
    return {
      payoutMethod: m,
      payoutZelle: String(vals.zelle || "").trim(),
      payoutName: String(vals.name || "").trim(),
      payoutBankName: String(vals.bank || "").trim(),
      payoutRouting: String(vals.routing || "").trim(),
      payoutAccount: String(vals.account || "").trim()
    };
  }
  // kind: "w9" | "coi" | "agr". For agreements the doc stores an
  // object (not a boolean): toggling preserves the vendor's own
  // signedName/signedAt and only flips the version marker the portal
  // checks, so an office un-mark sends them back to re-sign.
  function vdPapersPayload(kind, checked, v) {
    v = v || {};
    if (kind === "w9") {
      var w = { w9Status: checked ? "received" : "pending" };
      if (checked) w.w9Due = null; // matches the portal upload write
      return w;
    }
    if (kind === "coi") return { coiStatus: checked ? "received" : "pending" };
    if (kind === "agr") {
      var old = v.agreements || {};
      return {
        agreements: {
          nda: checked ? true : !!old.nda,
          contractorAgreement: checked ? true : !!old.contractorAgreement,
          signedName: old.signedName || "",
          signedAt: old.signedAt || (checked ? new Date().toISOString() : null),
          version: checked ? VD_AGREEMENTS_VERSION : "",
          markedByOffice: true
        }
      };
    }
    return {};
  }
  function vdW9On(v) { return ["received", "submitted", "approved"].indexOf(String((v || {}).w9Status || "").toLowerCase()) >= 0; }
  function vdCoiOn(v) { return String((v || {}).coiStatus || "").toLowerCase() === "received"; }
  function vdAgrOn(v) { return !!((v || {}).agreements && v.agreements.version === VD_AGREEMENTS_VERSION); }
  // ---------- Vendor language + reminder queue (v98) ----------
  // vendors/{id}.language: "en" | "es". Unset defaults to Spanish for
  // reminders, matching the crew bench today.
  function vdLang(v) { return (v && v.language === "en") ? "en" : "es"; }
  // v99: office staff (Natasha) get the vendor editing tools too. Before
  // v99 every editor was gated on isAdmin (the owner only), so staff saw
  // a read-only record: no profile form, no reminder buttons, no
  // language selector. That is the gap Natasha reported on Oct 27.
  function vdCanEdit() { return isAdmin || (typeof isStaff !== "undefined" && !!isStaff); }
  function vdLangWord(v) { return vdLang(v) === "en" ? "English" : "Espa\u00f1ol"; }
  function vdLangBadge(v) {
    var en = vdLang(v) === "en";
    return ' <span class="home-pill ' + (en ? "home-pill-green" : "home-pill-gold") + '" title="Preferred language">' + (en ? "EN" : "ES") + "</span>";
  }
  // Reminder buttons queue ONE doc in vendor_reminder_requests; a
  // backend watcher sends the actual message later. Nothing is emailed
  // or texted from the browser. Queued state is per panel session.
  var vdReminderQueued = {};
  function vdReminderHtml(item) {
    if (vdReminderQueued[item]) return ' <span class="aok" data-vdremind-msg="' + item + '">Reminder queued</span>';
    return ' <button class="mini" type="button" data-vdremind="' + item + '">Send reminder</button>' +
      ' <span class="aok hidden" data-vdremind-msg="' + item + '">Reminder queued</span>' +
      ' <span class="aerr hidden" data-vdremind-err="' + item + '"></span>';
  }
  function vdSendReminder(item, btn) {
    if (!vdId || !vdCanEdit()) return;
    var v = vdData || {};
    if (btn) btn.disabled = true;
    var payload = {
      vendorId: vdId,
      vendorName: v.business || v.name || "",
      vendorEmail: v.email || "",
      item: item,
      language: vdLang(v),
      status: "pending",
      createdAt: firebase.firestore.FieldValue.serverTimestamp(),
      updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
      createdBy: (me && me.email) || "admin"
    };
    db.collection("vendor_reminder_requests").add(payload).then(function () {
      vdReminderQueued[item] = true;
      var box = $("vdBody");
      if (box) {
        var b = box.querySelector('[data-vdremind="' + item + '"]');
        if (b) { b.disabled = true; b.textContent = "Reminder queued"; }
        var m = box.querySelector('[data-vdremind-msg="' + item + '"]');
        if (m) m.classList.remove("hidden");
        var e = box.querySelector('[data-vdremind-err="' + item + '"]');
        if (e) e.classList.add("hidden");
      }
      logActivity("Queued a " + item + " reminder for vendor: " + (payload.vendorName || "vendor"));
    }).catch(function (err) {
      if (btn) btn.disabled = false;
      var box = $("vdBody");
      var e = box ? box.querySelector('[data-vdremind-err="' + item + '"]') : null;
      if (e) { e.textContent = "Could not queue reminder: " + (err.message || err); e.classList.remove("hidden"); }
    });
  }
  function vdSaveLanguage() {
    if (!vdId || !vdCanEdit()) return;
    var sel = $("vdp-language");
    if (!sel) return;
    vdWriteVendor({ language: sel.value === "en" ? "en" : "es", updatedAt: firebase.firestore.FieldValue.serverTimestamp() },
      "vdp-language-ok", "vdp-language-err",
      "Set vendor language: " + ((vdData && (vdData.business || vdData.name)) || "vendor"));
  }
  // Job counts from the work-order cache already loaded for the board.
  function vdJobCounts(id) {
    var done = 0, active = 0;
    (typeof woOrders !== "undefined" ? woOrders : []).forEach(function (it) {
      var d = it && it.d;
      if (!d || d.vendorId !== id) return;
      if (d.status === "done") done++; else active++;
    });
    return { done: done, active: active };
  }

  function openVendor(id) {
    db.collection("vendors").doc(id).get().then(function (snap) {
      if (!snap.exists) return;
      vdId = id; vdData = snap.data(); vdOutcome = ""; vdReminderQueued = {};
      renderVendorModal();
      $("vdModal").classList.remove("hidden");
      document.body.style.overflow = "hidden";
    });
  }
  function closeVendor() {
    $("vdModal").classList.add("hidden");
    document.body.style.overflow = "";
    vdId = null; vdData = null; vdOutcome = ""; vdReminderQueued = {};
  }
  function renderVendorModal() {
    var v = vdData, box = $("vdBody"), st = vStatus(v);
    function docLine(label, url, status) {
      if (url) return '<p><strong>' + label + ':</strong> <a href="' + esc(url) + '" target="_blank" rel="noopener" style="color:var(--gold-bright)">View</a> (' + esc(status || "received") + ')</p>';
      return '<p><strong>' + label + ':</strong> <span style="color:var(--gold-bright)">not submitted yet</span></p>';
    }
    // v82: chip editors start from the saved values on every render.
    vdAreasEdit = (Array.isArray(v.areas) ? v.areas : []).slice();
    vdServicesEdit = (Array.isArray(v.services) ? v.services : []).slice();
    function vdDateText(x) {
      if (!x) return "";
      if (x.toDate) return x.toDate().toLocaleDateString();
      var dt = new Date(x);
      return isNaN(dt.getTime()) ? "" : dt.toLocaleDateString();
    }
    function vdDocExtra(url) {
      if (!url) return "";
      if (url === "uploaded") return ' <span class="sr-faint">(file on record)</span>';
      return ' <a href="' + esc(url) + '" target="_blank" rel="noopener" style="color:var(--gold-bright);font-weight:700">View</a>';
    }
    function vdPaperRow(kind, label, on, extra) {
      return '<div class="vdp-paper"><label class="vdp-check"><input type="checkbox" data-vdp-paper="' + kind + '"' + (on ? " checked" : "") + '> <strong>' + esc(label) + '</strong></label>' + (extra || "") + '</div>';
    }
    var jc = vdJobCounts(vdId);
    var h = '<h3 id="vdTitle">' + esc(v.business || "Vendor") + '</h3>' +
      '<p class="sr-meta">' + pill(st) + vdLangBadge(v) + ' <span>(' + vdLangWord(v) + ')</span> <span>registered ' + esc(v.createdAt && v.createdAt.toDate ? v.createdAt.toDate().toLocaleDateString() : "") + '</span></p>' +
      '<p class="sr-faint" style="margin:-4px 0 12px">Vendor ID: ' + esc(vdId || "") + ' · Jobs done: ' + jc.done + ' · In progress: ' + jc.active + '</p>';
    if (vdCanEdit()) {
      // ---- Editable profile (v82): contact, coverage, availability ----
      var crewOpts = VD_CREW_LIST.slice();
      if (v.crewSize && crewOpts.indexOf(v.crewSize) < 0) crewOpts.unshift(v.crewSize);
      var avDays = (v.availability && Array.isArray(v.availability.days) ? v.availability.days : []).filter(function (d) { return d >= 1 && d <= 7; });
      var avActive = !(v.availability && v.availability.active === false);
      var dayChecks = VD_DAY_NAMES.map(function (nm, i) {
        var d = i + 1;
        return '<label class="vdp-check"><input type="checkbox" class="vdp-avail-day" value="' + d + '"' + (avDays.indexOf(d) >= 0 ? " checked" : "") + '> ' + nm + '</label>';
      }).join("");
      h += '<div class="sr-card"><h4>Profile</h4>' +
        '<p class="sr-faint" style="margin-bottom:10px">Edit anything on this vendor and save. Contact, coverage and availability changes show on their dashboard.</p>' +
        '<div class="aform">' +
        '<label>Contact name<input type="text" id="vdp-name" value="' + esc(v.name || "") + '"></label>' +
        '<label>Business name<input type="text" id="vdp-business" value="' + esc(v.business || "") + '"></label>' +
        '<label>Phone<input type="text" id="vdp-phone" value="' + esc(v.phone || "") + '"></label>' +
        '<label>Email<input type="email" id="vdp-email" value="' + esc(v.email || "") + '"></label>' +
        '<label>Address<input type="text" id="vdp-address" value="' + esc(v.address || "") + '"></label>' +
        '<label>Crew size<select id="vdp-crew">' + crewOpts.map(function (c) { return '<option value="' + esc(c) + '"' + (v.crewSize === c ? " selected" : "") + '>' + esc(c) + '</option>'; }).join("") + '</select></label>' +
        '<label>Equipment<input type="text" id="vdp-equipment" value="' + esc(v.equipment || "") + '"></label>' +
        '<label>Insurance<select id="vdp-insured"><option value="no"' + (v.insured === "yes" ? "" : " selected") + '>Not currently insured</option><option value="yes"' + (v.insured === "yes" ? " selected" : "") + '>Carries general liability</option></select></label>' +
        '<label>Language<select id="vdp-language"><option value="en"' + (vdLang(v) === "en" ? " selected" : "") + '>English</option><option value="es"' + (vdLang(v) === "es" ? " selected" : "") + '>Espa\u00f1ol</option></select></label>' +
        '</div>' +
        '<p style="font-weight:700;margin:14px 0 2px">Services</p>' +
        '<div class="vdp-chips" id="vdp-services-chips"></div>' +
        '<div class="vdp-addrow"><select id="vdp-service-add"></select><input type="text" id="vdp-service-free" placeholder="Or type a service"><button class="mini" type="button" id="vdp-service-addbtn">Add</button></div>' +
        '<p style="font-weight:700;margin:14px 0 2px">Areas of service</p>' +
        '<div class="vdp-chips" id="vdp-areas-chips"></div>' +
        '<div class="vdp-addrow"><select id="vdp-area-add"></select><input type="text" id="vdp-area-free" placeholder="Or type an area"><button class="mini" type="button" id="vdp-area-addbtn">Add</button></div>' +
        '<p style="font-weight:700;margin:14px 0 2px">Availability</p>' +
        '<label class="vdp-check"><input type="checkbox" id="vdp-avail-active"' + (avActive ? " checked" : "") + '> <strong>Accepting jobs</strong></label>' +
        '<div>' + dayChecks + '</div>' +
        '<div class="sr-actions" style="margin-top:12px"><button class="btn btn-gold btn-sm" id="vdp-save-profile" type="button">Save profile</button></div>' +
        '<p class="aok hidden" id="vdp-profile-ok" style="margin-top:10px">Saved ✓</p>' +
        '<p class="aerr hidden" id="vdp-profile-err" style="margin-top:10px"></p>' +
        '<p class="aok hidden" id="vdp-language-ok" style="margin-top:10px">Language saved \u2713</p>' +
        '<p class="aerr hidden" id="vdp-language-err" style="margin-top:10px"></p></div>';
    } else {
      h += '<div class="sr-grid">' +
        '<div class="sr-card"><h4>Contact</h4>' +
        '<p><strong>' + esc(v.name || "-") + '</strong></p>' +
        (v.phone ? '<p>📞 <a href="tel:' + esc(String(v.phone).replace(/\D/g, "")) + '">' + esc(v.phone) + '</a></p>' : '') +
        (v.email ? '<p>✉️ <a href="mailto:' + esc(v.email) + '">' + esc(v.email) + '</a></p>' : '') +
        (v.address ? '<p>📍 ' + esc(v.address) + '</p>' : '') + '</div>' +
        '<div class="sr-card"><h4>Coverage</h4>' +
        '<p><strong>Services:</strong> ' + esc((v.services || []).join(", ") || "-") + '</p>' +
        '<p><strong>Areas:</strong> ' + esc((v.areas || []).join(", ") || "-") + '</p>' +
        (vendorAvailText(v) ? '<p><strong>Availability:</strong> ' + vendorAvailHtml(v) + '</p>' : '') +
        '<p><strong>Crew size:</strong> ' + esc(v.crewSize || "-") + '</p>' +
        (v.equipment ? '<p><strong>Equipment:</strong> ' + esc(v.equipment) + '</p>' : '') + '</div></div>';
    }
    h += '<div class="sr-actions" style="margin-bottom:14px">' +
      '<button class="mini" id="vdCalBtn" type="button">Add to calendar</button></div>';
    if (vdCanEdit()) {
      // ---- Payout editor (v82) ----
      h += '<div class="sr-card"><h4>Payout</h4>' +
        '<div class="aform">' +
        '<label>Method<select id="vdp-pay-method"><option value="">Not set</option><option value="zelle">Zelle</option><option value="ach">Bank transfer (ACH)</option><option value="check">Check by mail</option></select></label>' +
        '<div id="vdp-pay-zelle"><label>Zelle phone or email<input type="text" id="vdp-pay-zelle-val" value="' + esc(v.payoutZelle || "") + '"></label></div>' +
        '<div id="vdp-pay-ach">' +
        '<label>Bank name<input type="text" id="vdp-pay-bank" value="' + esc(v.payoutBankName || "") + '"></label>' +
        '<label>Routing number<input type="text" id="vdp-pay-routing" value="' + esc(v.payoutRouting || "") + '"></label>' +
        '<label>Account number<input type="text" id="vdp-pay-account" value="' + esc(v.payoutAccount || "") + '"></label></div>' +
        '<label id="vdp-pay-name-wrap">Name on account<input type="text" id="vdp-pay-name" value="' + esc(v.payoutName || "") + '"></label>' +
        '<p class="sr-faint" id="vdp-pay-check-note">Checks are mailed to the address on file (edit it under Profile above).</p>' +
        '</div>' +
        '<div class="sr-actions"><button class="btn btn-gold btn-sm" id="vdp-save-payout" type="button">Save payout</button></div>' +
        (!v.payoutMethod ? '<p style="margin-top:10px"><strong>Payout not set yet.</strong>' + vdReminderHtml("payout") + '</p>' : '') +
        '<p class="aok hidden" id="vdp-payout-ok" style="margin-top:10px">Saved ✓</p>' +
        '<p class="aerr hidden" id="vdp-payout-err" style="margin-top:10px"></p></div>' +
        // ---- Papers checklist (v82): toggles save on tap ----
        '<div class="sr-card"><h4>Papers</h4>' +
        '<p class="sr-faint" style="margin-bottom:6px">Tap a toggle when the paper is on file. It saves right away.</p>' +
        vdPaperRow("w9", "W-9 received", vdW9On(v), vdDocExtra(v.w9Url) + (vdW9On(v) ? "" : vdReminderHtml("w9"))) +
        vdPaperRow("coi", "Certificate of insurance (COI) on file", vdCoiOn(v), vdDocExtra(v.coiUrl) + (vdCoiOn(v) ? "" : vdReminderHtml("coi"))) +
        vdPaperRow("agr", "Agreements signed (NDA + contractor agreement)", vdAgrOn(v),
          (v.agreements && (v.agreements.signedName || v.agreements.signedAt) ? ' <span class="sr-faint">' + esc(v.agreements.signedName || "") + (vdDateText(v.agreements.signedAt) ? " · " + esc(vdDateText(v.agreements.signedAt)) : "") + '</span>' : "")) +
        '<p class="aok hidden" id="vdp-papers-ok" style="margin-top:10px">Saved ✓</p>' +
        '<p class="aerr hidden" id="vdp-papers-err" style="margin-top:10px"></p></div>' +
        // ---- Login access (v99, Natasha's ask): password reset ----
        '<div class="sr-card"><h4>Login access</h4>' +
        '<p><strong>Login email:</strong> ' + esc(v.email || "none on file") + '</p>' +
        '<p class="sr-faint" style="margin:8px 0 10px">This is the email the vendor signs in with. To change it, edit Email in the Profile above and Save profile. If a vendor is locked out, email them a password reset link:</p>' +
        '<div class="sr-actions"><button class="btn btn-gold btn-sm" id="vdp-reset-btn" type="button">Email a password reset link</button></div>' +
        '<p class="aok hidden" id="vdp-reset-ok" style="margin-top:10px"></p>' +
        '<p class="aerr hidden" id="vdp-reset-err" style="margin-top:10px"></p></div>' +
        // ---- Office notes (v82): adminNotes on the vendor doc ----
        '<div class="sr-card"><h4>Office notes</h4>' +
        '<p class="sr-faint">Private to the office. The vendor never sees these notes.</p>' +
        '<div class="aform"><label>Notes<textarea id="vdp-adminnotes" rows="4" placeholder="Anything the office should remember about this vendor…">' + esc(v.adminNotes || "") + '</textarea></label></div>' +
        '<div class="sr-actions"><button class="btn btn-gold btn-sm" id="vdp-save-notes" type="button">Save notes</button></div>' +
        '<p class="aok hidden" id="vdp-notes-ok" style="margin-top:10px">Saved ✓</p>' +
        '<p class="aerr hidden" id="vdp-notes-err" style="margin-top:10px"></p></div>';
    } else {
      h += '<div class="sr-card"><h4>Documents</h4>' +
        docLine("W-9", v.w9Url, v.w9Status) +
        '<p><strong>Payout:</strong> ' + (v.payoutMethod === "zelle" ? "Zelle \u00b7 " + esc(v.payoutZelle || "") + (v.payoutName ? " (" + esc(v.payoutName) + ")" : "") : v.payoutMethod === "ach" ? "Bank transfer \u00b7 " + esc(v.payoutBankName || "") + " \u2026" + esc(String(v.payoutAccount || "").slice(-4)) + (v.payoutName ? " (" + esc(v.payoutName) + ")" : "") : v.payoutMethod === "check" ? "Check by mail \u00b7 " + esc(v.address || "") : '<span style="color:#e8a33d">not set yet, vendor completes it in their portal setup checklist</span>') + '</p>' +
        '<p><strong>Insurance:</strong> ' + esc(v.insured === "yes" ? "Carries general liability" : "Not currently insured") + '</p>' +
        (v.insured === "yes" ? docLine("Certificate of insurance", v.coiUrl, v.coiStatus) : '') + '</div>';
    }
    if (isAdmin && st === "archived") {
      h += '<div class="sr-card"><h4>Registration status</h4>' +
        '<p style="color:var(--muted);font-size:.88rem;margin-bottom:12px">This vendor is archived, so they are hidden from the active vendor list. Their record, calls, and notes are kept.' +
        (v.archivedAt && v.archivedAt.toDate ? ' Archived ' + esc(v.archivedAt.toDate().toLocaleDateString()) + '.' : '') +
        (v.archivedBy ? ' Archived by ' + esc(v.archivedBy) + '.' : '') + '</p>' +
        '<div class="sr-actions">' +
        '<button class="btn btn-gold btn-sm" id="vd-restore" type="button">Restore vendor</button>' +
        '</div></div>';
    } else if (isAdmin) {
      h += '<div class="sr-card"><h4>Registration status</h4>' +
        '<p style="color:var(--muted);font-size:.88rem;margin-bottom:12px">Set the status when you have everything you need from them. They see this status on their dashboard.</p>' +
        '<div class="sr-actions">' +
        '<button class="btn btn-gold btn-sm" data-vstatus="approved" type="button">Approve</button>' +
        '<button class="btn btn-ghost btn-sm" data-vstatus="pending" type="button">Keep pending</button>' +
        '<button class="btn btn-ghost btn-sm" data-vstatus="rejected" type="button" style="border-color:#a33;color:#e88">Reject</button>' +
        '<button class="btn btn-ghost btn-sm" id="vd-archive" type="button">Archive</button>' +
        '<button class="btn btn-ghost btn-sm" id="vd-delete" type="button" style="border-color:#a33;color:#e88">Delete</button>' +
        '</div><p class="aok hidden" id="vd-ok" style="margin-top:10px">Status saved.</p></div>';
    } else {
      h += '<div class="sr-card"><h4>Registration status</h4>' +
        '<p>Current status: <strong>' + esc(st) + '</strong></p>' +
        '<p style="color:var(--muted);font-size:.88rem">Vendor approval is handled by Edwin. Your job is the calls, notes, and follow-ups below.</p></div>';
    }
    h += '<div class="sr-card"><h4>Calls & notes</h4>' +
      '<p class="sr-faint">Log every call and update here. Notes are a permanent team record with your name and the time on them.</p>' +
      '<div class="outcome-grid" id="vdOutcomes">' +
      CALL_OUTCOMES.map(function (o) {
        return '<button type="button" class="outcome-btn" data-vdoutcome="' + o[0] + '">' + o[1] + "</button>";
      }).join("") + "</div>" +
      '<div class="note-form"><label>Notes<textarea id="vdNoteText" rows="3" placeholder="What happened on the call, what they said, what is next…"></textarea></label>' +
      '<label>Follow-up date (optional)<input type="date" id="vdFollowDate"></label></div>' +
      '<div class="sr-actions"><button class="btn btn-gold btn-sm" id="vdSaveNote" type="button">Save call / note</button></div>' +
      '<p class="aok hidden" id="vdNoteOk" style="margin-top:10px">Saved.</p>' +
      '<p class="aerr hidden" id="vdNoteErr" style="margin-top:10px"></p>' +
      '<div class="sr-comments" id="vdNotes" style="margin-top:14px"></div></div>';
    box.innerHTML = h;
    if (isAdmin) vdWireProfileEditor(box);
    box.querySelectorAll("[data-vdremind]").forEach(function (b) {
      b.addEventListener("click", function () { vdSendReminder(b.getAttribute("data-vdremind"), b); });
    });
    box.querySelectorAll("[data-vstatus]").forEach(function (b) {
      b.addEventListener("click", function () { setVendorStatus(b.getAttribute("data-vstatus")); });
    });
    var vcb = $("vdCalBtn");
    if (vcb) vcb.addEventListener("click", function () {
      var v = vdData; if (!v) return;
      var notes = [v.name ? "Contact: " + v.name : "", v.phone ? "Phone: " + v.phone : "",
        v.email ? "Email: " + v.email : ""].filter(Boolean).join("\n");
      openCal({
        title: (v.business || v.name || "Vendor") + " - meeting",
        address: v.address || "",
        colorId: "8",
        notes: notes
      });
    });
    var vab = $("vd-archive");
    if (vab) vab.addEventListener("click", archiveVendor);
    var vdb = $("vd-delete");
    if (vdb) vdb.addEventListener("click", deleteVendor);
    var vrb = $("vd-restore");
    if (vrb) vrb.addEventListener("click", function () { restoreVendor(vdId); });
    box.querySelectorAll("[data-vdoutcome]").forEach(function (b) {
      b.addEventListener("click", function () {
        vdOutcome = vdOutcome === b.getAttribute("data-vdoutcome") ? "" : b.getAttribute("data-vdoutcome");
        box.querySelectorAll("[data-vdoutcome]").forEach(function (x) {
          x.classList.toggle("active", x.getAttribute("data-vdoutcome") === vdOutcome);
        });
      });
    });
    var vsn = $("vdSaveNote");
    if (vsn) vsn.addEventListener("click", saveVendorNote);
    loadItemNotes("vendor", vdId, $("vdNotes"));
  }
  // ---------- Vendor profile editor wiring + saves (v82) ----------
  function vdSaveFlash(okId, errId, err) {
    var ok = $(okId), er = $(errId);
    if (err) {
      if (er) { er.textContent = "Could not save: " + (err.message || err); er.classList.remove("hidden"); }
      if (ok) ok.classList.add("hidden");
    } else {
      if (er) er.classList.add("hidden");
      if (ok) ok.classList.remove("hidden");
    }
  }
  function vdWriteVendor(payload, okId, errId, activity) {
    if (!vdId || !vdCanEdit()) return Promise.resolve();
    return db.collection("vendors").doc(vdId).update(payload).then(function () {
      Object.keys(payload).forEach(function (k) { vdData[k] = payload[k]; });
      if (activity) logActivity(activity);
      renderVendorModal();
      vdSaveFlash(okId, errId, null);
      loadVendors(); loadVendorOptions();
    }).catch(function (err) { vdSaveFlash(okId, errId, err); });
  }
  function vdRenderChips(kind) {
    var isAreas = kind === "areas";
    var arr = isAreas ? vdAreasEdit : vdServicesEdit;
    var delAttr = isAreas ? "data-vdp-areadel" : "data-vdp-svcdel";
    var wrap = $(isAreas ? "vdp-areas-chips" : "vdp-services-chips");
    if (wrap) {
      wrap.innerHTML = arr.length ? arr.map(function (name, i) {
        return '<span class="vdp-chip">' + esc(name) + ' <button type="button" ' + delAttr + '="' + i + '" aria-label="Remove ' + esc(name) + '">×</button></span>';
      }).join("") : '<span class="sr-faint">None yet. Add from the list or type one below.</span>';
      wrap.querySelectorAll("[" + delAttr + "]").forEach(function (b) {
        b.addEventListener("click", function () {
          arr.splice(Number(b.getAttribute(delAttr)), 1);
          vdRenderChips(kind);
        });
      });
    }
    var sel = $(isAreas ? "vdp-area-add" : "vdp-service-add");
    if (sel) {
      var list = isAreas ? VD_AREA_LIST : VD_SERVICE_LIST;
      sel.innerHTML = '<option value="">Add from list…</option>' + list.filter(function (x) { return arr.indexOf(x) < 0; }).map(function (x) {
        return '<option value="' + esc(x) + '">' + esc(x) + '</option>';
      }).join("");
    }
  }
  function vdAddChip(kind) {
    var isAreas = kind === "areas";
    var arr = isAreas ? vdAreasEdit : vdServicesEdit;
    var sel = $(isAreas ? "vdp-area-add" : "vdp-service-add");
    var free = $(isAreas ? "vdp-area-free" : "vdp-service-free");
    var val = (sel && sel.value) || (free && free.value.trim()) || "";
    if (!val) { if (free) free.focus(); return; }
    if (arr.indexOf(val) < 0) arr.push(val);
    if (free) free.value = "";
    if (sel) sel.value = "";
    vdRenderChips(kind);
  }
  function vdPaySync() {
    var m = ($("vdp-pay-method") || {}).value || "";
    function show(id, on) { var el = $(id); if (el) el.classList.toggle("hidden", !on); }
    show("vdp-pay-zelle", m === "zelle");
    show("vdp-pay-ach", m === "ach");
    show("vdp-pay-name-wrap", m === "zelle" || m === "ach");
    show("vdp-pay-check-note", m === "check");
  }
  function vdSaveProfile() {
    if (!vdId || !vdCanEdit()) return;
    var days = [];
    document.querySelectorAll(".vdp-avail-day").forEach(function (c) { if (c.checked) days.push(Number(c.value)); });
    var payload = vdProfilePayload({
      name: $("vdp-name").value, business: $("vdp-business").value,
      phone: $("vdp-phone").value, email: $("vdp-email").value,
      address: $("vdp-address").value, crewSize: $("vdp-crew").value,
      equipment: $("vdp-equipment").value, insured: $("vdp-insured").value,
      services: vdServicesEdit, areas: vdAreasEdit,
      availDays: days, availActive: $("vdp-avail-active").checked
    });
    payload.updatedAt = firebase.firestore.FieldValue.serverTimestamp();
    vdWriteVendor(payload, "vdp-profile-ok", "vdp-profile-err",
      "Edited vendor profile: " + (payload.business || payload.name || "vendor"));
  }
  function vdSavePayout() {
    if (!vdId || !vdCanEdit()) return;
    var payload = vdPayoutPayload({
      method: $("vdp-pay-method").value,
      zelle: $("vdp-pay-zelle-val").value, name: $("vdp-pay-name").value,
      bank: $("vdp-pay-bank").value, routing: $("vdp-pay-routing").value,
      account: $("vdp-pay-account").value
    });
    payload.payoutUpdatedAt = firebase.firestore.FieldValue.serverTimestamp();
    vdWriteVendor(payload, "vdp-payout-ok", "vdp-payout-err",
      "Edited vendor payout: " + ((vdData && (vdData.business || vdData.name)) || "vendor"));
  }
  function vdSaveNotes() {
    if (!vdId || !vdCanEdit()) return;
    vdWriteVendor({ adminNotes: $("vdp-adminnotes").value }, "vdp-notes-ok", "vdp-notes-err",
      "Edited office notes: " + ((vdData && (vdData.business || vdData.name)) || "vendor"));
  }
  function vdPaperChanged(kind, checked) {
    if (!vdId || !vdCanEdit()) return;
    var payload = vdPapersPayload(kind, checked, vdData);
    db.collection("vendors").doc(vdId).update(payload).then(function () {
      Object.keys(payload).forEach(function (k) { vdData[k] = payload[k]; });
      vdSaveFlash("vdp-papers-ok", "vdp-papers-err", null);
      logActivity("Vendor papers updated (" + kind + ": " + (checked ? "on file" : "missing") + "): " + ((vdData && (vdData.business || vdData.name)) || "vendor"));
    }).catch(function (err) {
      vdSaveFlash("vdp-papers-ok", "vdp-papers-err", err);
      renderVendorModal(); // put the toggle back to the saved state
    });
  }
  function vdWireProfileEditor(box) {
    vdRenderChips("areas");
    vdRenderChips("services");
    var ab = $("vdp-area-addbtn"); if (ab) ab.addEventListener("click", function () { vdAddChip("areas"); });
    var sb = $("vdp-service-addbtn"); if (sb) sb.addEventListener("click", function () { vdAddChip("services"); });
    [["vdp-area-free", "areas"], ["vdp-service-free", "services"]].forEach(function (pair) {
      var inp = $(pair[0]);
      if (inp) inp.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); vdAddChip(pair[1]); } });
    });
    var pm = $("vdp-pay-method");
    if (pm) { pm.value = (vdData && vdData.payoutMethod) || ""; pm.addEventListener("change", vdPaySync); vdPaySync(); }
    var lg = $("vdp-language"); if (lg) lg.addEventListener("change", vdSaveLanguage);
    var rb = $("vdp-reset-btn");
    if (rb) rb.addEventListener("click", function () {
      var em = (vdData && vdData.email) || "";
      var ok = $("vdp-reset-ok"), er = $("vdp-reset-err");
      if (ok) ok.classList.add("hidden");
      if (!em) { if (er) { er.textContent = "No email on file for this vendor."; er.classList.remove("hidden"); } return; }
      rb.disabled = true;
      auth.sendPasswordResetEmail(em).then(function () {
        if (er) er.classList.add("hidden");
        if (ok) { ok.textContent = "Reset link sent to " + em + " \u2713"; ok.classList.remove("hidden"); }
        logActivity("Sent a password reset link to vendor: " + ((vdData && (vdData.business || vdData.name)) || em));
      }).catch(function (e2) {
        if (er) { er.textContent = "Could not send: " + (e2.message || e2); er.classList.remove("hidden"); }
      }).finally(function () { rb.disabled = false; });
    });
    var sp = $("vdp-save-profile"); if (sp) sp.addEventListener("click", vdSaveProfile);
    var sy = $("vdp-save-payout"); if (sy) sy.addEventListener("click", vdSavePayout);
    var sn = $("vdp-save-notes"); if (sn) sn.addEventListener("click", vdSaveNotes);
    box.querySelectorAll("[data-vdp-paper]").forEach(function (c) {
      c.addEventListener("change", function () { vdPaperChanged(c.getAttribute("data-vdp-paper"), c.checked); });
    });
  }
  function saveVendorNote() {
    if (!vdId) return;
    var text = $("vdNoteText").value.trim();
    var err = $("vdNoteErr"); err.classList.add("hidden");
    if (!vdOutcome && !text) { err.textContent = "Pick a call outcome or write a note first."; err.classList.remove("hidden"); return; }
    var btn = $("vdSaveNote"); btn.disabled = true;
    var label = (vdData && (vdData.business || vdData.name)) || "Vendor";
    saveItemNote({
      entityType: "vendor", entityId: vdId, entityLabel: label,
      kind: vdOutcome ? "call" : "note", outcome: vdOutcome, text: text,
      followUpOn: $("vdFollowDate").value || null
    }).then(function () {
      logActivity((vdOutcome ? "Logged a call (" + outcomeLabel(vdOutcome) + ") with " : "Added a note on ") + label);
      $("vdNoteOk").classList.remove("hidden");
      $("vdNoteText").value = ""; $("vdFollowDate").value = "";
      vdOutcome = "";
      document.querySelectorAll("[data-vdoutcome]").forEach(function (x) { x.classList.remove("active"); });
      loadItemNotes("vendor", vdId, $("vdNotes"));
      loadFollowUps();
    }).catch(function (e) {
      err.textContent = "Could not save: " + (e.message || e);
      err.classList.remove("hidden");
    }).finally(function () { btn.disabled = false; });
  }
  function setVendorStatus(st) {
    if (!vdId || !isAdmin) return;
    db.collection("vendors").doc(vdId).update({
      status: st,
      verified: st === "approved"
    }).then(function () {
      logActivity("Set vendor status to " + st);
      vdData.status = st; vdData.verified = st === "approved";
      renderVendorModal();
      var ok = $("vd-ok"); if (ok) ok.classList.remove("hidden");
      loadVendors(); loadVendorOptions();
    }).catch(function (err) {
      alert("Could not save status: " + (err.message || err) + "\n\nIf this says permission denied, the database rules need the staff update — check the setup notes.");
    });
  }

  // ---------- Vendor archive (owner only) ----------
  // Archiving keeps the vendor's record, calls, and notes; it only takes
  // them out of the active vendor list. prevStatus remembers where they
  // were so Restore can put them back exactly.
  function archiveVendor() {
    if (!vdId || !isAdmin) return;
    var name = (vdData && (vdData.business || vdData.name)) || "this vendor";
    if (!confirm("Archive " + name + "? They will leave the active vendor list. Their record is kept and can be restored.")) return;
    db.collection("vendors").doc(vdId).update({
      status: "archived",
      prevStatus: vStatus(vdData),
      archivedAt: firebase.firestore.FieldValue.serverTimestamp(),
      archivedBy: me ? me.email : ""
    }).then(function () {
      logActivity("vendor_archived: " + name + " (" + vdId + ")");
      closeVendor();
      loadVendors(); loadArchivedVendors(); loadVendorOptions();
    }).catch(function (err) {
      alert("Could not archive vendor: " + (err.message || err) + "\n\nIf this says permission denied, the database rules need the staff update — check the setup notes.");
    });
  }
  function archiveVendorById(id) {
    if (!id || !isAdmin) return;
    db.collection("vendors").doc(id).get().then(function (snap) {
      if (!snap.exists) return;
      var v = snap.data();
      var name = v.business || v.name || "this vendor";
      if (!confirm("Archive " + name + "? They will leave the active vendor list. Their record is kept and can be restored.")) return;
      return db.collection("vendors").doc(id).update({
        status: "archived",
        prevStatus: vStatus(v),
        archivedAt: firebase.firestore.FieldValue.serverTimestamp(),
        archivedBy: me ? me.email : ""
      }).then(function () {
        logActivity("vendor_archived: " + name + " (" + id + ")");
        loadVendors(); loadArchivedVendors(); loadVendorOptions();
      });
    }).catch(function (err) {
      alert("Could not archive vendor: " + (err.message || err));
    });
  }
  function deleteVendor() {
    if (!vdId || !isAdmin) return;
    var name = (vdData && (vdData.business || vdData.name)) || "this vendor";
    if (!confirm("Delete " + name + " permanently? This removes their vendor record. This cannot be undone.")) return;
    if (!confirm("Are you sure? Delete " + name + " for good?")) return;
    var id = vdId;
    db.collection("vendors").doc(id).delete().then(function () {
      logActivity("vendor_deleted: " + name + " (" + id + ")");
      try { db.collection("push_tokens").doc(id).delete(); } catch (e) {}
      closeVendor();
      loadVendors(); loadArchivedVendors(); loadVendorOptions();
    }).catch(function (err) {
      alert("Could not delete vendor: " + (err.message || err));
    });
  }
  function restoreVendor(id) {
    if (!id || !isAdmin) return;
    db.collection("vendors").doc(id).get().then(function (snap) {
      if (!snap.exists) return;
      var v = snap.data();
      var back = v.prevStatus || "pending";
      return db.collection("vendors").doc(id).update({
        status: back,
        archivedAt: null,
        archivedBy: null
      }).then(function () {
        logActivity("vendor_restored: " + (v.business || v.name || "Vendor") + " (" + id + ")");
        if (vdId === id) closeVendor();
        loadVendors(); loadArchivedVendors(); loadVendorOptions();
      });
    }).catch(function (err) {
      alert("Could not restore vendor: " + (err.message || err) + "\n\nIf this says permission denied, the database rules need the staff update — check the setup notes.");
    });
  }
  var archivedVendors = [], archivedOpen = false;
  function loadArchivedVendors() {
    var sec = $("ad-vendor-archived-sec");
    if (!sec) return;
    if (!isAdmin) { sec.classList.add("hidden"); return; }
    liveOn("varch", db.collection("vendors"), function (qs) {
      archivedVendors = [];
      qs.forEach(function (d) { var v = d.data(); if (v.status === "archived" || v.status === "rejected") archivedVendors.push({ id: d.id, v: v }); });
      archivedVendors.sort(function (a, b) { return (tsMs(b.v.archivedAt) || tsMs(b.v.createdAt)) - (tsMs(a.v.archivedAt) || tsMs(a.v.createdAt)); });
      sec.classList.remove("hidden");
      renderArchivedVendors();
    }, function () {});
  }
  function renderArchivedVendors() {
    var btn = $("ad-vendor-archived-toggle"), box = $("ad-vendor-archived-list");
    if (!btn || !box) return;
    btn.textContent = "Archived & rejected (" + archivedVendors.length + ")" + (archivedOpen ? " — hide" : " — show");
    box.classList.toggle("hidden", !archivedOpen);
    if (!archivedOpen) return;
    if (!archivedVendors.length) { box.innerHTML = '<p style="color:var(--faint)">No archived or rejected vendors.</p>'; return; }
    box.innerHTML = "";
    archivedVendors.forEach(function (item) {
      var v = item.v;
      var when = v.archivedAt && v.archivedAt.toDate ? v.archivedAt.toDate().toLocaleDateString() : "";
      var row = document.createElement("div"); row.className = "arow";
      row.innerHTML = '<div class="grow"><button type="button" class="vdp-namelink" data-vopen="' + item.id + '">' + esc(v.business || v.name || "Vendor") + '</button><small>' +
        esc(v.name || "") + (when ? " · archived " + esc(when) : "") + (v.archivedBy ? " · by " + esc(v.archivedBy) : "") + "</small></div>" +
        " " + pill(v.status || "archived") +
        ' <button class="mini" data-vopen="' + item.id + '">Open</button>' +
        ' <button class="mini" data-vrestore="' + item.id + '">Restore</button>';
      box.appendChild(row);
    });
  }
  var arcToggle = $("ad-vendor-archived-toggle");
  if (arcToggle) arcToggle.addEventListener("click", function () {
    archivedOpen = !archivedOpen;
    renderArchivedVendors();
  });

  function loadStats() {
    liveOn("stats-wo", db.collection("work_orders"), function (qs) {
      var open = 0, active = 0;
      qs.forEach(function (d) { var s = d.data().status; if (s === "open") open++; else if (s !== "done") active++; });
      $("as-open").textContent = open; $("as-active").textContent = active;
    });
    liveOn("stats-q", db.collection("quotes").where("status", "==", "pending"), function (qs) { pgQuotesBadgeUpdate(); });
    liveOn("stats-push", db.collection("push_tokens").limit(500), function (qs) {
      var inst = 0, on = 0, instC = 0, instV = 0, onC = 0, onV = 0;
      qs.forEach(function (doc) {
        var d = doc.data() || {};
        if (d.appInstalled) { inst++; if (d.surface === "vendor") instV++; else instC++; }
        if (d.token) { on++; if (d.surface === "vendor") onV++; else onC++; }
      });
      var a1 = $("as-apps"); if (a1) a1.innerHTML = inst + ' <small style="font-size:.62em;color:var(--muted);font-weight:600">' + instC + " cust · " + instV + " vend</small>";
      var a2 = $("as-pushon"); if (a2) a2.innerHTML = on + ' <small style="font-size:.62em;color:var(--muted);font-weight:600">' + onC + " cust · " + onV + " vend</small>";
    }, function () {});
    liveOn("stats-v", db.collection("vendors"), function (qs) { var n = 0; qs.forEach(function (d) { var s = d.data().status; if (s !== "archived" && s !== "rejected") n++; }); $("as-vendors").textContent = n; var mb = $("pg-nav-b-vendors"); if (mb) mb.textContent = n; });
  }

  function pill(s) {
    var cls = { open: "p-open", new: "p-open", accepted: "p-acc", evaluation_accepted: "p-acc", in_progress: "p-acc", review: "p-rev", reviewing: "p-pend", quoted: "p-acc", scheduled: "p-acc", done: "p-done", pending: "p-pend", approved: "p-done", declined: "p-rev", cancelled: "p-rev" }[s] || "p-open";
    return '<span class="pill ' + cls + '">' + esc(String(s || "new").replace(/_/g, " ")) + "</span>";
  }

  /* ----- Work Orders work queue (mirrors the Hot Leads queue) ----- */
  // The list is a prioritized card feed over the same work_orders docs:
  // unsent quote requests first, then quote requests already sent and
  // awaiting vendor pricing, then active jobs, then completed work.
  // Filters and sorting are presentation only; every action keeps the
  // same data-* hook and handler the old rows used.
  function woStatusValue(w) { return String((w && w.status) || "open"); }
  function woCustomerName(w) {
    if (!w) return "";
    return w.customerName || w.sourceLeadName || w.customer || "";
  }
  function woIsActiveJobStatus(status) {
    return ["accepted", "evaluation_accepted", "in_progress", "scheduled", "en_route", "arrived", "review"].indexOf(status) >= 0;
  }
  // Live tracking stage chip (2026-10-17 build, rebased 2026-10-19):
  // the same stages the customer watches in their portal tracker
  // (Scheduled, On the way, Arrived, In review, Done), plus a live map
  // link while the crew is en route or on site and a position has
  // been stamped.
  function woStageChip(w) {
    if (!w) return "";
    var st = woStatusValue(w);
    var label = null, cls = "p-acc";
    if (st === "en_route") label = "On the way";
    else if (st === "arrived") label = "Arrived";
    else if (st === "review") { label = "In review"; cls = "p-rev"; }
    else if (st === "done") { label = "Done"; cls = "p-done"; }
    else if (woIsActiveJobStatus(st) || w.vendorId) { label = "Scheduled"; cls = "p-pend"; }
    if (!label) return "";
    var html = '<span class="pill ' + cls + '" title="Live tracking stage">' + label + "</span>";
    if ((st === "en_route" || st === "arrived") && typeof w.lastLat === "number" && typeof w.lastLng === "number") {
      html += ' <a class="mini hlq-action hlq-action-ghost" target="_blank" rel="noopener" href="https://www.google.com/maps?q=' + w.lastLat + "," + w.lastLng + '">See on map</a>';
    }
    return html;
  }
  // Property coordinates for live arrival tracking: geocode the work
  // order address once, when the office creates the work order, via
  // the free Nominatim endpoint, and keep propertyLat/propertyLng on
  // the doc. The vendor portal measures arrival against these. Fail
  // soft: no result means that job has no automatic arrival (the
  // vendor's photo upload and the office still close the loop).
  function geocodeAddress(address) {
    var q = String(address || "").trim();
    if (!q) return Promise.resolve(null);
    return fetch("https://nominatim.openstreetmap.org/search?format=json&limit=1&q=" + encodeURIComponent(q), {
      headers: { "Accept": "application/json" }
    }).then(function (r) { return r.json(); }).then(function (rows) {
      if (rows && rows.length && rows[0].lat && rows[0].lon) {
        return { lat: parseFloat(rows[0].lat), lng: parseFloat(rows[0].lon) };
      }
      return null;
    }).catch(function () { return null; });
  }
  /* ----- Work order weather chip (v96 staging, Open-Meteo) -----
     A compact forecast chip on each WO card, plus a Weather row in
     the expanded detail, for the job's scheduled day at the job's
     address. Data path: WO address -> pgGeocode (Nominatim, already
     cached in localStorage as pg_geo_cache_v1) -> Open-Meteo daily
     forecast (free, no key). Fully async and fail-soft: no address,
     a geocode miss, a date outside the 16-day forecast window, or
     any API error simply leaves the chip out, and the card renders
     exactly as before. */
  function pgWxEmoji(code) {
    if (code === 0) return "☀️";
    if (code === 1) return "🌤️";
    if (code === 2) return "⛅";
    if (code === 3) return "☁️";
    if (code === 45 || code === 48) return "🌫️";
    if (code >= 51 && code <= 57) return "🌦️";
    if (code >= 61 && code <= 67) return "🌧️";
    if (code >= 71 && code <= 77) return "❄️";
    if (code >= 80 && code <= 82) return "🌦️";
    if (code === 85 || code === 86) return "❄️";
    if (code >= 95 && code <= 99) return "⛈️";
    return "🌡️";
  }
  function pgWxLabel(code) {
    if (code === 0) return "Clear";
    if (code === 1) return "Mainly clear";
    if (code === 2) return "Partly cloudy";
    if (code === 3) return "Overcast";
    if (code === 45 || code === 48) return "Fog";
    if (code >= 51 && code <= 57) return "Drizzle";
    if (code >= 61 && code <= 67) return "Rain";
    if (code >= 71 && code <= 77) return "Snow";
    if (code >= 80 && code <= 82) return "Showers";
    if (code === 85 || code === 86) return "Snow showers";
    if (code >= 95 && code <= 99) return "Thunderstorm";
    return "Forecast";
  }
  function pgWxIsRain(wx) {
    return !!wx && typeof wx.pop === "number" && wx.pop >= 50;
  }
  function pgWxTitle(wx) {
    if (!wx) return "";
    return pgWxLabel(wx.code) + ", high " + wx.tmax + "°F" +
      (typeof wx.pop === "number" ? ", rain chance " + wx.pop + "%" : "") +
      (pgWxIsRain(wx) ? ". Rain risk" : "");
  }
  // Chip inner HTML from a normalized forecast { code, tmax, pop }.
  // Returns "" when there is nothing worth showing, so placeholders
  // stay empty (and CSS-hidden); the rain dot only appears at 50%+.
  function pgWxChipHtml(wx) {
    if (!wx || typeof wx.tmax !== "number") return "";
    return (pgWxIsRain(wx) ? '<span class="woq-wx-dot"></span>' : "") +
      pgWxEmoji(wx.code) + " " + wx.tmax + "°" +
      (typeof wx.pop === "number" ? ' <span class="woq-wx-pop">💧 ' + wx.pop + "%</span>" : "");
  }
  // The day the chip describes: the WO's scheduledFor (stored as
  // YYYY-MM-DD; other shapes fall back through tsMs), or today when
  // nothing is scheduled.
  function pgWxDateStr(w) {
    var v = (w && (w.scheduledFor || w.scheduledAt)) || "";
    if (typeof v === "string") {
      var m = v.match(/^\d{4}-\d{2}-\d{2}/);
      if (m) return m[0];
    }
    var ms = tsMs(v);
    var d = ms ? new Date(ms) : new Date();
    function p2(n) { return (n < 10 ? "0" : "") + n; }
    return d.getFullYear() + "-" + p2(d.getMonth() + 1) + "-" + p2(d.getDate());
  }
  // Placeholder span rendered synchronously with the card; hydrate
  // fills it once the forecast lands. No address, no placeholder.
  function pgWxPlaceholder(w, woId, inRow) {
    var addr = String((w && w.address) || "").trim();
    if (!addr) return "";
    return ' <span class="woq-wx" data-wxchip="1" data-wxaddr="' + esc(addr) +
      '" data-wxdate="' + pgWxDateStr(w) + '"' +
      (woId ? ' data-wxwoid="' + esc(woId) + '"' : "") +
      (inRow ? ' data-wxrow="1"' : "") + "></span>";
  }
  var pgWxFcCache = {}; // "lat,lng|date" -> { code, tmax, pop } | null
  function pgWxForecast(lat, lng, dateStr) {
    var key = lat.toFixed(3) + "," + lng.toFixed(3) + "|" + dateStr;
    if (Object.prototype.hasOwnProperty.call(pgWxFcCache, key)) return Promise.resolve(pgWxFcCache[key]);
    var url = "https://api.open-meteo.com/v1/forecast?latitude=" + lat + "&longitude=" + lng +
      "&daily=weather_code,temperature_2m_max,precipitation_probability_max" +
      "&temperature_unit=fahrenheit&timezone=auto&forecast_days=16";
    return fetch(url, { headers: { "Accept": "application/json" } }).then(function (r) {
      if (!r.ok) throw new Error("wx " + r.status);
      return r.json();
    }).then(function (j) {
      var out = null;
      if (j && j.daily && j.daily.time) {
        var i = j.daily.time.indexOf(dateStr);
        if (i >= 0 && j.daily.temperature_2m_max && typeof j.daily.temperature_2m_max[i] === "number") {
          out = {
            code: j.daily.weather_code ? j.daily.weather_code[i] : null,
            tmax: Math.round(j.daily.temperature_2m_max[i]),
            pop: (j.daily.precipitation_probability_max && typeof j.daily.precipitation_probability_max[i] === "number")
              ? Math.round(j.daily.precipitation_probability_max[i]) : null
          };
        }
      }
      pgWxFcCache[key] = out;
      return out;
    }).catch(function () { return null; });
  }
  // Coordinates for a WO: the doc's own propertyLat/propertyLng when
  // present (stamped at creation), else pgGeocode on the address.
  function pgWxCoords(w, addr) {
    if (w && typeof w.propertyLat === "number" && typeof w.propertyLng === "number") {
      return Promise.resolve([w.propertyLat, w.propertyLng]);
    }
    return pgGeocode(addr);
  }
  // Fill every [data-wxchip] placeholder currently in the DOM. Each
  // placeholder resolves independently; any failure leaves it empty,
  // and a detail-view Weather row with no data removes itself.
  function pgWxHydrate() {
    var els;
    try { els = document.querySelectorAll("[data-wxchip]"); } catch (e) { return; }
    Array.prototype.forEach.call(els, function (el) {
      if (el.getAttribute("data-wxdone")) return;
      el.setAttribute("data-wxdone", "1");
      var addr = el.getAttribute("data-wxaddr") || "";
      var dateStr = el.getAttribute("data-wxdate") || "";
      var woId = el.getAttribute("data-wxwoid") || "";
      var inRow = el.getAttribute("data-wxrow") === "1";
      var w = null;
      if (woId) {
        for (var i = 0; i < woOrders.length; i++) {
          if (woOrders[i].id === woId) { w = woOrders[i].d; break; }
        }
      }
      pgWxCoords(w, addr).then(function (pt) {
        if (!pt) return null;
        return pgWxForecast(pt[0], pt[1], dateStr);
      }).then(function (wx) {
        if (!wx) {
          if (inRow && el.closest) {
            var rowEl = el.closest(".woq-drow");
            if (rowEl && rowEl.parentNode) rowEl.parentNode.removeChild(rowEl);
          }
          return;
        }
        el.innerHTML = pgWxChipHtml(wx);
        el.setAttribute("title", pgWxTitle(wx));
        if (pgWxIsRain(wx)) el.classList.add("rain");
      }).catch(function () {});
    });
  }
  function woBucket(w) {
    var status = woStatusValue(w);
    if (status === "done") return 3;
    if (w && w.kind === "quote_request" && !woIsActiveJobStatus(status)) {
      if (!tsMs(w.vendorNotifiedAt) && w.vendorNotifyPending !== true) return 0;
      return 1;
    }
    return 2;
  }
  function woFilterGroup(w) {
    var bucket = woBucket(w);
    return bucket === 0 || bucket === 1 ? "quote" : (bucket === 3 ? "done" : "active");
  }
  function woIdleMs(w) {
    var touchedMs = tsMs(w && w.updatedAt) || tsMs(w && w.createdAt);
    return touchedMs ? Math.max(0, Date.now() - touchedMs) : 0;
  }
  function woVideoLinks(w) {
    var out = [];
    function push(link) {
      link = String(link || "").trim();
      if (link && out.indexOf(link) < 0) out.push(link);
    }
    if (w && Array.isArray(w.videos)) w.videos.forEach(push);
    if (w) push(w.videoLink);
    return out;
  }
  // Board sort (Edwin, Nov 7 2026): default "newest" = last work order
  // added on top. Other modes are Edwin's own manual sorts from the
  // dropdown; every tie falls back to newest-first so the order is
  // always stable.
  function woSchedMs(w) {
    var v = w && (w.scheduledFor || w.scheduledDate || w.serviceDate || w.scheduledAt);
    var ms = tsMs(v);
    if (ms) return ms;
    var t = Date.parse(String(v || ""));
    return isNaN(t) ? 0 : t;
  }
  function woSortRows(rows) {
    function newestFirst(a, b) {
      var d = tsMs(b.d.createdAt) - tsMs(a.d.createdAt);
      if (d) return d;
      return String(b.id) < String(a.id) ? -1 : (String(b.id) > String(a.id) ? 1 : 0);
    }
    rows.sort(function (a, b) {
      if (woSort === "oldest") return -newestFirst(a, b);
      if (woSort === "scheduled") {
        var sa = woSchedMs(a.d) || Infinity, sb = woSchedMs(b.d) || Infinity;
        if (sa !== sb) return sa - sb;
        return newestFirst(a, b);
      }
      if (woSort === "status") {
        var ta = String(woStatusValue(a.d) || ""), tb = String(woStatusValue(b.d) || "");
        if (ta !== tb) return ta < tb ? -1 : 1;
        return newestFirst(a, b);
      }
      if (woSort === "customer") {
        var ca = String(woCustomerName(a.d) || a.d.title || "").toLowerCase();
        var cb = String(woCustomerName(b.d) || b.d.title || "").toLowerCase();
        if (ca !== cb) return ca < cb ? -1 : 1;
        return newestFirst(a, b);
      }
      return newestFirst(a, b); // "newest" (default) and any unknown value
    });
    return rows;
  }
  function renderWoFilterChips() {
    var wrap = $("ad-wo-filters");
    if (!wrap) return;
    var counts = { all: woOrders.length, quote: 0, active: 0, done: 0 };
    woOrders.forEach(function (it) { counts[woFilterGroup(it.d)]++; });
    var defs = [["all", "All"], ["quote", "Quote requests"], ["active", "Active"], ["done", "Done"]];
    var sortDefs = [["newest", "Newest first"], ["oldest", "Oldest first"], ["scheduled", "Scheduled date"], ["status", "Status"], ["customer", "Customer name"]];
    wrap.innerHTML = defs.map(function (df) {
      return '<button type="button" class="hl-chip' + (woFilter === df[0] ? " active" : "") +
        '" data-wofilter="' + df[0] + '">' + esc(df[1]) + ' <span class="cnt">' + counts[df[0]] + "</span></button>";
    }).join("") +
      '<div class="wo-sort-row"><label for="ad-wo-sort">Sort work orders</label>' +
      '<select id="ad-wo-sort" class="wo-sort-select">' +
      sortDefs.map(function (sd) {
        return '<option value="' + sd[0] + '"' + (woSort === sd[0] ? " selected" : "") + ">" + sd[1] + "</option>";
      }).join("") + "</select></div>";
    var sortSel = $("ad-wo-sort");
    if (sortSel) sortSel.addEventListener("change", function () {
      woSort = sortSel.value || "newest";
      try { localStorage.setItem("pgWoSort", woSort); } catch (e) {}
      renderWorkOrders();
    });
  }
  // Full inline detail for an expanded work-order card (the Open toggle).
  // Shows everything stored on the doc: customer + contact, address,
  // area, service, the complete details text (property notes live inside
  // it on prepared orders, and in their own field when present), the
  // assigned vendor + pay, schedule hints, every photo and video link,
  // and the record timestamps. Built from the cached row, so expanding
  // never needs a network round-trip.
  function woDetailHtml(w, woId) {
    function row(label, valueHtml) {
      if (!valueHtml) return "";
      return '<div class="woq-drow"><span class="woq-dlabel">' + esc(label) + '</span><span class="woq-dval">' + valueHtml + "</span></div>";
    }
    function fmtWhen(v) {
      var ms = tsMs(v);
      if (ms) return esc(new Date(ms).toLocaleString([], { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }));
      return esc(String(v || ""));
    }
    var contactBits = [w.customerContact || w.contact || "", w.customerPhone || w.phone || "", w.customerEmail || w.email || ""]
      .filter(function (x) { return x && String(x).trim(); });
    var assign = w.vendorBusiness || (w.broadcast ? "Broadcast (all approved vendors)" : (w.vendorId ? "Vendor " + w.vendorId : ""));
    var when = w.scheduledAt || w.scheduledFor || w.preferredTime || w.when || "";
    var html = '<div class="woq-detail">';
    html += row("Customer", woCustomerName(w) ? esc(woCustomerName(w)) : "");
    if (contactBits.length) html += row("Contact", esc(contactBits.join(" · ")));
    html += row("Address", w.address ? esc(w.address) : "");
    html += row("Area", w.area ? esc(w.area) : "");
    html += row("Service", w.category ? esc(w.category) : "");
    html += row("Type", w.kind ? esc(String(w.kind).replace(/_/g, " ")) : "");
    // v112: manual status changer. The Status row is a dropdown that
    // saves on change (delegated change handler, data-wostatus below).
    // Statuses outside the manual list (en_route, review, ...) are kept
    // as a pre-selected extra option so opening the detail never
    // silently resets them. Without a doc id, fall back to plain text.
    (function () {
      var curStatus = woStatusValue(w);
      if (!woId) { html += row("Status", esc(String(curStatus).replace(/_/g, " "))); return; }
      var statusOpts = [["open", "Open"], ["pending", "Pending"], ["accepted", "Accepted"], ["scheduled", "Scheduled"], ["in_progress", "In Progress"], ["done", "Done"], ["cancelled", "Cancelled"]];
      var selHtml = '<select class="wo-status-sel" data-wostatus="' + esc(woId) + '" style="padding:5px 8px;border:1px solid var(--m-line,#ddd);border-radius:8px;font:inherit;font-size:.85rem">';
      var knownStatus = statusOpts.some(function (o) { return o[0] === curStatus; });
      if (!knownStatus) selHtml += '<option value="' + esc(curStatus) + '" selected>' + esc(String(curStatus).replace(/_/g, " ")) + "</option>";
      selHtml += statusOpts.map(function (o) {
        return '<option value="' + o[0] + '"' + (curStatus === o[0] ? " selected" : "") + ">" + o[1] + "</option>";
      }).join("");
      selHtml += '</select> <span class="wo-status-msg" style="color:#177245;font-size:.82rem;font-weight:600"></span>';
      html += row("Status", selHtml);
    })();
    html += row("Assigned to", assign ? esc(assign) : "");
    html += row("Pay", w.pay ? esc(w.pay) : "");
    // Job costing (Oct 18, Jobber-steal #4): customer price vs crew pay vs
    // margin, on the job itself. Price is editable and saved to the WO as
    // jobPrice; margin colors flag thin jobs before they close.
    (function () {
      function money(v) { var m = String(v == null ? "" : v).replace(",", "").match(/(\d+(?:\.\d{1,2})?)/); return m ? parseFloat(m[1]) : 0; }
      var crewPay = money(w.payAgreed || w.pay);
      var price = parseFloat(w.jobPrice) || 0;
      var inner = "";
      if (price > 0) {
        var margin = price - crewPay;
        var mpct = Math.round(margin / price * 100);
        var col = mpct < 15 ? "#c0392b" : (mpct < 30 ? "#a87e14" : "#177245");
        inner = "$" + price + " price · $" + crewPay + " crew pay · <strong style='color:" + col + "'>$" + Math.round(margin) + " margin (" + mpct + "%)</strong><br>";
      } else inner = "<span style='color:#7a7668'>No customer price on this job yet.</span><br>";
      if (woId) inner += '<span style="display:inline-flex;gap:6px;align-items:center;margin-top:4px"><input class="wo-price-in" type="number" min="0" step="1" placeholder="Job price $" value="' + (price > 0 ? price : "") + '" style="width:110px;padding:5px 8px;border:1px solid var(--m-line,#ddd);border-radius:8px;font:inherit;font-size:.85rem"><button type="button" class="mini hlq-action hlq-action-ghost" data-wopricesave="' + esc(woId) + '">Save price</button></span>';
      html += row("Job costing", inner);
    })();
    // Vendor add-on scan (Oct 19): extras the vendor flagged on site with
    // HIS prices; Natasha marks them up in the customer quote builder.
    if (Array.isArray(w.vendorAddons) && w.vendorAddons.length) {
      var vaTotal = 0;
      var vaHtml = w.vendorAddons.map(function (a) {
        var p = parseFloat(a.price) || 0; vaTotal += p;
        return esc(a.label || "Add-on") + " <strong>$" + Math.round(p) + "</strong>";
      }).join(" · ");
      html += row("Add-on scan (vendor)", vaHtml + '<br><span style="color:#7a7668">Vendor total for extras: $' + Math.round(vaTotal) + ". These prefill the customer quote builder as optional add-ons.</span>");
    }
    // v95: itemized vendor quote lines from the work-order mirror
    // (vendorQuoteItems, portal v30). The quote doc carries the same
    // lines; Quotes to Review and the builder render them from there.
    var viHtml = vendorItemsHtml(null, w);
    if (viHtml) html += row("Itemized jobs (vendor)", viHtml);
    // Vendor info requests (v78): from the vendor's "I need more info"
    // button on the job card (work_orders.infoRequests). Open ones sit
    // in a gold alert until staff mark them answered (handler below,
    // data-inforeq = woId|index, read-modify-write).
    if (woId && Array.isArray(w.infoRequests) && w.infoRequests.length) {
      var openReqs = w.infoRequests.map(function (r, i) { return { r: r, i: i }; }).filter(function (x) { return x.r && x.r.status === "open"; });
      if (openReqs.length) {
        var reqHtml = openReqs.map(function (x) {
          var rWhen = x.r.at ? new Date(x.r.at).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) : "";
          return '<div style="display:flex;gap:8px;align-items:flex-start;justify-content:space-between;margin-top:6px"><div><strong>' + esc(x.r.vendorName || "Vendor") + ":</strong> " + esc(x.r.text || "") + (rWhen ? ' <span style="color:#7a7668">· ' + esc(rWhen) + "</span>" : "") + "</div>" +
            '<button type="button" class="mini" data-inforeq="' + esc(woId) + "|" + x.i + '" style="flex:none">Mark answered</button></div>';
        }).join("");
        html += '<div style="margin:10px 0;padding:10px 12px;border:1px solid var(--gold,#c9a227);border-radius:10px;background:rgba(201,162,39,.10)"><div style="font-weight:800;font-size:.88rem">⚠ Vendor needs more info (' + openReqs.length + ")</div>" + reqHtml + "</div>";
      }
    }
    // v159 (Natasha, Dec 24 2026): the Scheduled row is editable in
    // place. Wrong dates, cancellations and rain postponements used
    // to need a hand edit in the backend (Bruna PG-1011); now staff
    // pick a new date/time here and save, following the Job costing
    // editor pattern above (inputs + data- button, delegated click
    // handler near data-wopricesave). The save writes scheduledFor,
    // the field the board sort, weather chip, customer next-visit,
    // recurring plans and the vendor portal all read first. Without
    // a doc id, fall back to the plain text row.
    (function () {
      if (!woId) { if (when) html += row("Scheduled", fmtWhen(when)); return; }
      var schedMs = tsMs(when);
      var p2 = function (n) { return (n < 10 ? "0" : "") + n; };
      var dateVal = "", timeVal = "";
      if (schedMs) {
        var sd = new Date(schedMs);
        dateVal = localDateKey(sd);
        timeVal = p2(sd.getHours()) + ":" + p2(sd.getMinutes());
      }
      var inner = "";
      if (when) inner = fmtWhen(when) + "<br>";
      inner += '<span style="display:inline-flex;gap:6px;align-items:center;margin-top:4px;flex-wrap:wrap">' +
        '<input class="wo-sched-date" type="date" value="' + esc(dateVal) + '" style="padding:5px 8px;border:1px solid var(--m-line,#ddd);border-radius:8px;font:inherit;font-size:.85rem">' +
        '<input class="wo-sched-time" type="time" value="' + esc(timeVal) + '" style="padding:5px 8px;border:1px solid var(--m-line,#ddd);border-radius:8px;font:inherit;font-size:.85rem">' +
        '<button type="button" class="mini hlq-action hlq-action-ghost" data-woschedsave="' + esc(woId) + '">Save schedule</button>' +
        (when ? '<button type="button" class="mini hlq-action hlq-action-ghost" data-woschedclear="' + esc(woId) + '">Clear</button>' : "") +
        '<span class="wo-sched-msg" style="color:#177245;font-size:.82rem;font-weight:600"></span></span>';
      html += row("Scheduled", inner);
    })();
    var wxPh = pgWxPlaceholder(w, woId, true);
    if (wxPh) html += row("Weather", wxPh);
    if (w.enRouteAt) html += row("On the way", fmtWhen(w.enRouteAt));
    if (w.arrivedAt) html += row("Arrived", fmtWhen(w.arrivedAt));
    if (w.trackingStoppedAt) html += row("Tracking stopped", fmtWhen(w.trackingStoppedAt));
    if (typeof w.lastLat === "number" && typeof w.lastLng === "number") {
      html += row("Live position", '<a href="https://www.google.com/maps?q=' + w.lastLat + "," + w.lastLng + '" target="_blank" rel="noopener">See on map</a>' + (w.lastLocAt ? " · updated " + fmtWhen(w.lastLocAt) : ""));
    }
    // Vendor checklist progress (Oct 18): same per-service lists as the
    // vendor portal; keep the two in sync.
    if (w.kind !== "quote_request" && (w.vendorId || w.status !== "open")) {
      var ckCat = ((w.category || "") + " " + (w.title || "")).toLowerCase();
      var ckTotal = /pressure|wash/.test(ckCat) ? 4 : (/lawn|landscap|grass|mow|cut/.test(ckCat) ? 6 : 4);
      var ckState = (w.checklist && typeof w.checklist === "object") ? w.checklist : {};
      var ckDone = 0; for (var cki = 0; cki < ckTotal; cki++) if (ckState[cki]) ckDone++;
      var ckPct = Math.round(ckDone / ckTotal * 100);
      html += row("Checklist", '<span style="display:inline-block;vertical-align:middle;width:130px;height:8px;border-radius:999px;background:#efe9da;overflow:hidden;margin-right:8px"><i style="display:block;height:100%;width:' + ckPct + '%;background:linear-gradient(90deg,#ffd968,#d9ab2b)"></i></span>' + ckDone + "/" + ckTotal + " steps");
    }
    html += row("Progress", woProgressHtml(w, woId, false));
    if (w.vendorNotifiedAt) html += row("Sent to vendors", fmtWhen(w.vendorNotifiedAt));
    if (w.acceptedAt) html += row("Accepted", fmtWhen(w.acceptedAt) + (w.vendorBusiness ? " \u00b7 by " + esc(w.vendorBusiness) : "") + (w.acceptNote ? "<br>Vendor note: " + esc(w.acceptNote) : ""));
    // v111 (Edwin, Nov 12 2026): ALL companies that accepted this job,
    // from the work order's accepts array (portal v34). Older work
    // orders without the array fall back to the single legacy
    // vendorId / vendorBusiness / acceptedAt record (woAcceptsHtml).
    html += woAcceptsHtml(w);
    // v111: this work order's own vendor quote zone. Portal quotes live
    // in the quotes collection, so the zone renders as a placeholder
    // here and hydrateWoQuoteZones fills it after render (it is called
    // at the end of renderWorkOrders). The work order is stashed so the
    // zone can fall back to the mirrored quote fields when no quote
    // docs exist yet.
    if (woId) {
      woQuoteZoneFallback[woId] = w;
      html += row("Vendor quotes", '<span data-woquotes="' + esc(woId) + '">Loading vendor quotes...</span>');
    }
    // Crew assignment (Ava for Natasha + Edwin, 2026-11-10): unassign
    // takes the job back from the vendor who accepted it and reopens
    // it; assign puts a vendor on the job by hand, or switches the job
    // to a different vendor, instead of waiting for a portal
    // acceptance. woAssignHtml builds the shared control (also used in
    // the Notes modal); unassignVendor / assignVendor do the writes
    // (defined near deleteWorkOrder).
    if (woId) {
      html += row("Crew assignment", woAssignHtml(w, woId));
    }
    if (w.sourceLeadName) html += row("From lead", esc(w.sourceLeadName));
    // v60 (Edwin, Oct 17): the long text blocks and the photos are
    // collapsible, and photos are grouped BY VISIT (date + crew + that
    // visit's summary), mirroring the CRM service history. Nothing dumps
    // open by default inside the expanded card.
    function collapsible(title, innerHtml) {
      return '<details class="woq-dblock woq-collapse"><summary style="cursor:pointer;font-weight:700;list-style-position:inside">' + esc(title) + "</summary>" + innerHtml + "</details>";
    }
    if (w.details) html += collapsible("Full details", "<p>" + esc(w.details).replace(/\n/g, "<br>") + "</p>");
    var propNotes = w.propertyNotes || w.property_notes || "";
    if (propNotes) html += collapsible("Property notes", "<p>" + esc(propNotes).replace(/\n/g, "<br>") + "</p>");
    var photoUrls = (Array.isArray(w.photos) ? w.photos : []).filter(function (u) { return typeof u === "string" && /^https?:\/\//i.test(u); });
    function thumbsHtml(urls) {
      // Photos open in the in-page lightbox (#pgLightbox), never as Drive
      // links: Drive file pages bounce staff to a Google sign-in wall.
      return '<div class="athumbs woq-thumbs">' + urls.map(function (u) { return '<button type="button" class="woq-thumb-btn" data-wophoto="' + esc(woPhotoBigUrl(u)) + '" data-wophotoorig="' + esc(u) + '" aria-label="View photo full size"><img src="' + esc(u) + '" alt="work order photo"></button>'; }).join("") + "</div>";
    }
    function thumbsManageHtml(urls) {
      // Same thumbnails, plus a remove (x) on each photo: these are the
      // job's own photos array entries, which staff manage at will
      // (Attachments, Edwin 2026-11-10), mirroring the v87 lead photo
      // manager cells. The x routes through the global click delegation
      // (data-wophotodel) to removeWoPhoto; the thumb still opens the
      // lightbox. Only used for the job's own photo groups below, never
      // for crew-filed visit groups.
      return '<div class="athumbs woq-thumbs">' + urls.map(function (u) {
        return '<span class="pg-photo-cell">' +
          '<button type="button" class="woq-thumb-btn" data-wophoto="' + esc(woPhotoBigUrl(u)) + '" data-wophotoorig="' + esc(u) + '" aria-label="View photo full size"><img src="' + esc(u) + '" alt="work order photo"></button>' +
          '<button type="button" class="pg-photo-x" data-wophotodel="' + esc(woId) + '" data-wophotourl="' + esc(u) + '" aria-label="Remove this photo" title="Remove this photo">×</button></span>';
      }).join("") + "</div>";
    }
    var visitLog = Array.isArray(w.visitLog) ? w.visitLog.filter(function (e) { return e && typeof e === "object"; }) : [];
    function urlOk(u) { return typeof u === "string" && /^https?:\/\//i.test(u); }
    function vidLinks(urls) {
      if (!urls.length) return "";
      return '<div style="margin:6px 0">' + urls.map(function (u) { return '<a class="mini" href="' + esc(u) + '" target="_blank" rel="noopener" style="margin-right:6px">&#9654; Watch video</a>'; }).join("") + "</div>";
    }
    function visitGroups(e) {
      var bp = (Array.isArray(e.beforePhotos) ? e.beforePhotos : []).filter(urlOk);
      var ap = (Array.isArray(e.afterPhotos) ? e.afterPhotos : []).filter(urlOk);
      var bv = (Array.isArray(e.beforeVideos) ? e.beforeVideos : []).filter(urlOk);
      var av = (Array.isArray(e.afterVideos) ? e.afterVideos : []).filter(urlOk);
      var gv = (Array.isArray(e.videos) ? e.videos : []).filter(function (u) { return urlOk(u) && bv.indexOf(u) < 0 && av.indexOf(u) < 0; });
      var filed = {}; bp.concat(ap).forEach(function (u) { filed[u] = true; });
      var rest = (Array.isArray(e.photos) ? e.photos : []).filter(function (u) { return urlOk(u) && !filed[u]; });
      return { bp: bp, ap: ap, bv: bv, av: av, gv: gv, rest: rest, nP: bp.length + ap.length + rest.length, nV: bv.length + av.length + gv.length };
    }
    if (visitLog.length) {
      var inVisit = {};
      visitLog.forEach(function (e) {
        ["photos", "beforePhotos", "afterPhotos"].forEach(function (k) { (Array.isArray(e[k]) ? e[k] : []).forEach(function (u) { inVisit[u] = true; }); });
      });
      visitLog.forEach(function (e) {
        var g = visitGroups(e);
        if (!g.nP && !g.nV && !e.note) return;
        var vMs = tsMs(e.visitDate) || tsMs(e.completedAt);
        var label = "Visit" + (vMs ? " \u00b7 " + new Date(vMs).toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" }) : "") +
          (e.vendorBusiness ? " \u00b7 " + e.vendorBusiness : "") +
          (g.nP ? " \u00b7 " + g.nP + (g.nP === 1 ? " photo" : " photos") : "") + (g.nV ? " \u00b7 " + g.nV + (g.nV === 1 ? " video" : " videos") : "");
        var inner = "";
        if (e.note) inner += "<p>" + esc(e.note).replace(/\n/g, "<br>") + "</p>";
        if (g.bp.length || g.bv.length) inner += '<h5 style="margin:8px 0 4px">Before</h5>' + (g.bp.length ? thumbsHtml(g.bp) : "") + vidLinks(g.bv);
        if (g.ap.length || g.av.length) inner += '<h5 style="margin:8px 0 4px">After</h5>' + (g.ap.length ? thumbsHtml(g.ap) : "") + vidLinks(g.av);
        if (g.rest.length) inner += (g.bp.length || g.ap.length ? '<h5 style="margin:8px 0 4px">More photos</h5>' : "") + thumbsHtml(g.rest);
        if (g.gv.length) inner += vidLinks(g.gv);
        html += collapsible(label, inner);
      });
      var refPhotos = photoUrls.filter(function (u) { return !inVisit[u]; });
      if (refPhotos.length) html += collapsible("Property photos (" + refPhotos.length + ")", thumbsManageHtml(refPhotos));
    } else if (photoUrls.length) {
      html += collapsible("Photos (" + photoUrls.length + ")", thumbsManageHtml(photoUrls));
    }
    // Add photos (Attachments, Edwin 2026-11-10): always available on an
    // opened job, even one with no photos yet. The file input routes
    // through the document change listener (data-wophotoadd) to
    // addWoPhotos, which reuses the v87 upload helpers.
    if (woId) {
      html += '<div class="pg-photo-tools"><label class="btn btn-ghost btn-sm" for="wo-photo-add-' + esc(woId) + '">Add photos</label>' +
        '<input type="file" id="wo-photo-add-' + esc(woId) + '" accept="image/*" multiple class="hidden" data-wophotoadd="' + esc(woId) + '">' +
        '<span class="pg-photo-status" data-wophotostatus="' + esc(woId) + '"></span></div>';
    }
    // v160 (Natasha, Dec 24, 2026): one-step send of the job's
    // photos to the customer. The button opens a small panel with
    // the message preview and the customer's email and phone (from
    // the linked customer record, loaded by the handler near
    // addWoPhotos). Email and Text are the dashboard's usual
    // mailto: / sms: links prefilled with the photo links; clicking
    // one also stamps photosSentAt / photosSentVia / photosSentTo /
    // photosSentCount on the work order, so the next person to open
    // the job sees the photos already went out, and when.
    if (woId && photoUrls.length) {
      html += '<div class="pg-photo-tools" style="margin-top:6px"><button type="button" class="btn btn-ghost btn-sm" data-wophotosend="' + esc(woId) + '">Send photos to customer</button>' +
        (w.photosSentAt ? ' <span class="sr-faint">Sent ' + esc(fmtWhen(w.photosSentAt)) + (w.photosSentVia ? " by " + esc(w.photosSentVia) : "") + (w.photosSentTo ? " to " + esc(w.photosSentTo) : "") + "</span>" : "") +
        "</div>" +
        '<div class="wo-sendphotos hidden" data-wophotospanel="' + esc(woId) + '" style="margin-top:8px">' +
        '<p class="sr-faint" data-wophotoswho="' + esc(woId) + '">Loading customer contact...</p>' +
        '<p data-wophotosmsg="' + esc(woId) + '" style="white-space:pre-wrap;margin:6px 0"></p>' +
        '<div class="pg-photo-tools">' +
        '<a class="btn btn-gold btn-sm hidden" data-wophotoemail="' + esc(woId) + '" href="#">Email photos</a> ' +
        '<a class="btn btn-ghost btn-sm hidden" data-wophototext="' + esc(woId) + '" href="#">Text photos</a>' +
        '<span class="pg-photo-status" data-wophotosstatus="' + esc(woId) + '"></span>' +
        "</div></div>";
    }
    var vids = woVideoLinks(w);
    if (vids.length) {
      html += '<div class="woq-dblock"><h4>Videos</h4><p class="woq-vids">' +
        vids.map(function (u, i) { return '<a href="' + esc(u) + '" target="_blank" rel="noopener">Video ' + (i + 1) + "</a>"; }).join(" · ") + "</p></div>";
    }
    var created = fmtWhen(w.createdAt), updated = fmtWhen(w.updatedAt);
    var metaBits = [];
    if (created) metaBits.push("Created " + created + (w.createdBy ? " by " + esc(w.createdBy) : ""));
    if (updated && updated !== created) metaBits.push("Updated " + updated);
    if (metaBits.length) html += '<p class="woq-dmeta">' + metaBits.join(" · ") + "</p>";
    html += "</div>";
    return html;
  }
  /* ----- Work order accepts list + vendor quote zone (v111, Edwin Nov 12 2026) -----
     Two views of the same portal activity, on the work order itself:
     (1) "Accepted by": every entry of the work order's accepts array
     (portal v34 arrayUnions one entry per acceptance). Older work
     orders without the array synthesize one row from the legacy
     vendorId / vendorBusiness / acceptedAt fields, enriched from
     woVendorCache when the vendor is in it, so jobs accepted before
     v34 (Lee Hodges / Francois Charles, Melanie Lopez / Angel
     Maldonado) still show their acceptor.
     (2) "Vendor quotes": every doc in the quotes collection with
     workOrderId == this work order, loaded async into the placeholder
     woDetailHtml renders, because vendorItemsHtml and friends are
     synchronous string builders. When no quote docs exist, the zone
     falls back to the quote fields mirrored on the work order. */
  var woQuoteZoneFallback = {};
  function fmtWhenNY(v) {
    var ms = tsMs(v);
    if (!ms) return v ? esc(String(v)) : "";
    return esc(new Date(ms).toLocaleString("en-US", { timeZone: "America/New_York", month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" }));
  }
  function woVendorFromCache(vendorId) {
    if (!vendorId) return null;
    var found = null;
    (woVendorCache || []).forEach(function (v) { if (v.id === vendorId) found = v; });
    return found;
  }
  function woAcceptsHtml(w) {
    var list = Array.isArray(w.accepts) ? w.accepts.filter(function (a) { return a && typeof a === "object"; }) : [];
    if (!list.length && w.vendorId) {
      var cv = woVendorFromCache(w.vendorId);
      list = [{
        vendorId: w.vendorId,
        vendorBusiness: w.vendorBusiness || (cv && cv.business) || "",
        vendorName: (cv && cv.name) || "",
        phone: "",
        email: (cv && cv.email) || "",
        acceptedAt: w.acceptedAt || null
      }];
    }
    if (!list.length) return "";
    var lines = list.map(function (a) {
      var bits = [];
      if (a.vendorName && a.vendorName !== a.vendorBusiness) bits.push(esc(a.vendorName));
      if (a.phone) bits.push(esc(a.phone));
      if (a.email) bits.push(esc(a.email));
      var when = a.acceptedAt ? fmtWhenNY(a.acceptedAt) : "";
      return '<div style="margin-top:3px"><strong>' + esc(a.vendorBusiness || a.vendorName || "Vendor") + "</strong>" +
        (bits.length ? ' <span style="color:#7a7668">' + bits.join(" · ") + "</span>" : "") +
        (when ? '<br><span style="color:#7a7668">Accepted ' + when + "</span>" : "") + "</div>";
    }).join("");
    return '<div class="woq-drow"><span class="woq-dlabel">Accepted by (' + list.length + ')</span><span class="woq-dval">' + lines + "</span></div>";
  }
  function woQuoteZoneHtml(q) {
    var biz = q.vendorBusiness || "";
    if (!biz && q.vendorId) { var cv = woVendorFromCache(q.vendorId); if (cv) biz = cv.business; }
    var out = '<div style="margin-top:8px;padding-top:8px;border-top:1px solid var(--m-line,#e5e0d0)">';
    out += '<div><strong>' + esc(biz || "Vendor") + "</strong>" +
      (q.status ? ' <span style="color:#7a7668">' + esc(String(q.status).replace(/_/g, " ")) + "</span>" : "") +
      (q.createdAt ? ' <span style="color:#7a7668">· submitted ' + fmtWhenNY(q.createdAt) + "</span>" : "") + "</div>";
    if (q.vendorPhone) out += '<div style="color:#7a7668">' + esc(q.vendorPhone) + "</div>";
    var hasItems = Array.isArray(q.items) && q.items.length > 0;
    var priceNum = parseFloat(String(q.price == null ? "" : q.price).replace(/[^0-9.]/g, ""));
    if (!hasItems && !isNaN(priceNum) && priceNum > 0) out += '<div style="margin-top:2px">Total <strong>' + esc(cqMoney(priceNum)) + "</strong></div>";
    var itemsHtml = vendorItemsHtml(q, null);
    if (itemsHtml) out += itemsHtml;
    if (Array.isArray(q.addons) && q.addons.length) {
      out += '<div style="margin-top:4px">' + q.addons.map(function (a) {
        return esc((a && a.label) || "Add-on") + " <strong>" + esc(cqMoney(parseFloat(a && a.price) || 0)) + "</strong>";
      }).join(" · ") + "</div>";
    }
    var mc = Number(q.materialsCost) || 0, lc = Number(q.laborCost) || 0;
    if (mc > 0 || lc > 0 || q.materialsBy) {
      var mBits = [];
      if (mc > 0) mBits.push("Materials " + cqMoney(mc));
      if (lc > 0) mBits.push("Labor " + cqMoney(lc));
      if (q.materialsBy && q.materialsBy !== "none") mBits.push("materials by " + String(q.materialsBy));
      if (q.materialsBy === "none") mBits.push("no materials");
      if (mBits.length) out += '<div style="margin-top:4px;color:#7a7668">' + esc(mBits.join(" · ")) + "</div>";
    }
    if (q.earliestStart) out += '<div style="margin-top:2px;color:#7a7668">Earliest start: ' + esc(String(q.earliestStart)) + "</div>";
    out += "</div>";
    return out;
  }
  function hydrateWoQuoteZones() {
    document.querySelectorAll("[data-woquotes]").forEach(function (el) {
      if (el.getAttribute("data-woqdone")) return;
      el.setAttribute("data-woqdone", "1");
      var woId = el.getAttribute("data-woquotes");
      db.collection("quotes").where("workOrderId", "==", woId).limit(25).get().then(function (qs) {
        if (!el.isConnected) return;
        if (qs.empty) {
          var w = woQuoteZoneFallback[woId];
          var fb = w ? vendorItemsHtml(null, w) : "";
          if (!fb && w && (Number(w.vendorOneTimeTotal) > 0 || Number(w.vendorPerVisitTotal) > 0)) {
            fb = '<div style="margin-top:3px">' +
              (Number(w.vendorOneTimeTotal) > 0 ? "One-time total <strong>" + esc(cqMoney(Number(w.vendorOneTimeTotal))) + "</strong>" : "") +
              (Number(w.vendorOneTimeTotal) > 0 && Number(w.vendorPerVisitTotal) > 0 ? " · " : "") +
              (Number(w.vendorPerVisitTotal) > 0 ? "Per visit total <strong>" + esc(cqMoney(Number(w.vendorPerVisitTotal))) + "</strong>" : "") + "</div>";
          }
          el.innerHTML = fb ? '<span style="color:#7a7668">From the latest quote mirrored on this work order:</span>' + fb : "No vendor quotes submitted for this job yet.";
          return;
        }
        var docs = [];
        qs.forEach(function (d) { docs.push(d.data()); });
        docs.sort(function (a, b) { return (tsMs(a.createdAt) || 0) - (tsMs(b.createdAt) || 0); });
        el.innerHTML = docs.map(function (q) { return woQuoteZoneHtml(q); }).join("");
      }).catch(function () {
        if (el.isConnected) el.textContent = "Vendor quotes could not be loaded.";
      });
    });
  }
  /* ----- Photo lightbox (#pgLightbox) ----- */
  // Work order photos live on Drive as thumbnail URLs, which load fine as
  // plain <img> sources (no Google session needed) — unlike Drive file
  // pages. The lightbox therefore shows the thumbnail URL itself, just at
  // a bigger size, inside the admin page: no navigation, no new tab.
  function woPhotoBigUrl(u) {
    var s = String(u || "");
    var fileMatch = s.match(/drive\.google\.com\/file\/d\/([^/?#]+)/i);
    if (fileMatch) return "https://drive.google.com/thumbnail?id=" + fileMatch[1] + "&sz=w1600";
    if (/drive\.google\.com\/thumbnail\?/i.test(s)) {
      if (/[?&]sz=/i.test(s)) return s.replace(/([?&]sz=)[^&]*/i, "$1w1600");
      return s + "&sz=w1600";
    }
    return s;
  }
  // v86 (Edwin, Oct 19): the lightbox is a gallery. Opening a thumbnail
  // registers the whole group it came from (same thumbnail container), so
  // staff can step through with on-screen arrows, touch swipes, or the
  // keyboard arrow keys instead of open-close-open for every photo.
  // Navigation WRAPS at both ends. Single-photo opens keep working via
  // openPhotoLightbox(bigUrl, origUrl), exactly as before.
  var lbPhotos = []; // [{ big, orig }] for the gallery currently open
  var lbIndex = 0;
  var lbTouch = null; // { x, y } of the in-progress touch inside the lightbox
  function lbShow() {
    var img = $("pgLightboxImg"), cnt = $("pgLightboxCount"),
      prev = $("pgLightboxPrev"), next = $("pgLightboxNext");
    if (!img || !lbPhotos.length) return;
    var p = lbPhotos[lbIndex];
    img.onerror = function () {
      img.onerror = null;
      if (p.orig && img.getAttribute("src") !== p.orig) img.src = p.orig;
    };
    img.src = p.big || p.orig || "";
    var multi = lbPhotos.length > 1;
    if (cnt) { cnt.textContent = (lbIndex + 1) + " / " + lbPhotos.length; cnt.classList.toggle("hidden", !multi); }
    if (prev) prev.classList.toggle("hidden", !multi);
    if (next) next.classList.toggle("hidden", !multi);
  }
  function openPhotoLightbox(bigUrl, origUrl) {
    var ov = $("pgLightbox"), img = $("pgLightboxImg");
    if (!ov || !img) return;
    lbPhotos = [{ big: bigUrl, orig: origUrl }];
    lbIndex = 0;
    lbShow();
    ov.classList.remove("hidden");
  }
  function openPhotoGallery(photos, index) {
    var ov = $("pgLightbox"), img = $("pgLightboxImg");
    if (!ov || !img) return;
    lbPhotos = (photos || []).filter(function (p) { return p && (p.big || p.orig); });
    if (!lbPhotos.length) return;
    lbIndex = Math.min(Math.max(index || 0, 0), lbPhotos.length - 1);
    lbShow();
    ov.classList.remove("hidden");
  }
  function lbStep(delta) {
    if (lbPhotos.length < 2) return;
    lbIndex = (lbIndex + delta + lbPhotos.length) % lbPhotos.length; // wraps at both ends
    lbShow();
  }
  function lbNav(dir) { lbStep(dir === "prev" ? -1 : 1); }
  function closePhotoLightbox() {
    var ov = $("pgLightbox"), img = $("pgLightboxImg");
    if (!ov) return;
    ov.classList.add("hidden");
    if (img) { img.onerror = null; img.removeAttribute("src"); }
    lbPhotos = [];
    lbIndex = 0;
    lbTouch = null;
  }
  // Touch swipe inside the lightbox: a horizontal-dominant swipe over
  // ~40px steps the gallery (left = next, right = previous). Vertical
  // swipes are ignored so nothing fights page/image scrolling.
  (function () {
    var ov = $("pgLightbox");
    if (!ov || !ov.addEventListener) return;
    ov.addEventListener("touchstart", function (e) {
      if (!e.touches || e.touches.length !== 1) { lbTouch = null; return; }
      lbTouch = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    }, { passive: true });
    ov.addEventListener("touchend", function (e) {
      if (!lbTouch || !e.changedTouches || !e.changedTouches.length) return;
      var dx = e.changedTouches[0].clientX - lbTouch.x;
      var dy = e.changedTouches[0].clientY - lbTouch.y;
      lbTouch = null;
      if (Math.abs(dx) < 40 || Math.abs(dx) <= Math.abs(dy)) return;
      lbStep(dx < 0 ? 1 : -1);
    }, { passive: true });
  })();
  function renderWorkOrders() {
    renderHomeDash();
    var box = $("ad-wo-list");
    if (!box) return;
    // v61 (Edwin, Oct 17): red nav badge = jobs in "review" waiting on
    // staff (vendor pressed done on their end). Visible without opening
    // the Work orders view.
    var revBadge = $("pg-nav-b-work-review");
    if (revBadge) {
      var nRev = woOrders.filter(function (it) { return it.d && it.d.status === "review"; }).length;
      revBadge.textContent = nRev;
      revBadge.style.display = nRev ? "" : "none";
    }
    renderWoFilterChips();
    if (!woOrders.length) {
      box.innerHTML = '<p style="color:var(--faint)">No work orders yet.</p>';
      woMapSafe();
      return;
    }
    var visible = woOrders.filter(function (it) {
      if (!(woFilter === "all" || woFilterGroup(it.d) === woFilter)) return false;
      var w = it.d;
      return pgSearchOk(pgListSearch.work, [w.title, woCustomerName(w), w.category, w.area, w.address, w.details, w.status, w.vendorBusiness]);
    });
    // Edwin, Nov 7 2026: newest added on top by default; his own sort
    // pick from the dropdown overrides it (see woSortRows).
    woSortRows(visible);
    box.innerHTML = "";
    if (!visible.length) {
      if (pgListSearch.work.trim()) { box.innerHTML = pgSearchEmptyMsg("work orders", pgListSearch.work); return; }
      var labels = { quote: "quote requests", active: "active work orders", done: "completed work orders" };
      box.innerHTML = '<p style="color:var(--faint)">No ' + esc(labels[woFilter] || "work orders") + " right now.</p>";
      return;
    }
    visible.forEach(function (it) {
      var w = it.d;
      var bucket = woBucket(w);
      var idleDays = Math.floor(woIdleMs(w) / 86400000);
      var idleCls = idleDays >= 7 ? " red" : (idleDays >= 3 ? " amber" : "");
      var customer = woCustomerName(w);
      var title = w.title || "Work order";
      var metaLine = [w.category || "", w.area || "", w.address || ""].filter(Boolean).join(" · ");
      var excerpt = hlExcerpt(w.details);
      var photoCount = Array.isArray(w.photos) ? w.photos.length : 0;
      var videoCount = woVideoLinks(w).length;
      var mediaHtml = (photoCount ? ' <span class="hl-photo-badge" title="Photos on this work order">📷 ' + photoCount + "</span>" : "") +
        (videoCount ? ' <span class="hl-photo-badge" title="Videos on this work order">🎬 ' + videoCount + "</span>" : "");
      var sendHtml = woSendHtml(it.id, w);
      var isOpen = woOpenId === it.id;
      var card = document.createElement("article");
      card.className = "hlq-card woq-card " + (bucket === 0 ? "woq-action" : (bucket === 3 ? "woq-done" : "woq-progress"));
      card.innerHTML =
        '<div class="hlq-head"><button type="button" class="hlq-name" data-wonotes="' + it.id + '">' +
          esc(title + (customer && title.indexOf(customer) < 0 ? " · " + customer : "")) + "</button>" +
          (w.ticket ? '<span class="hlq-ticket" title="Work order ticket">' + esc(w.ticket) + "</span>" : "") +
          '<span class="hlq-head-right"><button type="button" class="mini woq-open-btn" data-woopen="' + it.id + '" aria-expanded="' + (isOpen ? "true" : "false") + '">' + (isOpen ? "Close" : "Open") + "</button>" +
          pill(w.status) + woStageChip(w) + "</span></div>" +
        (metaLine || mediaHtml || pgWxPlaceholder(w, it.id, false) ? '<div class="hlq-service">' + esc(metaLine) + mediaHtml + pgWxPlaceholder(w, it.id, false) + "</div>" : "") +
        woProgressHtml(w, it.id, true) +
        (excerpt ? '<p class="hlq-notes">' + esc(excerpt) + "</p>" : "") +
        '<div class="hlq-actions">' +
          '<button type="button" class="mini hlq-action hlq-action-primary" data-wonotes="' + it.id + '">Notes</button>' +
          '<button type="button" class="mini hlq-action hlq-action-ghost" data-taskfor="work_order|' + it.id + '">Task</button>' +
          (w.customerId
            ? '<button type="button" class="mini hlq-action hlq-action-ghost" data-woviewcustomer="' + esc(w.customerId) + '">In CRM \u2713</button>'
            : '<button type="button" class="mini hlq-action hlq-action-ghost" data-wotocrm="' + it.id + '">Add to CRM</button>') +
          '<button type="button" class="mini hlq-action hlq-action-ghost" data-calwo="' + it.id + '">Add to calendar</button>' +
          (w.status !== "done" ? '<button type="button" class="mini hlq-action hlq-action-ghost" data-wodone="' + it.id + '">Done</button>' : "") +
        "</div>" +
        (sendHtml ? '<div class="woq-send">' + sendHtml + "</div>" : "") +
        '<div class="hlq-foot"><span class="hlq-idle' + idleCls + '">' + idleDays + 'd since update</span>' +
          '<span class="hlq-manage">' + (w.vendorId ? '<button type="button" class="hlq-manage-btn danger" data-wounassign="' + it.id + '">Unassign vendor</button>' : "") +
          '<button type="button" class="hlq-manage-btn" data-wobuildquote="' + it.id + '">Build quote</button>' +
          '<button type="button" class="hlq-manage-btn" data-woedit="' + it.id + '">Edit</button>' +
          '<button type="button" class="hlq-manage-btn danger" data-wodel="' + it.id + '">Delete</button></span>' +
          '<span class="hlq-source">' + esc(w.vendorBusiness || "Broadcast") + "</span></div>" +
        (isOpen ? woDetailHtml(w, it.id) : "");
      box.appendChild(card);
    });
    pgWxHydrate();
    hydrateWoQuoteZones();
    woMapSafe();
  }
  function loadWorkOrders() {
    liveOn("wo", db.collection("work_orders").orderBy("createdAt", "desc").limit(30), function (qs) {
      woOrders = [];
      qs.forEach(function (d) { woOrders.push({ id: d.id, d: d.data() }); });
      renderWorkOrders();
    });
    // v145: ticket documents (paid invoices + vendor receipts).
    // The full collection streams in: waiting approvals, completed
    // documents (which stay findable with their PDFs), and voided
    // ones. Approve / edit / void here only patch the record; the
    // ticket engine executes on its next cycle, about every
    // 15 minutes (customer email + Books posting on approval, PDF
    // rebuild on edit, Books reversal on void of a completed doc).
    liveOn("tdocs", db.collection("ticket_documents"), function (qs) {
      tdDocs = [];
      qs.forEach(function (d) { var x = d.data(); x.id = d.id; tdDocs.push(x); });
      renderTicketDocs();
    });
    ["ticketApprovals", "ticketDocsDone"].forEach(function (boxId) {
      var tdBox = $(boxId);
      if (tdBox && !tdBox._wired) {
        tdBox._wired = true;
        tdBox.addEventListener("click", tdHandleClick);
      }
    });
    var tdSortSel = $("ad-td-sort");
    if (tdSortSel && !tdSortSel._wired) {
      tdSortSel._wired = true;
      tdSortSel.innerHTML = TD_SORTS.map(function (s) {
        return '<option value="' + s[0] + '"' + (tdSort === s[0] ? " selected" : "") + ">" + s[1] + "</option>";
      }).join("");
      tdSortSel.addEventListener("change", function () {
        tdSort = tdSortSel.value || "ticket-desc";
        try { localStorage.setItem("pgTdSort", tdSort); } catch (e) {}
        renderTicketDocs();
      });
    }
  }

  /* ---------- Ticket documents (v145, Dec 15, 2026) ----------
     Waiting approvals, completed documents, and voided documents.
     Completed documents stay listed with a View PDF link (Edwin:
     approved tickets must not vanish). Pending documents can be
     edited (amount / name; the engine rebuilds the PDF) and any
     document can be voided (the engine reverses the Books posting
     for a completed one). Search uses the shared pgListSearch
     ("tdocs"); sort pick persists in pgTdSort. */
  var tdDocs = [];
  var tdSort = "ticket-desc";
  try { var pgTdSortSaved = localStorage.getItem("pgTdSort"); if (pgTdSortSaved) tdSort = pgTdSortSaved; } catch (e) {}
  var TD_SORTS = [
    ["ticket-desc", "Sort: Ticket high to low"],
    ["ticket-asc", "Sort: Ticket low to high"],
    ["date-desc", "Sort: Paid date newest"],
    ["date-asc", "Sort: Paid date oldest"],
    ["amount-desc", "Sort: Amount high to low"],
    ["amount-asc", "Sort: Amount low to high"],
    ["name", "Sort: Name A to Z"],
    ["name-desc", "Sort: Name Z to A"],
    ["status", "Sort: Status"]
  ];
  function tdName(d) { return d.type === "customer_invoice" ? (d.customerName || "") : (d.vendorName || ""); }
  function tdLabel(d) { return d.type === "customer_invoice" ? "Customer paid invoice" : "Vendor payment receipt"; }
  function tdTicketNum(d) { var n = parseInt(String(d.ticket || "").replace(/\D+/g, ""), 10); return isNaN(n) ? 0 : n; }
  function tdVisible(docs) {
    var q = pgListSearch.tdocs;
    var out = docs.filter(function (d) {
      return pgSearchOk(q, [d.ticket, d.documentNumber, tdLabel(d), tdName(d), d.status, (Number(d.amount) || 0).toFixed(2), d.paidDate]);
    });
    out.sort(function (a, b) {
      function nameOf(x) { return String(tdName(x) || "").toLowerCase(); }
      if (tdSort === "ticket-asc") return tdTicketNum(a) - tdTicketNum(b);
      if (tdSort === "date-desc") return String(b.paidDate || "").localeCompare(String(a.paidDate || ""));
      if (tdSort === "date-asc") return String(a.paidDate || "").localeCompare(String(b.paidDate || ""));
      if (tdSort === "amount-desc") return (Number(b.amount) || 0) - (Number(a.amount) || 0);
      if (tdSort === "amount-asc") return (Number(a.amount) || 0) - (Number(b.amount) || 0);
      if (tdSort === "name") return nameOf(a).localeCompare(nameOf(b)) || (tdTicketNum(b) - tdTicketNum(a));
      if (tdSort === "name-desc") return nameOf(b).localeCompare(nameOf(a)) || (tdTicketNum(b) - tdTicketNum(a));
      if (tdSort === "status") return String(a.status || "").localeCompare(String(b.status || "")) || (tdTicketNum(b) - tdTicketNum(a));
      return tdTicketNum(b) - tdTicketNum(a); // ticket-desc
    });
    return out;
  }
  function tdRowHtml(d, actions) {
    var chips = "";
    if (d.status === "approved") chips += '<span class="ta-chip">Approved, posting soon</span>';
    if (d.voidRequested) chips += '<span class="ta-chip warn">Void requested</span>';
    if (d.pdfStale) chips += '<span class="ta-chip">Edited, PDF refreshing</span>';
    if (d.status === "void") chips += '<span class="ta-chip">Void</span>';
    return '<div class="ta-row"><span class="ta-main"><b>' + esc(d.ticket || "") + "</b> " + esc(tdLabel(d)) +
      (d.documentNumber ? " · " + esc(d.documentNumber) : "") + chips +
      '<br><span class="ta-sub">' + esc(tdName(d)) + " · Paid " + esc(d.paidDate || "") + "</span></span>" +
      '<span class="ta-side"><b>$' + (Number(d.amount) || 0).toFixed(2) + "</b>" + actions + "</span></div>";
  }
  function tdActionsHtml(d, opts) {
    var h = "";
    if (d.driveUrl) h += ' <a class="mini" href="' + esc(d.driveUrl) + '" target="_blank" rel="noopener">View PDF</a>';
    if (opts.approve) h += ' <button type="button" class="mini" data-ticketapprove="' + d.id + '">Approve</button>';
    if (opts.edit) h += ' <button type="button" class="mini" data-ticketedit="' + d.id + '">Edit</button>';
    if (opts.voidIt) h += ' <button type="button" class="mini" data-ticketvoid="' + d.id + '">Void</button>';
    return h;
  }
  function renderTicketDocs() {
    var waitBox = $("ticketApprovals");
    var doneBox = $("ticketDocsDone");
    var tools = $("tdTools");
    if (!waitBox || !doneBox) return;
    if (tools) tools.style.display = tdDocs.length ? "" : "none";
    var waiting = tdVisible(tdDocs.filter(function (d) { return d.status === "pending_approval" || d.status === "approved"; }));
    var completed = tdVisible(tdDocs.filter(function (d) { return d.status === "completed"; }));
    var voided = tdVisible(tdDocs.filter(function (d) { return d.status === "void"; }));
    if (!waiting.length) { waitBox.innerHTML = ""; waitBox.style.display = "none"; }
    else {
      waitBox.style.display = "";
      waitBox.innerHTML = '<section class="asec"><h2 style="margin-top:0">Ticket approvals waiting</h2>' +
        '<p style="color:var(--faint);margin:0 0 10px">Approving sends the paid invoice to the customer (vendor receipts are internal) and posts it to PrimeGuard Books under the ticket, within one engine cycle (about 15 minutes). Edit corrects a pending document and the engine rebuilds its PDF. Void removes a document; for a completed one the engine also reverses its Books posting.</p>' +
        waiting.map(function (d) {
          return tdRowHtml(d, tdActionsHtml(d, {
            approve: d.status === "pending_approval",
            edit: d.status === "pending_approval" && !d.voidRequested,
            voidIt: !d.voidRequested
          }));
        }).join("") + "</section>";
    }
    if (!completed.length && !voided.length) { doneBox.innerHTML = ""; doneBox.style.display = "none"; }
    else {
      doneBox.style.display = "";
      var h = "";
      if (completed.length) {
        h += '<section class="asec"><h2 style="margin-top:0">Completed ticket documents</h2>' +
          '<p style="color:var(--faint);margin:0 0 10px">Approved documents stay here with their PDFs. Voiding one reverses its Books posting.</p>' +
          completed.map(function (d) { return tdRowHtml(d, tdActionsHtml(d, { voidIt: !d.voidRequested })); }).join("") + "</section>";
      }
      if (voided.length) {
        h += '<section class="asec"><h2 style="margin-top:0">Voided ticket documents</h2>' +
          voided.map(function (d) { return tdRowHtml(d, tdActionsHtml(d, {})); }).join("") + "</section>";
      }
      doneBox.innerHTML = h;
    }
    if ((waiting.length || completed.length || voided.length) === 0 && pgListSearch.tdocs.trim() && tdDocs.length) {
      doneBox.style.display = "";
      doneBox.innerHTML = '<section class="asec">' + pgSearchEmptyMsg("ticket documents", pgListSearch.tdocs) + "</section>";
    }
  }
  function tdHandleClick(ev) {
    var t = ev.target;
    var closest = t && t.closest ? t.closest.bind(t) : null;
    if (!closest) return;
    var apBtn = closest("[data-ticketapprove]");
    if (apBtn) {
      apBtn.disabled = true;
      db.collection("ticket_documents").doc(apBtn.getAttribute("data-ticketapprove")).update({
        status: "approved",
        approvedVia: "dashboard",
        approvedAt: firebase.firestore.FieldValue.serverTimestamp()
      }).then(function () {
        logActivity("Approved ticket document " + apBtn.getAttribute("data-ticketapprove"));
      }).catch(function () { apBtn.disabled = false; });
      return;
    }
    var edBtn = closest("[data-ticketedit]");
    if (edBtn) {
      var id = edBtn.getAttribute("data-ticketedit");
      var doc = tdDocs.find(function (d) { return d.id === id; });
      if (!doc) return;
      var amtStr = window.prompt("Amount for " + (doc.ticket || "this document") + " (" + tdLabel(doc) + "):", String(doc.amount != null ? doc.amount : ""));
      if (amtStr === null) return;
      var amt = parseFloat(String(amtStr).replace(/[^0-9.]/g, ""));
      if (!(amt > 0)) { window.alert("Enter an amount above zero."); return; }
      var nameField = doc.type === "customer_invoice" ? "customerName" : "vendorName";
      var nameLabel = doc.type === "customer_invoice" ? "Customer name:" : "Vendor name:";
      var nm = window.prompt(nameLabel, tdName(doc));
      if (nm === null) return;
      var patch = {
        amount: Math.round(amt * 100) / 100,
        editedAt: firebase.firestore.FieldValue.serverTimestamp(),
        editedVia: "dashboard",
        pdfStale: true
      };
      patch[nameField] = String(nm).trim();
      edBtn.disabled = true;
      db.collection("ticket_documents").doc(id).update(patch).then(function () {
        logActivity("Edited ticket document " + (doc.ticket || id) + " (amount $" + patch.amount.toFixed(2) + "); PDF rebuild queued");
      }).catch(function () { edBtn.disabled = false; });
      return;
    }
    var vdBtn = closest("[data-ticketvoid]");
    if (vdBtn) {
      var vid = vdBtn.getAttribute("data-ticketvoid");
      var vdoc = tdDocs.find(function (d) { return d.id === vid; });
      var vlabel = vdoc ? (vdoc.ticket || "this document") + " ($" + (Number(vdoc.amount) || 0).toFixed(2) + ")" : "this document";
      if (!window.confirm("Void " + vlabel + "? A completed document's Books posting is reversed by the ticket engine, and the document will not come back.")) return;
      vdBtn.disabled = true;
      db.collection("ticket_documents").doc(vid).update({
        voidRequested: true,
        voidRequestedAt: firebase.firestore.FieldValue.serverTimestamp(),
        voidRequestedBy: "dashboard"
      }).then(function () {
        logActivity("Void requested for ticket document " + (vdoc ? vdoc.ticket : vid));
      }).catch(function () { vdBtn.disabled = false; });
    }
  }

  /* ---------- Live job map (v103, Edwin 2026-11-06) ----------
     Uber-style map at the top of the Work Orders tab: a gold pin
     for each job property, a pulsing pin for a crew that is on the
     way (its position streams from the work order's lastLat /
     lastLng, written by the vendor portal), and a dashed gold line
     joining crew to property while en route. Everything here is
     defensive: if the Leaflet CDN failed to load, or a job has no
     coordinates, the board renders exactly as before, and any map
     error is swallowed so it can never break renderWorkOrders. */
  var woMapObj = null, woMapRefs = {}, woMapFitted = false, woMapTimerOn = false;
  function woMapVisible() {
    var sec = $("atab-work");
    return !!(sec && sec.offsetParent !== null);
  }
  function woMapStageText(w) {
    var st = woStatusValue(w);
    if (st === "en_route") return "On the way";
    if (st === "arrived") return "Arrived";
    if (st === "review") return "In review";
    if (woIsActiveJobStatus(st) || w.vendorId) return "Scheduled";
    return String(st || "").replace(/_/g, " ");
  }
  function woMapIcon(kind) {
    return L.divIcon({
      className: "wo-pin-wrap",
      html: '<span class="wo-pin-dot ' + kind + '"></span>',
      iconSize: [18, 18],
      iconAnchor: [9, 9]
    });
  }
  function woMapInit() {
    var el = $("woMap");
    if (!el || !window.L) return false;
    woMapObj = L.map(el).setView([25.79, -80.22], 11);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
      maxZoom: 19
    }).addTo(woMapObj);
    var fitBtn = $("woMapFit");
    if (fitBtn) fitBtn.addEventListener("click", function () { try { woMapFit(); } catch (e) {} });
    return true;
  }
  function woMapFit() {
    if (!woMapObj || !window.L) return;
    var pts = [];
    Object.keys(woMapRefs).forEach(function (id) {
      var r = woMapRefs[id];
      if (r.prop) pts.push(r.prop.getLatLng());
      if (r.crew) pts.push(r.crew.getLatLng());
    });
    if (pts.length) {
      woMapObj.fitBounds(L.latLngBounds(pts), { padding: [30, 30] });
      woMapFitted = true;
    }
  }
  function woMapSync() {
    if (!window.L) return;
    var el = $("woMap");
    if (!el) return;
    if (woMapView === "hidden") return; // folded away from the header toggle
    if (!woMapObj) {
      // Lazy init: Leaflet measures its container, so only build the
      // map once the Work tab is actually on screen.
      if (!woMapVisible()) return;
      if (!woMapInit()) return;
      try { woMapObj.invalidateSize(); } catch (e) {}
    }
    var seen = {};
    (woOrders || []).forEach(function (it) {
      var w = it.d || {};
      var st = woStatusValue(w);
      if (st === "done" || st === "cancelled") return;
      var hasProp = typeof w.propertyLat === "number" && typeof w.propertyLng === "number";
      var hasCrew = (st === "en_route" || st === "arrived") && typeof w.lastLat === "number" && typeof w.lastLng === "number";
      if (!hasProp && !hasCrew) return;
      seen[it.id] = true;
      var r = woMapRefs[it.id];
      if (!r) r = woMapRefs[it.id] = { prop: null, crew: null, line: null };
      if (hasProp) {
        var pHtml = "<strong>" + esc(w.title || "Work order") + "</strong>" +
          (woCustomerName(w) ? "<br>" + esc(woCustomerName(w)) : "") +
          "<br>" + esc(woMapStageText(w)) +
          (w.address ? "<br>" + esc(w.address) : "");
        if (r.prop) { r.prop.setLatLng([w.propertyLat, w.propertyLng]); r.prop.setPopupContent(pHtml); }
        else r.prop = L.marker([w.propertyLat, w.propertyLng], { icon: woMapIcon("prop") }).addTo(woMapObj).bindPopup(pHtml);
      } else if (r.prop) { try { woMapObj.removeLayer(r.prop); } catch (e) {} r.prop = null; }
      if (hasCrew) {
        var cHtml = "<strong>" + esc(w.vendorBusiness || "Crew") + "</strong>" +
          "<br>" + esc(st === "arrived" ? "Arrived" : "On the way") +
          (w.lastLocAt ? "<br>Updated " + esc(timeAgo(tsMs(w.lastLocAt))) : "");
        if (r.crew) { r.crew.setLatLng([w.lastLat, w.lastLng]); r.crew.setPopupContent(cHtml); }
        else r.crew = L.marker([w.lastLat, w.lastLng], { icon: woMapIcon("crew") }).addTo(woMapObj).bindPopup(cHtml);
      } else if (r.crew) { try { woMapObj.removeLayer(r.crew); } catch (e) {} r.crew = null; }
      if (st === "en_route" && hasProp && hasCrew) {
        var pts = [[w.lastLat, w.lastLng], [w.propertyLat, w.propertyLng]];
        if (r.line) r.line.setLatLngs(pts);
        else r.line = L.polyline(pts, { color: "#c9a24b", weight: 2, dashArray: "6 6", opacity: 0.85 }).addTo(woMapObj);
      } else if (r.line) { try { woMapObj.removeLayer(r.line); } catch (e) {} r.line = null; }
    });
    Object.keys(woMapRefs).forEach(function (id) {
      if (seen[id]) return;
      var r = woMapRefs[id];
      ["prop", "crew", "line"].forEach(function (k) {
        if (r[k]) { try { woMapObj.removeLayer(r[k]); } catch (e) {} }
      });
      delete woMapRefs[id];
    });
    if (!woMapFitted) woMapFit();
    woMapStartTimer();
  }
  function woMapStartTimer() {
    if (woMapTimerOn) return;
    woMapTimerOn = true;
    setInterval(function () {
      try { if (woMapVisible()) loadWorkOrders(); } catch (e) {}
    }, 30000);
  }
  function woMapSafe() { try { woMapSync(); } catch (e) {} }
  /* Map size controls (Edwin, Nov 7 2026): the map expands and
     contracts from its header. Expand/Contract steps between the
     normal height and a tall view; Hide map folds it away entirely.
     The choice sticks (localStorage) across reloads. */
  var woMapView = "normal"; // normal | big | hidden
  try { var pgWoMapSaved = localStorage.getItem("pgWoMapView"); if (pgWoMapSaved) woMapView = pgWoMapSaved; } catch (e) {}
  function woMapApplyView() {
    var el = $("woMap");
    var legend = $("woMapLegend");
    var sizeBtn = $("woMapSize");
    var toggleBtn = $("woMapToggle");
    var hidden = woMapView === "hidden";
    if (el) {
      el.style.display = hidden ? "none" : "";
      el.style.height = woMapView === "big" ? "560px" : "";
    }
    if (legend) legend.style.display = hidden ? "none" : "";
    if (sizeBtn) {
      sizeBtn.textContent = woMapView === "big" ? "Contract" : "Expand";
      sizeBtn.style.display = hidden ? "none" : "";
    }
    if (toggleBtn) toggleBtn.textContent = hidden ? "Show map" : "Hide map";
    if (!hidden) {
      setTimeout(function () {
        try { if (woMapObj) woMapObj.invalidateSize(); woMapSafe(); } catch (e) {}
      }, 60);
    }
  }
  (function () {
    var sizeBtn = $("woMapSize"), toggleBtn = $("woMapToggle");
    if (sizeBtn) sizeBtn.addEventListener("click", function () {
      woMapView = woMapView === "big" ? "normal" : "big";
      try { localStorage.setItem("pgWoMapView", woMapView); } catch (e) {}
      woMapApplyView();
    });
    if (toggleBtn) toggleBtn.addEventListener("click", function () {
      woMapView = woMapView === "hidden" ? "normal" : "hidden";
      try { localStorage.setItem("pgWoMapView", woMapView); } catch (e) {}
      woMapApplyView();
    });
    woMapApplyView();
  })();
  // Tab switches are driven by the inline showTab() in admin.html,
  // which only toggles the hidden class on #atab-work. Watch for the
  // tab coming back on screen: Leaflet needs a size refresh after
  // being hidden, and this is the first safe moment to lazy-init.
  (function () {
    try {
      var sec = $("atab-work");
      if (!sec || !window.MutationObserver) return;
      var wasHidden = sec.classList.contains("hidden");
      new MutationObserver(function () {
        var hidden = sec.classList.contains("hidden");
        if (wasHidden && !hidden) {
          setTimeout(function () {
            try {
              if (woMapObj) woMapObj.invalidateSize();
              woMapSafe();
            } catch (e) {}
          }, 60);
        }
        wasHidden = hidden;
      }).observe(sec, { attributes: true, attributeFilter: ["class"] });
    } catch (e) {}
  })();

  /* Delete a work order (v101, Natasha via Ava, 2026-11-02): the old
     board handler was a bare one-liner with no error path, so any
     failure at the confirm or delete step was swallowed and the click
     appeared to do nothing. This follows the deleteHotLead /
     deleteCustomer pattern: named confirm with the order title, the
     delete, then log + reload; a failure alerts with the real error. */
  /* Unassign vendor (Ava for Natasha, 2026-11-10): takes a job back
     from the vendor who accepted it and reopens it. Mirrors the manual
     fix done by hand on the Eugenia work order: status back to "open",
     vendorId / vendorBusiness / acceptedAt cleared, broadcast stays
     true so every approved vendor sees the job again, and
     vendorNotifyPending is re-armed with a broadcast target so the
     vendor notify watch alerts vendors again (same fields the Send to
     vendors flow stamps). Confirm names the vendor and the job, and a
     failure alerts with the real error, like deleteWorkOrder. */
  function unassignVendor(id) {
    var it = woOrders.find(function (x) { return x.id === id; });
    var w = (it && it.d) || {};
    var name = w.title || w.customerName || "this work order";
    var vendor = w.vendorBusiness || "the assigned vendor";
    if (!confirm("Unassign " + vendor + " from \"" + name + "\"? The job goes back to open and will be offered to all vendors again.")) return;
    var unUpd = {
      status: "open",
      vendorId: null,
      vendorBusiness: null,
      acceptedAt: null,
      broadcast: true,
      vendorNotifyPending: true,
      vendorNotifyTarget: "broadcast",
      vendorNotifyRequestedAt: firebase.firestore.FieldValue.serverTimestamp()
    };
    // v109: stamp who unassigned on the work order itself and clear
    // the assigned stamp, so the record shows the latest event.
    Object.assign(unUpd, woUnassignedStamp());
    db.collection("work_orders").doc(id).update(unUpd).then(function () {
      logActivity("Unassigned vendor " + vendor + " from work order: " + name);
      if (editingId === id) resetWoForm();
      if (woNoteId === id) closeWorkOrderNotes();
      loadAll();
    }).catch(function (e) { alert("Could not unassign vendor: " + (e.message || e)); });
  }

  /* Manual crew assignment (Edwin, 2026-11-10): staff can put a vendor
     on a job by hand instead of waiting for a portal acceptance, and
     assigning a different vendor switches the job to them. The select
     lists approved vendors from woVendorCache (loadVendorOptions), the
     same cache the Send to vendors flow uses. The control renders in
     both the expanded work order card and the Notes modal, so the
     button resolves its select inside its own .wo-assign-wrap, the way
     openWoSendPreview resolves its select. Confirming writes exactly
     what a portal acceptance writes (vendorId, vendorBusiness, status
     "accepted", acceptedAt), plus the single-target notify fields so
     the vendor notify watch emails and pushes that vendor about the
     job. Unassign (above) stays the way to clear a job entirely.
     v146 (Edwin, Dec 15, 2026): a second button, "Assign only, no
     email", runs the same assignment with quiet = true. The vendor
     email and push are triggered ONLY by the vendorNotifyPending
     write (the background vendor notify watch consumes it and stamps
     vendorNotifiedAt); the quiet path writes the same vendor fields
     but sets vendorNotifyPending to false and clears
     vendorNotifyTarget / vendorNotifyRequestedAt, so the watch has
     nothing to send, even if an earlier notify was still queued. */
  function woAssignHtml(w, id) {
    // v109: the assignment record line renders here so it shows in
    // both places this shared control is used: the expanded work
    // order detail and the WO Notes modal.
    var assignLine = woAssignmentLineHtml(w);
    var opts = '<option value="">Choose a vendor</option>';
    (woVendorCache || []).forEach(function (v) {
      if (v.status !== "approved") return;
      var label = v.business + (v.name && v.name !== v.business ? " - " + v.name : "");
      opts += '<option value="' + v.id + '"' + (w.vendorId === v.id ? " selected" : "") + ">" + esc(label) + "</option>";
    });
    var html = assignLine + '<span class="wo-assign-wrap" style="display:inline-flex;gap:6px;align-items:center;flex-wrap:wrap"><select data-woassignsel="' + esc(id) + '">' + opts + "</select>" +
      ' <button class="mini" type="button" data-woassign="' + esc(id) + '">Assign and notify vendor</button>' +
      ' <button class="mini" type="button" data-woassignquiet="' + esc(id) + '">Assign only, no email</button>' +
      ' <input type="number" min="0" step="0.01" inputmode="decimal" data-woassignprice="' + esc(id) + '" placeholder="Agreed $ (optional)" style="width:130px"></span>';
    if (w.vendorId) {
      html += ' <button type="button" class="mini danger" data-wounassign="' + esc(id) + '">Unassign vendor</button>' +
        '<div style="color:#7a7668;margin-top:4px">Assigned to ' + esc(w.vendorBusiness || "a vendor") + ". Assigning another vendor switches the job to them; Assign and notify also emails them, Assign only switches without sending any email. Unassigning reopens the job to all vendors.</div>";
    } else {
      html += '<div style="color:#7a7668;margin-top:4px">No vendor on this job yet. Assign and notify puts the vendor on the job right away and emails them. Assign only puts them on the job without sending any email.</div>';
    }
    html += '<div style="color:#7a7668;margin-top:4px">If you already agreed a price with the vendor, enter it here. The job is assigned at that price and the vendor is not asked to submit a quote.</div>';
    return html;
  }

  function assignVendor(id, btn, quiet) {
    var wrap = btn && btn.closest ? btn.closest(".wo-assign-wrap") : null;
    var sel = wrap ? wrap.querySelector("select") : null;
    var vendorId = sel ? sel.value : "";
    if (!vendorId) { alert("Choose a vendor first, then press one of the Assign buttons."); return; }
    var v = null;
    (woVendorCache || []).forEach(function (x) { if (x.id === vendorId) v = x; });
    var vendorName = (v && (v.business || v.name)) || "the selected vendor";
    // Dec 12, 2026 (Edwin): optional agreed price. Natasha often settles
    // the price with the vendor personally before assigning; when she
    // types it here the job is assigned AT that price (payAgreed, the
    // same field the approve-quote flow writes) and, on a quote
    // request, the vendor is never asked to submit a quote.
    var priceEl = wrap ? wrap.querySelector("[data-woassignprice]") : null;
    var agreedPrice = priceEl ? Math.round((parseFloat(priceEl.value) || 0) * 100) / 100 : 0;
    if (!(agreedPrice > 0)) agreedPrice = 0;
    var agreedTxt = "$" + agreedPrice.toFixed(2);
    var local = null;
    woOrders.forEach(function (x) { if (x.id === id) local = x.d; });
    var begin = function (w) {
      if (!w) { alert("That work order could not be loaded."); return; }
      var name = w.title || w.customerName || "this work order";
      var st = woStatusValue(w);
      if (st === "done" || st === "cancelled") { alert("This job is " + st + ", so it cannot be assigned."); return; }
      if (w.vendorId === vendorId) { alert(vendorName + " already has this job."); return; }
      var msg;
      if (quiet) {
        msg = w.vendorId
          ? "Switch \"" + name + "\" from " + (w.vendorBusiness || "the current vendor") + " to " + vendorName + "? No email will be sent to anyone. The job will show as accepted on their record."
          : "Assign \"" + name + "\" to " + vendorName + "? No email will be sent to the vendor. The job will show as accepted on their record.";
        if (agreedPrice > 0) {
          msg += " The job will be assigned at the agreed price of " + agreedTxt + ". The vendor will NOT be asked to submit a quote.";
        }
      } else {
        msg = w.vendorId
          ? "Switch \"" + name + "\" from " + (w.vendorBusiness || "the current vendor") + " to " + vendorName + "? " + vendorName + " will be notified and the job will show as accepted on their record."
          : "Assign \"" + name + "\" to " + vendorName + "? " + vendorName + " will be notified and the job will show as accepted on their record.";
        if (agreedPrice > 0) {
          msg += " The job will be assigned at the agreed price of " + agreedTxt + ". The vendor will be notified and will NOT be asked to submit a quote.";
        }
      }
      if (!confirm(msg)) return;
      // The vendor email and push fire only when vendorNotifyPending
      // is written true (the background watch consumes it). The quiet
      // path writes false and clears the target and request stamp, so
      // no notify can go out for this assignment, even one queued by
      // an earlier action on the same job.
      var asUpd = {
        vendorId: vendorId,
        vendorBusiness: vendorName,
        status: "accepted",
        acceptedAt: firebase.firestore.FieldValue.serverTimestamp(),
        vendorNotifyPending: !quiet,
        vendorNotifyTarget: quiet ? null : vendorId,
        vendorNotifyRequestedAt: quiet ? null : firebase.firestore.FieldValue.serverTimestamp()
      };
      if (agreedPrice > 0) {
        asUpd.payAgreed = String(agreedPrice);
        if (w.kind === "quote_request") {
          // Mirror a submitted portal quote so the portal stops asking
          // this vendor for a price on this request.
          asUpd.quoteSubmitted = true;
          asUpd.vendorOneTimeTotal = agreedPrice;
          asUpd.vendorPerVisitTotal = 0;
          asUpd.vendorQuoteItems = [];
        }
      }
      // v109: stamp who assigned on the work order itself and clear
      // any older unassigned stamp.
      Object.assign(asUpd, woAssignedStamp());
      var doAssign = function (quoteFailed) {
        db.collection("work_orders").doc(id).update(asUpd).then(function () {
          logActivity("Assigned vendor " + vendorName + " to work order: " + name + (agreedPrice > 0 ? " at agreed price " + agreedTxt : "") + (quiet ? " (no email sent)" : ""));
          if (quoteFailed) alert("The vendor was assigned and the agreed price was set on the job, but the quote record could not be created. The price is on the work order; let the office know if the quote record is needed.");
          if (woNoteId === id) closeWorkOrderNotes();
          loadAll();
        }).catch(function (e) { alert("Could not assign vendor: " + (e.message || e)); });
      };
      if (agreedPrice > 0 && w.kind === "quote_request") {
        // Pre-approved quotes record, mirroring a portal submission, so
        // Quotes to Review and the quote builder see the agreed price.
        // If this write fails the assignment still goes through with
        // the price on the work order itself.
        db.collection("quotes").add({
          workOrderId: id,
          vendorId: vendorId,
          vendorBusiness: vendorName,
          vendorPhone: (v && v.phone) || "",
          price: String(agreedPrice),
          items: [],
          oneTimeTotal: agreedPrice,
          perVisitTotal: 0,
          duration: "",
          notes: "Price agreed directly with the office before assignment.",
          vendorNotes: "",
          materialsCost: 0,
          materialsBy: "vendor",
          laborCost: agreedPrice,
          earliestStart: null,
          customerNote: "",
          addons: [],
          quotePdfUrl: null,
          status: "approved",
          source: "office_agreed",
          createdAt: firebase.firestore.FieldValue.serverTimestamp()
        }).then(function () { doAssign(false); }).catch(function () { doAssign(true); });
      } else {
        doAssign(false);
      }
    };
    if (local) begin(local);
    else db.collection("work_orders").doc(id).get().then(function (snap) { begin(snap.exists ? snap.data() : null); }).catch(function () { begin(null); });
  }

  /* Work order attachments (Edwin, 2026-11-10): the same at-will
     control for the job's photos array. Remove mirrors the v87 lead
     photo manager: confirm, arrayRemove the URL, stamp updatedAt.
     Add reuses the v87 helpers (pgCompressPhotoFile compresses,
     pgUploadOnePhoto POSTs one photo at a time to the Apps Script
     photo endpoint), then arrayUnions the hosted URLs. Both live on
     the work order doc itself, so there is no mirror step.
     v160 (Natasha, Dec 24, 2026): Add stamps each photo with the
     v157 bottom-left date/time stamp (pgCompressPhotoFile with
     { stamp: true }), the same look site-visit photos carry, so a
     work order photo shows when it was taken. Photos already on a
     work order are NOT restamped; the stamp is drawn at upload. */
  function removeWoPhoto(id, url) {
    if (!id || !url) return;
    var it = woOrders.find(function (x) { return x.id === id; });
    var name = (it && it.d && (it.d.title || it.d.customerName)) || "this work order";
    if (!confirm("Remove this photo from \"" + name + "\"?")) return;
    db.collection("work_orders").doc(id).update({
      photos: firebase.firestore.FieldValue.arrayRemove(url),
      updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    }).then(function () {
      logActivity("Removed a photo from work order: " + name);
      loadAll();
    }).catch(function (e) { alert("Could not remove photo: " + (e.message || e)); });
  }

  function addWoPhotos(id, input) {
    var files = Array.prototype.slice.call(input.files || []);
    if (!id || !files.length) return;
    var status = document.querySelector('[data-wophotostatus="' + id + '"]');
    function say(msg) { if (status) status.textContent = msg; }
    var it = woOrders.find(function (x) { return x.id === id; });
    var name = (it && it.d && (it.d.title || it.d.customerName)) || "this work order";
    input.disabled = true;
    var done = 0, urls = [];
    var chain = Promise.resolve();
    files.forEach(function (f) {
      chain = chain.then(function () {
        say("Uploading " + (done + 1) + " of " + files.length + "...");
        return pgCompressPhotoFile(f, { stamp: true }).then(pgUploadOnePhoto).then(function (u) { if (u) urls.push(u); done++; });
      });
    });
    chain.then(function () {
      if (!urls.length) throw new Error("No photos uploaded.");
      return db.collection("work_orders").doc(id).update({
        photos: firebase.firestore.FieldValue.arrayUnion.apply(null, urls),
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      });
    }).then(function () {
      logActivity("Added " + urls.length + " photo(s) to work order: " + name);
      loadAll();
    }).catch(function (e) { say("Could not add: " + (e.message || e)); input.disabled = false; });
  }
  document.addEventListener("change", function (e) {
    var inp = e.target && e.target.closest ? e.target.closest("[data-wophotoadd]") : null;
    if (inp) addWoPhotos(inp.getAttribute("data-wophotoadd"), inp);
  });

  /* v160: Send photos to customer (the panel woDetailHtml renders
     next to Add photos). One delegated click handler covers the
     panel toggle and the two send links. The links are plain
     mailto: / sms: anchors whose hrefs the toggle fills in once
     the customer contact loads; a send click is NOT intercepted,
     the anchor opens the staff member's own mail or messages app,
     and the handler only stamps the work order so the send is on
     the record. All lookups stay inside the job's .woq-card, the
     same scoping the price and schedule editors use. */
  function woShareDateLabel(w) {
    var ms = tsMs(w.scheduledFor) || tsMs(w.planLastDone) || tsMs(w.updatedAt);
    return ms ? new Date(ms).toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" }) : "";
  }
  function woPhotoShareText(w, urls) {
    var first = String(w.customerName || "").trim().split(/\s+/)[0];
    var lines = [];
    lines.push(first ? "Hi " + first + "," : "Hi,");
    lines.push("");
    lines.push("Here are the photos from your PrimeGuard visit" + (woShareDateLabel(w) ? " on " + woShareDateLabel(w) : "") +
      (w.address ? " at " + w.address : "") + " (" + urls.length + (urls.length === 1 ? " photo" : " photos") + "):");
    urls.forEach(function (u, i) { lines.push("Photo " + (i + 1) + ": " + u); });
    lines.push("");
    lines.push("Thank you,");
    lines.push("PrimeGuard Preservation LLC, (305) 930-1922");
    return lines.join("\n");
  }
  function woStampPhotosSent(id, via, to, count) {
    db.collection("work_orders").doc(id).update({
      photosSentAt: firebase.firestore.FieldValue.serverTimestamp(),
      photosSentVia: via,
      photosSentTo: to || "",
      photosSentCount: count,
      updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    }).then(function () { loadAll(); }).catch(function () { /* the send already opened in the staff app; the stamp is best-effort */ });
  }
  document.addEventListener("click", function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var emailA = t.closest("[data-wophotoemail]");
    var textA = t.closest("[data-wophototext]");
    if (emailA || textA) {
      var a = emailA || textA;
      var wid = a.getAttribute(emailA ? "data-wophotoemail" : "data-wophototext");
      var it2 = woOrders.find(function (x) { return x.id === wid; });
      var n = it2 && Array.isArray(it2.d.photos) ? it2.d.photos.filter(function (u) { return typeof u === "string" && /^https?:\/\//i.test(u); }).length : 0;
      woStampPhotosSent(wid, emailA ? "email" : "text", a.getAttribute("data-wophotosto") || "", n);
      var card2 = a.closest(".woq-card");
      var st2 = card2 ? card2.querySelector("[data-wophotosstatus]") : null;
      if (st2) st2.textContent = "Opening your " + (emailA ? "email" : "messages") + " app...";
      return; // let the anchor navigate to mailto: / sms:
    }
    var sendBtn = t.closest("[data-wophotosend]");
    if (!sendBtn) return;
    var id = sendBtn.getAttribute("data-wophotosend");
    var card = sendBtn.closest(".woq-card");
    var panel = card ? card.querySelector('[data-wophotospanel="' + id + '"]') : null;
    if (!panel) return;
    var opening = panel.classList.contains("hidden");
    panel.classList.toggle("hidden");
    if (!opening || panel.getAttribute("data-wophotosloaded")) return;
    panel.setAttribute("data-wophotosloaded", "1");
    var it = woOrders.find(function (x) { return x.id === id; });
    var w = (it && it.d) || {};
    var urls = (Array.isArray(w.photos) ? w.photos : []).filter(function (u) { return typeof u === "string" && /^https?:\/\//i.test(u); }).map(woPhotoBigUrl);
    var whoEl = panel.querySelector("[data-wophotoswho]");
    var msgEl = panel.querySelector("[data-wophotosmsg]");
    var emailEl = panel.querySelector("[data-wophotoemail]");
    var textEl = panel.querySelector("[data-wophototext]");
    var stEl = panel.querySelector("[data-wophotosstatus]");
    if (msgEl) msgEl.textContent = woPhotoShareText(w, urls);
    function fill(email, phone) {
      var msg = woPhotoShareText(w, urls);
      if (email && emailEl) {
        emailEl.setAttribute("href", "mailto:" + encodeURIComponent(email) + "?subject=" + encodeURIComponent("Your PrimeGuard visit photos" + (woShareDateLabel(w) ? ", " + woShareDateLabel(w) : "")) + "&body=" + encodeURIComponent(msg));
        emailEl.setAttribute("data-wophotosto", email);
        emailEl.classList.remove("hidden");
      }
      if (phone && textEl) {
        textEl.setAttribute("href", "sms:" + encodeURIComponent(phone) + "?&body=" + encodeURIComponent(msg));
        textEl.setAttribute("data-wophotosto", phone);
        textEl.classList.remove("hidden");
      }
      if (whoEl) whoEl.textContent = (w.customerName || "Customer") + (email ? " · " + email : "") + (phone ? " · " + phone : "");
      if (!email && !phone && stEl) stEl.textContent = "No email or phone on file for this customer.";
    }
    var directEmail = w.customerEmail || "", directPhone = w.customerPhone || "";
    if (w.customerId) {
      db.collection("customers").doc(w.customerId).get().then(function (snap) {
        var d = snap && snap.exists ? snap.data() : {};
        var em = d.email || (/@/.test(d.contact || "") ? d.contact : "") || directEmail;
        var ph = d.phone || (d.contact && !/@/.test(d.contact) ? d.contact : "") || directPhone;
        fill(em, ph);
      }).catch(function () { fill(directEmail, directPhone); });
    } else fill(directEmail, directPhone);
  });

  function deleteWorkOrder(id) {
    var it = woOrders.find(function (x) { return x.id === id; });
    var name = (it && it.d && (it.d.title || it.d.customerName)) || "this work order";
    if (!confirm("Delete work order \"" + name + "\"? This cannot be undone.")) return;
    db.collection("work_orders").doc(id).delete().then(function () {
      logActivity("Deleted a work order: " + name);
      if (editingId === id) resetWoForm();
      loadAll();
    }).catch(function (e) { alert("Could not delete work order: " + (e.message || e)); });
  }

  /* ----- Send a quote-request work order to vendors (explicit step) ----- */
  // Convert no longer notifies vendors. For kind "quote_request" work
  // orders, staff pick a target and press "Preview & send": a preview
  // modal shows exactly what the vendor(s) will receive (recipients,
  // the email in English and Spanish, the phone push, and the portal
  // card) and NOTHING is written until staff confirm there. Confirming
  // flags the doc vendorNotifyPending and the background watch emails/
  // pushes the vendor(s), honoring vendorNotifyLang ("auto" = each
  // vendor's own language). vendorNotifiedAt (stamped by the watch once
  // delivered) flips the control to its "Sent to vendors ✓" state.
  // Individual targets may be ANY approved or pending vendor (Edwin,
  // 2026-10-16); broadcast still means approved vendors only — that
  // semantics lives in the watch and does not change here. The target
  // list comes from woVendorCache, filled by loadVendorOptions().
  function woSendHtml(id, w) {
    if (!w || w.kind !== "quote_request") return "";
    var cur = w.vendorNotifyTarget || (w.broadcast === false && w.vendorId ? w.vendorId : "broadcast");
    var opts = '<option value="broadcast"' + (cur === "broadcast" ? " selected" : "") + ">All approved vendors (broadcast)</option>";
    (woVendorCache || []).forEach(function (v) {
      var label = v.business + (v.name && v.name !== v.business ? " — " + v.name : "") + (v.status !== "approved" ? " (pending)" : "");
      opts += '<option value="' + v.id + '"' + (cur === v.id ? " selected" : "") + ">" + esc(label) + "</option>";
    });
    var sentMs = tsMs(w.vendorNotifiedAt);
    var state = "";
    if (sentMs) state = ' <span class="sr-faint">Sent to vendors ✓ ' + esc(new Date(sentMs).toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" })) + "</span>";
    else if (w.vendorNotifyPending) state = ' <span class="sr-faint">Send queued…</span>';
    // Available-work board toggle (Edwin, 2026-10-16): posting puts the
    // job in every vendor's portal for volunteers; removing it makes the
    // job private again. No notification is sent either way.
    var onBoard = w.broadcast === true;
    var board = ' <button class="mini" type="button" data-woboard="' + id + '">' +
      (onBoard ? "On the board · Remove" : "Post as available work") + "</button>" +
      (onBoard ? '<div class="sr-faint" style="margin-top:6px">Posted as available work — all vendors can see it.</div>' : "");
    return ' <span class="wo-send"><select data-wosendsel="' + id + '">' + opts + "</select>" +
      ' <button class="mini" type="button" data-wosend="' + id + '">' + (sentMs ? "Preview & resend" : "Preview & send") + "</button>" + state + "</span>" + board;
  }

  /* ----- Send preview modal (#woPrevModal) ----- */
  var woPrevCtx = null; // { id, w, target } while the preview is open
  var woPrevLang = "auto"; // "auto" | "en" | "es"

  function woPrevVendorById(id) {
    for (var i = 0; i < woVendorCache.length; i++) if (woVendorCache[i].id === id) return woVendorCache[i];
    return null;
  }
  function woPrevFirstName(v) {
    var n = String((v && v.name) || "").trim();
    if (n) return n.split(/\s+/)[0];
    var b = String((v && v.business) || "").trim();
    return b ? b.split(/\s+/)[0] : "";
  }
  // The actual recipient list the watch will deliver to: broadcast =
  // every approved vendor with an email; single target = that vendor.
  function woPrevRecipients() {
    if (!woPrevCtx) return [];
    if (woPrevCtx.target === "broadcast") {
      return woVendorCache.filter(function (v) { return v.status === "approved" && v.email; });
    }
    var v = woPrevVendorById(woPrevCtx.target);
    return v ? [v] : [];
  }
  // The email body, line for line the way the vendor-reply-watch sends
  // it. Empty WO fields drop their line; the photo line only appears
  // when photos exist.
  function woPrevEmailBody(lang, firstName, w) {
    var photos = Array.isArray(w.photos) ? w.photos.length : 0;
    var lines = [];
    if (lang === "es") {
      lines.push(firstName ? "Hola " + firstName + "," : "Hola,");
      lines.push("");
      lines.push("Tienes una nueva solicitud de cotización en tu portal de PrimeGuard.");
      if (w.title) lines.push("Trabajo: " + w.title);
      if (w.category) lines.push("Categoría: " + w.category);
      if (w.area) lines.push("Área: " + w.area);
      if (photos) lines.push(photos + " foto(s) adjunta(s)");
      lines.push("");
      lines.push("Todos los detalles, las fotos y la dirección están en el portal. Revísalo y manda tu precio ahí:");
      lines.push("https://primeguardmia.com/vendor-dashboard.html");
      lines.push("");
      lines.push("Instala la app desde esa misma página ('Get the app') para que los próximos trabajos te lleguen como notificación al teléfono.");
    } else {
      lines.push(firstName ? "Hi " + firstName + "," : "Hi there,");
      lines.push("");
      lines.push("A new quote request is waiting in your PrimeGuard vendor portal.");
      if (w.title) lines.push("Job: " + w.title);
      if (w.category) lines.push("Category: " + w.category);
      if (w.area) lines.push("Area: " + w.area);
      if (photos) lines.push(photos + " photo(s) attached");
      lines.push("");
      lines.push("Full details, photos, and the address are in the portal. Please review it and submit your price there:");
      lines.push("https://primeguardmia.com/vendor-dashboard.html");
      lines.push("");
      lines.push("Install the app from that same page ('Get the app') so future job alerts reach you as phone notifications.");
    }
    lines.push("");
    lines.push("Edwin Lora, President | PrimeGuard Preservation LLC");
    lines.push("(305) 788-2639");
    lines.push("primeguardllc.elora@pgpbiz.com");
    lines.push("https://primeguardmia.com");
    return lines.join("\n");
  }
  function woPrevPushText(lang, w) {
    var head = (w.title || "Work order") + (w.area ? (lang === "es" ? " en " : " in ") + w.area : "");
    return lang === "es"
      ? head + ". Entra a tu portal para revisarlo y mandar tu precio."
      : head + ". Open your portal to review it and submit your price.";
  }
  function woPrevPortalHtml(w) {
    var photoUrls = (Array.isArray(w.photos) ? w.photos : []).filter(function (u) { return typeof u === "string" && /^https?:\/\//i.test(u); });
    var photoCount = Array.isArray(w.photos) ? w.photos.length : 0;
    var vids = woVideoLinks(w).length;
    var thumbs = photoUrls.length
      ? '<div class="woprev-thumbs">' + photoUrls.slice(0, 3).map(function (u) { return '<img src="' + esc(u) + '" alt="job photo" loading="lazy">'; }).join("") + "</div>"
      : (photoCount ? '<p class="sr-faint">' + photoCount + " photo(s)</p>" : "");
    return '<div class="woprev-portal">' +
      '<p class="woprev-pcat">' + esc(w.category || "Quote request") + "</p>" +
      '<h4 class="woprev-ptitle">' + esc(w.title || "Work order") + "</h4>" +
      (w.details ? '<p class="woprev-pdetails">' + esc(hlExcerpt(w.details)) + "</p>" : "") +
      thumbs +
      (vids ? '<p class="sr-faint">Videos: ' + vids + "</p>" : "") +
      ((w.area || w.address) ? '<p class="woprev-pmeta">' + (w.area ? "<strong>" + esc(w.area) + "</strong>" : "") + (w.area && w.address ? " · " : "") + (w.address ? esc(w.address) : "") + "</p>" : "") +
      '<button type="button" class="btn btn-gold btn-sm" disabled>Give a quote</button></div>';
  }
  function renderWoPrev() {
    if (!woPrevCtx) return;
    var w = woPrevCtx.w;
    var recips = woPrevRecipients();
    var firstName = recips.length ? woPrevFirstName(recips[0]) : "";
    var lang = woPrevLang;
    // Recipients block
    var recipHtml;
    if (woPrevCtx.target === "broadcast") {
      recipHtml = recips.length
        ? recips.map(function (v) {
            return '<div class="woprev-recip"><strong>' + esc(v.business) + '</strong> <span class="sr-faint">' + esc(v.email) + "</span></div>";
          }).join("")
        : '<p class="sr-faint">No approved vendors with an email on file. Approved vendors will still see this job in their portal.</p>';
    } else {
      var tv = woPrevVendorById(woPrevCtx.target);
      recipHtml = tv
        ? '<div class="woprev-recip"><strong>' + esc(tv.business) + '</strong> <span class="sr-faint">' + esc(tv.email || "no email on file") + " · " + esc(tv.status) + "</span></div>" +
          (tv.email ? "" : '<p class="sr-faint" style="margin-top:6px">No email on file: they will not get the email, but the job shows in their portal.</p>')
        : '<p class="sr-faint">That vendor could not be found in the vendor list.</p>';
    }
    // Language segmented control
    var segBtn = function (val, label) {
      return '<button type="button" class="hl-chip' + (lang === val ? " active" : "") + '" data-woprevlang="' + val + '">' + label + "</button>";
    };
    // Email + push blocks follow the language control: Auto stacks both
    // versions; an explicit pick shows only that one.
    var mailBlock = function (l) {
      return '<div class="sr-card woprev-sec"><h4>' + (l === "es" ? "The email (Español)" : "The email (English)") + "</h4>" +
        '<p class="woprev-subj">Subject: New quote request in your portal - PrimeGuard</p>' +
        '<div class="woprev-mail">' + esc(woPrevEmailBody(l, firstName, w)) + "</div></div>";
    };
    var pushLine = function (l) {
      return '<p class="woprev-pushline"><strong>New quote request - PrimeGuard</strong><br>' + esc(woPrevPushText(l, w)) + "</p>";
    };
    var langs = lang === "auto" ? ["en", "es"] : [lang];
    $("woPrevBody").innerHTML =
      '<h3 id="woPrevTitle">Send to vendors: preview</h3>' +
      '<p class="sr-faint" style="margin-top:6px">Review exactly what goes out. Nothing is sent until you confirm below.</p>' +
      '<div class="sr-card woprev-sec"><h4>Who receives it</h4>' + recipHtml +
        '<p class="sr-faint" style="margin-top:8px">Channels: Email + portal alert.<br>Push to their phone if they turned notifications on in the app.</p></div>' +
      '<div class="woprev-langrow"><span class="sr-faint">Send language:</span>' +
        segBtn("auto", "Auto (vendor's language)") + segBtn("en", "English") + segBtn("es", "Español") + "</div>" +
      (lang === "auto" ? '<p class="sr-faint" style="margin-top:8px">Sent in the vendor\'s language: each vendor receives the version in their language, with their own first name.</p>' : "") +
      langs.map(mailBlock).join("") +
      '<div class="sr-card woprev-sec"><h4>Phone push notification</h4>' + langs.map(pushLine).join("") + "</div>" +
      '<div class="sr-card woprev-sec"><h4>What they\'ll see in their portal</h4>' + woPrevPortalHtml(w) + "</div>" +
      '<div class="sr-actions woprev-actions">' +
        '<button class="btn btn-ghost" type="button" data-woprevcancel>Cancel</button>' +
        '<button class="btn btn-gold" type="button" data-woprevconfirm>Send to vendor(s)</button></div>';
  }
  function openWoSendPreview(id, btn) {
    var wrap = btn && btn.closest ? btn.closest(".wo-send") : null;
    var sel = wrap ? wrap.querySelector("select") : null;
    var target = sel ? sel.value : "broadcast";
    var begin = function (w) {
      if (!w) { alert("That work order could not be loaded."); return; }
      woPrevCtx = { id: id, w: w, target: target };
      woPrevLang = "auto";
      renderWoPrev();
      $("woPrevModal").classList.remove("hidden");
      document.body.style.overflow = "hidden";
    };
    var loadWo = function () {
      var local = null;
      woOrders.forEach(function (it) { if (it.id === id) local = it.d; });
      if (local) { begin(local); return; }
      db.collection("work_orders").doc(id).get().then(function (snap) {
        begin(snap.exists ? snap.data() : null);
      }).catch(function () { begin(null); });
    };
    // The recipients block needs the vendor cache; fill it first if the
    // Vendors tab data has not loaded yet.
    if (woVendorCache.length) loadWo();
    else db.collection("vendors").get().then(function (qs) { woCacheVendors(qs); loadWo(); }).catch(loadWo);
  }
  function closeWoSendPreview() {
    $("woPrevModal").classList.add("hidden");
    if ($("woNoteModal").classList.contains("hidden") && $("cqModal").classList.contains("hidden")) {
      document.body.style.overflow = "";
    }
    woPrevCtx = null;
  }
  function confirmWoSend(btn) {
    if (!woPrevCtx) return;
    var ctx = woPrevCtx;
    if (btn) { btn.disabled = true; btn.textContent = "Sending…"; }
    db.collection("work_orders").doc(ctx.id).update({
      vendorNotifyPending: true,
      vendorNotifyTarget: ctx.target,
      vendorNotifyRequestedAt: firebase.firestore.FieldValue.serverTimestamp(),
      vendorNotifyLang: woPrevLang,
      // Sending also sets portal visibility: a broadcast send posts the
      // job on the available-work board for every vendor; a single-vendor
      // send keeps it private to that vendor (Edwin, 2026-10-16).
      broadcast: ctx.target === "broadcast"
    }).then(function () {
      logActivity("Sent a work order to vendors for pricing");
      closeWoSendPreview();
      loadWorkOrders();
      if (woNoteId === ctx.id) openWorkOrderNotes(ctx.id);
    }).catch(function (e) {
      if (btn) { btn.disabled = false; btn.textContent = "Send to vendor(s)"; }
      alert("Could not send: " + (e.message || e));
    });
  }

  // Flip the available-work board flag on a work order. This only changes
  // portal visibility — vendorNotifyPending is never touched, so the
  // vendor-reply watch sends nothing when the board changes.
  function toggleWoBoard(id, btn) {
    var apply = function (w) {
      var next = !(w && w.broadcast === true);
      if (btn) btn.disabled = true;
      db.collection("work_orders").doc(id).update({ broadcast: next }).then(function () {
        logActivity((next ? "Posted a work order as available work" : "Removed a work order from the available-work board"));
        loadWorkOrders();
        if (woNoteId === id) openWorkOrderNotes(id);
      }).catch(function (e) {
        if (btn) btn.disabled = false;
        alert("Could not update the board: " + (e.message || e));
      });
    };
    var local = null;
    woOrders.forEach(function (it) { if (it.id === id) local = it.d; });
    if (local) { apply(local); return; }
    db.collection("work_orders").doc(id).get().then(function (snap) {
      apply(snap.exists ? snap.data() : null);
    }).catch(function () { apply(null); });
  }

  /* ----- Vendor quote office info: job notes + photos (v77) ----- */
  // Edwin (Oct 19): the office could not see a vendor's job notes or any
  // job photos from Quotes to Review or from the build-quote view. The
  // quote doc carries vendorNotes (the vendor's read on the job: what it
  // requires, what the customer asked for) and notes (his price details);
  // the photos live on the work order (office property file plus vendor
  // uploads from the job card / Records view, grouped into visitLog when
  // a visit completes). One renderer feeds both surfaces so they never
  // drift apart. Thumbs reuse the #pgLightbox via data-wophoto buttons.
  function quoteThumbsHtml(urls, alt) {
    return '<div class="athumbs woq-thumbs">' + urls.map(function (u) {
      return '<button type="button" class="woq-thumb-btn" data-wophoto="' + esc(woPhotoBigUrl(u)) + '" data-wophotoorig="' + esc(u) + '" aria-label="View photo full size"><img src="' + esc(u) + '" alt="' + esc(alt || "job photo") + '" loading="lazy"></button>';
    }).join("") + "</div>";
  }
  function quoteWoPhotosHtml(wo) {
    if (!wo) return "";
    var out = "";
    var woPhotos = (Array.isArray(wo.photos) ? wo.photos : []).filter(function (u) { return typeof u === "string" && /^https?:\/\//i.test(u); });
    var inVisit = {};
    var groups = [];
    (Array.isArray(wo.visitLog) ? wo.visitLog : []).forEach(function (e) {
      if (!e || typeof e !== "object") return;
      var vp = (Array.isArray(e.photos) ? e.photos : []).filter(function (u) { return typeof u === "string" && /^https?:\/\//i.test(u); });
      vp.forEach(function (u) { inVisit[u] = true; });
      if (vp.length) groups.push({ e: e, photos: vp });
    });
    groups.forEach(function (g) {
      var vMs = tsMs(g.e.visitDate) || tsMs(g.e.completedAt);
      var label = "Vendor visit photos" + (vMs ? " · " + new Date(vMs).toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" }) : "") + " (" + g.photos.length + ")";
      out += '<div style="margin-top:10px"><div style="font-weight:700;font-size:.85rem;margin-bottom:6px">' + esc(label) + "</div>" + quoteThumbsHtml(g.photos, "vendor visit photo") + "</div>";
    });
    var filePhotos = woPhotos.filter(function (u) { return !inVisit[u]; });
    if (filePhotos.length) {
      out += '<div style="margin-top:10px"><div style="font-weight:700;font-size:.85rem;margin-bottom:6px">Property photos (' + filePhotos.length + ')</div>' + quoteThumbsHtml(filePhotos, "property photo") + "</div>";
    }
    return out;
  }
  // v95: itemized vendor quote lines (vendor portal v30). Reads the
  // items from the quote doc first (q.items), falling back to the
  // work order mirror (wo.vendorQuoteItems); totals come from the
  // saved oneTimeTotal / perVisitTotal (or the vendor* mirror
  // fields), computed from the lines when absent. Legacy quotes and
  // work orders without items return "" and render exactly as
  // before. Returns the lines + totals only; callers add headings.
  function vendorItemsHtml(q, wo) {
    var items = (q && Array.isArray(q.items) && q.items.length) ? q.items
      : ((wo && Array.isArray(wo.vendorQuoteItems)) ? wo.vendorQuoteItems : []);
    if (!items.length) return "";
    var ot = q && q.oneTimeTotal != null ? Number(q.oneTimeTotal)
      : (wo && wo.vendorOneTimeTotal != null ? Number(wo.vendorOneTimeTotal) : NaN);
    var pv = q && q.perVisitTotal != null ? Number(q.perVisitTotal)
      : (wo && wo.vendorPerVisitTotal != null ? Number(wo.vendorPerVisitTotal) : NaN);
    if (isNaN(ot) || isNaN(pv)) {
      var so = 0, sp = 0;
      items.forEach(function (it) { var p = parseFloat(it && it.price) || 0; if (it && it.kind === "per_visit") sp += p; else so += p; });
      if (isNaN(ot)) ot = Math.round(so * 100) / 100;
      if (isNaN(pv)) pv = Math.round(sp * 100) / 100;
    }
    var lines = items.map(function (it) {
      var kind = it && it.kind === "per_visit" ? "per visit" : "one-time";
      return '<div style="display:flex;gap:8px;justify-content:space-between;margin-top:3px"><span>' + esc((it && it.label) || "Job") +
        ' <span style="color:#7a7668">(' + kind + ")</span>" +
        (it && it.note ? '<br><span style="color:#7a7668">' + esc(it.note) + "</span>" : "") +
        '</span><strong style="flex:none">' + esc(cqMoney(parseFloat(it && it.price) || 0)) + "</strong></div>";
    }).join("");
    var totals = "";
    if (ot > 0) totals += "One-time total <strong>" + esc(cqMoney(ot)) + "</strong>";
    if (pv > 0) totals += (totals ? " · " : "") + "Per visit total <strong>" + esc(cqMoney(pv)) + "</strong>";
    return lines + (totals ? '<div style="margin-top:5px">' + totals + "</div>" : "");
  }
  function quoteOfficeInfoHtml(q, wo) {
    var out = "";
    var vn = q && q.vendorNotes ? String(q.vendorNotes).trim() : "";
    if (vn) {
      out += '<div style="margin-top:10px;padding:10px 12px;border:1px solid var(--gold,#c9a227);border-radius:10px;background:rgba(201,162,39,.08)">' +
        '<div style="font-weight:800;font-size:.85rem;margin-bottom:4px">Vendor notes' + (q.vendorBusiness ? " · " + esc(q.vendorBusiness) : "") + "</div>" +
        "<div>" + esc(vn).replace(/\n/g, "<br>") + "</div></div>";
    }
    var pd = q && q.notes ? String(q.notes).trim() : "";
    if (pd) {
      out += '<div style="margin-top:10px"><div style="font-weight:700;font-size:.85rem;margin-bottom:2px">Price details (vendor)</div><div>' + esc(pd).replace(/\n/g, "<br>") + "</div></div>";
    }
    // v95: itemized breakdown (vendor portal v30): one line per job
    // with its kind and explanation, plus the one-time and per-visit
    // totals, so a bundled cleanup never hides the recurring price.
    var viBody = vendorItemsHtml(q, wo);
    if (viBody) {
      out += '<div style="margin-top:10px"><div style="font-weight:700;font-size:.85rem;margin-bottom:2px">Itemized jobs (vendor)</div>' + viBody + "</div>";
    }
    // v78: materials split, earliest start, and the vendor's note for
    // the customer (vendor form v29). All defensive: quotes saved
    // before v29 simply render nothing extra here.
    if (q && (q.materialsBy || (q.materialsCost != null && Number(q.materialsCost) > 0))) {
      var mcNum = Number(q.materialsCost) || 0;
      var byLbl = { vendor: "vendor supplies", customer: "customer supplies", office: "office supplies", none: "no materials" }[q.materialsBy] || "";
      out += '<div style="margin-top:10px"><div style="font-weight:700;font-size:.85rem;margin-bottom:2px">Materials</div><div>' +
        (q.materialsBy === "none" ? "No materials needed" : "$" + mcNum + (byLbl ? " (" + byLbl + ")" : "")) +
        (mcNum > 0 && q.laborCost != null ? " · Labor $" + q.laborCost : "") + "</div></div>";
    }
    if (q && q.earliestStart) {
      var esTxt = typeof fmtFollowDate === "function" ? fmtFollowDate(q.earliestStart) : q.earliestStart;
      out += '<div style="margin-top:10px"><div style="font-weight:700;font-size:.85rem;margin-bottom:2px">Earliest start</div><div>' + esc(esTxt || q.earliestStart) + "</div></div>";
    }
    var cn = q && q.customerNote ? String(q.customerNote).trim() : "";
    if (cn) {
      out += '<div style="margin-top:10px;padding:10px 12px;border:1px solid var(--gold,#c9a227);border-radius:10px;background:rgba(201,162,39,.08)">' +
        '<div style="font-weight:800;font-size:.85rem;margin-bottom:4px">Note for the customer</div>' +
        "<div>" + esc(cn).replace(/\n/g, "<br>") + "</div></div>";
    }
    var qPhotos = q && Array.isArray(q.photos) ? q.photos.filter(function (u) { return typeof u === "string" && /^https?:\/\//i.test(u); }) : [];
    if (qPhotos.length) {
      out += '<div style="margin-top:10px"><div style="font-weight:700;font-size:.85rem;margin-bottom:6px">Photos sent with the quote (' + qPhotos.length + ")</div>" + quoteThumbsHtml(qPhotos, "quote photo") + "</div>";
    }
    if (wo) out += quoteWoPhotosHtml(wo);
    return out;
  }
  // v79: in the Quotes to Review LIST the office info above made every
  // row very long, so it now sits behind a collapsed toggle (Edwin,
  // Oct 19). The Build Customer Quote modal keeps calling
  // quoteOfficeInfoHtml directly and stays fully expanded.
  // Photo count exactly as quoteOfficeInfoHtml would render it: the
  // quote's own photos plus the work order's visit + property photos,
  // deduped by URL. wo is null in list rows until photos hydrate.
  function quoteOfficePhotoCount(q, wo) {
    var seen = {}, n = 0;
    var add = function (u) {
      if (typeof u === "string" && /^https?:\/\//i.test(u) && !seen[u]) { seen[u] = true; n += 1; }
    };
    if (q && Array.isArray(q.photos)) q.photos.forEach(add);
    if (wo) {
      if (Array.isArray(wo.photos)) wo.photos.forEach(add);
      (Array.isArray(wo.visitLog) ? wo.visitLog : []).forEach(function (e) {
        if (e && Array.isArray(e.photos)) e.photos.forEach(add);
      });
    }
    return n;
  }
  // The non-photo part of the toggle summary ("notes", "customer note").
  function quoteOfficeNotesPart(q) {
    var bits = [];
    if (q && ((q.vendorNotes && String(q.vendorNotes).trim()) || (q.notes && String(q.notes).trim()))) bits.push("notes");
    if (q && q.customerNote && String(q.customerNote).trim()) bits.push("customer note");
    return bits.join(" · ");
  }
  function quoteOfficeSummaryText(q, wo) {
    var parts = [];
    var pc = quoteOfficePhotoCount(q, wo);
    if (pc) parts.push(pc + (pc === 1 ? " photo" : " photos"));
    var np = quoteOfficeNotesPart(q);
    if (np) parts.push(np);
    return parts.join(" · ");
  }
  // Collapsed-by-default wrapper used ONLY by the Quotes to Review
  // list. The body carries data-qwo so fillQuotePhotos keeps hydrating
  // work-order photos into it exactly as before (hidden until opened).
  function quoteOfficeInfoListHtml(q) {
    var inner = quoteOfficeInfoHtml(q, null);
    // Nothing on the quote itself and no work order to hydrate photos
    // from: render nothing at all, same as before v79.
    if (!inner && !(q && q.workOrderId)) return "";
    var sum = quoteOfficeSummaryText(q, null);
    return '<button type="button" class="mini q-office-toggle" data-qofficetoggle aria-expanded="false" style="margin-top:8px">' +
        '<span class="q-office-chev" style="display:inline-block;transition:transform .15s ease">▸</span> Vendor info &amp; photos' +
        '<span class="q-office-sum" data-notes="' + esc(quoteOfficeNotesPart(q)) + '">' + (sum ? " · " + esc(sum) : "") + "</span>" +
      "</button>" +
      '<div class="q-office-body" style="display:none"' + (q.workOrderId ? ' data-qwo="' + esc(q.workOrderId) + '"' : "") + ">" + inner + "</div>";
  }
  function pgToggleOfficeInfo(btn) {
    var wrap = btn && btn.parentNode;
    var body = wrap && wrap.querySelector ? wrap.querySelector(".q-office-body") : null;
    if (!body) return;
    var open = body.style.display === "none";
    body.style.display = open ? "" : "none";
    btn.setAttribute("aria-expanded", open ? "true" : "false");
    var chev = btn.querySelector ? btn.querySelector(".q-office-chev") : null;
    if (chev) chev.style.transform = open ? "rotate(90deg)" : "";
  }
  // Work-order photos hydrate into the collapsed body after first
  // render; refresh the header count from the thumbs actually inside
  // so it stays truthful (the notes part never changes on hydration).
  function pgRefreshOfficeSummary(bodyEl) {
    var wrap = bodyEl && bodyEl.parentNode;
    var sumEl = wrap && wrap.querySelector ? wrap.querySelector(".q-office-sum") : null;
    if (!sumEl) return;
    var pc = bodyEl.querySelectorAll ? bodyEl.querySelectorAll(".woq-thumb-btn").length : 0;
    var parts = [];
    if (pc) parts.push(pc + (pc === 1 ? " photo" : " photos"));
    var np = sumEl.getAttribute("data-notes");
    if (np) parts.push(np);
    sumEl.textContent = parts.length ? " · " + parts.join(" · ") : "";
  }
  // Quotes to Review renders from the quotes listener alone; the work
  // order (and its photos) is resolved per quote from the in-memory
  // woOrders first, then a one-time fetch, cached across re-renders.
  var quoteWoCache = {};
  var quoteWoFetching = {};
  function fillQuotePhotos(woId, wo) {
    var html = quoteWoPhotosHtml(wo);
    Array.prototype.forEach.call(document.querySelectorAll('[data-qwo="' + woId + '"]'), function (el) {
      if (el.getAttribute("data-photos-done")) return;
      el.setAttribute("data-photos-done", "1");
      if (html) {
        el.insertAdjacentHTML("beforeend", html);
        pgRefreshOfficeSummary(el);
      } else if (el.classList && el.classList.contains("q-office-body") && !el.innerHTML && el.parentNode && el.parentNode.parentNode) {
        // v79: no work-order photos and nothing else inside, so drop
        // the empty collapsible block instead of leaving a dead toggle.
        el.parentNode.parentNode.removeChild(el.parentNode);
      }
    });
  }
  function hydrateQuotePhotos(q) {
    if (!q || !q.workOrderId) return;
    var woId = q.workOrderId;
    var local = null;
    woOrders.forEach(function (it) { if (it.id === woId) local = it.d; });
    if (local) { fillQuotePhotos(woId, local); return; }
    if (quoteWoCache[woId] !== undefined) { fillQuotePhotos(woId, quoteWoCache[woId]); return; }
    if (quoteWoFetching[woId]) return;
    quoteWoFetching[woId] = true;
    db.collection("work_orders").doc(woId).get().then(function (s) {
      quoteWoCache[woId] = s.exists ? s.data() : null;
      delete quoteWoFetching[woId];
      fillQuotePhotos(woId, quoteWoCache[woId]);
    }).catch(function () { delete quoteWoFetching[woId]; });
  }

  // v81: Quotes to Review is a work queue, not an archive. A vendor
  // quote leaves the list once the customer has signed the customer
  // quote built from it (the signed agreement lives in Contracts), or
  // once the vendor quote itself was declined. The cq listener records
  // signed customer-quote ids in cqSignedIds and re-renders this list.
  var cqSignedIds = {};
  var quoteSnapDocs = null;
  // v110 sorts for the two Quotes-tab lists (persisted like pgWoSort).
  var qSort = "newest"; // vendor quotes in Quotes to Review
  try { var pgQSortSaved = localStorage.getItem("pgQSort"); if (pgQSortSaved) qSort = pgQSortSaved; } catch (e) {}
  var Q_SORTS = [
    ["newest", "Sort: Newest first"],
    ["oldest", "Sort: Oldest first"],
    ["amount-desc", "Sort: Amount high–low"],
    ["amount-asc", "Sort: Amount low–high"],
    ["name", "Sort: Vendor A–Z"],
    ["status", "Sort: Status"]
  ];
  var cqSort = "newest"; // customer quotes awaiting signature
  try { var pgCqSortSaved = localStorage.getItem("pgCqSort"); if (pgCqSortSaved) cqSort = pgCqSortSaved; } catch (e) {}
  var CQ_SORTS = [
    ["newest", "Sort: Newest first"],
    ["oldest", "Sort: Oldest first"],
    ["amount-desc", "Sort: Amount high–low"],
    ["amount-asc", "Sort: Amount low–high"],
    ["name", "Sort: Customer A–Z"],
    ["expires", "Sort: Expiring soon"]
  ];
  // Shared v110 toolbar builder: a labelled sort select in the same
  // style as the Work Orders / Customers sort selects.
  function pgSortBarHtml(id, label, defs, current) {
    return '<label for="' + id + '">' + esc(label) + '</label>' +
      '<select id="' + id + '" class="cust-sort-sel" aria-label="' + esc(label) + '">' +
      defs.map(function (s) {
        return '<option value="' + s[0] + '"' + (current === s[0] ? " selected" : "") + ">" + s[1] + "</option>";
      }).join("") + "</select>";
  }
  function pgSortBar(id, label, defs, current) {
    var bar = document.createElement("div");
    bar.className = "pg-sort-row";
    bar.innerHTML = pgSortBarHtml(id, label, defs, current);
    return bar;
  }
  // v94: Quotes lists follow Edwin's Option B pick (Oct 23): compact
  // rows first, with the full detail card expanded in place on tap.
  // Expansion is presentation state only; it is intentionally not
  // persisted across reloads.
  var q94OpenVendorQuoteId = null;
  var q94OpenCustomerQuoteId = null;
  var cqAwaitingRows = [];
  function q94OneLine(v) { return String(v || "").replace(/\s+/g, " ").trim(); }
  function q94HeadHtml(kind, id, price, name, scope, statusHtml, open) {
    return '<button type="button" class="q94-head" data-q94toggle="' + esc(kind) + "|" + esc(id) + '" aria-expanded="' + (open ? "true" : "false") + '">' +
      '<span class="q94-price">' + esc(price) + '</span>' +
      '<span class="q94-main"><span class="q94-name">' + esc(name || "") + '</span>' +
      '<span class="q94-scope">' + esc(q94OneLine(scope)) + '</span></span>' +
      '<span class="q94-status">' + statusHtml + '</span>' +
      '<span class="q94-chev" aria-hidden="true">›</span></button>';
  }
  function q94ToggleVendorQuote(id) {
    q94OpenVendorQuoteId = q94OpenVendorQuoteId === id ? null : id;
    renderQuoteList();
  }
  function q94ToggleCustomerQuote(id) {
    q94OpenCustomerQuoteId = q94OpenCustomerQuoteId === id ? null : id;
    renderAwaitingQuoteList();
  }
  function quoteStillOpen(q) {
    if (!q) return false;
    if (q.status === "declined") return false;
    if (q.customerQuoteId && cqSignedIds[q.customerQuoteId]) return false;
    return true;
  }
  function renderQuoteList() {
    var box = $("ad-quote-list");
    if (!box) return;
    if (!quoteSnapDocs || !quoteSnapDocs.length) { box.innerHTML = '<p style="color:var(--faint)">No quotes submitted yet.</p>'; return; }
    // v110: collect the still-open vendor quotes, then order them by
    // Edwin's sort pick (ad-q-sort, persisted in pgQSort).
    var qRows = [];
    quoteSnapDocs.forEach(function (d) {
      var q = d.data();
      if (quoteStillOpen(q)) qRows.push({ doc: d, q: q });
    });
    if (!qRows.length) { box.innerHTML = '<p style="color:var(--faint)">No quotes waiting for review. Signed quotes live under Contracts.</p>'; return; }
    qRows.sort(function (a, b) {
      function qNewestFirst(x, y) { return tsMs(y.q.createdAt) - tsMs(x.q.createdAt); }
      if (qSort === "oldest") return -qNewestFirst(a, b);
      if (qSort === "amount-desc" || qSort === "amount-asc") {
        var pa = parseFloat(a.q.price) || 0, pb = parseFloat(b.q.price) || 0;
        if (pa !== pb) return qSort === "amount-desc" ? pb - pa : pa - pb;
        return qNewestFirst(a, b);
      }
      if (qSort === "name") {
        var va = String(a.q.vendorBusiness || "").toLowerCase(), vb = String(b.q.vendorBusiness || "").toLowerCase();
        if (va !== vb) return va < vb ? -1 : 1;
        return qNewestFirst(a, b);
      }
      if (qSort === "status") {
        var sta = String(a.q.status || ""), stb = String(b.q.status || "");
        if (sta !== stb) return sta < stb ? -1 : 1;
        return qNewestFirst(a, b);
      }
      return qNewestFirst(a, b); // "newest" (default) and any unknown value
    });
    box.innerHTML = "";
    var qBar = pgSortBar("ad-q-sort", "Sort quotes", Q_SORTS, qSort);
    box.appendChild(qBar);
    var qSortSel = qBar.querySelector("#ad-q-sort");
    if (qSortSel) qSortSel.addEventListener("change", function () {
      qSort = qSortSel.value || "newest";
      try { localStorage.setItem("pgQSort", qSort); } catch (e) {}
      renderQuoteList();
    });
    var shown = 0;
    qRows.forEach(function (row) {
        var d = row.doc;
        var q = row.q;
        if (!pgSearchOk(pgListSearch.quotes, [q.vendorBusiness, q.vendorPhone, q.notes, q.vendorNotes, q.duration, q.status, q.price])) return;
        shown++;
        var open = q94OpenVendorQuoteId === d.id;
        var item = document.createElement("div");
        item.className = "q94-item" + (open ? " open" : "");
        var collapsedStatus = q.customerQuoteId
          ? '<span class="pill p-done">Quote built ✓</span>'
          : pill(q.status);
        var metaBits = [];
        if (q.duration) metaBits.push(esc(q.duration));
        if (q.vendorPhone) metaBits.push(esc(q.vendorPhone));
        if (q.quotePdfUrl) metaBits.push('<a href="' + esc(q.quotePdfUrl) + '" target="_blank" rel="noopener" style="color:var(--gold-bright);font-weight:700">View quote PDF</a>');
        var actions =
          (q.status === "pending" ? '<button class="mini" data-qok="' + d.id + "|" + q.workOrderId + '">Approve</button><button class="mini" data-calquote="' + d.id + '">Add to calendar</button><button class="mini danger" data-qno="' + d.id + '">Decline</button>' : "") +
          '<button class="mini q94-build" data-cqbuild="' + d.id + '">Build customer quote</button>' +
          (q.customerQuoteId ? '<span class="q94-built">Customer quote built ✓</span>' : "");
        item.innerHTML = q94HeadHtml(
            "vendor", d.id,
            "$" + (q.price == null ? "" : String(q.price)),
            q.vendorBusiness || "Vendor quote",
            q.notes || q.vendorNotes || q.duration || "",
            collapsedStatus, open) +
          (open ? '<div class="q94-detail">' +
            '<div class="q94-detail-top">' + pill(q.status) +
              (q.customerQuoteId ? '<span class="pill p-done">Customer quote built ✓</span>' : "") + '</div>' +
            (q.notes ? '<div class="q94-label">Price details</div><div class="q94-full">' + esc(q.notes).replace(/\n/g, "<br>") + '</div>' : "") +
            (metaBits.length ? '<div class="q94-meta">' + metaBits.join(" · ") + '</div>' : "") +
            '<div class="q-office-info"></div>' +
            '<div class="q94-actions">' + actions + '</div>' +
          '</div>' : "");
        box.appendChild(item);
        // v77/v79 stay intact inside the expanded card: vendor notes,
        // price details, customer note, materials and photos remain
        // behind the existing "Vendor info & photos" toggle, and work
        // order photos hydrate into that same block.
        var info = item.querySelector(".q-office-info");
        if (info) {
          info.innerHTML = quoteOfficeInfoListHtml(q);
          hydrateQuotePhotos(q);
        }
    });
    if (!shown) box.innerHTML = pgListSearch.quotes.trim() ? pgSearchEmptyMsg("quotes", pgListSearch.quotes) : '<p style="color:var(--faint)">No quotes waiting for review. Signed quotes live under Contracts.</p>';
  }
  window.pgRenderQuoteList = renderQuoteList;
  function loadQuotes() {
    loadCustomerQuotes();
    liveOn("quotes", db.collection("quotes").orderBy("createdAt", "desc").limit(30), function (qs) {
      quoteSnapDocs = [];
      qs.forEach(function (d) { quoteSnapDocs.push(d); });
      renderQuoteList();
      if (typeof window.pgQuotesBadgeUpdate === "function") window.pgQuotesBadgeUpdate();
    });
  }

  /* ----- Customer quotes: staff build them from a vendor quote ----- */
  // Pipeline step 7 of Edwin's flow: vendor quote lands in Quotes to
  // review -> staff build the CUSTOMER quote (vendor price + margin) ->
  // the customer signs on quote-sign.html (full payment or 20% deposit)
  // -> signed quotes list here, portal history for the customer, and a
  // "Collect payment" task on the Tasks page. Saving also schedules the
  // day-3 / day-7 follow-up tasks; a signature closes them automatically
  // (see cqHandleSigned). The customer NEVER sees the vendor amount.
  var cqCtx = null; // { quoteId, quote, vendorAmount } while the builder is open

  function cqMoney(n) {
    var v = Math.round((Number(n) || 0) * 100) / 100;
    return "$" + (v % 1 === 0 ? String(v) : v.toFixed(2));
  }
  function cqParseEmail(contact) {
    var m = String(contact || "").match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/);
    return m ? m[0].toLowerCase() : "";
  }

  function openCustomerQuoteBuilder(quoteId) {
    cqWoMode = false;
    cqCtx = null;
    $("cqBody").innerHTML = '<h3 id="cqTitle">Build customer quote</h3><p class="sr-faint" style="margin-top:10px">Loading the vendor quote…</p>';
    $("cqModal").classList.remove("hidden");
    document.body.style.overflow = "hidden";
    db.collection("quotes").doc(quoteId).get().then(function (qsnap) {
      if (!qsnap.exists) {
        $("cqBody").innerHTML = '<h3 id="cqTitle">Build customer quote</h3><p class="aerr" style="margin-top:10px">That vendor quote could not be found.</p>';
        return;
      }
      var q = qsnap.data();
      var woP = q.workOrderId
        ? db.collection("work_orders").doc(q.workOrderId).get().then(function (s) { return s.exists ? s.data() : null; }).catch(function () { return null; })
        : Promise.resolve(null);
      woP.then(function (wo) {
        var leadP = wo && wo.sourceLeadId
          ? db.collection("hot_leads").doc(wo.sourceLeadId).get().then(function (s) { return s.exists ? s.data() : null; }).catch(function () { return null; })
          : Promise.resolve(null);
        var custP = wo && wo.sourceLeadId
          ? db.collection("customers").where("leadId", "==", wo.sourceLeadId).limit(1).get().then(function (s) { return s.empty ? null : s.docs[0].data(); }).catch(function () { return null; })
          : Promise.resolve(null);
        Promise.all([leadP, custP]).then(function (res) {
          renderCustomerQuoteBuilder(quoteId, q, wo, res[0], res[1]);
        });
      });
    }).catch(function (e) {
      $("cqBody").innerHTML = '<h3 id="cqTitle">Build customer quote</h3><p class="aerr" style="margin-top:10px">Could not load: ' + esc(e.message || e) + "</p>";
    });
  }
  // v113 (Edwin, Nov 25, 2026): build a customer quote straight from a
  // work order, with NO vendor quote required. Staff (Natasha included)
  // enter the vendor pay themselves in the builder; it lands in the
  // quote's internal vendorAmount, which the customer never sees. This
  // is the posted-flat-price path: most lawn jobs never get a vendor
  // quote in the quotes collection, so the old vendor-quote-only entry
  // left staff blocked (Bruna Luiza's case).
  var cqWoMode = false;
  function openWoQuoteBuilder(woId) {
    cqWoMode = true;
    cqCtx = null;
    $("cqBody").innerHTML = '<h3 id="cqTitle">Build customer quote</h3><p class="sr-faint" style="margin-top:10px">Loading the work order…</p>';
    $("cqModal").classList.remove("hidden");
    document.body.style.overflow = "hidden";
    db.collection("work_orders").doc(woId).get().then(function (wsnap) {
      if (!wsnap.exists) {
        $("cqBody").innerHTML = '<h3 id="cqTitle">Build customer quote</h3><p class="aerr" style="margin-top:10px">That work order could not be found.</p>';
        return;
      }
      var wo = wsnap.data();
      var leadP = wo.sourceLeadId
        ? db.collection("hot_leads").doc(wo.sourceLeadId).get().then(function (s) { return s.exists ? s.data() : null; }).catch(function () { return null; })
        : Promise.resolve(null);
      var custP = wo.sourceLeadId
        ? db.collection("customers").where("leadId", "==", wo.sourceLeadId).limit(1).get().then(function (s) { return s.empty ? null : s.docs[0].data(); }).catch(function () { return null; })
        : Promise.resolve(null);
      Promise.all([leadP, custP]).then(function (res) {
        var q = { price: "", vendorBusiness: "", duration: "", workOrderId: woId, vendorId: wo.vendorId || null, addons: null };
        renderCustomerQuoteBuilder(null, q, wo, res[0], res[1]);
        if (cqCtx) { cqCtx.woMode = true; cqCtx.quoteId = null; }
      });
    }).catch(function (e) {
      $("cqBody").innerHTML = '<h3 id="cqTitle">Build customer quote</h3><p class="aerr" style="margin-top:10px">Could not load: ' + esc(e.message || e) + "</p>";
    });
  }

  function closeCustomerQuoteBuilder() {
    $("cqModal").classList.add("hidden");
    if ($("custModal").classList.contains("hidden") && $("hlNoteModal").classList.contains("hidden")) {
      document.body.style.overflow = "";
    }
    cqCtx = null;
    cqWoMode = false;
  }

  function cqAddonRowHtml(label, amount) {
    return '<div class="cq-addon" style="display:flex;gap:8px;align-items:center;margin-bottom:8px">' +
      '<input type="text" class="cq-addon-label" placeholder="Optional extra, e.g. Pressure wash the driveway" value="' + esc(label || "") + '" style="flex:1;min-width:0">' +
      '<input type="number" class="cq-addon-amount" min="0" step="0.01" inputmode="decimal" placeholder="0" value="' + (amount != null && amount !== "" ? esc(amount) : "") + '" style="width:130px;flex:none">' +
      '<button type="button" class="mini danger" data-cq-addon-remove aria-label="Remove add-on">×</button></div>';
  }

  // v128: Recommendations. A section of the quote BUILDER that is fully
  // separate from the quote itself: saved on the customer quote as
  // `recommendations` and shown to the customer on the sign page BELOW
  // the total, so they can think about adding more work. Never counted
  // in the quote total. Edwin, Dec 7, 2026: Ava had been stuffing these
  // into the notes field; this gives her a real place to put them.
  var CQ_REC_PRESETS = [
    { label: "Weed control treatment", why: "Treats the weeds growing now so they do not spread through the lawn and beds" },
    { label: "Hedge trimming and shaping", why: "Keeps hedges even and clear of the windows and walkways" },
    { label: "Tree trimming", why: "Lifts low branches so nothing scrapes the roof or hangs over the driveway" },
    { label: "Mulch and bed refresh", why: "Fresh mulch makes the beds look new and helps plants hold moisture" },
    { label: "Yard cleanup and debris haul", why: "Full cleanup and haul-away so the yard starts clean" },
    { label: "Plant installs", why: "New plants fill the bare spots and lift the front of the house" },
    { label: "Rock bed weed care", why: "Keeps rock beds clean and weed-free between visits" },
    { label: "Pressure washing", why: "The driveway and walkway are the first thing people see; washing brightens the whole front" }
  ];

  function cqRecRowHtml(label, why, price) {
    return '<div class="cq-rec" style="margin-bottom:10px;padding:10px;border:1px solid rgba(255,255,255,.08);border-radius:10px">' +
      '<div style="display:flex;gap:8px;align-items:center;margin-bottom:6px">' +
      '<input type="text" class="cq-rec-label" placeholder="Recommendation, e.g. Hedge trimming and shaping" value="' + esc(label || "") + '" style="flex:1;min-width:0">' +
      '<input type="text" class="cq-rec-price" placeholder="Price, e.g. $75 or Quoted per job" value="' + esc(price || "") + '" style="width:200px;flex:none">' +
      '<button type="button" class="mini danger" data-cq-rec-remove aria-label="Remove recommendation">×</button></div>' +
      '<input type="text" class="cq-rec-why" placeholder="Why we recommend it, one short line" value="' + esc(why || "") + '" style="width:100%">' +
      '</div>';
  }

  // v130: every line item can carry a regular price (`was`). On the
  // sign page the regular price shows struck through next to what the
  // customer actually pays, per line and on the total, so a discount
  // is visible instead of buried in the notes (Edwin, Dec 7, 2026).
  function cqItemRowHtml(label, amount, was) {
    return '<div class="cq-item" style="display:flex;gap:8px;align-items:center;margin-bottom:8px">' +
      '<input type="text" class="cq-item-label" placeholder="What is included" value="' + esc(label || "") + '" style="flex:1;min-width:0">' +
      '<input type="number" class="cq-item-was" min="0" step="0.01" inputmode="decimal" placeholder="Regular" title="Regular price (shows struck through if higher)" value="' + (was != null && was !== "" ? esc(was) : "") + '" style="width:110px;flex:none">' +
      '<input type="number" class="cq-item-amount" min="0" step="0.01" inputmode="decimal" placeholder="0" value="' + (amount != null && amount !== "" ? esc(amount) : "") + '" style="width:130px;flex:none">' +
      '<button type="button" class="mini danger" data-cq-remove aria-label="Remove line item">×</button></div>';
  }

  function renderCustomerQuoteBuilder(quoteId, q, wo, lead, cust) {
    var vendorAmount = Math.round((parseFloat(q.price) || 0) * 100) / 100;
    cqCtx = { quoteId: quoteId, quote: q, vendorAmount: vendorAmount };
    var name = woCustomerName(wo) || (lead && lead.name) || (cust && cust.name) || "";
    var contact = (lead && lead.contact) || (cust && (cust.contact || [cust.phone, cust.email].filter(Boolean).join(" · "))) || "";
    var address = (wo && wo.address) || (lead && lead.address) || (cust && cust.address) || "";
    var service = (wo && (wo.category || wo.title)) || (lead && lead.service) || "";
    var firstLabel = (wo && (wo.category || wo.title)) || service || "";
    $("cqBody").innerHTML = '<h3 id="cqTitle">Build customer quote</h3>' +
      (cqWoMode
        ? '<div style="margin-bottom:14px"><label style="display:block">Vendor pay for this quote, total (internal only, the customer never sees it)' +
          '<input type="number" id="cq-vendor" min="0" step="0.01" inputmode="decimal" placeholder="0" value="' + (vendorAmount ? esc(vendorAmount) : "") + '" style="width:180px;margin-top:6px"></label>' +
          '<p class="sr-faint" style="margin-top:6px">Posted rate card, per visit: Small $50 · Medium $55 · Large $65. Enter the TOTAL for the whole quote (per visit x visits). Then set the customer price below.</p></div>'
        : '<p class="sr-faint" style="margin-bottom:14px">Vendor quote from ' + esc(q.vendorBusiness || "vendor") + ": <strong>" + esc(cqMoney(vendorAmount)) + "</strong>" +
          (q.duration ? " · " + esc(q.duration) : "") + ". Set the customer price below. The customer never sees the vendor number.</p>") +
      // v77: the vendor's job notes, price details, and the work order's
      // photos sit right here while staff price the job (Edwin, Oct 19).
      quoteOfficeInfoHtml(q, wo) +
      '<form id="cqForm" class="aform">' +
      '<div class="row2"><label>Customer name<input type="text" id="cq-name" value="' + esc(name) + '" required></label>' +
      '<label>Contact (phone · email)<input type="text" id="cq-contact" value="' + esc(contact) + '"></label></div>' +
      '<div class="row2"><label>Service address<input type="text" id="cq-address" value="' + esc(address) + '"></label>' +
      '<label>Service<input type="text" id="cq-service" value="' + esc(service) + '"></label></div>' +
      '<label style="margin-bottom:6px">Line items (what the customer sees)</label>' +
      '<div id="cq-items">' + cqItemRowHtml(firstLabel, vendorAmount) + "</div>" +
      '<button type="button" class="mini" id="cq-add-item">Add line</button>' +
      '<label style="margin:14px 0 6px">Optional add-ons <span style="font-weight:400;color:var(--m-faint,#999)">(the customer can add these on the sign page; not in the total unless they pick them)</span></label>' +
      '<div id="cq-addons"></div>' +
      '<button type="button" class="mini" id="cq-add-addon">Add add-on</button>' +
      '<div class="row2" style="margin-top:14px"><label>Commitment discount<select id="cq-commit">' + cqCommitmentOptions(0) + '</select></label>' +
      '<label>Discount % (optional)<input type="number" id="cq-disc" min="0" max="100" step="0.5" inputmode="decimal" placeholder="0"></label></div>' +
      '<div class="row2"><label>Tax county<select id="cq-county">' + cqCountyOptions("Custom") + '</select></label>' +
      '<label>Tax %<input type="number" id="cq-tax" min="0" max="100" step="0.25" inputmode="decimal" value="0"></label></div>' +
      '<p class="sr-faint" style="margin:4px 0 0">Pick a commitment term and the discount fills in: 12 months is 5% off, 6 months is 3% off the total. Tax is off by default: most PrimeGuard services are not taxed to the customer in Florida. If this one job does need tax, pick the county and the rate fills in (2026 Florida rates), or type any rate by hand.</p>' +
      '<div id="cq-math" style="margin:16px 0;padding:14px 16px;border:1px solid rgba(255,255,255,.1);border-radius:12px;font-size:.95rem"></div>' +
      // v128: Recommendations section, visually separate from the quote,
      // sitting under the total. Saved as `recommendations` on the quote
      // and rendered on the sign page below the customer's total.
      '<div style="margin:18px 0;padding:16px;border:1px solid rgba(201,162,39,.45);border-radius:12px;background:rgba(201,162,39,.06)">' +
      '<label style="margin:0 0 4px;font-size:1rem">Recommendations <span style="font-weight:400;color:var(--m-faint,#999)">(separate from the quote; the customer sees these below the total on the sign page)</span></label>' +
      '<p class="sr-faint" style="margin:0 0 10px">Not part of the quote total. Tap a standard recommendation to add it, then adjust the wording and price for this yard.</p>' +
      '<div id="cq-rec-presets" style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px">' +
      CQ_REC_PRESETS.map(function (p, i) { return '<button type="button" class="mini" data-cq-rec-preset="' + i + '">+ ' + esc(p.label) + '</button>'; }).join("") +
      '</div>' +
      '<div id="cq-recs"></div>' +
      '<button type="button" class="mini" id="cq-add-rec">Add recommendation</button>' +
      '</div>' +
      '<div class="row2"><label>Quote valid for<select id="cq-expiry"><option value="7">7 days</option><option value="14" selected>14 days</option><option value="30">30 days</option></select></label>' +
      '<label>Notes for the customer (optional)<input type="text" id="cq-notes" placeholder="Terms line shown on the quote"></label></div>' +
      '<p class="aerr hidden" id="cq-err"></p>' +
      '<div class="sr-actions"><button class="btn btn-gold" type="submit" id="cq-save">Create customer quote</button></div>' +
      "</form>";
    $("cqForm").addEventListener("submit", saveCustomerQuote);
    var cqVendorEl = $("cq-vendor");
    if (cqVendorEl) cqVendorEl.addEventListener("input", cqRecalc);
    ["cq-disc", "cq-tax"].forEach(function (id) { var el = $(id); if (el) el.addEventListener("input", cqRecalc); });
    cqWireCounty("cq-county", "cq-tax", cqRecalc);
    cqWireCommitment("cq-commit", "cq-disc", cqRecalc);
    $("cq-add-item").addEventListener("click", function () {
      var div = document.createElement("div");
      div.innerHTML = cqItemRowHtml("", "");
      var row = div.firstChild;
      $("cq-items").appendChild(row);
      var lbl = row.querySelector(".cq-item-label");
      if (lbl) lbl.focus();
      cqRecalc();
    });
    $("cq-add-addon").addEventListener("click", function () {
      var div = document.createElement("div");
      div.innerHTML = cqAddonRowHtml("", "");
      $("cq-addons").appendChild(div.firstChild);
    });
    $("cq-addons").addEventListener("click", function (e) {
      var b = e.target && e.target.closest ? e.target.closest("[data-cq-addon-remove]") : null;
      if (!b) return;
      var row = b.closest(".cq-addon");
      if (row) row.remove();
    });
    $("cq-items").addEventListener("input", cqRecalc);
    $("cq-items").addEventListener("click", function (e) {
      var b = e.target && e.target.closest ? e.target.closest("[data-cq-remove]") : null;
      if (!b) return;
      var row = b.closest(".cq-item");
      if (!row) return;
      if ($("cq-items").querySelectorAll(".cq-item").length > 1) row.remove();
      else { row.querySelector(".cq-item-label").value = ""; row.querySelector(".cq-item-amount").value = ""; row.querySelector(".cq-item-was").value = ""; }
      cqRecalc();
    });
    // Prefill optional add-ons from the vendor's on-site scan (Oct 19):
    // vendor prices land in the rows as the starting point; staff raise
    // them to customer prices before saving. Source: the quote's addons,
    // falling back to the work order's vendorAddons.
    (function () {
      var scan = (q && Array.isArray(q.addons) && q.addons.length) ? q.addons : ((wo && Array.isArray(wo.vendorAddons)) ? wo.vendorAddons : []);
      if (!scan.length) return;
      scan.forEach(function (a) {
        var div = document.createElement("div");
        div.innerHTML = cqAddonRowHtml(a.label || "", a.price != null ? a.price : (a.amount != null ? a.amount : ""));
        $("cq-addons").appendChild(div.firstChild);
      });
      var hint = document.createElement("p");
      hint.className = "sr-faint";
      hint.style.margin = "6px 0 0";
      hint.textContent = "Prefilled from the vendor's add-on scan at HIS prices. Raise each amount to the customer price before saving.";
      $("cq-addons").appendChild(hint);
    })();
    // v128: Recommendations wiring (presets, add, remove, prefill).
    function cqAppendRec(label, why, price) {
      var div = document.createElement("div");
      div.innerHTML = cqRecRowHtml(label || "", why || "", price || "");
      $("cq-recs").appendChild(div.firstChild);
    }
    $("cq-add-rec").addEventListener("click", function () {
      cqAppendRec("", "", "");
      var rows = $("cq-recs").querySelectorAll(".cq-rec-label");
      if (rows.length) rows[rows.length - 1].focus();
    });
    $("cq-rec-presets").addEventListener("click", function (e) {
      var b = e.target && e.target.closest ? e.target.closest("[data-cq-rec-preset]") : null;
      if (!b) return;
      var p = CQ_REC_PRESETS[parseInt(b.getAttribute("data-cq-rec-preset"), 10)];
      if (p) cqAppendRec(p.label, p.why, "");
    });
    $("cq-recs").addEventListener("click", function (e) {
      var b = e.target && e.target.closest ? e.target.closest("[data-cq-rec-remove]") : null;
      if (!b) return;
      var row = b.closest(".cq-rec");
      if (row) row.remove();
    });
    (function () {
      var saved = (q && Array.isArray(q.recommendations)) ? q.recommendations : [];
      saved.forEach(function (r) { if (r && r.label) cqAppendRec(r.label, r.why || "", r.price || ""); });
    })();
    cqRecalc();
  }

  function cqItemsTotal() {
    var total = 0;
    Array.prototype.forEach.call(document.querySelectorAll("#cq-items .cq-item"), function (row) {
      total += parseFloat(row.querySelector(".cq-item-amount").value) || 0;
    });
    return Math.round(total * 100) / 100;
  }
  // v132 (Edwin, Dec 7, 2026): tax follows the county. Combined
  // Florida rates for 2026 (state 6% + county surtax, FL Dept. of
  // Revenue Form DR-15DSS): Miami-Dade 7%, Broward 7%, Palm Beach
  // 6.5% (dropped from 7% on Jan 1, 2026), Collier 6%. Picking a
  // county fills the Tax %; typing a rate by hand flips the picker
  // to Custom. Rates change each Jan 1, recheck yearly.
  var CQ_TAX_COUNTIES = [["Miami-Dade", 7], ["Broward", 7], ["Palm Beach", 6.5], ["Collier", 6]];
  function cqCountyOptions(sel) {
    var out = CQ_TAX_COUNTIES.map(function (c) {
      return '<option value="' + c[0] + '"' + (sel === c[0] ? " selected" : "") + ">" + c[0] + " (" + c[1] + "%)</option>";
    }).join("");
    out += '<option value="Custom"' + (sel === "Custom" || !sel ? " selected" : "") + ">Custom rate</option>";
    return out;
  }
  function cqWireCounty(countyId, taxId, recalc) {
    var sel = $(countyId), tax = $(taxId);
    if (sel) sel.addEventListener("change", function () {
      var hit = CQ_TAX_COUNTIES.filter(function (c) { return c[0] === sel.value; })[0];
      if (hit && tax) { tax.value = hit[1]; recalc(); }
    });
    if (tax) tax.addEventListener("input", function () {
      var hit = CQ_TAX_COUNTIES.filter(function (c) { return c[0] === sel.value; })[0];
      if (hit && parseFloat(tax.value) !== hit[1]) sel.value = "Custom";
    });
  }
  // v136 (Edwin, Dec 7, 2026): commitment discount. Sign for a term
  // and the discount fills in: 12 months = 5% off, 6 months = 3% off,
  // taken off the TOTAL contract value, not per month; the monthly
  // autopay is the reduced amount. Example: $150/mo x 12 = $1,800,
  // 5% = $90 off, $1,710 total / $142.50 per month. Picking a term
  // sets the Discount %; typing a different discount by hand flips
  // the picker to Custom. The term is stored as commitmentMonths on
  // the quote so the sign page can say why the discount exists.
  var CQ_COMMITMENTS = [
    { months: 0, pct: 0, label: "No commitment" },
    { months: 6, pct: 3, label: "6 months — 3% off" },
    { months: 12, pct: 5, label: "12 months — 5% off" }
  ];
  function cqCommitmentOptions(sel) {
    var out = CQ_COMMITMENTS.map(function (c) {
      return '<option value="' + c.months + '"' + (Number(sel) === c.months ? " selected" : "") + ">" + c.label + "</option>";
    }).join("");
    out += '<option value="Custom"' + (sel === "Custom" ? " selected" : "") + ">Custom discount</option>";
    return out;
  }
  function cqWireCommitment(commitId, discId, recalc) {
    var sel = $(commitId), disc = $(discId);
    if (sel) sel.addEventListener("change", function () {
      var hit = null;
      CQ_COMMITMENTS.forEach(function (c) { if (String(c.months) === sel.value) hit = c; });
      if (hit && disc) { disc.value = hit.pct ? hit.pct : ""; recalc(); }
    });
    if (disc) disc.addEventListener("input", function () {
      var v = parseFloat(disc.value) || 0;
      var hit = null;
      CQ_COMMITMENTS.forEach(function (c) { if (c.months > 0 && c.pct === v) hit = c; });
      if (hit) sel.value = String(hit.months);
      else if (v > 0) sel.value = "Custom";
      else sel.value = "0";
    });
  }
  function cqCommitmentMonths(commitId) {
    var sel = $(commitId);
    if (!sel) return 0;
    var m = parseInt(sel.value, 10);
    return isNaN(m) ? 0 : m;
  }
  // v131 (Edwin, Dec 7, 2026): discount % and tax % on every quote.
  // subtotal = line items; discount comes off the subtotal; tax is
  // figured on the discounted amount; total = the out-the-door number
  // the customer pays. Margin is measured on the discounted amount
  // (tax is collected for the state, it is not PrimeGuard income).
  function cqComputeTotals(subtotal, discPct, taxRate) {
    var discAmt = Math.round(subtotal * (discPct || 0)) / 100;
    var afterDisc = Math.round((subtotal - discAmt) * 100) / 100;
    var taxAmt = Math.round(afterDisc * (taxRate || 0)) / 100;
    var grand = Math.round((afterDisc + taxAmt) * 100) / 100;
    return { subtotal: subtotal, discountAmount: discAmt, afterDiscount: afterDisc, taxAmount: taxAmt, total: grand };
  }
  function cqBreakdownHtml(t, discPct, taxRate, commitMonths) {
    var out = "Subtotal <strong>" + esc(cqMoney(t.subtotal)) + "</strong>";
    if (discPct > 0) out += " · Discount " + discPct + "%" + (commitMonths ? " (" + commitMonths + "-month commitment)" : "") + " <strong>-" + esc(cqMoney(t.discountAmount)) + "</strong>";
    if (taxRate > 0) out += " · Tax " + taxRate + "% <strong>" + esc(cqMoney(t.taxAmount)) + "</strong>";
    out += " · Total out the door <strong>" + esc(cqMoney(t.total)) + "</strong>";
    // v136: for a monthly plan, spell out what the commitment is worth
    // over the whole term, so staff quote the deal with confidence.
    // The monthly figure is the after-discount amount before tax.
    if (commitMonths && discPct > 0 && t.subtotal > 0) {
      var was = Math.round(t.subtotal * commitMonths * 100) / 100;
      var now = Math.round(t.afterDiscount * commitMonths * 100) / 100;
      var save = Math.round((was - now) * 100) / 100;
      out += '<div style="margin-top:8px">Monthly plan: <strong>' + esc(cqMoney(t.afterDiscount)) + '/mo</strong> × ' + commitMonths + ' = <strong>' + esc(cqMoney(now)) + '</strong> total (was ' + esc(cqMoney(was)) + ', you save ' + esc(cqMoney(save)) + ')</div>';
    }
    return out;
  }
  function cqRecalc() {
    var box = $("cq-math");
    if (!box || !cqCtx) return;
    var subtotal = cqItemsTotal();
    var discPct = Math.min(100, Math.max(0, parseFloat(($("cq-disc") || {}).value) || 0));
    var taxRate = Math.max(0, parseFloat(($("cq-tax") || {}).value) || 0);
    var t = cqComputeTotals(subtotal, discPct, taxRate);
    var vEl = $("cq-vendor");
    if (vEl) cqCtx.vendorAmount = Math.round((parseFloat(vEl.value) || 0) * 100) / 100;
    var vendor = cqCtx.vendorAmount || 0;
    var margin = Math.round((t.afterDiscount - vendor) * 100) / 100;
    var pct = t.afterDiscount > 0 ? Math.round((margin / t.afterDiscount) * 100) : 0;
    var warn = t.afterDiscount < vendor;
    box.innerHTML = (vEl ? "Vendor pay " : "Vendor quote ") + "<strong>" + esc(cqMoney(vendor)) + "</strong> · Your margin <strong" +
      (warn ? ' style="color:#ff9d9d"' : "") + ">" + esc(cqMoney(margin)) + " (" + pct + "%)</strong><br>" + cqBreakdownHtml(t, discPct, taxRate, cqCommitmentMonths("cq-commit")) +
      (warn ? '<div style="color:#ff9d9d;margin-top:6px;font-size:.88rem">Warning: the discounted price is below the vendor quote. PrimeGuard would lose money on this job.</div>' : "");
  }

  /* Create a tasks doc unless a matching one already exists. Dedupes on
     entityId + exact title; openOnly=true skips only when an OPEN task
     matches (follow-ups), false skips on any match (one-time notices).
     Resolves true when the task exists or was created, false on error. */
  function cqAddTaskOnce(title, details, dueKey, entityId, entityName, createdBy, openOnly) {
    return db.collection("tasks").where("entityId", "==", entityId).limit(50).get()
      .then(function (qs) {
        var dupe = false;
        qs.forEach(function (doc) {
          var t = doc.data();
          if (!t || t.title !== title) return;
          if (openOnly && t.done) return;
          dupe = true;
        });
        if (dupe) return true;
        return db.collection("tasks").add({
          title: title,
          details: details,
          dueDate: dueKey,
          assigneeEmail: "",
          entityType: "customer_quote",
          entityId: entityId,
          entityName: entityName || "",
          done: false,
          createdBy: createdBy || "",
          createdAt: firebase.firestore.FieldValue.serverTimestamp(),
          doneAt: null
        }).then(function () { return true; });
      })
      .catch(function () { return false; });
  }

  function cqCreateFollowUps(cqId, docData, todayKey) {
    var name = docData.customerName || "Customer";
    var total = cqMoney(docData.total);
    var sent = fmtFollowDate(todayKey);
    var exp = fmtFollowDate(docData.expiresAt);
    var d1 = "Day 2-3 follow-up on the " + total + " quote sent " + sent + ". Call or message, answer questions, note the reply on the customer record. Stop follow-ups if they reply or sign.";
    var d2 = "Final follow-up on the " + total + " quote sent " + sent + ". It expires " + exp + ". One last check-in: answer any questions and note the reply on the customer record. If they do not reply, let the quote expire and note the lead as cold.";
    return Promise.all([
      cqAddTaskOnce("Quote follow-up: " + name, d1, tkShiftKey(todayKey, 3), cqId, name, docData.createdBy, true),
      cqAddTaskOnce("Quote follow-up #2: " + name, d2, tkShiftKey(todayKey, 7), cqId, name, docData.createdBy, true)
    ]).catch(function () {});
  }

  function saveCustomerQuote(e) {
    e.preventDefault();
    if (!cqCtx) return;
    var err = $("cq-err"); err.classList.add("hidden");
    function fail(msg) { err.textContent = msg; err.classList.remove("hidden"); }
    var name = $("cq-name").value.trim();
    if (!name) { fail("Customer name is required."); return; }
    var items = [];
    Array.prototype.forEach.call(document.querySelectorAll("#cq-items .cq-item"), function (row) {
      var label = row.querySelector(".cq-item-label").value.trim();
      var amount = Math.round((parseFloat(row.querySelector(".cq-item-amount").value) || 0) * 100) / 100;
      var was = Math.round((parseFloat(row.querySelector(".cq-item-was").value) || 0) * 100) / 100;
      if (label || amount) { var it = { label: label || "Service", amount: amount }; if (was > amount) it.was = was; items.push(it); }
    });
    var addons = [];
    Array.prototype.forEach.call(document.querySelectorAll("#cq-addons .cq-addon"), function (row) {
      var label = row.querySelector(".cq-addon-label").value.trim();
      var amount = Math.round((parseFloat(row.querySelector(".cq-addon-amount").value) || 0) * 100) / 100;
      if (label && amount > 0) addons.push({ label: label, amount: amount });
    });
    // v128: recommendations ride along on the quote doc, separate from
    // items/addons and never counted in the total.
    var recommendations = [];
    Array.prototype.forEach.call(document.querySelectorAll("#cq-recs .cq-rec"), function (row) {
      var label = row.querySelector(".cq-rec-label").value.trim();
      var why = row.querySelector(".cq-rec-why").value.trim();
      var price = row.querySelector(".cq-rec-price").value.trim();
      if (label) recommendations.push({ label: label, why: why, price: price });
    });
    var subtotal = Math.round(items.reduce(function (s, it) { return s + it.amount; }, 0) * 100) / 100;
    var discPct = Math.min(100, Math.max(0, parseFloat($("cq-disc").value) || 0));
    var taxRate = Math.max(0, parseFloat($("cq-tax").value) || 0);
    var commitMonths = cqCommitmentMonths("cq-commit");
    var totals = cqComputeTotals(subtotal, discPct, taxRate);
    var total = totals.total;
    if (!items.length || subtotal <= 0) { fail("Add at least one line item with an amount."); return; }
    // v155: 0% tax is a valid save (see header). No tax check here.
    var contact = $("cq-contact").value.trim();
    var days = parseInt($("cq-expiry").value, 10) || 14;
    var todayKey = localDateKey(new Date());
    var vSave = $("cq-vendor");
    if (vSave) cqCtx.vendorAmount = Math.round((parseFloat(vSave.value) || 0) * 100) / 100;
    var docData = {
      vendorQuoteId: cqCtx.quoteId || null,
      workOrderId: cqCtx.quote.workOrderId || null,
      vendorId: cqCtx.quote.vendorId || null,
      vendorAmount: cqCtx.vendorAmount,
      items: items,
      addons: addons,
      recommendations: recommendations,
      subtotal: subtotal,
      discountPct: discPct,
      discountAmount: totals.discountAmount,
      commitmentMonths: commitMonths,
      taxCounty: ($("cq-county") || {}).value || "",
      taxRate: taxRate,
      taxAmount: totals.taxAmount,
      total: total,
      customerName: name,
      customerContact: contact,
      customerEmail: cqParseEmail(contact),
      address: $("cq-address").value.trim(),
      service: $("cq-service").value.trim(),
      notes: $("cq-notes").value.trim(),
      status: "sent",
      createdBy: me ? me.email : "",
      createdAt: firebase.firestore.FieldValue.serverTimestamp(),
      expiresAt: tkShiftKey(todayKey, days),
      signedName: null,
      signedAt: null,
      payChoice: null,
      notifiedSigned: false
    };
    var btn = $("cq-save"); btn.disabled = true; btn.textContent = "Creating…";
    db.collection("customer_quotes").add(docData).then(function (ref) {
      var newId = ref.id;
      var patch = cqCtx.quoteId
        ? db.collection("quotes").doc(cqCtx.quoteId).update({ customerQuoteId: newId }).catch(function () {})
        : Promise.resolve();
      var fus = cqCreateFollowUps(newId, docData, todayKey);
      return Promise.all([patch, fus]).then(function () { return newId; });
    }).then(function (newId) {
      logActivity("Built a customer quote for " + name);
      showCustomerQuoteShare(newId, docData);
      loadQuotes();
    }).catch(function (e2) {
      fail("Could not save: " + (e2.message || e2));
    }).finally(function () {
      var b2 = $("cq-save");
      if (b2) { b2.disabled = false; b2.textContent = "Create customer quote"; }
    });
  }

  function showCustomerQuoteShare(newId, docData) {
    var link = "https://primeguardmia.com/quote-sign.html?id=" + newId;
    var first = String(docData.customerName || "there").trim().split(/\s+/)[0] || "there";
    var subject = "Your PrimeGuard quote";
    var body = "Hi " + first + ",\n\n" +
      "Your PrimeGuard quote is ready: " + (docData.service || "your service") + " for " + cqMoney(docData.total) +
      ", valid until " + fmtFollowDate(docData.expiresAt) + ".\n\n" +
      "Review and sign here: " + link + "\n\n" +
      "You can pay in full, or put 20% down to schedule and pay the rest when the job is done.\n\n" +
      "Questions? Call us at (305) 930-1922.\n\n" +
      "PrimeGuard Preservation LLC";
    var mailto = "mailto:" + encodeURIComponent(docData.customerEmail || "") +
      "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
    $("cqBody").innerHTML = '<h3 id="cqTitle">Customer quote ready ✓</h3>' +
      '<p style="margin-top:8px">' + esc(docData.customerName) + " · " + esc(cqMoney(docData.total)) + " · valid until " + esc(fmtFollowDate(docData.expiresAt)) + "</p>" +
      '<label style="display:block;margin-top:14px;font-size:.85rem;color:var(--muted)">Sign link<input type="text" id="cq-link" readonly value="' + esc(link) + '" style="margin-top:6px;width:100%;padding:12px 14px;border-radius:10px;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.04);color:var(--text);font-size:.92rem;font-family:inherit"></label>' +
      '<div class="sr-actions" style="margin-top:14px">' +
      '<button class="btn btn-gold btn-sm" type="button" id="cq-copy">Copy link</button>' +
      '<a class="btn btn-ghost btn-sm" style="text-decoration:none" target="_blank" rel="noopener" href="' + esc(link) + '&preview=1">Preview</a>' +
      '<a class="btn btn-ghost btn-sm" href="' + esc(mailto) + '">Email to customer</a>' +
      '<button class="btn btn-ghost btn-sm" type="button" id="cq-done">Done</button></div>' +
      '<p class="sr-faint" style="margin-top:12px">Two follow-up tasks are on the Tasks page (day 3 and day 7). They close themselves if the customer signs.</p>';
    var copyBtn = $("cq-copy");
    copyBtn.addEventListener("click", function () {
      var inp = $("cq-link");
      function done() { copyBtn.textContent = "Copied ✓"; setTimeout(function () { copyBtn.textContent = "Copy link"; }, 2000); }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(inp.value).then(done).catch(function () {
          inp.select(); try { document.execCommand("copy"); } catch (e) {} done();
        });
      } else { inp.select(); try { document.execCommand("copy"); } catch (e) {} done(); }
    });
    $("cq-done").addEventListener("click", closeCustomerQuoteBuilder);
  }

  /* ----- Quote open tracking (v156) ----- */
  // quote-sign.js appends one create-only doc per customer view to
  // quote_opens ({ quoteId, at }); here they are aggregated per quote
  // into count / first / last and shown in cqDetailHtml, which the
  // Awaiting signature list and Contracts share. Everything here is
  // best-effort like the rest of this section: if the quote_opens
  // rules are not published yet the listener errors, the map stays
  // empty, and no opens line renders. A pending server timestamp
  // reads as 0 ms and is skipped until the server value lands and
  // the snapshot refires.
  var cqOpenStats = {};
  function cqOpenStatsLine(q, qid) {
    var st = qid ? cqOpenStats[qid] : null;
    if (st && st.count > 0) {
      var f = new Date(st.firstMs).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
      var l = new Date(st.lastMs).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
      return '<div class="q94-meta">Opened by customer ' + st.count + (st.count === 1 ? " time" : " times") +
        " · First " + esc(f) + " · Last " + esc(l) + "</div>";
    }
    if (q && q.status === "sent") return '<div class="q94-meta">Not opened yet</div>';
    return "";
  }
  function loadQuoteOpens() {
    liveOn("cqopens", db.collection("quote_opens").orderBy("at", "asc").limit(2000), function (qs) {
      var next = {};
      qs.forEach(function (d) {
        var o = d.data() || {};
        var ms = tsMs(o.at);
        if (!o.quoteId || !ms) return;
        var cur = next[o.quoteId] || (next[o.quoteId] = { count: 0, firstMs: ms, lastMs: ms });
        cur.count++;
        if (ms < cur.firstMs) cur.firstMs = ms;
        if (ms > cur.lastMs) cur.lastMs = ms;
      });
      var changed = JSON.stringify(next) !== JSON.stringify(cqOpenStats);
      cqOpenStats = next;
      if (changed) {
        renderAwaitingQuoteList();
        if (typeof renderContracts === "function") renderContracts();
      }
    }, function () {});
  }

  /* ----- Signed customer quotes: list + signature side effects ----- */
  // Runs inside loadQuotes. Everything here is best-effort: failures are
  // swallowed so the vendor quote review flow is never disturbed (and so
  // the section stays quiet until the customer_quotes rules publish).
  // v97: full customer-quote detail for the call views (Natasha,
  // Oct 26): she opens a quote mid-call and needs more than the
  // service name and a total. Renders ONLY what the doc stores:
  // every line item with its price, the optional add-ons (not in
  // the total; the customer picks them on the sign page), what is
  // due at signing (the full due amount, or the 20% deposit the
  // sign page offers, computed the same way quote-sign.js does),
  // phone + address, and the quote's own terms text, which is
  // where the financing (Klarna) total lives on quotes that carry
  // one. No financing field exists on the doc, so none is shown
  // apart from that text. Quotes with no items fall back to the
  // total alone; nothing is invented. Shared by the Awaiting
  // signature list and the Contracts tab.
  function cqDetailHtml(q, qid) {
    if (!q) return "";
    var out = "";
    var items = Array.isArray(q.items) ? q.items.filter(function (it) { return it && (it.label || Number(it.amount)); }) : [];
    if (items.length) {
      out += '<div class="q94-label">Line items (what the customer sees)</div>' + items.map(function (it) {
        return '<div style="display:flex;gap:8px;justify-content:space-between;margin-top:3px"><span>' + esc(it.label || "Service") +
          '</span><strong style="flex:none">' + esc(cqMoney(it.amount)) + "</strong></div>";
      }).join("");
    }
    var addons = Array.isArray(q.addons) ? q.addons.filter(function (a) { return a && (a.label || Number(a.amount)); }) : [];
    if (addons.length) {
      out += '<div class="q94-label">Optional add-ons (not in the total)</div>' + addons.map(function (a) {
        return '<div style="display:flex;gap:8px;justify-content:space-between;margin-top:3px"><span>' + esc(a.label || "Add-on") +
          '</span><strong style="flex:none">' + esc(cqMoney(a.amount)) + "</strong></div>";
      }).join("") +
      '<div style="font-size:.82rem;color:var(--muted);margin-top:2px">The customer can add these on the sign page.</div>';
    }
    var total = Number(q.total) || 0;
    var dueStored = Number(q.amountDueNow) || 0;
    var payBits = [];
    if (total > 0) payBits.push("Total <strong>" + esc(cqMoney(total)) + "</strong>");
    if (q.status === "signed") {
      payBits.push(q.payChoice === "deposit20" ? "Plan: 20% deposit" : "Plan: full payment");
      if (q.paidAt) payBits.push("Paid");
      else if (dueStored > 0) payBits.push("Due now <strong>" + esc(cqMoney(dueStored)) + "</strong>");
    } else if (total > 0) {
      var dueFull = dueStored > 0 ? dueStored : total;
      payBits.push("Due at signing <strong>" + esc(cqMoney(dueFull)) + "</strong>");
      var dep = Math.round(total * 0.2);
      if (dep > 0 && dep < dueFull) payBits.push("or start with a 20% deposit of <strong>" + esc(cqMoney(dep)) + "</strong>");
    }
    if (payBits.length) out += '<div style="margin-top:8px">' + payBits.join(" · ") + "</div>";
    var contactBits = [];
    if (q.customerContact) contactBits.push(esc(q.customerContact));
    if (q.address) contactBits.push(esc(q.address));
    if (contactBits.length) out += '<div class="q94-meta">' + contactBits.join(" · ") + "</div>";
    var notes = q.notes ? String(q.notes).trim() : "";
    if (notes) {
      out += '<div class="q94-label">Quote terms (as sent to the customer)</div><div class="q94-full">' + esc(notes).replace(/\n/g, "<br>") + "</div>";
    }
    var opensLine = cqOpenStatsLine(q, qid);
    if (opensLine) out += opensLine;
    if (!out) out = '<div class="q94-full">Total <strong>' + esc(cqMoney(total)) + "</strong></div>";
    return out;
  }
  // v129 (Edwin, Dec 7, 2026): manual price editing on an EXISTING
  // customer quote. The awaiting list gets an "Edit prices" button that
  // opens the quote in the builder modal with every line item, add-on,
  // recommendation and the notes prefilled. Saving updates the SAME
  // quote doc, total recomputed from the line items, so the customer
  // sees the corrected numbers on the same sign link. Before this,
  // prices on a sent quote could not be changed at all without
  // building a brand-new quote.
  function openQuoteEditor(cqId) {
    var row = null;
    for (var i = 0; i < cqAwaitingRows.length; i++) { if (cqAwaitingRows[i].id === cqId) { row = cqAwaitingRows[i]; break; } }
    if (!row) return;
    var q = row.q;
    cqCtx = null; cqWoMode = false;
    $("cqBody").innerHTML = '<h3 id="cqTitle">Edit quote: ' + esc(q.customerName || "Customer") + '</h3>' +
      '<p class="sr-faint" style="margin-bottom:14px">Change any price or line, then save. The total updates from the line items, and the customer sees the changes on the same sign link.</p>' +
      '<form id="cqEditForm" class="aform">' +
      '<div class="row2"><label>Customer name<input type="text" id="ce-name" value="' + esc(q.customerName || "") + '" required></label>' +
      '<label>Contact (phone · email)<input type="text" id="ce-contact" value="' + esc(q.customerContact || "") + '"></label></div>' +
      '<div class="row2"><label>Service address<input type="text" id="ce-address" value="' + esc(q.address || "") + '"></label>' +
      '<label>Service<input type="text" id="ce-service" value="' + esc(q.service || "") + '"></label></div>' +
      '<label style="margin-bottom:6px">Line items (what the customer sees)</label>' +
      '<div id="ce-items"></div>' +
      '<button type="button" class="mini" id="ce-add-item">Add line</button>' +
      '<label style="margin:14px 0 6px">Optional add-ons <span style="font-weight:400;color:var(--m-faint,#999)">(the customer can add these on the sign page; not in the total unless they pick them)</span></label>' +
      '<div id="ce-addons"></div>' +
      '<button type="button" class="mini" id="ce-add-addon">Add add-on</button>' +
      '<div class="row2" style="margin-top:14px"><label>Commitment discount<select id="ce-commit">' + cqCommitmentOptions(q.commitmentMonths || 0) + '</select></label>' +
      '<label>Discount % (optional)<input type="number" id="ce-disc" min="0" max="100" step="0.5" inputmode="decimal" placeholder="0" value="' + (q.discountPct ? esc(q.discountPct) : "") + '"></label></div>' +
      '<div class="row2"><label>Tax county<select id="ce-county">' + cqCountyOptions(q.taxCounty || "Custom") + '</select></label>' +
      '<label>Tax %<input type="number" id="ce-tax" min="0" max="100" step="0.25" inputmode="decimal" value="' + (q.taxRate != null ? esc(q.taxRate) : "0") + '"></label></div>' +
      '<p class="sr-faint" style="margin:4px 0 0">Pick a commitment term and the discount fills in: 12 months is 5% off, 6 months is 3% off the total. Tax shows what is saved on this quote. Set it to 0 to remove tax: most PrimeGuard services are not taxed to the customer in Florida. To add tax, pick the county and the rate fills in (2026 Florida rates), or type any rate by hand.</p>' +
      '<div id="ce-math" style="margin:16px 0;padding:14px 16px;border:1px solid rgba(255,255,255,.1);border-radius:12px;font-size:.95rem"></div>' +
      '<div style="margin:18px 0;padding:16px;border:1px solid rgba(201,162,39,.45);border-radius:12px;background:rgba(201,162,39,.06)">' +
      '<label style="margin:0 0 4px;font-size:1rem">Recommendations <span style="font-weight:400;color:var(--m-faint,#999)">(separate from the quote; the customer sees these below the total on the sign page)</span></label>' +
      '<div id="ce-rec-presets" style="display:flex;flex-wrap:wrap;gap:6px;margin:8px 0 10px">' +
      CQ_REC_PRESETS.map(function (p, i) { return '<button type="button" class="mini" data-cq-rec-preset="' + i + '">+ ' + esc(p.label) + '</button>'; }).join("") +
      '</div>' +
      '<div id="ce-recs"></div>' +
      '<button type="button" class="mini" id="ce-add-rec">Add recommendation</button>' +
      '</div>' +
      '<label style="margin:6px 0 6px">Notes for the customer (optional)<input type="text" id="ce-notes" value="' + esc(q.notes || "") + '"></label>' +
      '<p class="aerr hidden" id="ce-err"></p>' +
      '<div class="sr-actions"><button class="btn btn-gold" type="submit" id="ce-save">Save changes</button>' +
      '<button class="btn" type="button" id="ce-cancel">Cancel</button></div>' +
      '</form>';
    $("cqModal").classList.remove("hidden");
    document.body.style.overflow = "hidden";
    function ceAppend(containerId, html) {
      var d = document.createElement("div");
      d.innerHTML = html;
      $(containerId).appendChild(d.firstChild);
    }
    function ceRecalc() {
      var subtotal = 0;
      Array.prototype.forEach.call(document.querySelectorAll("#ce-items .cq-item"), function (r) {
        subtotal += parseFloat(r.querySelector(".cq-item-amount").value) || 0;
      });
      subtotal = Math.round(subtotal * 100) / 100;
      var discPct = Math.min(100, Math.max(0, parseFloat($("ce-disc").value) || 0));
      var taxRate = Math.max(0, parseFloat($("ce-tax").value) || 0);
      var t = cqComputeTotals(subtotal, discPct, taxRate);
      $("ce-math").innerHTML = cqBreakdownHtml(t, discPct, taxRate, cqCommitmentMonths("ce-commit")) + ' <span style="color:var(--m-faint,#999)">(add-ons and recommendations are not in the total)</span>';
    }
    ["ce-disc", "ce-tax"].forEach(function (id) { var el = $(id); if (el) el.addEventListener("input", ceRecalc); });
    cqWireCounty("ce-county", "ce-tax", ceRecalc);
    cqWireCommitment("ce-commit", "ce-disc", ceRecalc);
    var startItems = (Array.isArray(q.items) && q.items.length) ? q.items : [{ label: q.service || "Service", amount: q.total || "" }];
    startItems.forEach(function (it) { ceAppend("ce-items", cqItemRowHtml(it.label || "", it.amount != null ? it.amount : "", it.was != null ? it.was : "")); });
    (Array.isArray(q.addons) ? q.addons : []).forEach(function (a) { ceAppend("ce-addons", cqAddonRowHtml(a.label || "", a.amount != null ? a.amount : "")); });
    (Array.isArray(q.recommendations) ? q.recommendations : []).forEach(function (r) { if (r && r.label) ceAppend("ce-recs", cqRecRowHtml(r.label, r.why || "", r.price || "")); });
    $("ce-add-item").addEventListener("click", function () { ceAppend("ce-items", cqItemRowHtml("", "")); ceRecalc(); });
    $("ce-add-addon").addEventListener("click", function () { ceAppend("ce-addons", cqAddonRowHtml("", "")); });
    $("ce-add-rec").addEventListener("click", function () { ceAppend("ce-recs", cqRecRowHtml("", "", "")); });
    $("ce-rec-presets").addEventListener("click", function (e) {
      var b = e.target && e.target.closest ? e.target.closest("[data-cq-rec-preset]") : null;
      if (!b) return;
      var p = CQ_REC_PRESETS[parseInt(b.getAttribute("data-cq-rec-preset"), 10)];
      if (p) ceAppend("ce-recs", cqRecRowHtml(p.label, p.why, ""));
    });
    $("ce-items").addEventListener("input", ceRecalc);
    $("ce-items").addEventListener("click", function (e) {
      var b = e.target && e.target.closest ? e.target.closest("[data-cq-remove]") : null;
      if (!b) return;
      var r = b.closest(".cq-item");
      if (!r) return;
      if ($("ce-items").querySelectorAll(".cq-item").length > 1) r.remove();
      else { r.querySelector(".cq-item-label").value = ""; r.querySelector(".cq-item-amount").value = ""; r.querySelector(".cq-item-was").value = ""; }
      ceRecalc();
    });
    $("ce-addons").addEventListener("click", function (e) {
      var b = e.target && e.target.closest ? e.target.closest("[data-cq-addon-remove]") : null;
      if (!b) return;
      var r = b.closest(".cq-addon");
      if (r) r.remove();
    });
    $("ce-recs").addEventListener("click", function (e) {
      var b = e.target && e.target.closest ? e.target.closest("[data-cq-rec-remove]") : null;
      if (!b) return;
      var r = b.closest(".cq-rec");
      if (r) r.remove();
    });
    $("ce-cancel").addEventListener("click", closeCustomerQuoteBuilder);
    $("cqEditForm").addEventListener("submit", function (e) { saveQuoteEdits(e, cqId); });
    ceRecalc();
  }

  function saveQuoteEdits(e, cqId) {
    e.preventDefault();
    var err = $("ce-err"); err.classList.add("hidden");
    function fail(msg) { err.textContent = msg; err.classList.remove("hidden"); }
    var name = $("ce-name").value.trim();
    if (!name) { fail("Customer name is required."); return; }
    var items = [];
    Array.prototype.forEach.call(document.querySelectorAll("#ce-items .cq-item"), function (row) {
      var label = row.querySelector(".cq-item-label").value.trim();
      var amount = Math.round((parseFloat(row.querySelector(".cq-item-amount").value) || 0) * 100) / 100;
      var was = Math.round((parseFloat(row.querySelector(".cq-item-was").value) || 0) * 100) / 100;
      if (label || amount) { var it = { label: label || "Service", amount: amount }; if (was > amount) it.was = was; items.push(it); }
    });
    var addons = [];
    Array.prototype.forEach.call(document.querySelectorAll("#ce-addons .cq-addon"), function (row) {
      var label = row.querySelector(".cq-addon-label").value.trim();
      var amount = Math.round((parseFloat(row.querySelector(".cq-addon-amount").value) || 0) * 100) / 100;
      if (label && amount > 0) addons.push({ label: label, amount: amount });
    });
    var recommendations = [];
    Array.prototype.forEach.call(document.querySelectorAll("#ce-recs .cq-rec"), function (row) {
      var label = row.querySelector(".cq-rec-label").value.trim();
      var why = row.querySelector(".cq-rec-why").value.trim();
      var price = row.querySelector(".cq-rec-price").value.trim();
      if (label) recommendations.push({ label: label, why: why, price: price });
    });
    var subtotal = Math.round(items.reduce(function (s, it) { return s + it.amount; }, 0) * 100) / 100;
    var discPct = Math.min(100, Math.max(0, parseFloat($("ce-disc").value) || 0));
    var taxRate = Math.max(0, parseFloat($("ce-tax").value) || 0);
    var commitMonths = cqCommitmentMonths("ce-commit");
    var totals = cqComputeTotals(subtotal, discPct, taxRate);
    var total = totals.total;
    if (!items.length || subtotal <= 0) { fail("Add at least one line item with an amount."); return; }
    // v155: 0% tax is a valid save (see header). No tax check here.
    var contact = $("ce-contact").value.trim();
    var patch = {
      customerName: name,
      customerContact: contact,
      customerEmail: cqParseEmail(contact),
      address: $("ce-address").value.trim(),
      service: $("ce-service").value.trim(),
      items: items,
      addons: addons,
      recommendations: recommendations,
      subtotal: subtotal,
      discountPct: discPct,
      discountAmount: totals.discountAmount,
      commitmentMonths: commitMonths,
      taxCounty: ($("ce-county") || {}).value || "",
      taxRate: taxRate,
      taxAmount: totals.taxAmount,
      total: total,
      notes: $("ce-notes").value.trim()
    };
    var btn = $("ce-save"); btn.disabled = true; btn.textContent = "Saving…";
    db.collection("customer_quotes").doc(cqId).update(patch).then(function () {
      logActivity("Edited quote prices for " + name);
      closeCustomerQuoteBuilder();
      if (typeof renderAwaitingQuoteList === "function") renderAwaitingQuoteList();
    }).catch(function (e2) {
      fail("Could not save: " + (e2.message || e2));
    }).finally(function () {
      var b2 = $("ce-save");
      if (b2) { b2.disabled = false; b2.textContent = "Save changes"; }
    });
  }

  function renderAwaitingQuoteList() {
    var pbox = $("ad-cq-pending-list");
    if (!pbox) return;
    if (!cqAwaitingRows.length) {
      pbox.innerHTML = '<p style="color:var(--faint)">No customer quotes waiting on a signature right now.</p>';
      return;
    }
    // v110: order the awaiting list by Edwin's sort pick (ad-cq-sort,
    // persisted in pgCqSort); "expires" puts the soonest expiry first
    // and quotes with no expiry date last.
    var cqRows = cqAwaitingRows.slice();
    // v123: tab search narrows the awaiting list in memory.
    if (pgListSearch.awaiting.trim()) {
      cqRows = cqRows.filter(function (it) { var q = it.q; return pgSearchOk(pgListSearch.awaiting, [q.customerName, q.service, q.customerEmail, q.customerContact, q.address, q.status]); });
      if (!cqRows.length) { pbox.innerHTML = pgSearchEmptyMsg("awaiting quotes", pgListSearch.awaiting); return; }
    }
    cqRows.sort(function (a, b) {
      function cqNewestFirst(x, y) { return tsMs(y.q.createdAt) - tsMs(x.q.createdAt); }
      if (cqSort === "oldest") return -cqNewestFirst(a, b);
      if (cqSort === "amount-desc" || cqSort === "amount-asc") {
        var ta = Number(a.q.total) || 0, tb = Number(b.q.total) || 0;
        if (ta !== tb) return cqSort === "amount-desc" ? tb - ta : ta - tb;
        return cqNewestFirst(a, b);
      }
      if (cqSort === "name") {
        var ca = String(a.q.customerName || "").toLowerCase(), cb = String(b.q.customerName || "").toLowerCase();
        if (ca !== cb) return ca < cb ? -1 : 1;
        return cqNewestFirst(a, b);
      }
      if (cqSort === "expires") {
        var ea = tsMs(a.q.expiresAt) || Infinity, eb = tsMs(b.q.expiresAt) || Infinity;
        if (ea !== eb) return ea - eb;
        return cqNewestFirst(a, b);
      }
      return cqNewestFirst(a, b); // "newest" (default) and any unknown value
    });
    pbox.innerHTML = "";
    var cqBar = pgSortBar("ad-cq-sort", "Sort awaiting quotes", CQ_SORTS, cqSort);
    pbox.appendChild(cqBar);
    var cqSortSel = cqBar.querySelector("#ad-cq-sort");
    if (cqSortSel) cqSortSel.addEventListener("change", function () {
      cqSort = cqSortSel.value || "newest";
      try { localStorage.setItem("pgCqSort", cqSort); } catch (e) {}
      renderAwaitingQuoteList();
    });
    cqRows.forEach(function (it) {
      var q = it.q;
      var open = q94OpenCustomerQuoteId === it.id;
      var sdMs = tsMs(q.createdAt);
      var sd = sdMs ? new Date(sdMs).toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" }) : "";
      var exMs = tsMs(q.expiresAt);
      var ex = exMs ? new Date(exMs).toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" }) : "";
      var link = "https://primeguardmia.com/quote-sign.html?id=" + it.id;
      var isPrepared = q.status === "prepared";
      var statusPill = isPrepared ? '<span class="pill p-pend">Not sent yet</span>' : '<span class="pill p-pend">Awaiting</span>';
      var detailPill = isPrepared ? '<span class="pill p-pend">Prepared · not sent yet</span>' : '<span class="pill p-pend">Awaiting signature</span>';
      var statusText = isPrepared ? "Prepared, not sent yet" : "Awaiting signature";
      var metaBits = [];
      if (sd) metaBits.push((isPrepared ? "Created " : "Sent ") + esc(sd));
      if (ex) metaBits.push("Expires " + esc(ex));
      if (q.customerEmail) metaBits.push(esc(q.customerEmail));
      if (typeof q.marketingOptIn === "boolean") metaBits.push("Marketing: " + (q.marketingOptIn ? "Yes" : "No"));
      var item = document.createElement("div");
      item.className = "q94-item" + (open ? " open" : "");
      item.innerHTML = q94HeadHtml(
          "customer", it.id, cqMoney(q.total),
          q.customerName || "Customer", q.service || "",
          statusPill, open) +
        (open ? '<div class="q94-detail">' +
          '<div class="q94-detail-top">' + detailPill + '</div>' +
          (q.service ? '<div class="q94-label">Service</div><div class="q94-full">' + esc(q.service).replace(/\n/g, "<br>") + '</div>' : "") +
          cqDetailHtml(q, it.id) +
          (metaBits.length ? '<div class="q94-meta">' + metaBits.join(" · ") + '</div>' : "") +
          '<div class="q94-actions"><button type="button" class="mini" data-cqcopylink="' + esc(link) + '">Copy sign link</button>' +
          '<a class="mini" style="text-decoration:none" target="_blank" rel="noopener" href="' + esc(link) + '&preview=1">Preview</a>' +
          (vdCanEdit() ? '<button type="button" class="mini" data-cqedit="' + it.id + '">Edit prices</button>' : "") +
          (vdCanEdit() ? '<button type="button" class="mini" style="border-color:#2e7d32;color:#9e9" data-cqsign="' + it.id + '">Mark signed</button>' : "") +
          (vdCanEdit() ? '<button type="button" class="mini" style="border-color:#a33;color:#e88" data-cqdel="' + it.id + '">Delete</button>' : "") +
          '<span class="q94-status-text">' + statusText + '</span></div>' +
        '</div>' : "");
      pbox.appendChild(item);
    });
    pbox.querySelectorAll("[data-cqcopylink]").forEach(function (b) {
      b.addEventListener("click", function () {
        var link = b.getAttribute("data-cqcopylink");
        function done() { b.textContent = "Copied \u2713"; setTimeout(function () { b.textContent = "Copy sign link"; }, 2000); }
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(link).then(done).catch(done);
        else done();
      });
    });
    pbox.querySelectorAll("[data-cqedit]").forEach(function (b) {
      b.addEventListener("click", function () { openQuoteEditor(b.getAttribute("data-cqedit")); });
    });
  }
  function markCustomerQuoteSigned(id) {
    // v137 (Edwin, Dec 7, 2026): manual override for Awaiting signature.
    // When a customer signs outside the link (in person, on paper, or the
    // live list did not clear a duplicate), staff can mark the quote
    // signed here. It moves to Contracts through the same listener and
    // cqHandleSigned side effects as a real online signing.
    if (!vdCanEdit()) return;
    var row = null;
    for (var i = 0; i < cqAwaitingRows.length; i++) if (cqAwaitingRows[i].id === id) { row = cqAwaitingRows[i]; break; }
    if (!row) return;
    var q = row.q || {};
    var name = q.customerName || "this customer";
    var signer = prompt("Who signed the agreement for " + name + "? Type their full name:", q.customerName || "");
    if (signer === null) return;
    signer = String(signer || "").trim() || name;
    if (!confirm("Mark the quote for " + name + " (" + (cqMoney(q.total) || "no total") + ") as signed by " + signer + "? It will leave Awaiting signature and move to Contracts.")) return;
    db.collection("customer_quotes").doc(id).update({
      status: "signed",
      signedName: signer,
      signedAt: firebase.firestore.FieldValue.serverTimestamp(),
      signedVia: "manual-dashboard",
      updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    }).then(function () {
      logActivity("Manually marked quote signed: " + name);
      loadCustomerQuotes();
    }).catch(function (e) { alert("Could not mark signed: " + (e.message || e)); });
  }
  function deleteCustomerQuote(id) {
    // v116 (Edwin, Nov 30, 2026): Natasha (staff) must be able to delete
    // quotes sitting in Awaiting signature (status sent / prepared), the
    // same staff delete power v115 gave her on leads and customers. The
    // Firestore rules already allow staff writes on customer_quotes; the
    // awaiting list simply had no Delete button. Signed quotes are NOT
    // deletable here.
    if (!vdCanEdit()) return;
    var name = "this quote", amt = "";
    for (var i = 0; i < cqAwaitingRows.length; i++) {
      if (cqAwaitingRows[i].id === id) {
        name = cqAwaitingRows[i].q.customerName || name;
        amt = cqMoney(cqAwaitingRows[i].q.total) || "";
        break;
      }
    }
    if (!confirm("Delete the awaiting-signature quote for " + name + (amt ? " (" + amt + ")" : "") + "? This cannot be undone.")) return;
    db.collection("customer_quotes").doc(id).delete().then(function () {
      // Dec 12, 2026 (Edwin): the quote's auto follow-up tasks
      // (collection tasks, entityType "customer_quote", entityId equal
      // to this quote) are deleted with the quote, otherwise staff
      // keep getting follow-up reminders for a quote that no longer
      // exists. Cleanup failures never block the deletion itself.
      db.collection("tasks").where("entityId", "==", id).get().then(function (qs) {
        var jobs = [];
        qs.forEach(function (td) {
          var t = td.data() || {};
          if (t.entityType === "customer_quote") jobs.push(td.ref.delete().catch(function () {}));
        });
        return Promise.all(jobs).then(function () { return jobs.length; });
      }).catch(function () { return 0; }).then(function (removed) {
        logActivity("Deleted awaiting quote: " + name + (removed ? " (and " + removed + " linked follow-up task" + (removed === 1 ? "" : "s") + ")" : ""));
        loadCustomerQuotes();
      });
    }).catch(function (e) { alert("Could not delete quote: " + (e.message || e)); });
  }
  function loadCustomerQuotes() {
    loadQuoteOpens();
    var box = $("ad-cq-signed-list");
    liveOn("cq", db.collection("customer_quotes").orderBy("createdAt", "desc").limit(50), function (qs) {
        var signed = [], awaiting = [];
        qs.forEach(function (d) {
          var q = d.data();
          if (q && q.status === "signed") signed.push({ id: d.id, q: q });
          // v97: "prepared" quotes join the awaiting list too (labeled
          // "Not sent yet"); before this they surfaced nowhere, so a
          // built-but-unsent quote was invisible during calls.
          else if (q && (q.status === "sent" || q.status === "prepared")) awaiting.push({ id: d.id, q: q });
        });
        // v81: share signed ids with Quotes to Review so finished
        // vendor quotes clear off that list, then re-render it.
        cqSignedIds = {};
        signed.forEach(function (it) { cqSignedIds[it.id] = true; });
        if (typeof window.pgRenderQuoteList === "function") window.pgRenderQuoteList();
        cqAwaitingRows = awaiting;
        if (typeof window.pgQuotesBadgeUpdate === "function") window.pgQuotesBadgeUpdate();
        renderAwaitingQuoteList();
        signed.forEach(function (it) { cqHandleSigned(it.id, it.q); });
      },
      function () {});
  }

  function cqHandleSigned(cqId, q) {
    try {
      if (!cqId || !q) return;
      // A signed quote closes its own follow-up sequence.
      db.collection("tasks").where("entityId", "==", cqId).limit(50).get()
        .then(function (qs) {
          qs.forEach(function (doc) {
            var t = doc.data();
            if (t && !t.done && typeof t.title === "string" && t.title.indexOf("Quote follow-up") === 0) {
              doc.ref.update({
                done: true,
                doneAt: firebase.firestore.FieldValue.serverTimestamp(),
                updatedAt: firebase.firestore.FieldValue.serverTimestamp()
              }).catch(function () {});
            }
          });
        })
        .catch(function () {});
      if (q.notifiedSigned) return;
      var total = Number(q.total) || 0;
      var dueNow = q.payChoice === "deposit20"
        ? (Number(q.amountDueNow) || Math.round(total * 0.2))
        : total;
      var choiceLabel = q.payChoice === "deposit20" ? "20% deposit" : "Full payment";
      var title = "Collect payment: " + (q.customerName || "Customer") + " — " + cqMoney(dueNow) + " (" + choiceLabel + ")";
      var details = (q.customerName || "The customer") + " signed the " + cqMoney(total) + " quote and chose " +
        (q.payChoice === "deposit20" ? "the 20% deposit" : "full payment") + ". Amount to collect now: " + cqMoney(dueNow) +
        ". Send the secure Stripe payment link for that amount, confirm the payment landed, then schedule the job and send the work order to the vendor.";
      cqAddTaskOnce(title, details, localDateKey(new Date()), cqId, q.customerName || "", "System (quote signed)", false)
        .then(function (ok) {
          if (ok) return db.collection("customer_quotes").doc(cqId).update({ notifiedSigned: true });
        })
        .catch(function () {});
    } catch (e) {}
  }

  /* ----- Recurring Plans tab (v114, Natasha via Ava, 2026-11-25) -----
     Recurring work gets its own tab, separate from one-time quote
     requests, so recurring jobs never get buried. A plan row is built
     per customer from (a) work orders that carry a cadence or a
     planAnchor (the portal's recurring plans), or whose title/details
     say recurring, and (b) signed customer quotes whose service is
     weekly, biweekly, monthly, or recurring. Each row shows the plan
     and frequency, the next visit date, the crew assigned, the pay
     (customer per visit plus crew pay when on file), and whether the
     last visit is done. */
  var rpWoSnap = null, rpCqSnap = null;
  function loadRecurringPlans() {
    var box = $("ad-recurring-list");
    if (!box) return;
    rpBindDateChange();
    liveOn("recplans-wo", db.collection("work_orders").orderBy("createdAt", "desc").limit(300), function (qs) { rpWoSnap = qs; renderRecurringPlans(); },
      function () { box.innerHTML = '<p style="color:var(--faint)">Recurring plans could not load just now.</p>'; });
    liveOn("recplans-cq", db.collection("customer_quotes").orderBy("createdAt", "desc").limit(100), function (qs) { rpCqSnap = qs; renderRecurringPlans(); },
      function () {});
  }
  function rpIsRecurringWo(w) {
    if (!w) return false;
    if (w.cadence || w.planAnchor || w.recurring === true) return true;
    return /recurring|biweekly|bi-weekly|weekly plan|monthly plan/i.test(String(w.title || "") + " " + String(w.details || ""));
  }
  /* v125 (Edwin, Dec 6, 2026): there was no way to move a customer
     INTO Recurring Plans from the dashboard (Ava had to hand-create
     plan work orders through the agent channel), and a plan whose
     work order had no customerName showed as "Customer" with no way
     to fix the name. v125 adds (a) an "Add a customer to Recurring
     Plans" panel at the top of the tab: pick any customer (CRM
     customers plus signed quotes), pick a frequency and the visit
     dates, and it creates the plan work order in the same shape the
     portal plans use; and (b) a Customer name field inside each
     opened plan that saves to the plan's work order (and its signed
     quote) so a wrong or missing name can be corrected in place. */
  var rpAddCandidates = [];
  var rpAddCustPromise = null;
  function rpRenderAddPanel() {
    var panel = $("ad-recurring-add");
    if (!panel) return;
    if (panel.contains(document.activeElement) && document.activeElement !== document.body) return;
    if (!rpAddCustPromise) {
      rpAddCustPromise = db.collection("customers").limit(300).get().then(function (cs) {
        var out = [];
        cs.forEach(function (cd) { var c = cd.data() || {}; out.push({ id: cd.id, name: c.name || "", address: c.address || "", email: c.email || "", phone: c.phone || "" }); });
        return out;
      }).catch(function () { return []; });
    }
    rpAddCustPromise.then(function (custs) {
      var byName = {};
      function candIn(name) {
        var key = String(name || "").trim().toLowerCase();
        if (!key) return null;
        if (!byName[key]) byName[key] = { name: String(name).trim(), customerId: "", address: "", email: "", phone: "", quoteId: "", quoteHidden: false };
        return byName[key];
      }
      custs.forEach(function (c) {
        var cd = candIn(c.name);
        if (!cd) return;
        cd.customerId = c.id;
        if (c.address) cd.address = c.address;
        if (c.email) cd.email = c.email;
        if (c.phone) cd.phone = c.phone;
      });
      if (rpCqSnap) rpCqSnap.forEach(function (d) {
        var q = d.data() || {};
        if (q.status !== "signed") return;
        var cd = candIn(q.customerName || "");
        if (!cd) return;
        if (!cd.quoteId) { cd.quoteId = d.id; cd.quoteHidden = q.planHidden === true; }
        if (!cd.address && q.address) cd.address = q.address;
        if (!cd.email && q.customerEmail) cd.email = q.customerEmail;
      });
      var existing = {};
      rpPlansRows.forEach(function (p) { existing[String(p.name || "").toLowerCase()] = true; });
      rpAddCandidates = Object.keys(byName).map(function (k) { return byName[k]; })
        .filter(function (c) { return !existing[String(c.name || "").toLowerCase()]; })
        .sort(function (a, b) { return String(a.name).localeCompare(String(b.name)); });
      var today = new Date();
      var nextDefault = localDateKey(new Date(today.getTime() + 14 * 86400000));
      var opts = rpAddCandidates.length
        ? rpAddCandidates.map(function (c, i) { return '<option value="' + i + '">' + esc(c.name) + (c.address ? " - " + esc(c.address) : "") + "</option>"; }).join("")
        : '<option value="">No other customers on file</option>';
      panel.innerHTML = '<div style="font-weight:700;margin-bottom:6px">Add a customer to Recurring Plans</div>' +
        '<div style="display:flex;gap:10px;flex-wrap:wrap;align-items:end">' +
        '<label style="font-size:.8rem;flex:1;min-width:200px">Customer<br><select id="rp-add-customer" style="width:100%">' + opts + "</select></label>" +
        '<label style="font-size:.8rem">Frequency<br><select id="rp-add-freq">' + rpFreqOptions("Biweekly") + "</select></label>" +
        '<label style="font-size:.8rem">Last visit done (optional)<br><input type="date" id="rp-add-last"></label>' +
        '<label style="font-size:.8rem">Next visit<br><input type="date" id="rp-add-next" value="' + nextDefault + '"></label>' +
        '<button type="button" class="btn btn-gold btn-sm" id="rp-add-btn">Add to Recurring Plans</button>' +
        "</div>" +
        '<div style="font-size:.75rem;color:var(--faint);margin-top:6px">Creates the customer\u2019s recurring plan right away. You can change the dates, frequency, or name inside the plan afterwards.</div>';
      var freqSel = $("rp-add-freq"), lastInp = $("rp-add-last"), nextInp = $("rp-add-next");
      if (freqSel && lastInp && nextInp) {
        var syncNext = function () {
          var lm = rpDateMs(lastInp.value);
          if (lm) nextInp.value = localDateKey(new Date(lm + rpStepDays(freqSel.value) * 86400000));
        };
        freqSel.addEventListener("change", syncNext);
        lastInp.addEventListener("change", syncNext);
      }
      var btn = $("rp-add-btn");
      if (btn) btn.addEventListener("click", rpAddPlan);
    });
  }
  function rpAddPlan() {
    if (!vdCanEdit()) { alert("Your account does not have permission to change plans."); return; }
    var sel = $("rp-add-customer");
    var cand = sel ? rpAddCandidates[Number(sel.value)] : null;
    if (!cand) { alert("Pick a customer first."); return; }
    var freq = ($("rp-add-freq") || {}).value || "Biweekly";
    var lastVal = ($("rp-add-last") || {}).value || "";
    var nextVal = ($("rp-add-next") || {}).value || "";
    if (!nextVal) { alert("Pick the next visit date."); return; }
    var wo = {
      customerName: cand.name,
      customerId: cand.customerId || null,
      address: cand.address || "",
      title: "Recurring lawn service (" + freq.toLowerCase() + ")",
      service: "Lawn care",
      category: "Lawn care",
      details: "Recurring " + freq.toLowerCase() + " lawn service plan. Added from the Recurring Plans tab in the dashboard.",
      recurring: true,
      cadence: freq.toLowerCase(),
      planFreq: freq,
      planAnchor: lastVal || nextVal,
      planNextVisit: nextVal,
      scheduledFor: nextVal + "T12:00:00",
      status: "scheduled",
      broadcast: false,
      vendorId: null,
      vendorBusiness: "",
      createdBy: me ? me.email : "",
      createdAt: firebase.firestore.FieldValue.serverTimestamp(),
      updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    };
    if (lastVal) wo.planLastDone = lastVal;
    var btn = $("rp-add-btn");
    if (btn) btn.disabled = true;
    addWorkOrderWithTicket(wo).then(function () {
      var jobs = [];
      if (cand.quoteId && cand.quoteHidden) {
        jobs.push(db.collection("customer_quotes").doc(cand.quoteId).update({
          planHidden: false,
          updatedAt: firebase.firestore.FieldValue.serverTimestamp()
        }).catch(function () {}));
      }
      return Promise.all(jobs);
    }).then(function () {
      logActivity("Added recurring plan: " + cand.name);
      rpAddCustPromise = rpAddCustPromise; // keep the customer cache
      loadRecurringPlans();
      rpRenderAddPanel();
    }).catch(function (e) {
      if (btn) btn.disabled = false;
      alert("Could not add the plan: " + (e.message || e));
    });
  }
  function rpSaveName(idx, value) {
    if (!vdCanEdit()) return;
    var p = rpPlanByIdx(idx);
    var name = String(value || "").trim();
    if (!p || !name || name === p.name) return;
    var upd = { customerName: name, updatedAt: firebase.firestore.FieldValue.serverTimestamp() };
    var jobs = [];
    if (p.primaryWoId) jobs.push(db.collection("work_orders").doc(p.primaryWoId).update(upd));
    if (p.quoteId) jobs.push(db.collection("customer_quotes").doc(p.quoteId).update(upd));
    if (!jobs.length) { alert("This plan has no record on file to save the name to yet."); return; }
    rpOpenKey = name.toLowerCase();
    Promise.all(jobs).then(function () {
      logActivity("Renamed recurring plan customer: " + name);
      loadRecurringPlans();
    }).catch(function (e) { alert("Could not save the name: " + (e.message || e)); });
  }
  /* v117/v118/v119 (Edwin, Nov 30, 2026): Recurring Plans rows get
     Delete and a "Next visit done" button. v119 is Edwin's final
     design: clicking the customer's NAME opens/expands the plan, and
     inside the opened plan the next service date shows with a
     calendar you can click to change it (the v118 always-visible
     arrow editors on the date lines were removed; the name click is
     the one opener). A plan is a derived row, so the dates are
     stored on the plan's newest work order as planNextVisit /
     planLastDone, and the render below honors those overrides.
     Delete removes the plan's recurring work orders; the signed
     contract stays on file in Contracts. */
  var rpPlansRows = [];
  /* v145: Recurring Plans sort (the tab already had the shared
     search bar; it was the one main list tab without a sort). */
  var rpSort = "next";
  try { var pgRpSortSaved = localStorage.getItem("pgRpSort"); if (pgRpSortSaved) rpSort = pgRpSortSaved; } catch (e) {}
  var RP_SORTS = [
    ["next", "Sort: Next visit soonest"],
    ["name", "Sort: Name A to Z"],
    ["name-desc", "Sort: Name Z to A"],
    ["amount-desc", "Sort: Amount high to low"],
    ["amount-asc", "Sort: Amount low to high"],
    ["lastdone", "Sort: Last done newest"]
  ];
  function rpPlanByIdx(idx) { return rpPlansRows[Number(idx)] || null; }
  /* v124 fix (Edwin, Dec 4, 2026): the old delete relied on the
     browser's confirm() dialog, which some phone webviews swallow, so
     the button looked dead; and it only deleted work orders, so any
     plan that also comes from a signed quote popped right back on the
     next render. Delete is now a two-step tap on the button itself
     (no dialog), removes the plan's recurring work orders, AND flags
     the signed quote planHidden so the row stays gone. The signed
     contract itself stays on file in Contracts. The arm is keyed by
     customer name so a live re-render can never point the second tap
     at a different plan. */
  var rpDelArm = { key: "", at: 0 };
  function rpDeletePlan(idx) {
    if (!vdCanEdit()) { alert("Your account does not have permission to delete plans."); return; }
    var p = rpPlanByIdx(idx);
    if (!p) return;
    var key = String(p.name || "").toLowerCase();
    var now = Date.now();
    if (rpDelArm.key !== key || now - rpDelArm.at > 6000) {
      rpDelArm = { key: key, at: now };
      var el = document.querySelector('[data-rpdel="' + idx + '"]');
      if (el) { el.textContent = "Tap again to confirm delete"; el.style.color = "#e5484d"; el.style.borderColor = "#e5484d"; }
      return;
    }
    rpDelArm = { key: "", at: 0 };
    var jobs = [];
    if (p.wos.length) {
      var batch = db.batch();
      p.wos.forEach(function (r) { batch.delete(db.collection("work_orders").doc(r.id)); });
      jobs.push(batch.commit());
    }
    if (p.quoteId) {
      jobs.push(db.collection("customer_quotes").doc(p.quoteId).update({
        planHidden: true,
        planHiddenAt: firebase.firestore.FieldValue.serverTimestamp(),
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      }));
    }
    if (!jobs.length) { alert("Nothing on file to delete for this plan."); return; }
    Promise.all(jobs).then(function () {
      logActivity("Deleted recurring plan: " + p.name);
      loadRecurringPlans();
    }).catch(function (e) { alert("Could not delete plan: " + (e.message || e)); });
  }
  /* v124 (Edwin, Dec 4, 2026): plans can change frequency. The pick
     is stored as planFreq on the plan's primary work order (or on the
     signed quote when the plan has no work order yet) and wins over
     the derived frequency everywhere the step math runs. */
  function rpSetFreq(idx, value) {
    if (!vdCanEdit()) { alert("Your account does not have permission to change plans."); return; }
    var p = rpPlanByIdx(idx);
    if (!p || !value) return;
    var upd = { planFreq: value, updatedAt: firebase.firestore.FieldValue.serverTimestamp() };
    var job = null;
    if (p.primaryWoId) job = db.collection("work_orders").doc(p.primaryWoId).update(upd);
    else if (p.quoteId) job = db.collection("customer_quotes").doc(p.quoteId).update(upd);
    if (!job) { alert("This plan has no record on file to save the frequency to yet."); return; }
    job.then(function () {
      logActivity("Changed plan frequency to " + value + ": " + p.name);
      loadRecurringPlans();
    }).catch(function (e) { alert("Could not save frequency: " + (e.message || e)); });
  }
  function rpFreqOptions(sel) {
    return ["Weekly", "Biweekly", "Monthly"].map(function (f) {
      return '<option value="' + f + '"' + (f === sel ? " selected" : "") + ">" + f + "</option>";
    }).join("");
  }
  function rpMarkNextDone(idx) {
    if (!vdCanEdit()) return;
    var p = rpPlanByIdx(idx);
    if (!p || !p.primaryWoId || !p.nextMs) return;
    var step = rpStepDays(p.freq || "Biweekly") * 86400000;
    var upd = {
      planLastDone: localDateKey(new Date(p.nextMs)),
      planNextVisit: localDateKey(new Date(p.nextMs + step)),
      updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    };
    db.collection("work_orders").doc(p.primaryWoId).update(upd).then(function () {
      logActivity("Marked next visit done: " + p.name);
      loadRecurringPlans();
    }).catch(function (e) { alert("Could not save: " + (e.message || e)); });
  }
  // v119: date inputs live inside the plan's expanded section (opened
  // by clicking the customer name); changing one saves immediately
  // through this delegated change listener.
  var rpChangeBound = false;
  function rpBindDateChange() {
    if (rpChangeBound) return;
    rpChangeBound = true;
    document.addEventListener("change", function (ev) {
      var inp = ev.target;
      if (!inp || !inp.classList) return;
      if (inp.classList.contains("rp-freq-select")) { rpSetFreq(inp.getAttribute("data-rpfreq"), inp.value); return; }
      if (inp.classList.contains("rp-name-input")) { rpSaveName(inp.getAttribute("data-rpidx"), inp.value); return; }
      if (!inp.classList.contains("rp-date-input")) return;
      rpSaveDate(inp.getAttribute("data-rpidx"), inp.getAttribute("data-rpwhich"), inp.value);
    });
  }
  // v121 fix (Edwin, Nov 30, 2026): plan dates are stored as plain
  // "YYYY-MM-DD" strings. tsMs parses those as UTC midnight, which is
  // the evening BEFORE in US timezones, so the calendar and the pill
  // text showed a day earlier than the real visit date. rpDateMs
  // parses date-only strings as LOCAL midnight; anything else
  // (Firestore timestamps, datetimes) falls back to tsMs.
  function rpDateMs(v) {
    if (typeof v === "string") {
      var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v.trim());
      if (m) return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])).getTime();
    }
    return tsMs(v);
  }
  function rpSaveDate(idx, which, value) {
    if (!vdCanEdit()) return;
    var p = rpPlanByIdx(idx);
    if (!p || !p.primaryWoId || !value) return;
    var upd = { updatedAt: firebase.firestore.FieldValue.serverTimestamp() };
    if (which === "last") {
      upd.planLastDone = value;
      // v121 (Edwin, Nov 30, 2026): recurring means setting the last
      // visit automatically moves the next visit one cycle forward
      // (weekly 7, biweekly 14, monthly 30 days).
      var stepMs = rpStepDays(p.freq || "Biweekly") * 86400000;
      upd.planNextVisit = localDateKey(new Date(rpDateMs(value) + stepMs));
    } else upd.planNextVisit = value;
    db.collection("work_orders").doc(p.primaryWoId).update(upd).then(function () {
      logActivity((which === "last" ? "Edited last visit date: " : "Edited next visit date: ") + p.name);
      loadRecurringPlans();
    }).catch(function (e) { alert("Could not save: " + (e.message || e)); });
  }
  // v119: the customer name is the opener. rpOpenKey remembers which
  // plan is expanded so live re-renders keep it open.
  var rpOpenKey = "";
  function rpTogglePlan(idx, btn) {
    var p = rpPlanByIdx(idx);
    if (!p) return;
    var key = String(p.name || "").toLowerCase();
    rpOpenKey = (rpOpenKey === key) ? "" : key;
    var row = btn && btn.closest ? btn.closest(".arow") : null;
    var det = row ? row.querySelector(".rp-detail") : null;
    if (det) det.classList.toggle("hidden", rpOpenKey !== key);
    var arrow = row ? row.querySelector(".rp-open-arrow") : null;
    if (arrow) arrow.textContent = rpOpenKey === key ? "\u25b4" : "\u25be";
  }
  function rpFreqLabel(w, q) {
    var cad = w && w.cadence ? String(w.cadence).toLowerCase() : "";
    var svc = q ? String(q.service || "") : "";
    if (cad === "weekly" || /weekly/i.test(svc)) return "Weekly";
    if (cad === "monthly" || /monthly/i.test(svc)) return "Monthly";
    return "Biweekly";
  }
  function rpStepDays(freq) { return freq === "Weekly" ? 7 : freq === "Monthly" ? 30 : 14; }
  function renderRecurringPlans() {
    var box = $("ad-recurring-list");
    if (!box || !rpWoSnap) return;
    var plans = {};
    function planFor(name) {
      var key = String(name || "Customer").toLowerCase();
      if (!plans[key]) plans[key] = { name: name || "Customer", wos: [], quote: null, freq: "", service: "" };
      return plans[key];
    }
    rpWoSnap.forEach(function (d) {
      var w = d.data() || {};
      if (!rpIsRecurringWo(w)) return;
      var p = planFor(w.customerName || w.customer || "");
      p.wos.push({ id: d.id, w: w });
      if (!p.freq) p.freq = rpFreqLabel(w, null);
      if (!p.freqOverride && w.planFreq) p.freqOverride = w.planFreq;
      if (!p.service && w.title) p.service = w.title;
    });
    if (rpCqSnap) rpCqSnap.forEach(function (d) {
      var q = d.data() || {};
      if (q.status !== "signed") return;
      if (q.planHidden === true) return;
      var recurringQuote = /biweekly|bi-weekly|weekly|monthly|recurring/i.test(String(q.service || "")) || q.perVisitTotal != null;
      if (!recurringQuote) return;
      var p = planFor(q.customerName || "");
      if (!p.quote) { p.quote = q; p.quoteId = d.id; }
      if (!p.freq) p.freq = rpFreqLabel(null, q);
      if (!p.freqOverride && q.planFreq) p.freqOverride = q.planFreq;
      if (!p.service && q.service) p.service = q.service;
    });
    var rows = Object.keys(plans).map(function (k) { return plans[k]; }).filter(function (p) { return p.wos.length || p.quote; });
    var badge = $("pg-nav-b-recurring");
    if (badge) { badge.textContent = rows.length; badge.style.display = rows.length ? "" : "none"; }
    if (!rows.length) { box.innerHTML = '<p style="color:var(--faint)">No recurring plans yet. Add a customer with the panel above, or when a customer signs a recurring plan it shows up here.</p>'; rpRenderAddPanel(); return; }
    var today = new Date(); today.setHours(0, 0, 0, 0);
    rows.forEach(function (p) {
      if (p.freqOverride) p.freq = p.freqOverride;
      p.freq = p.freq || "Biweekly";
      var step = rpStepDays(p.freq) * 86400000;
      var nextMs = 0, lastDoneMs = 0, lastDone = false, crew = "", crewPay = "";
      p.wos.forEach(function (r) {
        var w = r.w;
        if (!p.primaryWoId) p.primaryWoId = r.id;
        var nvMs = rpDateMs(w.planNextVisit); if (nvMs && !p.nextOverrideMs) p.nextOverrideMs = nvMs;
        var ldMs = rpDateMs(w.planLastDone); if (ldMs && !p.lastOverrideMs) p.lastOverrideMs = ldMs;
        if (!crew && w.vendorBusiness) crew = w.vendorBusiness;
        if (!crewPay && w.pay) crewPay = String(w.pay);
        var anchorMs = rpDateMs(w.planAnchor), count = parseInt(w.visitCount, 10) || 0;
        var schedMs = rpDateMs(w.scheduledFor) || rpDateMs(w.scheduledDate) || rpDateMs(w.serviceDate);
        if (anchorMs && count > 1) {
          for (var i = 0; i < count; i++) {
            var ms = anchorMs + i * step;
            if (ms >= today.getTime() && (!nextMs || ms < nextMs)) nextMs = ms;
          }
        } else if (schedMs && schedMs >= today.getTime() && (!nextMs || schedMs < nextMs)) nextMs = schedMs;
        var doneMs = rpDateMs(w.completedAt) || (String(w.status || "") === "done" ? (schedMs || tsMs(w.updatedAt) || tsMs(w.createdAt)) : 0);
        if (doneMs && doneMs > lastDoneMs) { lastDoneMs = doneMs; lastDone = true; }
        if (!lastDone && schedMs && schedMs < today.getTime() && String(w.status || "") === "done") lastDone = true;
      });
      if (!nextMs && lastDoneMs) {
        var cand = lastDoneMs + step;
        while (cand < today.getTime()) cand += step;
        nextMs = cand;
      }
      // v117: staff edits on the plan (calendar picker / Next visit
      // done) win over the derived schedule.
      if (p.nextOverrideMs) nextMs = p.nextOverrideMs;
      if (p.lastOverrideMs && p.lastOverrideMs > lastDoneMs) { lastDoneMs = p.lastOverrideMs; lastDone = true; }
      p.nextMs = nextMs; p.lastDone = lastDone; p.lastDoneMs = lastDoneMs;
      p.crew = crew; p.crewPay = crewPay;
      var pv = p.quote ? (p.quote.perVisitTotal != null ? Number(p.quote.perVisitTotal) : 0) : 0;
      p.custPay = pv > 0 ? cqMoney(pv) + " per visit" : (p.quote && Number(p.quote.total) ? cqMoney(p.quote.total) + " plan total" : "");
      p.amountNum = pv > 0 ? pv : (p.quote ? (Number(p.quote.total) || 0) : 0);
    });
    rows.sort(function (a, b) { return (a.nextMs || Infinity) - (b.nextMs || Infinity); });
    // v123: tab search narrows the plans BEFORE rpPlansRows is set,
    // so the rendered rows' data-rpidx indexes still match the cache
    // the detail handlers (rpPlanByIdx) read.
    if (pgListSearch.recurring.trim()) {
      rows = rows.filter(function (p) {
        var fields = [p.name, p.service, p.freq, p.crew];
        p.wos.forEach(function (r) { fields.push(r.w.address, r.w.area, r.w.customerName, r.w.vendorBusiness); });
        if (p.quote) fields.push(p.quote.customerEmail, p.quote.address, p.quote.service);
        return pgSearchOk(pgListSearch.recurring, fields);
      });
    }
    if (rpSort === "name" || rpSort === "name-desc") {
      rows.sort(function (a, b) {
        var c = String(a.name || "").toLowerCase().localeCompare(String(b.name || "").toLowerCase());
        return rpSort === "name" ? c : -c;
      });
    } else if (rpSort === "amount-desc") rows.sort(function (a, b) { return (b.amountNum || 0) - (a.amountNum || 0); });
    else if (rpSort === "amount-asc") rows.sort(function (a, b) { return (a.amountNum || 0) - (b.amountNum || 0); });
    else if (rpSort === "lastdone") rows.sort(function (a, b) { return (b.lastDoneMs || 0) - (a.lastDoneMs || 0); });
    // "next" keeps the default next-visit order computed above.
    rpPlansRows = rows;
    box.innerHTML = "";
    var rpBar = pgSortBar("ad-rp-sort", "Sort plans", RP_SORTS, rpSort);
    rpBar.querySelector("select").addEventListener("change", function () {
      rpSort = this.value || "next";
      try { localStorage.setItem("pgRpSort", rpSort); } catch (e) {}
      renderRecurringPlans();
    });
    box.appendChild(rpBar);
    if (!rows.length) {
      var rpEmpty = document.createElement("div");
      rpEmpty.innerHTML = pgSearchEmptyMsg("recurring plans", pgListSearch.recurring);
      box.appendChild(rpEmpty);
      rpRenderAddPanel();
      return;
    }
    rows.forEach(function (p, idx) {
      var nextTxt = p.nextMs ? new Date(p.nextMs).toLocaleDateString([], { weekday: "short", month: "short", day: "numeric", year: "numeric" }) : "Not scheduled";
      var lastTxt = p.lastDone ? ("Last visit done" + (p.lastDoneMs ? " " + new Date(p.lastDoneMs).toLocaleDateString([], { month: "short", day: "numeric" }) : "")) : "Last visit not done yet";
      var payBits = [];
      if (p.custPay) payBits.push("Customer pays " + p.custPay);
      if (p.crewPay) payBits.push("Crew pay " + p.crewPay);
      var row = document.createElement("div"); row.className = "arow";
      // v119: clicking the customer's name opens/expands the plan.
      // Inside the opened plan: the next service date with a calendar
      // to change it, and the last visit date with a calendar to
      // correct it. The pill lines on the right are display only.
      var isOpen = rpOpenKey === String(p.name || "").toLowerCase();
      var detailHtml = '<div class="rp-detail' + (isOpen ? "" : " hidden") + '" style="margin-top:10px">' +
        '<div style="margin-bottom:8px"><label style="font-size:.8rem">Customer name<br><input type="text" class="rp-name-input" data-rpidx="' + idx + '" value="' + esc(p.name) + '"></label><div style="font-size:.75rem;color:var(--faint);margin-top:2px">Fix a wrong or missing name here; it saves when you tap out of the field.</div></div>' +
        '<div style="font-size:.9rem;margin-bottom:6px">Next service: <strong>' + esc(nextTxt) + '</strong> \u00b7 ' + esc(p.freq) + '</div>' +
        (p.primaryWoId ?
          '<div style="display:flex;gap:10px;flex-wrap:wrap;align-items:end">' +
          '<label style="font-size:.8rem">Last visit done<br><input type="date" class="rp-date-input" data-rpwhich="last" data-rpidx="' + idx + '" value="' + (p.lastDoneMs ? localDateKey(new Date(p.lastDoneMs)) : "") + '"></label>' +
          '<label style="font-size:.8rem">Next visit date<br><input type="date" class="rp-date-input" data-rpwhich="next" data-rpidx="' + idx + '" value="' + (p.nextMs ? localDateKey(new Date(p.nextMs)) : "") + '"></label>' +
          '</div><div style="font-size:.75rem;color:var(--faint);margin-top:4px">Pick a date and it saves right away.</div>'
          : '<div style="font-size:.8rem;color:var(--faint)">No work order on this plan yet, so dates cannot be edited yet.</div>') +
        // v120 (Edwin, Nov 30, 2026): the plan's options live inside
        // the opened plan: edit the dates above, mark the next visit
        // done, or delete the plan.
        '<div class="rp-actions" style="display:flex;gap:6px;flex-wrap:wrap;margin-top:10px;align-items:end">' +
        (p.primaryWoId && p.nextMs ? '<button type="button" class="btn btn-gold btn-sm" data-rpdone="' + idx + '">Next visit done</button>' : "") +
        // v124: frequency changer sits next to Delete; changing it
        // saves right away, same as the date calendars.
        '<label style="font-size:.8rem">Plan frequency<br><select class="rp-freq-select" data-rpfreq="' + idx + '" aria-label="Plan frequency">' + rpFreqOptions(p.freq) + '</select></label>' +
        '<button type="button" class="btn btn-ghost btn-sm" data-rpdel="' + idx + '">Delete plan</button>' +
        '</div>' +
        '</div>';
      row.innerHTML = '<div class="grow">' +
        '<button type="button" class="rp-open" data-rpopen="' + idx + '" style="background:none;border:none;cursor:pointer;font:inherit;color:inherit;padding:0;text-align:left"><strong>' + esc(p.name) + '</strong> <span class="rp-open-arrow">' + (isOpen ? "\u25b4" : "\u25be") + '</span></button><small>' +
        esc(p.service || "Recurring service") + " \u00b7 " + esc(p.freq) +
        " \u00b7 Crew: " + esc(p.crew || "Not assigned yet") +
        (payBits.length ? " \u00b7 " + esc(payBits.join(" \u00b7 ")) : "") +
        '</small>' +
        detailHtml +
        '</div>' +
        '<div class="rp-dates" style="display:flex;flex-direction:column;gap:6px;align-items:flex-end">' +
        '<span class="pill ' + (p.lastDone ? "p-done" : "p-pend") + '">' + esc(lastTxt) + '</span>' +
        '<span class="pill p-acc">Next visit: ' + esc(nextTxt) + '</span>' +
        '</div>';
      box.appendChild(row);
    });
    rpRenderAddPanel();
  }

  /* ----- Contracts tab (v53, Edwin's direction 2026-10-17) -----
     Signed agreements live here permanently. Quotes to Review keeps
     only files still waiting on action; once a customer signs, the
     contract is the record and the CRM profile is the customer's home. */
  // v110 sort for the Contracts list (persisted like pgWoSort).
  var ctSort = "newest";
  try { var pgCtSortSaved = localStorage.getItem("pgCtSort"); if (pgCtSortSaved) ctSort = pgCtSortSaved; } catch (e) {}
  var CT_SORTS = [
    ["newest", "Sort: Newest first"],
    ["oldest", "Sort: Oldest first"],
    ["name", "Sort: Customer A–Z"],
    ["amount-desc", "Sort: Amount high–low"],
    ["amount-asc", "Sort: Amount low–high"]
  ];
  function loadContracts() {
    var box = $("ad-contracts-list");
    if (!box) return;
    liveOn("contracts", db.collection("customer_quotes").orderBy("createdAt", "desc").limit(100), function (qs) {
        var signed = [];
        qs.forEach(function (d) { var q = d.data(); if (q && q.status === "signed") signed.push({ id: d.id, q: q }); });
        // v137: the listener above reads orderBy("createdAt").limit(100),
        // which silently drops any signed quote that is older than the
        // 100 newest quotes or is missing a createdAt field. Merge the
        // authoritative signed set (status equality, no ordering, no
        // limit) so EVERY signed agreement lists in Contracts, always.
        // The listener itself is unchanged: its cache also feeds the
        // home money math.
        db.collection("customer_quotes").where("status", "==", "signed").get().then(function (extra) {
          var seenCt = {};
          signed.forEach(function (s) { seenCt[s.id] = true; });
          extra.forEach(function (d) {
            if (seenCt[d.id]) return;
            var q2 = d.data();
            if (q2 && q2.status === "signed") signed.push({ id: d.id, q: q2 });
          });
        }).catch(function () {}).then(function () {
        var badge = $("pg-nav-b-contracts");
        if (badge) { badge.textContent = signed.length; badge.style.display = signed.length ? "" : "none"; }
        if (!signed.length) { box.innerHTML = '<p style="color:var(--faint)">No signed contracts yet. The first signed agreement lands here.</p>'; return; }
        db.collection("customers").limit(300).get().then(function (cs) {
          var byEmail = {}, byName = {};
          cs.forEach(function (cd) {
            var c = cd.data() || {};
            var em = String(c.email || "").toLowerCase();
            if (em) byEmail[em] = cd.id;
            String(c.contact || "").split(/[\u00b7,;]/).forEach(function (p) { var pp = p.trim().toLowerCase(); if (/@/.test(pp)) byEmail[pp] = cd.id; });
            if (c.name) byName[String(c.name).toLowerCase()] = cd.id;
          });
          // v110: order the signed contracts by Edwin's sort pick
          // (ad-ct-sort, persisted in pgCtSort) BEFORE the work-order
          // lookups below are built, so wos[ix] still matches
          // signed[ix]. "newest" uses the signed date, falling back to
          // the quote's created date.
          signed.sort(function (a, b) {
            function ctNewestFirst(x, y) { return (tsMs(y.q.signedAt) || tsMs(y.q.createdAt)) - (tsMs(x.q.signedAt) || tsMs(x.q.createdAt)); }
            if (ctSort === "oldest") return -ctNewestFirst(a, b);
            if (ctSort === "name") {
              var na = String(a.q.customerName || "").toLowerCase(), nb = String(b.q.customerName || "").toLowerCase();
              if (na !== nb) return na < nb ? -1 : 1;
              return ctNewestFirst(a, b);
            }
            if (ctSort === "amount-desc" || ctSort === "amount-asc") {
              var ta = Number(a.q.total) || 0, tb = Number(b.q.total) || 0;
              if (ta !== tb) return ctSort === "amount-desc" ? tb - ta : ta - tb;
              return ctNewestFirst(a, b);
            }
            return ctNewestFirst(a, b);
          });
          var woGets = signed.map(function (it) {
            return it.q.workOrderId ? db.collection("work_orders").doc(it.q.workOrderId).get().catch(function () { return null; }) : Promise.resolve(null);
          });
          Promise.all(woGets).then(function (wos) {
            // v123: cache the render inputs and hand off to
            // renderContracts, so the tab search can re-render this
            // list without repeating the .get() calls above.
            ctCache = {
              byEmail: byEmail, byName: byName,
              pairs: signed.map(function (it, ix) { return { it: it, wo: wos[ix] && wos[ix].exists ? wos[ix].data() : null }; })
            };
            renderContracts();
          });
        }).catch(function () { box.innerHTML = '<p style="color:var(--faint)">Contracts could not load just now.</p>'; });
        });
      },
      function () { box.innerHTML = '<p style="color:var(--faint)">Contracts could not load just now.</p>'; });
  }

  // v123: Contracts list render, split out of loadContracts. The
  // loader above fills ctCache (signed rows in the picked sort
  // order, each paired with its work-order doc, plus the CRM
  // email/name index) and calls this; the tab search calls it
  // directly. The sort select still routes through loadContracts,
  // exactly as before.
  var ctCache = null;
  function renderContracts() {
    var box = $("ad-contracts-list");
    if (!box || !ctCache) return;
    var byEmail = ctCache.byEmail, byName = ctCache.byName;
    var pairs = ctCache.pairs.filter(function (pair) {
      var q = pair.it.q;
      return pgSearchOk(pgListSearch.contracts, [q.customerName, q.service, q.customerEmail, q.contact, q.address, q.signedName]);
    });
    box.innerHTML = "";
            var ctBar = pgSortBar("ad-ct-sort", "Sort contracts", CT_SORTS, ctSort);
            box.appendChild(ctBar);
            var ctSortSel = ctBar.querySelector("#ad-ct-sort");
            if (ctSortSel) ctSortSel.addEventListener("change", function () {
              ctSort = ctSortSel.value || "newest";
              try { localStorage.setItem("pgCtSort", ctSort); } catch (e) {}
              loadContracts();
            });
            if (!pairs.length) { box.insertAdjacentHTML("beforeend", pgSearchEmptyMsg("contracts", pgListSearch.contracts)); return; }
            pairs.forEach(function (pair) {
              var it = pair.it;
              var q = it.q;
              var email = (/@/.test(q.contact || "") ? q.contact : "") || q.customerEmail || "";
              var custId = (email && byEmail[String(email).toLowerCase()]) || byName[String(q.customerName || "").toLowerCase()] || "";
              var sdMs = tsMs(q.signedAt);
              var sd = sdMs ? new Date(sdMs).toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" }) : "";
              var paid = !!q.paidAt;
              var due = Number(q.amountDueNow) || 0;
              var wo = pair.wo;
              var nv = "";
              if (wo && wo.scheduledFor) {
                var nms = tsMs(wo.scheduledFor);
                if (nms) nv = "Next visit " + new Date(nms).toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" }) + (wo.status === "done" ? " (last job done)" : "");
              }
              var row = document.createElement("div"); row.className = "arow";
              row.innerHTML = '<div class="grow"><strong>' + esc(q.customerName || "Customer") + " - " + esc(cqMoney(q.total)) + '</strong><small>' +
                esc(q.service || "") + (sd ? " \u00b7 signed " + esc(sd) : "") + (q.signedName ? " \u00b7 signed by " + esc(q.signedName) : "") +
                " \u00b7 " + (q.payChoice === "deposit20" ? "20% deposit plan" : "Full payment plan") + (nv ? " \u00b7 " + esc(nv) : "") +
                (email ? " \u00b7 " + esc(email) : "") +
                (typeof q.marketingOptIn === "boolean" ? " \u00b7 Marketing: " + (q.marketingOptIn ? "Yes" : "No") : "") + '</small></div>' +
                (paid ? '<span class="pill p-done">Paid</span>' : (due > 0 ? '<span class="pill p-pend">' + esc(cqMoney(due)) + ' due</span>' : '<span class="pill p-done">Signed</span>')) +
                (q.agreementDriveUrl ? '<a class="mini" style="text-decoration:none" target="_blank" rel="noopener" href="' + esc(q.agreementDriveUrl) + '">Signed agreement</a>' : '<span class="pill" style="opacity:.6">Agreement PDF pending</span>') +
                (custId ? '<button type="button" class="mini" data-contract-cust="' + esc(custId) + '">Open in CRM</button>' : "") +
                '<button type="button" class="mini" data-contract-detail="' + esc(it.id) + '">Quote details</button>';
              // v97: the signed quote's full line-item detail expands
              // under the row (same cqDetailHtml as the awaiting list),
              // so a signed customer's numbers are visible on a call
              // without opening the sign page.
              var cwrap = document.createElement("div");
              cwrap.appendChild(row);
              var cdet = document.createElement("div");
              cdet.className = "q94-detail";
              cdet.id = "cq-contract-detail-" + it.id;
              cdet.style.display = "none";
              cdet.innerHTML = cqDetailHtml(q, it.id);
              cwrap.appendChild(cdet);
              box.appendChild(cwrap);
            });
            box.querySelectorAll("[data-contract-cust]").forEach(function (b) {
              b.addEventListener("click", function () {
                var id = b.getAttribute("data-contract-cust");
                var navBtn = document.querySelector('[data-atab="customers"]');
                if (navBtn) navBtn.click();
                setTimeout(function () { openCustomer(id); }, 60);
              });
            });
            box.querySelectorAll("[data-contract-detail]").forEach(function (b) {
              b.addEventListener("click", function () {
                var det = document.getElementById("cq-contract-detail-" + b.getAttribute("data-contract-detail"));
                if (!det) return;
                var show = det.style.display === "none";
                det.style.display = show ? "" : "none";
                b.textContent = show ? "Hide details" : "Quote details";
              });
            });
  }

  // v110 sort for the Vendors list (persisted like pgWoSort).
  var venSort = "newest";
  try { var pgVenSortSaved = localStorage.getItem("pgVenSort"); if (pgVenSortSaved) venSort = pgVenSortSaved; } catch (e) {}
  var VEN_SORTS = [
    ["newest", "Sort: Newest first"],
    ["oldest", "Sort: Oldest first"],
    ["name", "Sort: Name A–Z"],
    ["name-desc", "Sort: Name Z–A"],
    ["status", "Sort: Status"]
  ];
  function loadVendors() {
    liveOn("vendors", db.collection("vendors").orderBy("createdAt", "desc").limit(50), function (qs) {
      var box = $("ad-vendor-list");
      if (qs.empty) { box.innerHTML = '<p style="color:var(--faint)">No vendors registered yet.</p>'; return; }
      // v110: collect the visible vendors, then order them by Edwin's
      // sort pick (ad-ven-sort, persisted in pgVenSort).
      var venRows = [];
      qs.forEach(function (d) {
        var v = d.data();
        var st = v.status || (v.verified ? "approved" : "pending");
        if (st === "archived" || st === "rejected") return; // removed vendors live in the Archived & rejected section below
        venRows.push({ id: d.id, v: v, st: st });
      });
      if (!venRows.length) { box.innerHTML = '<p style="color:var(--faint)">No vendors registered yet.</p>'; return; }
      // v123: tab search narrows the bench in memory (this loader is
      // replayed from the liveOn cache on each keystroke, no reads).
      if (pgListSearch.vendors.trim()) {
        venRows = venRows.filter(function (item) { var v = item.v; return pgSearchOk(pgListSearch.vendors, [v.business, v.name, v.phone, v.email, (v.areas || []).join(", "), (v.services || []).join(", "), item.st]); });
        if (!venRows.length) { box.innerHTML = pgSearchEmptyMsg("vendors", pgListSearch.vendors); return; }
      }
      venRows.sort(function (a, b) {
        function venNewestFirst(x, y) { return tsMs(y.v.createdAt) - tsMs(x.v.createdAt); }
        function venName(r) { return String(r.v.business || r.v.name || "").toLowerCase(); }
        if (venSort === "oldest") return -venNewestFirst(a, b);
        if (venSort === "name" || venSort === "name-desc") {
          var na = venName(a), nb = venName(b);
          if (na !== nb) return (na < nb ? -1 : 1) * (venSort === "name" ? 1 : -1);
          return venNewestFirst(a, b);
        }
        if (venSort === "status") {
          if (a.st !== b.st) return a.st < b.st ? -1 : 1;
          var sa = venName(a), sb = venName(b);
          if (sa !== sb) return sa < sb ? -1 : 1;
          return venNewestFirst(a, b);
        }
        return venNewestFirst(a, b); // "newest" (default) and any unknown value
      });
      box.innerHTML = "";
      var venBar = pgSortBar("ad-ven-sort", "Sort vendors", VEN_SORTS, venSort);
      box.appendChild(venBar);
      var venSortSel = venBar.querySelector("#ad-ven-sort");
      if (venSortSel) venSortSel.addEventListener("change", function () {
        venSort = venSortSel.value || "newest";
        try { localStorage.setItem("pgVenSort", venSort); } catch (e) {}
        loadVendors();
      });
      venRows.forEach(function (item) {
        var d = { id: item.id };
        var v = item.v;
        var st = item.st;
        var row = document.createElement("div"); row.className = "arow";
        row.innerHTML = '<div class="grow"><button type="button" class="vdp-namelink" data-vopen="' + d.id + '">' + esc(v.business || v.name || "Vendor") + '</button><small>' + esc(v.name || "") + " · " + esc(v.phone || "") + " · " + (v.areas || []).join(", ") + (vendorAvailText(v) ? " · " + vendorAvailHtml(v) : "") + "</small></div>" +
          pill(st) + vdLangBadge(v) +
          ' <button class="mini" data-vopen="' + d.id + '">' + (isAdmin ? "Review" : "Open") + "</button>" +
          (isAdmin ? ' <button class="mini" data-varchive="' + d.id + '">Archive</button>' : "");
        box.appendChild(row);
      });
    });
  }

  function loadTeam() {
    // Everyone signed in loads the team list. Staff get a read-only
    // view (no Remove / Cancel buttons); only the owner (isAdmin)
    // gets the management controls, rendered per row below.
    function renderTeamFromCache() {
      var qs = liveCache["team"], iq = liveCache["teaminv"];
      if (!qs) return;
      var box = $("ad-team-list");
      box.innerHTML = "<h4 style='margin-bottom:8px'>Team</h4>";
      if (qs.empty) box.innerHTML += '<p style="color:var(--faint)">No acquisition managers yet.</p>';
      qs.forEach(function (d) {
        var s = d.data();
        var row = document.createElement("div"); row.className = "arow";
        row.innerHTML = '<div class="grow"><strong>' + esc(s.email) + "</strong><small>" + esc(roleLabel(s.role)) + "</small></div>" +
          (isAdmin ? ' <button class="mini danger" data-staffdel="' + d.id + '">Remove</button>' : "");
        box.appendChild(row);
      });
      if (!iq || iq.empty) return;
      box.innerHTML += "<h4 style='margin:12px 0 8px'>Pending invites</h4>";
      iq.forEach(function (d) {
        var inv = d.data() || {};
        var row = document.createElement("div"); row.className = "arow";
        row.innerHTML = '<div class="grow"><strong>' + esc(d.id) + "</strong><small>" + esc(roleLabel(inv.role)) + " · pending</small></div>" +
          (isAdmin ? ' <button class="mini danger" data-invdel="' + d.id + '">Cancel</button>' : "");
        box.appendChild(row);
      });
    }
    liveOn("team", db.collection("staff"), function () { renderTeamFromCache(); });
    liveOn("teaminv", db.collection("staff_invites"), function () { renderTeamFromCache(); });
  }

  var woVendorCache = [];
  // The send-target cache: EVERY approved or pending vendor (archived
  // and rejected stay out), with the fields the send preview needs.
  function woCacheVendors(qs) {
    woVendorCache = [];
    qs.forEach(function (d) {
      var v = d.data();
      var st = vStatus(v);
      if (st !== "approved" && st !== "pending") return;
      woVendorCache.push({
        id: d.id,
        business: v.business || v.name || "Vendor",
        name: v.name || "",
        email: v.email || "",
        phone: v.phone || "",
        status: st
      });
    });
  }
  function loadVendorOptions() {
    liveOn("vopts", db.collection("vendors"), function (qs) {
      var sel = $("wo-assign");
      sel.innerHTML = '<option value="broadcast">All vendors (broadcast)</option>';
      qs.forEach(function (d) {
        var v = d.data();
        if (v.status === "archived") return;
        var o = document.createElement("option");
        o.value = d.id; o.textContent = (v.business || v.name) + " - " + (v.areas || []).join(", ");
        sel.appendChild(o);
      });
      woCacheVendors(qs);
      loadWorkOrders(); // refresh rows so the Send-to-vendors selects get vendor names
    });
  }

  // ---------- Work order form ----------
  $("wo-photos").addEventListener("change", function (e) {
    pendingPhotos = [];
    $("wo-preview").innerHTML = "";
    Array.prototype.forEach.call(e.target.files, function (f) {
      var img = new Image();
      img.onload = function () {
        var max = 1600, r = Math.min(1, max / Math.max(img.width, img.height));
        var c = document.createElement("canvas");
        c.width = Math.round(img.width * r); c.height = Math.round(img.height * r);
        var ctx = c.getContext("2d");
        ctx.drawImage(img, 0, 0, c.width, c.height);
        // v160: photos picked in the work order form get the v157
        // date/time stamp too, same as site-visit photos (Natasha,
        // Dec 24, 2026).
        pgStampPhotoTime(ctx, c.width, c.height, pgPhotoTakenAt(f));
        var url = c.toDataURL("image/jpeg", 0.82);
        pendingPhotos.push({ filename: f.name, mimeType: "image/jpeg", data: url.split(",")[1] });
        var th = document.createElement("img"); th.src = url;
        $("wo-preview").appendChild(th);
      };
      var fr = new FileReader();
      fr.onload = function () { img.src = fr.result; };
      fr.readAsDataURL(f);
    });
  });

  $("ad-woform").addEventListener("submit", function (e) {
    e.preventDefault();
    var errEl = $("wo-error"), okEl = $("wo-ok");
    errEl.classList.add("hidden"); okEl.classList.add("hidden");
    var btn = $("wo-submit"); btn.disabled = true;
    var isEdit = !!editingId;
    btn.textContent = isEdit ? "Saving..." : "Creating...";

    var assignVal = $("wo-assign").value;
    var wo = {
      title: $("wo-title").value.trim(),
      kind: $("wo-kind").value,
      category: $("wo-category").value,
      area: $("wo-area").value,
      details: $("wo-details").value.trim(),
      pay: $("wo-pay").value.trim(),
      broadcast: assignVal === "broadcast",
      vendorId: assignVal === "broadcast" ? null : assignVal,
      vendorBusiness: null
    };
    if (wo.vendorId) {
      var opt = $("wo-assign").selectedOptions[0];
      wo.vendorBusiness = opt.textContent.split(" - ")[0];
    }
    // Geocode the property once at save so live arrival tracking has
    // coordinates to measure against (edits included: a corrected
    // address refreshes the pin).
    var geoP = geocodeAddress(wo.address);

    function save(urls) {
      if (isEdit) {
        // keep existing photos unless new ones were added in this edit
        var upd = Object.assign({}, wo);
        if (urls && urls.length) upd.photos = urls;
        // v109 assignment audit (Edwin, Nov 10, 2026): if this edit
        // changed the vendor versus the record loaded into the form,
        // stamp the assignment on the work order itself. Before v109
        // this path changed vendorId with no stamp at all, which is
        // how a job could end up with a vendor set, status open, and
        // no record of who put them there. Fall back to the cached
        // board row if the form-load capture is missing.
        var origVendorId = woEditOrigVendorId;
        if (origVendorId == null) {
          var cachedWo = null;
          (woOrders || []).forEach(function (x) { if (x.id === editingId) cachedWo = x.d; });
          if (cachedWo) origVendorId = cachedWo.vendorId || null;
        }
        var newVendorId = wo.vendorId || null;
        if ((origVendorId || null) !== newVendorId) {
          if (newVendorId) Object.assign(upd, woAssignedStamp());
          else Object.assign(upd, woUnassignedStamp());
        }
        return db.collection("work_orders").doc(editingId).update(upd);
      }
      // v109: a work order created with a vendor already picked gets
      // the same assignment stamp, so the record is complete from day one.
      if (wo.vendorId) Object.assign(wo, woAssignedStamp());
      wo.status = "open";
      wo.photos = urls || [];
      wo.createdBy = me.email;
      wo.createdAt = firebase.firestore.FieldValue.serverTimestamp();
      return addWorkOrderWithTicket(wo);
    }

    var endpoint = (window.SITE_CONFIG && window.SITE_CONFIG.photoEndpoint) || "";
    var uploadP = (pendingPhotos.length && endpoint)
      ? fetch(endpoint, { method: "POST", mode: "cors", headers: { "Content-Type": "text/plain" },
          body: JSON.stringify({ type: "photo-upload", folder: "work-order-photos", photos: pendingPhotos }) })
        .then(function (r) { return r.json(); }).then(function (out) { return out.urls || []; })
      : Promise.resolve([]);

    Promise.all([uploadP, geoP]).then(function (res) {
      if (res[1]) { wo.propertyLat = res[1].lat; wo.propertyLng = res[1].lng; }
      else if (!wo.address) { wo.propertyLat = null; wo.propertyLng = null; }
      return save(res[0]);
    }).then(function () {
      logActivity(isEdit ? "Edited a work order" : "Created a work order");
    }).then(function () {
      okEl.classList.remove("hidden");
      resetWoForm();
      loadAll();
    }).catch(function (err) {
      errEl.textContent = err.message; errEl.classList.remove("hidden");
    }).finally(function () { btn.disabled = false; btn.textContent = editingId ? "Save changes" : "Create work order"; });
  });

  // ---------- Invite form ----------
  var lastInvite = null;
  $("inv-role").addEventListener("change", function () {
    $("inv-custom-wrap").classList.toggle("hidden", $("inv-role").value !== "custom");
  });
  function inviteRole() {
    var r = $("inv-role").value;
    if (r === "custom") {
      var c = $("inv-custom").value.trim();
      return c ? "custom:" + c : "";
    }
    return r;
  }
  function roleLabel(role) {
    if (!role) return "Acquisition specialist";
    if (role === "acquisition") return "Acquisition specialist";
    if (role === "admin") return "Admin";
    if (role.indexOf("custom:") === 0) return role.slice(7);
    return role;
  }
  function inviteMessage(email, role) {
    return "Hi,\n\nEdwin Lora is inviting you to join the PrimeGuard team as " + roleLabel(role) + ".\n\n" +
      "To accept:\n1. Go to https://primeguardmia.com/admin.html\n" +
      "2. Click \"Continue with Google\" and sign in with this email address (" + email + ")\n" +
      "3. Your staff access activates automatically.\n" +
      "Note: PrimeGuard systems record account activity for operations and security.\n\n" +
      "Questions? Call Edwin at (305) 930-1922.\n\n- PrimeGuard Preservation LLC";
  }
  $("ad-inviteform").addEventListener("submit", function (e) {
    e.preventDefault();
    var errEl = $("inv-error"), okEl = $("inv-ok");
    errEl.classList.add("hidden"); okEl.classList.add("hidden");
    var email = $("inv-email").value.trim().toLowerCase();
    var role = inviteRole();
    if (!role) { errEl.textContent = "Type a custom role name."; errEl.classList.remove("hidden"); return; }
    db.collection("staff_invites").doc(email).set({
      email: email, role: role, invitedBy: me.email,
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    }).then(function () {
      lastInvite = { email: email, role: role };
      logActivity("Invited " + email + " as " + roleLabel(role));
      $("inv-ok-email").textContent = email;
      $("inv-ok-role").textContent = roleLabel(role);
      okEl.classList.remove("hidden");
      $("inv-email").value = ""; $("inv-custom").value = "";
      loadTeam();
    }).catch(function (err) { errEl.textContent = err.message; errEl.classList.remove("hidden"); });
  });
  $("inv-send-email").addEventListener("click", function () {
    if (!lastInvite) return;
    var subject = "You're invited to join the PrimeGuard team";
    window.location.href = "mailto:" + encodeURIComponent(lastInvite.email) +
      "?subject=" + encodeURIComponent(subject) +
      "&body=" + encodeURIComponent(inviteMessage(lastInvite.email, lastInvite.role));
  });
  $("inv-copy").addEventListener("click", function () {
    if (!lastInvite) return;
    var txt = inviteMessage(lastInvite.email, lastInvite.role);
    function done() { $("inv-copy").textContent = "Copied!"; setTimeout(function () { $("inv-copy").textContent = "Copy invite text"; }, 1800); }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done).catch(done);
    else done();
  });

  // ---------- Add to calendar (bridges to the cal2 module's window.openApptEditor) ----------
  function openCal(prefill) {
    if (typeof window.openApptEditor === "function") window.openApptEditor(prefill);
  }
  function woColorId(category) {
    // Legend colors (admin calendar legend): 10 lawn green, 7 pressure
    // washing blue, 5 junk removal yellow, 6 home maintenance orange-red,
    // 3 walkthrough/evaluation purple, 8 meeting/other gray.
    var map = { "Lawn care": "10", "Pressure washing": "7", "Junk removal": "5", "Home maintenance": "6" };
    return map[category] || "8";
  }
  function calFromWorkOrder(id) {
    db.collection("work_orders").doc(id).get().then(function (snap) {
      if (!snap.exists) return;
      var w = snap.data();
      var notes = [w.vendorBusiness ? "Vendor: " + w.vendorBusiness : "Not assigned yet",
        w.pay ? "Pay: " + w.pay : "", w.details || ""].filter(Boolean).join("\n");
      openCal({
        title: (w.title || "Work order") + " - " + (w.vendorBusiness || "Crew visit"),
        address: w.address || w.area || "",
        colorId: w.kind === "quote_request" ? "3" : woColorId(w.category),
        notes: notes
      });
    });
  }
  function calFromQuote(id) {
    db.collection("quotes").doc(id).get().then(function (snap) {
      if (!snap.exists) return;
      var q = snap.data();
      function build(wo) {
        var notes = [q.vendorBusiness ? "Vendor: " + q.vendorBusiness : "",
          q.price ? "Quoted price: $" + q.price : "",
          q.duration ? "Duration: " + q.duration : "",
          q.vendorPhone ? "Vendor phone: " + q.vendorPhone : "",
          q.notes ? "Quote notes: " + q.notes : ""].filter(Boolean).join("\n");
        openCal({
          title: ((wo && wo.title) || q.vendorBusiness || "Job") + " - scheduled work",
          address: (wo && (wo.address || wo.area)) || "",
          colorId: wo ? woColorId(wo.category) : "8",
          notes: notes
        });
      }
      if (q.workOrderId) {
        db.collection("work_orders").doc(q.workOrderId).get()
          .then(function (ws) { build(ws.exists ? ws.data() : null); })
          .catch(function () { build(null); });
      } else build(null);
    });
  }
  function calFromLead(id) {
    var d = null;
    for (var i = 0; i < hlLeads.length; i++) if (hlLeads[i].id === id) { d = hlLeads[i].d; break; }
    if (!d) return;
    var notes = [d.contact ? "Contact: " + d.contact : "", d.source ? "Source: " + d.source : "",
      d.service ? "Service: " + d.service : "", d.notes || ""].filter(Boolean).join("\n");
    openCal({
      title: (d.name || "Lead") + " - estimate visit",
      address: d.address || d.area || "",
      colorId: "3",
      notes: notes
    });
  }

  // ---------- Calendar bridges (used by the cal2 module) ----------
  // The calendar module lives in its own closure at the bottom of this
  // file; these two helpers give it read access to the already-loaded
  // lead / work-order caches and a way to jump from a calendar event to
  // the matching record. Matching follows the title conventions the
  // "Add to calendar" bridges above create: lead events are titled
  // "<Lead name> - estimate visit", work-order events carry the work
  // order's title / customer name. No calendarEventId is stored on the
  // records, so this is a name match, best effort only.
  window.pgCalFindLink = function (ev) {
    var title = String((ev && ev.summary) || "").toLowerCase();
    if (!title) return null;
    var i, j, d, names, n;
    for (i = 0; i < woOrders.length; i++) {
      d = woOrders[i].d || {};
      names = [d.customerName, d.title];
      for (j = 0; j < names.length; j++) {
        n = String(names[j] || "").trim().toLowerCase();
        if (n.length >= 4 && title.indexOf(n) > -1) return { kind: "work_order", id: woOrders[i].id };
      }
    }
    for (i = 0; i < hlLeads.length; i++) {
      d = hlLeads[i].d || {};
      n = String(d.name || "").trim().toLowerCase();
      if (n.length >= 4 && title.indexOf(n) > -1) return { kind: "hot_lead", id: hlLeads[i].id };
    }
    return null;
  };
  window.pgCalJump = function (kind, id) {
    if (kind === "work_order") {
      gotoWorkOrders();
      woOpenId = id;
      renderWorkOrders();
      setTimeout(function () {
        var el = document.querySelector('[data-woopen="' + id + '"]');
        if (el && el.scrollIntoView) el.scrollIntoView({ block: "center" });
      }, 80);
    } else if (kind === "hot_lead") {
      var btn = document.querySelector('#pgNavDrawer [data-atab="hotleads"]');
      if (btn) btn.click();
      openHotLeadNotes(id);
    }
  };

  /* ----- Notification deep links (Edwin's rule): clicking a
     notification opens the exact record it is about ----- */
  function pgFlashRow(el) {
    if (!el) return;
    if (el.scrollIntoView) el.scrollIntoView({ block: "center", behavior: "smooth" });
    el.classList.add("pg-deepflash");
    setTimeout(function () { el.classList.remove("pg-deepflash"); }, 2600);
  }
  function pgOpenTask(src, id) {
    var btn = document.querySelector('#pgNavDrawer [data-atab="followups"]');
    if (btn) btn.click();
    tkEntityFilter = "all";
    loadFollowUps();
    var tries = 0;
    (function hunt() {
      var el = document.querySelector('[data-tkrow="' + src + ":" + id + '"]');
      if (el) { pgFlashRow(el); return; }
      if (++tries < 10) setTimeout(hunt, 200);
    })();
  }
  window.pgHomeJump = function (spec) {
    var p = String(spec || "").split("|");
    if (!p[1]) return;
    if (p[0] === "hot_lead") window.pgCalJump("hot_lead", p[1]);
    else if (p[0] === "work_order") window.pgCalJump("work_order", p[1]);
    else if (p[0] === "vendor") openVendor(p[1]);
    else if (p[0] === "customer") openCustomer(p[1]);
    else if (p[0] === "task" && p[2]) pgOpenTask(p[1], p[2]);
  };
  /* Push notifications carry a URL and sw.js navigates to it on click;
     an admin URL with ?open=kind:id lands on that record right after
     sign-in. Kinds: hot_lead, work_order, vendor, customer, and
     task:<src>:<id> with src "task" or "note". */
  function pgBootDeepLink() {
    var m = /[?&]open=([^&]+)/.exec(location.search || "");
    if (!m) return;
    var spec = decodeURIComponent(m[1]).replace(/:/g, "|");
    if (window.pgHomeJump) window.pgHomeJump(spec);
  }

  // ---------- Row actions ----------
  // v112: manual work-order status changer (the detail-view Status
  // dropdown, data-wostatus). Saves on change with the same update
  // pattern as the price save, then refreshes via loadAll().
  document.addEventListener("change", function (e) {
    var sel = e.target && e.target.closest ? e.target.closest("[data-wostatus]") : null;
    if (!sel) return;
    var woStatusId = sel.getAttribute("data-wostatus");
    var newStatus = sel.value;
    if (!woStatusId || !newStatus) return;
    var statusMsg = sel.parentElement ? sel.parentElement.querySelector(".wo-status-msg") : null;
    if (statusMsg) statusMsg.textContent = "Saving...";
    db.collection("work_orders").doc(woStatusId).update({
      status: newStatus,
      updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    }).then(function () {
      if (statusMsg) statusMsg.textContent = "Saved ✓";
      logActivity("Changed a work order status to " + String(newStatus).replace(/_/g, " "));
      loadAll();
    }, function () {
      if (statusMsg) { statusMsg.style.color = "#c0392b"; statusMsg.textContent = "Save failed, try again."; }
      loadAll();
    });
  });
  // v112: quick lead temperature changers (lead detail modal header +
  // bell detail, data-hltemp). Saves on change; pgLeadGate blocks the
  // save when another team member holds the lead's claim, and the
  // selects render disabled on locked leads.
  document.addEventListener("change", function (e) {
    var tsel = e.target && e.target.closest ? e.target.closest("[data-hltemp]") : null;
    if (!tsel || tsel.disabled) return;
    var leadTempId = tsel.getAttribute("data-hltemp");
    var newTempVal = tsel.value;
    if (!leadTempId || !newTempVal) return;
    var leadData = hlLeadData(leadTempId);
    if (!pgLeadGate(leadData)) { tsel.value = leadTemp(leadData); return; }
    var tempMsg = tsel.parentElement ? tsel.parentElement.querySelector(".pg-temp-msg") : null;
    if (tempMsg) tempMsg.textContent = "Saving...";
    db.collection("hot_leads").doc(leadTempId).update({
      temperature: newTempVal,
      updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    }).then(function () {
      if (tempMsg) tempMsg.textContent = "Saved ✓";
      logActivity("Changed a lead temperature to " + newTempVal);
      loadHotLeads();
      var noteModal = $("hlNoteModal");
      if (hlNoteId === leadTempId && noteModal && !noteModal.classList.contains("hidden")) openHotLeadNotes(leadTempId);
    }, function () {
      if (tempMsg) { tempMsg.style.color = "#c0392b"; tempMsg.textContent = "Save failed, try again."; }
      tsel.value = leadTemp(leadData);
    });
  });

  /* Task Open button resolver (Edwin, Dec 12, 2026): the Tasks list
     renders an Open button for every task carrying an entityType and
     entityId, but the click handler only knew vendor / work_order /
     hot_lead / customer. Tasks linked to a customer quote (the auto
     quote follow-ups), older "lead" tasks (their entityId is a
     hot_leads doc id), and one-off types like "government_bid",
     "partner", "other" or the string "undefined" silently did
     nothing, so staff had to open a second dashboard to find the
     record. Known types open directly; anything else resolves the id
     against the collections in order and opens the first record that
     exists. */
  function openTaskEntity(type, id) {
    if (!id) { alert("That linked record could not be found. It may have been deleted."); return; }
    if (type === "vendor") { openVendor(id); return; }
    if (type === "work_order") { openWorkOrderNotes(id); return; }
    if (type === "hot_lead" || type === "lead") { openHotLeadNotes(id); return; }
    if (type === "customer") { openCustomer(id); return; }
    if (type === "customer_quote") { openQuoteEditor(id); return; }
    var tries = [
      ["hot_leads", openHotLeadNotes],
      ["customer_quotes", openQuoteEditor],
      ["work_orders", openWorkOrderNotes],
      ["customers", openCustomer],
      ["vendors", openVendor]
    ];
    var step = function (i) {
      if (i >= tries.length) { alert("That linked record could not be found. It may have been deleted."); return; }
      db.collection(tries[i][0]).doc(id).get().then(function (snap) {
        if (snap.exists) tries[i][1](id);
        else step(i + 1);
      }).catch(function () { step(i + 1); });
    };
    step(0);
  }

  document.addEventListener("click", function (e) {
    var t = e.target, d = t.dataset;
    var hlActionEl = t.closest ? t.closest("[data-hlstagefilter],[data-hltempfilter],[data-hldetail],[data-hlstep],[data-hlpark],[data-hlrevive]") : null;
    if (hlActionEl) d = hlActionEl.dataset;
    var woFilterEl = t.closest ? t.closest("[data-wofilter]") : null;
    if (woFilterEl) d = woFilterEl.dataset;
    var woOpenEl = t.closest ? t.closest("[data-woopen]") : null;
    if (woOpenEl) d = woOpenEl.dataset;
    var woUnassignEl = t.closest ? t.closest("[data-wounassign]") : null;
    if (woUnassignEl) d = woUnassignEl.dataset;
    var woAssignEl = t.closest ? t.closest("[data-woassign]") : null;
    if (woAssignEl) d = woAssignEl.dataset;
    var woAssignQuietEl = t.closest ? t.closest("[data-woassignquiet]") : null;
    if (woAssignQuietEl) d = woAssignQuietEl.dataset;
    var woPhotoDelEl = t.closest ? t.closest("[data-wophotodel]") : null;
    if (woPhotoDelEl) d = woPhotoDelEl.dataset;
    var woPhotoEl = t.closest ? t.closest("[data-wophoto]") : null;
    if (woPhotoEl) d = woPhotoEl.dataset;
    var qOfficeEl = t.closest ? t.closest("[data-qofficetoggle]") : null;
    if (qOfficeEl) d = qOfficeEl.dataset;
    var q94El = t.closest ? t.closest("[data-q94toggle]") : null;
    if (q94El) d = q94El.dataset;
    var rpOpenEl = t.closest ? t.closest("[data-rpopen]") : null;
    if (rpOpenEl) d = rpOpenEl.dataset;
    var woPrevEl = t.closest ? t.closest("[data-woprevlang],[data-woprevconfirm],[data-woprevcancel]") : null;
    if (woPrevEl) d = woPrevEl.dataset;
    var custVisitEl = t.closest ? t.closest("[data-custvisit]") : null;
    if (custVisitEl) d = custVisitEl.dataset;
    var tkfEl = t.closest ? t.closest("[data-tkfilter]") : null;
    if (tkfEl) { tkEntityFilter = tkfEl.getAttribute("data-tkfilter") || "all"; loadFollowUps(); }
    var taskForEl = t.closest ? t.closest("[data-taskfor]") : null;
    if (taskForEl) d = taskForEl.dataset;
    var tscClaimEl = t.closest ? t.closest("[data-tscclaimlead]") : null;
    if (tscClaimEl) d = tscClaimEl.dataset;
    if (d.taskfor) {
      var tp = String(d.taskfor).split("|"), tName = "";
      if (tp[0] === "hot_lead" && !pgLeadGate(hlLeadData(tp[1]))) return;
      if (tp[0] === "hot_lead") { var lr = hlLeads.find(function (x) { return x.id === tp[1]; }); if (lr && lr.d) tName = lr.d.name || ""; }
      if (tp[0] === "work_order") { var wr = woOrders.find(function (x) { return x.id === tp[1]; }); var wd = wr ? (wr.d || wr) : null; if (wd) tName = wd.customerName || wd.title || ""; }
      openTaskForm({ entityType: tp[0], entityId: tp[1], entityName: tName });
    }
    if (d.wodone) {
      logActivity("Marked a work order done");
      var woRef = db.collection("work_orders").doc(d.wodone);
      woRef.get().then(function (snap) {
        var w = snap.exists ? snap.data() : null;
        return woRef.update({ status: "done" }).then(function () { return w; });
      }).then(function (w) {
        // Completing a job also stamps the linked CRM customer (via the
        // source lead or a direct customerId) so last-service stays current.
        return custServicedFromWorkOrder(w);
      }).then(function () { loadAll(); }, function () { loadAll(); });
    }
    var woPriceEl = t.closest ? t.closest("[data-wopricesave]") : null;
    if (woPriceEl) {
      var card = woPriceEl.closest(".woq-card");
      var inp = card ? card.querySelector(".wo-price-in") : null;
      var val = inp ? parseFloat(inp.value) : 0;
      if (val > 0) {
        db.collection("work_orders").doc(woPriceEl.getAttribute("data-wopricesave")).update({ jobPrice: val }).then(function () { loadAll(); });
        logActivity("Set a job price for costing");
      }
    }
    // v159: work-order schedule editor save/clear (the detail-view
    // Scheduled row, data-woschedsave / data-woschedclear). Writes
    // scheduledFor in the same local ISO string shape the recurring
    // plan creator writes ("YYYY-MM-DDTHH:MM:00"; noon when no time
    // is picked), so every reader that parses it today keeps working.
    // A doc that already carries the legacy scheduledAt gets it
    // mirrored to the same value, because the detail row and the
    // vendor timeline read scheduledAt ahead of scheduledFor and
    // would otherwise keep showing the old time. Clear deletes both.
    var woSchedSaveEl = t.closest ? t.closest("[data-woschedsave]") : null;
    if (woSchedSaveEl) {
      var schedCard = woSchedSaveEl.closest(".woq-card");
      var schedDateInp = schedCard ? schedCard.querySelector(".wo-sched-date") : null;
      var schedTimeInp = schedCard ? schedCard.querySelector(".wo-sched-time") : null;
      var schedMsg = schedCard ? schedCard.querySelector(".wo-sched-msg") : null;
      var schedDateVal = schedDateInp ? String(schedDateInp.value || "") : "";
      if (!/^\d{4}-\d{2}-\d{2}$/.test(schedDateVal)) {
        if (schedMsg) { schedMsg.style.color = "#c0392b"; schedMsg.textContent = "Pick a date first."; }
      } else {
        var schedTimeVal = schedTimeInp && /^\d{2}:\d{2}$/.test(String(schedTimeInp.value || "")) ? String(schedTimeInp.value) : "12:00";
        var schedNewVal = schedDateVal + "T" + schedTimeVal + ":00";
        var schedRef = db.collection("work_orders").doc(woSchedSaveEl.getAttribute("data-woschedsave"));
        if (schedMsg) schedMsg.textContent = "Saving...";
        schedRef.get().then(function (snap) {
          var upd = { scheduledFor: schedNewVal, updatedAt: firebase.firestore.FieldValue.serverTimestamp() };
          if (snap.exists && snap.data() && snap.data().scheduledAt != null) upd.scheduledAt = schedNewVal;
          return schedRef.update(upd);
        }).then(function () {
          if (schedMsg) schedMsg.textContent = "Saved ✓";
          logActivity("Rescheduled a work order to " + schedDateVal + " " + schedTimeVal);
          loadAll();
        }, function () {
          if (schedMsg) { schedMsg.style.color = "#c0392b"; schedMsg.textContent = "Save failed, try again."; }
          loadAll();
        });
      }
    }
    var woSchedClearEl = t.closest ? t.closest("[data-woschedclear]") : null;
    if (woSchedClearEl) {
      var clearCard = woSchedClearEl.closest(".woq-card");
      var clearMsg = clearCard ? clearCard.querySelector(".wo-sched-msg") : null;
      var clearRef = db.collection("work_orders").doc(woSchedClearEl.getAttribute("data-woschedclear"));
      if (clearMsg) clearMsg.textContent = "Saving...";
      clearRef.get().then(function (snap) {
        var del = firebase.firestore.FieldValue.delete();
        var upd = { scheduledFor: del, updatedAt: firebase.firestore.FieldValue.serverTimestamp() };
        if (snap.exists && snap.data() && snap.data().scheduledAt != null) upd.scheduledAt = del;
        return clearRef.update(upd);
      }).then(function () {
        if (clearMsg) clearMsg.textContent = "Saved ✓";
        logActivity("Cleared a work order schedule");
        loadAll();
      }, function () {
        if (clearMsg) { clearMsg.style.color = "#c0392b"; clearMsg.textContent = "Save failed, try again."; }
        loadAll();
      });
    }
    var infoReqEl = t.closest ? t.closest("[data-inforeq]") : null;
    if (infoReqEl) {
      var irParts = String(infoReqEl.getAttribute("data-inforeq")).split("|");
      var irRef = db.collection("work_orders").doc(irParts[0]);
      irRef.get().then(function (snap) {
        if (!snap.exists) return null;
        var reqs = (Array.isArray(snap.data().infoRequests) ? snap.data().infoRequests : []).slice();
        var irIdx = Number(irParts[1]);
        if (reqs[irIdx]) reqs[irIdx] = Object.assign({}, reqs[irIdx], { status: "answered", answeredAt: new Date().toISOString() });
        return irRef.update({ infoRequests: reqs });
      }).then(function () { loadAll(); }, function () { loadAll(); });
      logActivity("Marked a vendor info request answered");
    }
    if (d.wodel) deleteWorkOrder(d.wodel);
    if (d.wounassign) unassignVendor(d.wounassign);
    if (d.woassign) assignVendor(d.woassign, woAssignEl || t);
    if (d.woassignquiet) assignVendor(d.woassignquiet, woAssignQuietEl || t, true);
    if (d.wophotodel) removeWoPhoto(d.wophotodel, d.wophotourl);
    if (d.woedit) enterEditMode(d.woedit);
    if (d.wonotes) openWorkOrderNotes(d.wonotes);
    if (d.woopen) { woOpenId = (woOpenId === d.woopen) ? null : d.woopen; renderWorkOrders(); }
    if (d.wosend) openWoSendPreview(d.wosend, t);
    if (d.woboard) toggleWoBoard(d.woboard, t);
    if (d.woprevlang) { woPrevLang = d.woprevlang; renderWoPrev(); }
    if (d.woprevconfirm) confirmWoSend(woPrevEl || t);
    if (d.woprevcancel) closeWoSendPreview();
    if (d.custvisit) openCustVisitDetail(d.custvisit);
    if (qOfficeEl) pgToggleOfficeInfo(qOfficeEl);
    if (d.q94toggle) {
      var q94Parts = String(d.q94toggle).split("|");
      if (q94Parts[0] === "vendor") q94ToggleVendorQuote(q94Parts[1]);
      else if (q94Parts[0] === "customer") q94ToggleCustomerQuote(q94Parts[1]);
    }
    if (d.wophoto) {
      // v86: register the whole group from the thumbnail's container so
      // the lightbox can step through it (see openPhotoGallery).
      var lbBtns = null;
      if (woPhotoEl) {
        var lbBox = (woPhotoEl.closest ? woPhotoEl.closest(".athumbs, .woq-thumbs, .sr-photos") : null) || woPhotoEl.parentElement;
        if (lbBox && lbBox.querySelectorAll) lbBtns = Array.prototype.slice.call(lbBox.querySelectorAll("[data-wophoto]"));
      }
      if (lbBtns && lbBtns.length > 1) {
        openPhotoGallery(lbBtns.map(function (b) {
          return { big: b.getAttribute("data-wophoto"), orig: b.getAttribute("data-wophotoorig") };
        }), lbBtns.indexOf(woPhotoEl));
      } else {
        openPhotoLightbox(d.wophoto, d.wophotoorig);
      }
    }
    var lbNavEl = t.closest ? t.closest("[data-lbnav]") : null;
    if (lbNavEl) lbNav(lbNavEl.getAttribute("data-lbnav"));
    // v86: only the backdrop itself or the close button closes the
    // lightbox now; taps on the photo or the gallery arrows must not.
    if (t.id === "pgLightbox" || t.id === "pgLightboxClose") closePhotoLightbox();
    if (t.id === "woPrevClose" || t.id === "woPrevModal") closeWoSendPreview();
    if (t.id === "woNoteClose" || t.id === "woNoteModal" || t.id === "woNoteBack") closeWorkOrderNotes();
    if (t.id === "vdClose" || t.id === "vdModal" || t.id === "vdBack") closeVendor();
    if (d.fudone) {
      db.collection("item_notes").doc(d.fudone).update({
        followUpDone: true,
        completedAt: firebase.firestore.FieldValue.serverTimestamp(),
        completedByEmail: me ? me.email : "",
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      }).then(function () {
        logActivity("Completed a follow-up");
        loadFollowUps();
        if (woNoteId) loadItemNotes("work_order", woNoteId, $("wonNotes"));
        if (vdId) loadItemNotes("vendor", vdId, $("vdNotes"));
        if (hlNoteId) loadItemNotes("hot_lead", hlNoteId, $("hlnNotes"));
        if (custId) loadItemNotes("customer", custId, $("cnNotes"));
      }).catch(function () {});
    }
    if (d.fuopen) {
      var fp = d.fuopen.split("|");
      openTaskEntity(fp[0], fp[1]);
    }
    if (d.fusnooze) {
      var nref = db.collection("item_notes").doc(d.fusnooze);
      nref.get().then(function (s) {
        if (!s.exists || !s.data().followUpOn) return;
        return nref.update({
          followUpOn: tkShiftKey(s.data().followUpOn, 1),
          updatedAt: firebase.firestore.FieldValue.serverTimestamp()
        });
      }).then(function () { logActivity("Snoozed a follow-up by a day"); loadFollowUps(); }).catch(function () {});
    }
    if (d.fuundo) {
      db.collection("item_notes").doc(d.fuundo).update({
        followUpDone: false,
        completedAt: firebase.firestore.FieldValue.delete(),
        completedByEmail: firebase.firestore.FieldValue.delete(),
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      }).then(function () { logActivity("Reopened a follow-up"); loadFollowUps(); }).catch(function () {});
    }
    if (d.fueditdate) { var fep = d.fueditdate.split("|"); openTaskDateModal("note", fep[0], fep[1]); }
    if (d.taskdone) {
      db.collection("tasks").doc(d.taskdone).update({
        done: true,
        doneAt: firebase.firestore.FieldValue.serverTimestamp(),
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      }).then(function () { logActivity("Completed a task"); loadFollowUps(); }).catch(function () {});
    }
    if (d.tasksnooze) {
      var tref = db.collection("tasks").doc(d.tasksnooze);
      tref.get().then(function (s) {
        if (!s.exists) return;
        return tref.update({
          dueDate: tkShiftKey(s.data().dueDate || localDateKey(new Date()), 1),
          updatedAt: firebase.firestore.FieldValue.serverTimestamp()
        });
      }).then(function () { logActivity("Snoozed a task by a day"); loadFollowUps(); }).catch(function () {});
    }
    if (d.taskundo) {
      db.collection("tasks").doc(d.taskundo).update({
        done: false,
        doneAt: firebase.firestore.FieldValue.delete(),
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      }).then(function () { logActivity("Reopened a task"); loadFollowUps(); }).catch(function () {});
    }
    if (d.taskeditdate) { var tep = d.taskeditdate.split("|"); openTaskDateModal("task", tep[0], tep[1]); }
    if (d.aihandle) { var ahp = String(d.aihandle).split("|"); aiHandleTask(ahp[0], ahp[1]); }
    if (d.tkremove) {
      var trp = String(d.tkremove).split("|");
      if (trp[0] === "note") {
        // Note follow-ups are file history: clearing the date removes the
        // item from the Tasks queue, the note itself is NOT deleted.
        if (confirm("Remove this follow-up? The note stays in the file.")) {
          db.collection("item_notes").doc(trp[1]).update({
            followUpOn: null,
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
          }).then(function () { logActivity("Removed a follow-up from Tasks"); loadFollowUps(); })
            .catch(function (e2) { alert("Could not remove this follow-up: " + (e2.message || e2)); });
        }
      } else if (confirm("Remove this task?")) {
        db.collection("tasks").doc(trp[1]).delete()
          .then(function () { logActivity("Removed a task"); loadFollowUps(); })
          .catch(function (e2) { alert("Could not remove this task: " + (e2.message || e2)); });
      }
    }
    if (t.id === "taskFormClose" || t.id === "taskFormModal") closeTaskForm();
    if (t.id === "taskDateClose" || t.id === "taskDateModal") closeTaskDateModal();
    if (t.id === "cqClose" || t.id === "cqModal") closeCustomerQuoteBuilder();
    if (d.custdetail) openCustomer(d.custdetail);
    if (d.custnotes) openCustomer(d.custnotes);
    if (d.custtask) {
      var ctd = custRowData(d.custtask);
      openTaskForm({ entityType: "customer", entityId: d.custtask, entityName: (ctd && ctd.name) || "Customer" });
    }
    if (d.custemail) logActivity("Emailed customer");
    if (d.custedit) openCustomerForm(d.custedit);
    if (d.custdel) deleteCustomer(d.custdel);
    if (d.cqdel) deleteCustomerQuote(d.cqdel);
    if (d.cqsign) markCustomerQuoteSigned(d.cqsign);
    if (d.wofilter) { woFilter = d.wofilter; renderWorkOrders(); }
    if (d.wotocrm) {
      makeCustomerFromWO(d.wotocrm).then(function () { renderWorkOrders(); })
        .catch(function (e) { alert("Could not create customer: " + (e.message || e)); });
    }
    if (d.woviewcustomer) {
      var wvCustId = d.woviewcustomer;
      var woNavBtn = document.querySelector('#pgNavDrawer [data-atab="customers"]');
      if (woNavBtn) woNavBtn.click();
      openCustomer(wvCustId);
    }
    if (d.hlmakecustomer) {
      var mkId = d.hlmakecustomer;
      if (pgLeadGate(hlLeadData(mkId))) {
        makeCustomerFromLead(mkId).then(function () {
          loadHotLeads();
          if (hlNoteId === mkId) openHotLeadNotes(mkId);
        }).catch(function (e) { alert("Could not create customer: " + (e.message || e)); });
      }
    }
    if (d.hlviewcustomer) {
      var cvId = d.hlviewcustomer;
      closeHotLeadNotes();
      var custNavBtn = document.querySelector('#pgNavDrawer [data-atab="customers"]');
      if (custNavBtn) custNavBtn.click();
      openCustomer(cvId);
    }
    if (t.id === "custClose" || t.id === "custModal" || t.id === "custBack") closeCustomer();
    if (t.id === "custFormClose" || t.id === "custFormModal") closeCustomerForm();
    if (d.hlfilter) { hlFilter = d.hlfilter; renderHotLeads(); }
    if (d.rpdone) rpMarkNextDone(d.rpdone);
    if (d.rpopen) rpTogglePlan(d.rpopen, t);
    if (d.rpdel) rpDeletePlan(d.rpdel);
    // Legacy attributes map onto the one combined filter (v117).
    if (d.hlstagefilter) { hlFilter = d.hlstagefilter; renderHotLeads(); }
    if (d.hltempfilter) { hlFilter = d.hltempfilter; renderHotLeads(); }
    if (d.hldetail) openHotLeadNotes(d.hldetail);
    if (d.hlstep && d.stage) hlStageChanged(d.hlstep, d.stage);
    if (d.hlpark) hlStageChanged(d.hlpark, "cold");
    if (d.hlrevive) hlStageChanged(d.hlrevive, "contacted");
    if (d.hlnotes) openHotLeadNotes(d.hlnotes);
    if (d.hledit) openHotLeadForm(d.hledit);
    if (d.hldel) deleteHotLead(d.hldel);
    if (d.hlbell) markLeadSeen(d.hlbell);
    if (d.homejump) window.pgHomeJump(d.homejump);
    if (d.hlconvert) openHotLeadConvert(d.hlconvert);
    if (d.hlclaim) claimHotLead(d.hlclaim);
    if (d.tscclaimlead) tscClaimLeadFromCard(d.tscclaimlead);
    if (d.hlrelease) releaseHotLead(d.hlrelease);
    if (d.hlviewwo) { closeHotLeadConvert(); closeHotLeadNotes(); gotoWorkOrders(); }
    if (t.id === "hlNoteClose" || t.id === "hlNoteModal" || t.id === "hlBack") closeHotLeadNotes();
    if (t.id === "hlFormClose" || t.id === "hlFormModal") closeHotLeadForm();
    if (t.id === "hlConvertClose" || t.id === "hlConvertModal") closeHotLeadConvert();
    if (d.calwo) calFromWorkOrder(d.calwo);
    if (d.calquote) calFromQuote(d.calquote);
    if (d.callead) calFromLead(d.callead);
    if (d.qok) {
      var parts = d.qok.split("|"), qid = parts[0], woid = parts[1];
      db.collection("quotes").doc(qid).get().then(function (qsnap) {
        var q = qsnap.data();
        return db.collection("quotes").doc(qid).update({ status: "approved" }).then(function () {
          return db.collection("work_orders").doc(woid).update({
            vendorId: q.vendorId, vendorBusiness: q.vendorBusiness,
            payAgreed: q.price, status: "accepted"
          });
        });
      }).then(function () { logActivity("Approved a quote"); loadAll(); });
    }
    if (d.qno) { logActivity("Declined a quote"); db.collection("quotes").doc(d.qno).update({ status: "declined" }).then(loadAll); }
    if (d.cqbuild) openCustomerQuoteBuilder(d.cqbuild);
    if (d.wobuildquote) openWoQuoteBuilder(d.wobuildquote);
    if (d.vopen) openVendor(d.vopen);
    if (d.vrestore) restoreVendor(d.vrestore);
    if (d.varchive) archiveVendorById(d.varchive);
    if (d.staffdel && confirm("Remove this team member?")) { logActivity("Removed a team member"); db.collection("staff").doc(d.staffdel).delete().then(loadTeam); }
    if (d.invdel) { logActivity("Cancelled a team invite"); db.collection("staff_invites").doc(d.invdel).delete().then(loadTeam); }
  });

  document.addEventListener("keydown", function (e) {
    // v86: left/right arrows step the photo gallery while it is open.
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      var lbEl = $("pgLightbox");
      if (lbEl && !lbEl.classList.contains("hidden")) { lbStep(e.key === "ArrowLeft" ? -1 : 1); return; }
    }
    if (e.key !== "Escape") return;
    var modalOpen = !$("vdModal").classList.contains("hidden") ||
      !$("woNoteModal").classList.contains("hidden") || !$("hlNoteModal").classList.contains("hidden") ||
      !$("hlFormModal").classList.contains("hidden") || !$("hlConvertModal").classList.contains("hidden") ||
      !$("custModal").classList.contains("hidden") || !$("custFormModal").classList.contains("hidden") ||
      !$("taskFormModal").classList.contains("hidden") || !$("taskDateModal").classList.contains("hidden") ||
      !$("cqModal").classList.contains("hidden") ||
      !$("woPrevModal").classList.contains("hidden") ||
      !$("pgLightbox").classList.contains("hidden") ||
      !$("cal2Modal").classList.contains("hidden");
    if (!$("pgLightbox").classList.contains("hidden")) closePhotoLightbox();
    if (!$("woPrevModal").classList.contains("hidden")) closeWoSendPreview();
    if (!$("cqModal").classList.contains("hidden")) closeCustomerQuoteBuilder();
    if (!$("vdModal").classList.contains("hidden")) closeVendor();
    if (!$("woNoteModal").classList.contains("hidden")) closeWorkOrderNotes();
    if (!$("hlConvertModal").classList.contains("hidden")) closeHotLeadConvert();
    if (!$("hlNoteModal").classList.contains("hidden")) closeHotLeadNotes();
    if (!$("hlFormModal").classList.contains("hidden")) closeHotLeadForm();
    if (!$("taskDateModal").classList.contains("hidden")) closeTaskDateModal();
    if (!$("taskFormModal").classList.contains("hidden")) closeTaskForm();
    if (!$("custFormModal").classList.contains("hidden")) closeCustomerForm();
    if (!$("custModal").classList.contains("hidden")) closeCustomer();
    if (bellIsOpen()) setBellOpen(false);
    if (!modalOpen && navOpen) setNavOpen(false);
  });

  /* ============================================================
     WEBSITE TRAFFIC — ownerOnlyTraffic (Edwin's hard rule, Oct 19)
     ONLY the owner account (edblucorp@gmail.com = ADMIN_EMAIL) can
     ever see website traffic. Not Natasha, not any staff account,
     not even a staff doc with role "admin". Three locks:
       1. The nav button ships hidden (style="display:none") and is
          revealed in the auth handler ONLY when isAdmin is true,
          which is set from user.email === ADMIN_EMAIL alone.
       2. startTraffic() re-checks me.email === ADMIN_EMAIL before
          the Firestore listener is ever created; for anyone else
          the visits query never runs, so no traffic data is even
          fetched into their browser.
       3. renderTraffic() re-checks the same email before painting,
          so even a forced-visible section stays empty for staff.
     Data: the "visits" collection written by the site.js beacon
     (type "view" pageviews + type "click" events, city-level geo).
     Firestore rules mirror this gate: reads are owner-email-only.
     ============================================================ */
  var trafficStarted = false, trafficRows = [], trafficCities = [];
  var trafficMap = null, trafficMarkers = null, trafficMapWanted = false;

  function startTraffic() {
    if (!me || me.email !== ADMIN_EMAIL) return; // ownerOnlyTraffic
    if (trafficStarted) return;
    trafficStarted = true;
    var since = new Date(Date.now() - 30 * 24 * 3600 * 1000).toISOString();
    liveOn("traffic",
      db.collection("visits").where("ts", ">=", since).orderBy("ts", "desc").limit(5000),
      function (qs) {
        trafficRows = [];
        qs.forEach(function (d) { trafficRows.push(d.data()); });
        renderTraffic();
      },
      function () { /* collection may not exist yet; panel stays at zero */ });
  }

  // __AGG_BEGIN__ (extracted verbatim by the aggregation simulation)
  function aggregateTraffic(rows, nowMs) {
    var dayMs = 24 * 3600 * 1000;
    var todayKey = new Date(nowMs).toISOString().slice(0, 10);
    var cutoff30 = nowMs - 30 * dayMs, cutoff7 = nowMs - 7 * dayMs;
    var tiles = { visitorsToday: 0, viewsToday: 0, views7: 0, views30: 0 };
    var sessionsToday = {}, byDay = {}, byPage = {}, bySource = {}, byClick = {};
    var cities = {}, sessions = {};
    rows.forEach(function (r) {
      var t = Date.parse(r.ts || "");
      if (isNaN(t) || t < cutoff30) return;
      var sid = r.session || "";
      if (sid) {
        if (!sessions[sid]) sessions[sid] = { events: [], source: "", city: "", region: "", start: r.ts, last: r.ts };
        var s = sessions[sid];
        s.events.push(r);
        if (!s.source && r.source) s.source = r.source;
        if (!s.city && r.city) { s.city = r.city; s.region = r.region || ""; }
        if (String(r.ts) < String(s.start)) s.start = r.ts;
        if (String(r.ts) > String(s.last)) s.last = r.ts;
        if (r.city && isFinite(+r.lat) && isFinite(+r.lng)) {
          var ck = r.city + "|" + (r.region || "");
          if (!cities[ck]) cities[ck] = { city: r.city, region: r.region || "", country: r.country || "", lat: +r.lat, lng: +r.lng, sessions: {} };
          cities[ck].sessions[sid] = 1;
        }
      }
      if (r.type === "click") {
        if (r.target) byClick[r.target] = (byClick[r.target] || 0) + 1;
        return;
      }
      // pageview: type "view" (rows without a type count as views too)
      if (String(r.ts).slice(0, 10) === todayKey) {
        tiles.viewsToday++;
        if (sid) sessionsToday[sid] = 1;
      }
      if (t >= cutoff7) tiles.views7++;
      tiles.views30++;
      var dk = String(r.ts).slice(0, 10);
      byDay[dk] = (byDay[dk] || 0) + 1;
      if (r.path) byPage[r.path] = (byPage[r.path] || 0) + 1;
      var src = r.source || "Direct";
      bySource[src] = (bySource[src] || 0) + 1;
    });
    tiles.visitorsToday = Object.keys(sessionsToday).length;
    var series = [];
    for (var i = 13; i >= 0; i--) {
      var d = new Date(nowMs - i * dayMs), k = d.toISOString().slice(0, 10);
      series.push({ day: k, label: (d.getMonth() + 1) + "/" + d.getDate(), views: byDay[k] || 0 });
    }
    function topN(map, n) {
      return Object.keys(map).map(function (k) { return { k: k, v: map[k] }; })
        .sort(function (a, b) { return (b.v - a.v) || (a.k < b.k ? -1 : 1); }).slice(0, n);
    }
    var cityList = Object.keys(cities).map(function (k) {
      var c = cities[k];
      return { city: c.city, region: c.region, country: c.country, lat: c.lat, lng: c.lng, visitors: Object.keys(c.sessions).length };
    }).sort(function (a, b) { return b.visitors - a.visitors; });
    var journeys = Object.keys(sessions).map(function (sid) {
      var s = sessions[sid], views = 0, clicks = 0, segs = [];
      var evs = s.events.slice().sort(function (a, b) { return String(a.ts) < String(b.ts) ? -1 : 1; });
      evs.forEach(function (e) {
        if (e.type === "click") {
          clicks++;
          if (segs.length) segs[segs.length - 1].clicks.push(e.target || "");
          else segs.push({ path: e.path || "/", clicks: [e.target || ""] });
        } else { views++; segs.push({ path: e.path || "/", clicks: [] }); }
      });
      return { session: sid, start: s.start, last: s.last, source: s.source || "Direct",
               city: s.city || "", region: s.region || "", views: views, clicks: clicks, segs: segs };
    }).filter(function (j) { return j.views > 0; })
      .sort(function (a, b) { return String(a.last) < String(b.last) ? 1 : -1; }).slice(0, 20);
    return { tiles: tiles, series: series, topPages: topN(byPage, 8),
             topSources: topN(bySource, 8), topClicks: topN(byClick, 8),
             cities: cityList, journeys: journeys };
  }
  // __AGG_END__

  function trafficBarList(list, color) {
    if (!list.length) return '<p style="color:var(--faint)">No data yet.</p>';
    var max = Math.max.apply(null, list.map(function (x) { return x.v; }).concat([1]));
    return list.map(function (x) {
      return homeBar(esc(x.k), String(x.v), x.v / max * 100, color);
    }).join("");
  }

  function renderTraffic() {
    if (!me || me.email !== ADMIN_EMAIL) return; // ownerOnlyTraffic
    var agg = aggregateTraffic(trafficRows, Date.now());
    trafficCities = agg.cities;
    if ($("tr-visitors")) $("tr-visitors").textContent = agg.tiles.visitorsToday;
    if ($("tr-views-today")) $("tr-views-today").textContent = agg.tiles.viewsToday;
    if ($("tr-views-7")) $("tr-views-7").textContent = agg.tiles.views7;
    if ($("tr-views-30")) $("tr-views-30").textContent = agg.tiles.views30;
    var maxV = Math.max.apply(null, agg.series.map(function (s) { return s.views; }).concat([1]));
    if ($("tr-chart")) $("tr-chart").innerHTML = agg.series.map(function (s) {
      return homeBar(s.label, String(s.views), s.views / maxV * 100, "linear-gradient(90deg,#ffd968,#d9ab2b)");
    }).join("");
    if ($("tr-pages")) $("tr-pages").innerHTML = trafficBarList(agg.topPages, "linear-gradient(90deg,#0e7c86,#0b5560)");
    if ($("tr-sources")) $("tr-sources").innerHTML = trafficBarList(agg.topSources, "linear-gradient(90deg,#0e7c86,#0b5560)");
    if ($("tr-clicks")) $("tr-clicks").innerHTML = trafficBarList(agg.topClicks, "linear-gradient(90deg,#ffd968,#d9ab2b)");
    if ($("tr-cities")) {
      $("tr-cities").innerHTML = agg.cities.length
        ? '<table style="width:100%;border-collapse:collapse;font-size:.9rem"><tr><th style="text-align:left;padding:6px 8px">City</th><th style="text-align:left;padding:6px 8px">Region</th><th style="text-align:right;padding:6px 8px">Visitors</th></tr>' +
          agg.cities.map(function (c) {
            return '<tr><td style="padding:6px 8px;border-top:1px solid var(--line,#e6dfca)">' + esc(c.city) + '</td><td style="padding:6px 8px;border-top:1px solid var(--line,#e6dfca)">' + esc(c.region) + '</td><td style="padding:6px 8px;border-top:1px solid var(--line,#e6dfca);text-align:right"><strong>' + c.visitors + '</strong></td></tr>';
          }).join("") + "</table>"
        : '<p style="color:var(--faint)">No visitor locations yet. Locations are city-level only, from the visitor\u2019s connection, and appear once the tracker has run for a while.</p>';
    }
    if ($("tr-journeys")) {
      $("tr-journeys").innerHTML = agg.journeys.length
        ? agg.journeys.map(function (j) {
            var seq = j.segs.map(function (sg) {
              var c = sg.clicks.filter(Boolean);
              return esc(sg.path) + (c.length ? ' <span style="color:#8a6d2a">(clicked: ' + esc(c.join(", ")) + ')</span>' : "");
            }).join(' <span style="color:var(--faint)">&#8250;</span> ');
            var when = "";
            try { when = new Date(j.start).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }); } catch (e) {}
            var meta = [esc(j.source), j.city ? esc(j.city + (j.region ? ", " + j.region : "")) : "", when,
                        j.views + (j.views === 1 ? " view" : " views"), j.clicks + (j.clicks === 1 ? " click" : " clicks")]
                       .filter(Boolean).join(" · ");
            return '<div style="padding:10px 0;border-top:1px solid var(--line,#e6dfca)"><div style="font-weight:600;line-height:1.5">' + seq + '</div><div style="font-size:.82rem;color:var(--faint)">' + meta + '</div></div>';
          }).join("")
        : '<p style="color:var(--faint)">No journeys yet.</p>';
    }
    if (trafficMapWanted) plotTrafficMap();
  }

  // Leaflet loads lazily, only when the owner first opens this tab,
  // so the rest of the admin never pays for the map library.
  function ensureLeaflet(cb) {
    if (window.L) { cb(); return; }
    if (!document.querySelector('link[data-leaflet-css]')) {
      var lk = document.createElement("link");
      lk.rel = "stylesheet"; lk.setAttribute("data-leaflet-css", "1");
      lk.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
      document.head.appendChild(lk);
    }
    var sc = document.createElement("script");
    sc.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
    sc.onload = function () { cb(); };
    sc.onerror = function () { /* map stays a blank panel; table still works */ };
    document.head.appendChild(sc);
  }
  function plotTrafficMap() {
    var el = $("tr-map");
    if (!el || !window.L) return;
    if (!trafficMap) {
      trafficMap = L.map(el).setView([27.9, -81.6], 7); // centered on Florida
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 18, attribution: "&copy; OpenStreetMap contributors"
      }).addTo(trafficMap);
      trafficMarkers = L.layerGroup().addTo(trafficMap);
    }
    trafficMarkers.clearLayers();
    trafficCities.forEach(function (c) {
      L.circleMarker([c.lat, c.lng], {
        radius: 5 + Math.min(11, c.visitors * 2), color: "#8a6d2a",
        weight: 2, fillColor: "#d9ab2b", fillOpacity: 0.75
      }).bindPopup("<strong>" + esc(c.city) + (c.region ? ", " + esc(c.region) : "") + "</strong><br>" +
        c.visitors + (c.visitors === 1 ? " visitor" : " visitors")).addTo(trafficMarkers);
    });
    setTimeout(function () { try { trafficMap.invalidateSize(); } catch (e) {} }, 80);
  }
  document.querySelectorAll('[data-atab="traffic"]').forEach(function (b) {
    b.addEventListener("click", function () {
      if (!me || me.email !== ADMIN_EMAIL) return; // ownerOnlyTraffic
      trafficMapWanted = true;
      ensureLeaflet(function () { plotTrafficMap(); });
      setTimeout(function () { if (trafficMap) { try { trafficMap.invalidateSize(); } catch (e) {} } }, 300);
    });
  });

  /* ================================================================
     PAGE HEADS + CLICKABLE HOME TILES (v83, Edwin Oct 19)
     Every section opens with the same Daylight header band: gold
     kicker, serif title, one line on what the page is for, and the
     section's key live counts as chips. Chips are never dead: the
     Hot Leads / Work Orders / Tasks header chips carry the SAME
     data attributes as the in-page filter chips, so the central
     delegated handler routes them identically; the rest route
     through pgChipRoute below (tab jumps, the CRM quick filter,
     in-page scrolls, calendar view buttons). Counts are computed
     from the same in-memory caches and snapshots the sections
     themselves render from, and liveOn re-renders the heads
     (debounced) on every snapshot, so a head count can never
     disagree with the list under it.
     The six Home stat tiles are doors too (pgTileRoute): work
     tiles land on the board with the matching filter, and App
     installs / Push open a people list built from the very
     push_tokens snapshot loadStats counts, so the names behind
     the numbers are always the numbers on the tiles.
     ================================================================ */
  var pgHeadsTimer = null;
  function pgScheduleHeads() {
    if (pgHeadsTimer) return;
    pgHeadsTimer = setTimeout(function () { pgHeadsTimer = null; renderPageHeads(); }, 200);
  }
  function pgNavTo(tab) {
    var btn = document.querySelector('#pgNavDrawer [data-atab="' + tab + '"]') ||
      document.querySelector('[data-atab="' + tab + '"]');
    if (btn) btn.click();
  }
  function pgScrollToId(id) {
    var el = $(id);
    if (el && el.scrollIntoView) el.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  function pgSnapDocs(key) {
    var qs = liveCache[key], out = [];
    if (qs && qs.forEach) qs.forEach(function (d) { out.push({ id: d.id, d: d.data() || {} }); });
    return out;
  }
  // Merged task items, same source rules as renderFollowUps: open
  // notes need a followUpOn date; tasks split by their done flag.
  // v86: the done half is kept only for callers that want a historical
  // total; every visible list and head chip counts OPEN items only, so
  // the numbers always match what is on screen (completed tasks
  // disappear, per Edwin, Oct 19).
  function pgTaskItems() {
    var open = [], done = [];
    if (!fuSnaps.open || !fuSnaps.done || !fuSnaps.tasks) return { open: open, done: done };
    var today = localDateKey(new Date());
    fuSnaps.open.forEach(function (d) {
      var n = d.data();
      if (!n.followUpOn) return;
      open.push({ entityType: n.entityType || "", due: n.followUpOn });
    });
    fuSnaps.done.forEach(function (d) { done.push({ entityType: (d.data() || {}).entityType || "" }); });
    fuSnaps.tasks.forEach(function (d) {
      var t = d.data();
      var it = { entityType: t.entityType || "", due: t.dueDate || today };
      if (t.done) done.push(it); else open.push(it);
    });
    return { open: open, done: done };
  }
  function pgTasksDueCount() {
    var today = localDateKey(new Date());
    return pgTaskItems().open.filter(function (it) { return tkDueMeta(it.due, today).group <= 1; }).length;
  }
  function pgQuotesOpenCount() {
    if (quoteSnapDocs) return quoteSnapDocs.filter(function (d) { return quoteStillOpen(d.data()); }).length;
    var qs = liveCache["stats-q"];
    return qs && typeof qs.size === "number" ? qs.size : 0;
  }
  // v137 (Edwin, Dec 7, 2026): the "Quotes to review" tile and nav badge
  // used to count ONLY pending vendor quotes, so they read 0 while 18
  // customer quotes sat in Awaiting signature. The badge now counts all
  // open work on the Quotes tab: still-open vendor quotes plus customer
  // quotes awaiting signature (sent + prepared).
  function pgQuotesBadgeUpdate() {
    var total = pgQuotesOpenCount() + (cqAwaitingRows ? cqAwaitingRows.length : 0);
    var tile = $("as-quotes"); if (tile) tile.textContent = total;
    var mb = $("pg-nav-b-quotes"); if (mb) mb.textContent = total;
  }
  window.pgQuotesBadgeUpdate = pgQuotesBadgeUpdate;
  function pgCqCounts() {
    var sent = 0, signed = 0, paid = 0, due = 0;
    pgSnapDocs("contracts").forEach(function (r) {
      var q = r.d;
      if (q.status !== "signed") return;
      signed++;
      if (q.paidAt) paid++;
      else if ((Number(q.amountDueNow) || 0) > 0) due++;
    });
    pgSnapDocs("cq").forEach(function (r) { if (r.d.status === "sent" || r.d.status === "prepared") sent++; });
    return { sent: sent, signed: signed, paid: paid, due: due };
  }
  function pgChip(label, count, attrs, active) {
    return '<button type="button" class="pg-ph-chip' + (active ? " active" : "") + '" ' + attrs + ">" +
      esc(label) + (count != null ? ' <span class="cnt">' + count + "</span>" : "") + "</button>";
  }
  function pgRenderHead(tab, kick, title, tag, chipsHtml) {
    var box = $("pghead-" + tab);
    if (!box) return;
    box.innerHTML = '<div class="pg-ph-kick">' + esc(kick) + '</div>' +
      '<div class="pg-ph-title">' + esc(title) + "</div>" +
      '<p class="pg-ph-tag">' + esc(tag) + "</p>" +
      (chipsHtml ? '<div class="pg-ph-chips">' + chipsHtml + "</div>" : "");
  }
  function renderPageHeads() {
    try {
      // Home: jumps into the working tabs, counts from the same caches.
      var woC = { all: woOrders.length, quote: 0, active: 0, done: 0 };
      woOrders.forEach(function (it) { woC[woFilterGroup(it.d)]++; });
      pgRenderHead("home", "Start here", "Home",
        "The day at a glance: the $10K goal, today's work, and what needs you.",
        pgChip("Leads to work", homeStageCounts().total, 'data-pgchip="tab:hotleads"') +
        pgChip("Quotes to review", pgQuotesOpenCount(), 'data-pgchip="tab:quotes"') +
        pgChip("Active jobs", woC.active, 'data-pgchip="wo:active"') +
        pgChip("Tasks due", pgTasksDueCount(), 'data-pgchip="tab:followups"'));
      // Hot Leads: v117, no chips in the head. The tab's one combined
      // filter row (renderHlFilterChips) is the only filter section.
      pgRenderHead("hotleads", "Pipeline", "Hot Leads",
        "New inquiries and follow-ups in one queue. Claim it, call it, convert it.",
        "");
      // Work Orders: board filter chips, same attributes as the board's own.
      pgRenderHead("work", "Field work", "Work Orders",
        "Quote requests go out to vendors here; accepted jobs run on this board until they are done.",
        pgChip("All", woC.all, 'data-wofilter="all"', woFilter === "all") +
        pgChip("Quote requests", woC.quote, 'data-wofilter="quote"', woFilter === "quote") +
        pgChip("Active", woC.active, 'data-wofilter="active"', woFilter === "active") +
        pgChip("Done", woC.done, 'data-wofilter="done"', woFilter === "done"));
      // Quotes: two in-page lists plus the signed count next door.
      var cq = pgCqCounts();
      pgRenderHead("quotes", "Pricing", "Quotes to Review",
        "Vendor prices land here. Build the customer quote; once it is signed, the file moves to Contracts.",
        pgChip("To review", pgQuotesOpenCount(), 'data-pgchip="scroll:ad-quote-list"') +
        pgChip("Awaiting signature", cq.sent, 'data-pgchip="scroll:ad-cq-pending-list"') +
        pgChip("Signed", cq.signed, 'data-pgchip="tab:contracts"'));
      // CRM: chips drive the same quick presets as the filter panel.
      var winback = 0, annualR = 0, never = 0;
      custRows.forEach(function (it) {
        if (custIsWinBack(it.d)) winback++;
        if (custIsAnnualReady(it.d)) annualR++;
        if (!custLastMs(it.d)) never++;
      });
      pgRenderHead("customers", "Customers", "CRM",
        "Every customer in one record: visits, photos, notes, and what they owe.",
        pgChip("Customers", custRows.length, 'data-pgchip="crm:all"', custFilters.quick === "all") +
        pgChip("Win-back", winback, 'data-pgchip="crm:winback"', custFilters.quick === "winback") +
        pgChip("Annual ready", annualR, 'data-pgchip="crm:annual"', custFilters.quick === "annual") +
        pgChip("Never serviced", never, 'data-pgchip="crm:never"', custFilters.quick === "never"));
      // Contracts: no filters here, so chips jump to the related views.
      pgRenderHead("contracts", "Agreements", "Contracts",
        "Signed agreements live here for good. A customer's full record is in the CRM.",
        pgChip("Signed", cq.signed, 'data-pgchip="scroll:ad-contracts-list"') +
        pgChip("Paid", cq.paid, 'data-pgchip="scroll:ad-contracts-list"') +
        pgChip("Balance due", cq.due, 'data-pgchip="scroll:ad-contracts-list"') +
        pgChip("Awaiting signature", cq.sent, 'data-pgchip="tab:quotes"'));
      // Recurring Plans: count from the plan rows the tab itself built.
      var rpNames = {};
      pgSnapDocs("recplans-wo").forEach(function (r) { if (rpIsRecurringWo(r.d)) rpNames[String(r.d.customerName || r.d.customer || "Customer").toLowerCase()] = true; });
      var rpCount = Object.keys(rpNames).length;
      pgRenderHead("recurring", "Recurring work", "Recurring Plans",
        "Recurring customers on their own tab, separate from one-time quote requests, so they never get buried.",
        pgChip("Active plans", rpCount, 'data-pgchip="scroll:ad-recurring-list"') +
        pgChip("Work orders", woC.all, 'data-pgchip="tab:work"'));
      // Tasks: entity chips are the page's own filter chips.
      // v86: open items only, matching the visible list exactly.
      var tk = pgTaskItems();
      var tkC = {};
      tk.open.forEach(function (it) { tkC[it.entityType] = (tkC[it.entityType] || 0) + 1; });
      pgRenderHead("followups", "Follow-ups", "Tasks",
        "Follow-ups from calls, notes, and work orders, plus standalone tasks. Overdue first, then due today.",
        pgChip("All", tk.open.length, 'data-tkfilter="all"', tkEntityFilter === "all") +
        pgChip("Hot leads", tkC.hot_lead || 0, 'data-tkfilter="hot_lead"', tkEntityFilter === "hot_lead") +
        pgChip("Work orders", tkC.work_order || 0, 'data-tkfilter="work_order"', tkEntityFilter === "work_order") +
        pgChip("Customers", tkC.customer || 0, 'data-tkfilter="customer"', tkEntityFilter === "customer"));
      // Vendors: bench counts from the vendors snapshot itself.
      var vActive = 0, vPending = 0;
      pgSnapDocs("vendors").forEach(function (r) {
        var st = r.d.status || (r.d.verified ? "approved" : "pending");
        if (st === "archived" || st === "rejected") return;
        vActive++;
        if (st === "pending") vPending++;
      });
      pgRenderHead("vendors", "Crew bench", "Vendors",
        "Your crew bench. Tap a vendor's name to open the full profile: notes, areas, payout, and papers.",
        pgChip("Active vendors", vActive, 'data-pgchip="scroll:ad-vendor-list"') +
        pgChip("Awaiting approval", vPending, 'data-pgchip="scroll:ad-vendor-list"') +
        pgChip("Archived", archivedVendors.length, 'data-pgchip="vendarch"'));
      // Vendor Progress: bench + follow-up counts from the same caches.
      var vpAll = pgSnapDocs("vendors").filter(function (r) {
        var s2 = r.d.status || (r.d.verified ? "approved" : "pending");
        return s2 !== "archived" && s2 !== "rejected";
      });
      var vpFuDue = 0;
      pgTaskItems().open.forEach(function (it) {
        if (it.entityType === "vendor" && tkDueMeta(it.due, localDateKey(new Date())).group <= 1) vpFuDue++;
      });
      pgRenderHead("vprogress", "Crew bench", "Vendor Progress",
        "Every vendor's setup, jobs, and follow-ups in one list. Tap a name to open the full file.",
        pgChip("Vendors", vpAll.length, 'data-pgchip="scroll:ad-vp-list"') +
        pgChip("Follow-ups due", vpFuDue, 'data-pgchip="tab:followups"'));
      // Calendar: view + action chips (the tab's own buttons, clicked).
      pgRenderHead("calendar", "Schedule", "Calendar",
        "The PrimeGuard Google calendar, right in the dashboard. Tap a day to see its appointments; tap one for details.",
        pgChip("Today", null, 'data-pgchip="cal:today"') +
        pgChip("Up next", null, 'data-pgchip="cal:agenda"') +
        pgChip("Month", null, 'data-pgchip="cal:month"') +
        pgChip("+ Add appointment", null, 'data-pgchip="cal:add"'));
      // Traffic: counts read off the tab's own tiles, so they always match.
      var trV = $("tr-visitors"), tr30 = $("tr-views-30");
      pgRenderHead("traffic", "Owner only", "Website Traffic",
        "Who is visiting primeguardmia.com, where they come from, and what they tap.",
        pgChip("Visitors today", trV ? trV.textContent.trim() : "0", 'data-pgchip="scroll:tr-visitors"') +
        pgChip("Views, 30 days", tr30 ? tr30.textContent.trim() : "0", 'data-pgchip="scroll:tr-chart"') +
        pgChip("Journeys", null, 'data-pgchip="scroll:tr-journeys"') +
        pgChip("Top pages", null, 'data-pgchip="scroll:tr-pages"'));
    } catch (e) { if (window.console) console.warn("Page heads skipped:", e); }
  }
  function pgChipRoute(spec) {
    if (!spec) return;
    var kind = spec.split(":")[0], arg = spec.slice(kind.length + 1);
    if (kind === "tab") pgNavTo(arg);
    else if (kind === "wo") { pgNavTo("work"); woFilter = arg; renderWorkOrders(); }
    else if (kind === "hl") { pgNavTo("hotleads"); hlFilter = arg; renderHotLeads(); }
    else if (kind === "tk") { pgNavTo("followups"); tkEntityFilter = arg; loadFollowUps(); }
    else if (kind === "crm") { pgNavTo("customers"); custFilters.quick = arg; renderCustomers(); }
    else if (kind === "scroll") pgScrollToId(arg);
    else if (kind === "cal") {
      var id = { today: "cal2-today", agenda: "cal2-view-agenda", month: "cal2-view-month", add: "cal2-add" }[arg];
      var b = id && $(id);
      if (b) b.click();
    } else if (kind === "vendarch") {
      pgNavTo("vendors");
      if (!archivedOpen) { var tg = $("ad-vendor-archived-toggle"); if (tg) tg.click(); }
      setTimeout(function () { pgScrollToId("ad-vendor-archived-sec"); }, 60);
    }
    pgScheduleHeads();
  }
  function pgTileRoute(tile) {
    if (tile === "wo-open") { pgNavTo("work"); woFilter = "quote"; renderWorkOrders(); }
    else if (tile === "wo-active") { pgNavTo("work"); woFilter = "active"; renderWorkOrders(); }
    else if (tile === "quotes") pgNavTo("quotes");
    else if (tile === "vendors") pgNavTo("vendors");
    else if (tile === "apps") openPgPeople("apps");
    else if (tile === "push") openPgPeople("push");
    pgScheduleHeads();
  }
  /* ----- Installs / push people list: the names behind the tiles ----- */
  function pgPersonName(type, uid, email) {
    var i, r;
    if (type === "vendor") {
      var docs = pgSnapDocs("vendors");
      for (i = 0; i < docs.length; i++) if (docs[i].id === uid) {
        r = docs[i].d;
        return { name: r.business || r.name || "", sub: r.business && r.name && r.name !== r.business ? r.name : "" };
      }
      return null;
    }
    for (i = 0; i < custRows.length; i++) if (custRows[i].id === uid) return { name: custRows[i].d.name || "", sub: "" };
    if (email) {
      var em = String(email).toLowerCase();
      for (i = 0; i < custRows.length; i++) {
        r = custRows[i].d;
        if ((r.email && String(r.email).toLowerCase() === em) ||
            (r.contact && String(r.contact).toLowerCase().indexOf(em) > -1)) return { name: r.name || "", sub: "" };
      }
    }
    return null;
  }
  // Built from the SAME push_tokens snapshot (limit 500) and the SAME
  // two predicates loadStats counts: appInstalled stamps the App
  // installs tile, a live token stamps the Push tile. A row exists
  // exactly when one of the tiles counted that phone.
  function pgPeopleRows() {
    var qs = liveCache["stats-push"], rows = [];
    if (!qs || !qs.forEach) return rows;
    qs.forEach(function (doc) {
      var d = doc.data() || {};
      var installed = !!d.appInstalled, push = !!d.token;
      if (!installed && !push) return;
      var type = d.surface === "vendor" ? "vendor" : "customer";
      var who = pgPersonName(type, doc.id, d.email);
      var name = (who && who.name) || d.email || "Unknown";
      var sub = (who && who.sub) || (d.email && name !== d.email ? d.email : "");
      rows.push({ name: name, sub: sub, type: type, installed: installed, push: push });
    });
    rows.sort(function (a, b) {
      if (a.type !== b.type) return a.type === "vendor" ? -1 : 1;
      if (a.push !== b.push) return a.push ? -1 : 1;
      return String(a.name).localeCompare(String(b.name));
    });
    return rows;
  }
  function openPgPeople(mode) {
    var body = $("pgPeopleBody"), modal = $("pgPeopleModal");
    if (!body || !modal) return;
    var rows = pgPeopleRows();
    var inst = 0, on = 0, instC = 0, instV = 0, onC = 0, onV = 0;
    rows.forEach(function (r) {
      if (r.installed) { inst++; if (r.type === "vendor") instV++; else instC++; }
      if (r.push) { on++; if (r.type === "vendor") onV++; else onC++; }
    });
    var html = '<h3 id="pgPeopleTitle" style="margin:0 28px 4px 0">' + (mode === "push" ? "Push notifications" : "App installs") + "</h3>" +
      '<p class="sub" style="margin:0 0 6px">App installed: <strong>' + inst + "</strong> (" + instC + " cust · " + instV + " vend)" +
      ' · Push on: <strong>' + on + "</strong> (" + onC + " cust · " + onV + " vend). The same phones the Home tiles count.</p>";
    if (!rows.length) html += '<p style="color:var(--faint)">No app installs or push signups yet. When a customer or vendor installs the app or turns on notifications, they show up here by name.</p>';
    rows.forEach(function (r) {
      html += '<div class="pg-pp-row"><div class="grow"><strong>' + esc(r.name) + "</strong>" +
        (r.sub ? "<small>" + esc(r.sub) + "</small>" : "") +
        "<small>" + (r.type === "vendor" ? "Vendor" : "Customer") + "</small></div>" +
        '<span class="pg-pp-flag ' + (r.installed ? "on" : "off") + '">App ' + (r.installed ? "installed" : "not installed") + "</span>" +
        '<span class="pg-pp-flag ' + (r.push ? "on" : "off") + '">Push ' + (r.push ? "on" : "off") + "</span></div>";
    });
    body.innerHTML = html;
    modal.classList.remove("hidden");
    document.body.style.overflow = "hidden";
  }
  function closePgPeople() {
    var modal = $("pgPeopleModal");
    if (modal) modal.classList.add("hidden");
    document.body.style.overflow = "";
  }
  document.addEventListener("click", function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var chipEl = t.closest("[data-pgchip]");
    if (chipEl) { pgChipRoute(chipEl.getAttribute("data-pgchip")); return; }
    var tileEl = t.closest("[data-pgtile]");
    if (tileEl) { pgTileRoute(tileEl.getAttribute("data-pgtile")); return; }
    if (t.id === "pgPeopleClose" || t.id === "pgPeopleModal") { closePgPeople(); return; }
    // Any navigation or in-page filter change can move the numbers or
    // the active chip: refresh the heads a beat later.
    if (t.closest("[data-atab],[data-hlstagefilter],[data-hltempfilter],[data-wofilter],[data-tkfilter]")) pgScheduleHeads();
  });
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Enter" && e.key !== " ") return;
    var el = e.target && e.target.closest ? e.target.closest("[data-pgtile]") : null;
    if (el) { e.preventDefault(); pgTileRoute(el.getAttribute("data-pgtile")); }
  });
  /* ---------- Job progress bar (v90) ----------
     Where a job is sitting right now, from the stamps already on the
     work order doc: Assigned (vendorNotifiedAt / vendorId) -> Accepted
     (acceptedAt) -> On the way (enRouteAt) -> Arrived (arrivedAt) ->
     Submitted (completedAt, stamped when the vendor marks complete;
     for estimate orders, the vendor's quote doc for this order) ->
     Completed (status "done"). Verified and Paid are NOT stages here:
     nothing on the work order records either one, so the bar does not
     pretend otherwise. Stages light in order up to the furthest stage
     the data supports; a stage shows a time only when its own stamp
     exists. */
  function woProgressStages(w, woId) {
    var st = woStatusValue(w);
    var isQuote = w.kind === "quote_request";
    var quoteMs = 0;
    if (isQuote && woId) {
      pgSnapDocs("quotes").forEach(function (r) {
        if (r.d && r.d.workOrderId === woId) {
          var m = tsMs(r.d.createdAt);
          if (m && (!quoteMs || m < quoteMs)) quoteMs = m;
        }
      });
    }
    var stages = [
      { label: "Assigned", ms: tsMs(w.vendorNotifiedAt) },
      { label: "Accepted", ms: tsMs(w.acceptedAt) },
      { label: "On the way", ms: tsMs(w.enRouteAt) },
      { label: "Arrived", ms: tsMs(w.arrivedAt) },
      { label: isQuote ? "Price in" : "Submitted", ms: tsMs(w.completedAt) || quoteMs },
      { label: "Completed", ms: 0 }
    ];
    var idx = -1;
    if (w.vendorId || w.vendorNotifiedAt) idx = 0;
    if (stages[1].ms || ["accepted", "evaluation_accepted", "in_progress", "scheduled", "en_route", "arrived", "review", "done"].indexOf(st) >= 0) idx = Math.max(idx, 1);
    if (stages[2].ms || ["en_route", "arrived", "review", "done"].indexOf(st) >= 0) idx = Math.max(idx, 2);
    if (stages[3].ms || ["arrived", "review", "done"].indexOf(st) >= 0) idx = Math.max(idx, 3);
    if (stages[4].ms || st === "review" || st === "done") idx = Math.max(idx, 4);
    if (st === "done") idx = 5;
    return { stages: stages, idx: idx, status: st };
  }
  function woProgressHtml(w, woId, mini) {
    if (!w) return "";
    var p = woProgressStages(w, woId);
    var dead = p.status === "declined" || p.status === "cancelled";
    var pct = p.idx < 0 ? 0 : Math.round((p.idx + 1) / p.stages.length * 100);
    var cur = p.idx < 0 ? "Not sent yet" : (dead ? String(p.status).replace(/_/g, " ") : p.stages[p.idx].label);
    var track = '<div class="wop-track' + (dead ? " wop-dead" : "") + '"><i style="width:' + pct + '%"></i></div>';
    if (mini) {
      return '<div class="wop-mini">' + track +
        '<div class="wop-mini-lab">Stage: <strong>' + esc(cur) + "</strong> · " + pct + "%</div></div>";
    }
    var cells = p.stages.map(function (s, i) {
      var cls = i <= p.idx ? (i === p.idx && !dead ? "wop-cell cur" : "wop-cell on") : "wop-cell";
      var when = s.ms ? new Date(s.ms).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) : "";
      return '<div class="' + cls + '"><span class="wop-dot"></span><span class="wop-lab">' + esc(s.label) + "</span>" +
        (when ? '<span class="wop-ts">' + esc(when) + "</span>" : "") + "</div>";
    }).join("");
    return '<div class="wop">' + track + '<div class="wop-cells">' + cells + "</div>" +
      '<div class="wop-cur">Current stage: <strong>' + esc(cur) + "</strong> · " + pct + "%</div></div>";
  }

  /* ---------- Vendor Progress (v90): view B list + view C file ----------
     One row per registered vendor: checklist pills (W-9, payout,
     agreements, COI when insured), a visual setup bar, jobs done,
     last activity, and a Follow up panel (set a dated follow-up, log
     a note, copy the phone). Tapping a row opens the vendor file:
     full checklist, payout line, and a timeline built only from real
     Firestore events. Follow-ups and notes reuse the shared
     item_notes plumbing (entityType "vendor"), the same store the
     vendor modal writes and the Tasks page reads, so a follow-up set
     here shows up on the Tasks page with no extra wiring. */
  var vpVendors = null;      // [{ id, v }] from this view's own vendors listener
  var vpWoByVendor = {};     // vendorId -> [{ id, d }] work orders
  var vpNotesByVendor = {};  // vendorId -> [item_notes data, entityType "vendor"]
  var vpFileId = null;       // vendor id whose file (view C) is open
  var vpFuOpenFor = null;    // vendor id whose quick-action panel is open
  // v110 sort for the Vendor Progress list (persisted like pgWoSort).
  // "attention" is the pre-v110 order: follow-up urgency, then setup
  // completion, then name.
  var vpSort = "attention";
  try { var pgVpSortSaved = localStorage.getItem("pgVpSort"); if (pgVpSortSaved) vpSort = pgVpSortSaved; } catch (e) {}
  var VP_SORTS = [
    ["attention", "Sort: Needs attention"],
    ["name", "Sort: Name A–Z"],
    ["setup-low", "Sort: Setup % lowest"],
    ["setup-high", "Sort: Setup % highest"],
    ["newest", "Sort: Newest first"],
    ["jobs", "Sort: Most jobs done"]
  ];

  function vpParseDayMs(x) {
    if (!x) return 0;
    var ms = tsMs(x);
    if (ms) return ms;
    var s = String(x).slice(0, 10), p = s.split("-");
    if (p.length === 3) { var d = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2])); return isNaN(d.getTime()) ? 0 : d.getTime(); }
    var d2 = new Date(x);
    return isNaN(d2.getTime()) ? 0 : d2.getTime();
  }
  function vpDayLabel(ms) { return ms ? new Date(ms).toLocaleDateString([], { month: "short", day: "numeric" }) : ""; }
  function vpPill(cls, txt) { return '<span class="home-pill ' + cls + '">' + esc(txt) + "</span>"; }
  function vpW9State(v) {
    if (vdW9On(v)) return { on: true, html: vpPill("home-pill-green", "W-9 in ✓") };
    var dueMs = vpParseDayMs(v.w9Due);
    if (dueMs) {
      var today = localDateKey(new Date()), dueKey = localDateKey(new Date(dueMs));
      if (dueKey < today) return { on: false, html: vpPill("home-pill-red", "W-9 overdue · due " + vpDayLabel(dueMs)) };
      if (dueKey === today) return { on: false, html: vpPill("home-pill-gold", "W-9 due today") };
      return { on: false, html: vpPill("home-pill-gold", "W-9 due " + vpDayLabel(dueMs)) };
    }
    return { on: false, html: vpPill("home-pill-gold", "W-9 pending") };
  }
  function vpPayState(v) {
    if (!v.payoutMethod) return { on: false, html: vpPill("home-pill-red", "Payout not set") };
    var lbl = { zelle: "Zelle", ach: "Bank transfer", check: "Check" }[v.payoutMethod] || v.payoutMethod;
    return { on: true, html: vpPill("home-pill-green", "Payout " + lbl + " ✓") };
  }
  function vpAgrState(v) {
    if (vdAgrOn(v)) return { on: true, html: vpPill("home-pill-green", "Agreements signed ✓") };
    return { on: false, html: vpPill("home-pill-gold", "Agreements open") };
  }
  function vpCoiState(v) {
    if (vdCoiOn(v)) return { on: true, html: vpPill("home-pill-green", "COI on file ✓") };
    return { on: false, html: vpPill("home-pill-gold", "COI pending") };
  }
  function vpSetup(v) {
    var items = [
      { key: "w9", label: "W-9", st: vpW9State(v) },
      { key: "payout", label: "Payout", st: vpPayState(v) },
      { key: "agr", label: "Agreements", st: vpAgrState(v) }
    ];
    if (v.insured === "yes") items.push({ key: "coi", label: "COI", st: vpCoiState(v) });
    var done = 0;
    items.forEach(function (it) { if (it.st.on) done++; });
    return { items: items, done: done, total: items.length, pct: items.length ? Math.round(done / items.length * 100) : 0 };
  }
  function vpBarHtml(pct) {
    return '<span class="vp-bar"><i style="width:' + pct + '%"></i></span><span class="vp-pct">' + pct + "% set up</span>";
  }
  function vpJobsDone(id) {
    var n = 0;
    (vpWoByVendor[id] || []).forEach(function (it) { if (it.d.status === "done") n++; });
    return n;
  }
  function vpLastActivity(id, v) {
    var best = { ms: 0, label: "" };
    function consider(ms, label) { if (ms && ms > best.ms) best = { ms: ms, label: label }; }
    consider(tsMs(v.createdAt), "registered " + vpDayLabel(tsMs(v.createdAt)));
    consider(tsMs(v.payoutUpdatedAt), "payout saved " + vpDayLabel(tsMs(v.payoutUpdatedAt)));
    (vpWoByVendor[id] || []).forEach(function (it) {
      var w = it.d, t = w.title || "a job";
      consider(tsMs(w.completedAt), "submitted " + t + ", " + vpDayLabel(tsMs(w.completedAt)));
      consider(tsMs(w.acceptedAt), "accepted " + t + ", " + vpDayLabel(tsMs(w.acceptedAt)));
      consider(tsMs(w.createdAt), "work order: " + t + ", " + vpDayLabel(tsMs(w.createdAt)));
    });
    (vpNotesByVendor[id] || []).forEach(function (n) {
      consider(tsMs(n.createdAt), (n.kind === "call" ? "call logged " : "note added ") + vpDayLabel(tsMs(n.createdAt)));
    });
    return best;
  }
  function vpNextFollowUp(id) {
    var best = null;
    (vpNotesByVendor[id] || []).forEach(function (n) {
      if (n.followUpDone || !n.followUpOn) return;
      if (!best || n.followUpOn < best) best = n.followUpOn;
    });
    if (!best) return null;
    var today = localDateKey(new Date());
    var meta = tkDueMeta(best, today);
    return {
      key: best, cls: meta.cls, overdue: meta.group === 0, dueToday: meta.group === 1,
      label: meta.group === 0 ? "Follow-up overdue · " + fmtFollowDate(best) : (meta.group === 1 ? "Follow-up due today" : "Follow-up " + fmtFollowDate(best))
    };
  }
  function vpLabel(v) { return (v && (v.business || v.name)) || "Vendor"; }
  function vpFind(id) {
    var rec = null;
    (vpVendors || []).forEach(function (r) { if (r.id === id) rec = r; });
    return rec;
  }
  // Quick-action panel, shared by the list rows and the vendor file.
  // Inputs are found relative to the panel (no global ids), so the two
  // copies can never read each other's fields.
  function vpFuPanelHtml(id, v) {
    var phone = v.phone || "";
    return '<div class="vp-fu">' +
      '<div class="vp-fu-row"><span class="vp-fu-lab">Phone</span>' +
      (phone ? "<strong>" + esc(phone) + '</strong> <button type="button" class="mini" data-vpcopy="' + esc(phone) + '">Copy</button>'
             : '<span class="sr-faint">No phone on file</span>') + "</div>" +
      '<div class="vp-fu-row"><span class="vp-fu-lab">Follow-up</span>' +
      '<input type="date" class="vp-fudate"> ' +
      '<input type="text" class="vp-futext vp-fu-text" placeholder="What to follow up on…"> ' +
      '<button type="button" class="mini hlq-action hlq-action-primary" data-vpfusave="' + esc(id) + '">Save follow-up</button></div>' +
      '<div class="vp-fu-row"><span class="vp-fu-lab">Note</span>' +
      '<input type="text" class="vp-notetext vp-fu-text" placeholder="Log a note…"> ' +
      '<button type="button" class="mini" data-vpnotesave="' + esc(id) + '">Save note</button></div>' +
      vpRemindRow(id, v) +
      '<p class="vp-fumsg sr-faint"></p></div>';
  }
  // v99: one-click reminder buttons inside the follow-up panel, one per
  // missing setup item, so Natasha never has to open the vendor record
  // (or use the Follow up notes box) to send a document reminder.
  function vpRemindRow(id, v) {
    var items = [];
    if (!vdW9On(v)) items.push(["w9", "W-9"]);
    if (!v.payoutMethod) items.push(["payout", "Payout info"]);
    if (v.insured === "yes" && !vdCoiOn(v)) items.push(["coi", "Insurance (COI)"]);
    if (!items.length) return "";
    return '<div class="vp-fu-row"><span class="vp-fu-lab">Reminders</span>' +
      items.map(function (it) { return '<button type="button" class="mini" data-vprem="' + it[0] + '" data-vpid="' + esc(id) + '">Email ' + it[1] + ' reminder</button>'; }).join(" ") + "</div>";
  }
  // Snapshot re-renders must not eat text being typed into a panel.
  function vpCaptureInputs(root) {
    var vals = {};
    if (!root || !root.querySelectorAll) return vals;
    root.querySelectorAll(".vp-fu input").forEach(function (el, i) { vals[el.className + "|" + i] = el.value; });
    return vals;
  }
  function vpRestoreInputs(root, vals) {
    if (!root || !root.querySelectorAll) return;
    root.querySelectorAll(".vp-fu input").forEach(function (el, i) {
      var k = el.className + "|" + i;
      if (vals[k]) el.value = vals[k];
    });
  }
  function renderVendorProgress() {
    var box = $("ad-vp-list");
    if (!box) return;
    if (vpVendors === null) { box.innerHTML = '<p style="color:var(--faint)">Loading…</p>'; return; }
    var rows = vpVendors.filter(function (r) {
      var st = vStatus(r.v);
      return st !== "archived" && st !== "rejected";
    });
    if (!rows.length) { box.innerHTML = '<p style="color:var(--faint)">No vendors registered yet.</p>'; return; }
    // v123: tab search narrows the progress list in memory.
    if (pgListSearch.vprogress.trim()) {
      rows = rows.filter(function (r) { var v = r.v; return pgSearchOk(pgListSearch.vprogress, [v.name, v.business, v.phone, v.email, (v.areas || []).join(", "), (v.services || []).join(", "), vStatus(v)]); });
      if (!rows.length) { box.innerHTML = pgSearchEmptyMsg("vendors", pgListSearch.vprogress); return; }
    }
    rows.sort(function (a, b) {
      // v110: Edwin's sort pick (ad-vp-sort, persisted in pgVpSort).
      if (vpSort === "name") return vpLabel(a.v).localeCompare(vpLabel(b.v));
      if (vpSort === "setup-low" || vpSort === "setup-high") {
        var sp = vpSetup(a.v).pct - vpSetup(b.v).pct;
        if (sp) return vpSort === "setup-low" ? sp : -sp;
        return vpLabel(a.v).localeCompare(vpLabel(b.v));
      }
      if (vpSort === "newest") {
        var nd = tsMs(b.v.createdAt) - tsMs(a.v.createdAt);
        if (nd) return nd;
        return vpLabel(a.v).localeCompare(vpLabel(b.v));
      }
      if (vpSort === "jobs") {
        var jd = vpJobsDone(b.id) - vpJobsDone(a.id);
        if (jd) return jd;
        return vpLabel(a.v).localeCompare(vpLabel(b.v));
      }
      // "attention" (default): follow-up urgency, then setup
      // completion, then name. This was the pre-v110 order.
      var fa = vpNextFollowUp(a.id), fb = vpNextFollowUp(b.id);
      var ra = fa ? (fa.overdue ? 0 : (fa.dueToday ? 1 : 2)) : 3;
      var rb = fb ? (fb.overdue ? 0 : (fb.dueToday ? 1 : 2)) : 3;
      if (ra !== rb) return ra - rb;
      var pa = vpSetup(a.v).pct, pb = vpSetup(b.v).pct;
      if (pa !== pb) return pa - pb;
      return vpLabel(a.v).localeCompare(vpLabel(b.v));
    });
    var keep = vpCaptureInputs(box);
    box.innerHTML = '<div class="pg-sort-row">' + pgSortBarHtml("ad-vp-sort", "Sort vendors", VP_SORTS, vpSort) + "</div>" + rows.map(function (r) {
      var v = r.v, id = r.id, su = vpSetup(v), st = vStatus(v);
      var act = vpLastActivity(id, v), fu = vpNextFollowUp(id);
      var pills = su.items.map(function (it) { return it.st.html; }).join(" ");
      if (v.insured !== "yes") pills += ' <span class="home-pill vp-na">COI n/a</span>';
      var h = '<div class="vp-row"><div class="vp-main">' +
        '<button type="button" class="vp-name" data-vpopen="' + esc(id) + '">' + esc(v.name || vpLabel(v)) +
        (v.business && v.name && v.business !== v.name ? " · " + esc(v.business) : "") + "</button> " + pill(st) + vdLangBadge(v) +
        '<div class="vp-pills">' + pills + "</div>" +
        '<div class="vp-bar-row">' + vpBarHtml(su.pct) + "</div>" +
        '<div class="vp-sub">Jobs done: ' + vpJobsDone(id) +
        (act.label ? " · Last activity: " + esc(act.label) : " · No activity yet") +
        (fu ? ' · <span class="pill ' + fu.cls + '">' + esc(fu.label) + "</span>" : "") +
        " · Language: " + vdLangWord(v) + "</div>" +
        "</div>" +
        '<div class="vp-act">' +
        '<button type="button" class="mini hlq-action hlq-action-primary" data-vpfu="' + esc(id) + '">Follow up</button> ' +
        '<button type="button" class="mini hlq-action hlq-action-ghost" data-vpopen="' + esc(id) + '">Open</button>' +
        "</div></div>";
      if (vpFuOpenFor === id) h += vpFuPanelHtml(id, v);
      return h;
    }).join("");
    vpRestoreInputs(box, keep);
    var vpSortSel = $("ad-vp-sort");
    if (vpSortSel) vpSortSel.addEventListener("change", function () {
      vpSort = vpSortSel.value || "attention";
      try { localStorage.setItem("pgVpSort", vpSort); } catch (e) {}
      renderVendorProgress();
    });
    if (vpFileId) renderVpFile();
  }
  function vpPayoutLine(v) {
    if (v.payoutMethod === "zelle") return "Zelle · " + (v.payoutZelle || "") + (v.payoutName ? " (" + v.payoutName + ")" : "");
    if (v.payoutMethod === "ach") return "Bank transfer · " + (v.payoutBankName || "") + (v.payoutAccount ? " …" + String(v.payoutAccount).slice(-4) : "") + (v.payoutName ? " (" + v.payoutName + ")" : "");
    if (v.payoutMethod === "check") return "Check by mail · " + (v.address || "address on file");
    return "not set yet, the vendor completes it in their portal setup checklist";
  }
  function vpTimeline(id, v) {
    var ev = [];
    function add(ms, title, sub) { if (ms) ev.push({ ms: ms, title: title, sub: sub || "" }); }
    add(tsMs(v.createdAt), "Registered", "Status: " + vStatus(v));
    if (!vdW9On(v)) add(vpParseDayMs(v.w9Due), "W-9 due", "");
    if (v.agreements && v.agreements.signedAt) add(tsMs(v.agreements.signedAt), "Agreements signed", v.agreements.signedName || "");
    add(tsMs(v.payoutUpdatedAt), "Payout details saved", v.payoutMethod || "");
    (vpWoByVendor[id] || []).forEach(function (it) {
      var w = it.d, t = w.title || "Work order";
      add(tsMs(w.createdAt), "Work order: " + t, "Status: " + String(w.status || "open").replace(/_/g, " "));
      add(tsMs(w.acceptedAt), "Accepted: " + t, "");
      add(tsMs(w.scheduledAt) || tsMs(w.scheduledFor), "Scheduled: " + t, "");
      add(tsMs(w.enRouteAt), "On the way: " + t, "");
      add(tsMs(w.arrivedAt), "Arrived: " + t, "");
      add(tsMs(w.completedAt), "Submitted for review: " + t, "");
      (Array.isArray(w.visitLog) ? w.visitLog : []).forEach(function (en) {
        if (!en) return;
        add(tsMs(en.completedAt) || tsMs(en.visitDate), "Visit completed: " + t, en.note || "");
      });
    });
    (vpNotesByVendor[id] || []).forEach(function (n) {
      var title = n.kind === "call" ? "Call · " + outcomeLabel(n.outcome) : (n.followUpOn ? "Follow-up set for " + fmtFollowDate(n.followUpOn) : "Note");
      add(tsMs(n.createdAt), title, n.text || "");
      if (n.followUpDone) add(tsMs(n.completedAt), "Follow-up completed", n.text || "");
    });
    ev.sort(function (a, b) { return b.ms - a.ms; });
    return ev.slice(0, 40);
  }
  function renderVpFile() {
    var wrap = $("ad-vp-file"), listWrap = $("ad-vp-listwrap"), fileWrap = $("ad-vp-filewrap");
    if (!wrap || !vpFileId) return;
    var rec = vpFind(vpFileId);
    if (!rec) {
      vpFileId = null;
      if (fileWrap) fileWrap.classList.add("hidden");
      if (listWrap) listWrap.classList.remove("hidden");
      return;
    }
    var v = rec.v, id = rec.id, su = vpSetup(v), st = vStatus(v);
    var checkRows = su.items.map(function (it) {
      return '<div class="vp-check"><span>' + esc(it.label) + "</span>" + it.st.html + "</div>";
    }).join("");
    if (v.insured !== "yes") checkRows += '<div class="vp-check"><span>COI</span><span class="home-pill vp-na">n/a · not insured</span></div>';
    var ev = vpTimeline(id, v);
    var tl = ev.length ? ev.map(function (e) {
      return '<div class="vp-tl"><div class="vp-tl-d">' + esc(new Date(e.ms).toLocaleDateString([], { month: "short", day: "numeric" })) + '</div><div><strong>' + esc(e.title) + "</strong>" +
        (e.sub ? '<br><span class="sr-faint">' + esc(e.sub) + "</span>" : "") + "</div></div>";
    }).join("") : '<p class="sr-faint">Nothing on this file yet.</p>';
    var keep = vpCaptureInputs(wrap);
    wrap.innerHTML =
      '<div class="acard"><h3 style="margin:0 28px 4px 0">' + esc(v.name || vpLabel(v)) + (v.business && v.business !== v.name ? " · " + esc(v.business) : "") + "</h3>" +
      '<p class="sr-meta">' + pill(st) + "<span>" + esc((v.services || []).join(", ")) +
      (v.areas && v.areas.length ? " · " + esc(v.areas.join(", ")) : "") +
      (tsMs(v.createdAt) ? " · registered " + esc(new Date(tsMs(v.createdAt)).toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" })) : "") + "</span></p>" +
      '<div class="vp-bar-row">' + vpBarHtml(su.pct) + '<span class="vp-sub" style="margin-top:0">Jobs done: ' + vpJobsDone(id) + "</span></div>" +
      '<div class="sr-card"><h4>Setup checklist</h4>' + checkRows +
      '<p style="margin-top:10px"><strong>Payout:</strong> ' + esc(vpPayoutLine(v)) + "</p>" +
      '<p><strong>Insurance:</strong> ' + esc(v.insured === "yes" ? "Carries general liability" : "Not currently insured") + "</p>" +
      (v.phone ? '<p><strong>Phone:</strong> ' + esc(v.phone) + ' <button type="button" class="mini" data-vpcopy="' + esc(v.phone) + '">Copy</button></p>' : "") +
      (v.email ? '<p><strong>Email:</strong> ' + esc(v.email) + "</p>" : "") + "</div>" +
      '<div class="sr-card"><h4>Follow up &amp; notes</h4>' + vpFuPanelHtml(id, v) + "</div>" +
      '<div class="sr-card"><h4>Timeline</h4>' + tl + "</div></div>";
    vpRestoreInputs(wrap, keep);
    if (listWrap) listWrap.classList.add("hidden");
    if (fileWrap) fileWrap.classList.remove("hidden");
  }
  function vpOpenFile(id) { vpFileId = id; renderVpFile(); window.scrollTo({ top: 0, behavior: "smooth" }); }
  function vpCloseFile() {
    vpFileId = null;
    var listWrap = $("ad-vp-listwrap"), fileWrap = $("ad-vp-filewrap");
    if (fileWrap) fileWrap.classList.add("hidden");
    if (listWrap) listWrap.classList.remove("hidden");
    renderVendorProgress();
  }
  function loadVendorProgress() {
    liveOn("vp-vendors", db.collection("vendors").orderBy("createdAt", "desc").limit(50), function (qs) {
      vpVendors = [];
      qs.forEach(function (d) { vpVendors.push({ id: d.id, v: d.data() }); });
      renderVendorProgress();
    }, function () {
      var box = $("ad-vp-list");
      if (box && vpVendors === null) box.innerHTML = '<p style="color:var(--faint)">Vendor progress could not load yet. The database rules update may still need to be published.</p>';
    });
    liveOn("vp-wo", db.collection("work_orders").orderBy("createdAt", "desc").limit(300), function (qs) {
      vpWoByVendor = {};
      qs.forEach(function (d) {
        var w = d.data();
        if (!w.vendorId) return;
        (vpWoByVendor[w.vendorId] = vpWoByVendor[w.vendorId] || []).push({ id: d.id, d: w });
      });
      renderVendorProgress();
    }, function () {});
    liveOn("vp-notes", db.collection("item_notes").where("entityType", "==", "vendor").limit(200), function (qs) {
      vpNotesByVendor = {};
      qs.forEach(function (d) {
        var n = d.data();
        if (!n.entityId) return;
        (vpNotesByVendor[n.entityId] = vpNotesByVendor[n.entityId] || []).push(n);
      });
      renderVendorProgress();
    }, function () {});
  }
  document.addEventListener("click", function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var open = t.closest("[data-vpopen]");
    if (open) { vpOpenFile(open.getAttribute("data-vpopen")); return; }
    if (t.id === "ad-vp-back") { vpCloseFile(); return; }
    var fu = t.closest("[data-vpfu]");
    if (fu) {
      var fid = fu.getAttribute("data-vpfu");
      vpFuOpenFor = vpFuOpenFor === fid ? null : fid;
      renderVendorProgress();
      return;
    }
    var cp = t.closest("[data-vpcopy]");
    if (cp) {
      var num = cp.getAttribute("data-vpcopy") || "";
      var doneCopy = function () { var old = cp.textContent; cp.textContent = "Copied ✓"; setTimeout(function () { cp.textContent = old; }, 1400); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(num).then(doneCopy, doneCopy);
      else {
        var ta = document.createElement("textarea");
        ta.value = num;
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand("copy"); } catch (err) {}
        document.body.removeChild(ta);
        doneCopy();
      }
      return;
    }
    var rm = t.closest("[data-vprem]");
    if (rm) {
      var rid = rm.getAttribute("data-vpid"), ritem = rm.getAttribute("data-vprem");
      var rrec = vpFind(rid);
      if (rrec) {
        var rv = rrec.v;
        rm.disabled = true;
        db.collection("vendor_reminder_requests").add({
          vendorId: rid, vendorName: rv.business || rv.name || "", vendorEmail: rv.email || "",
          item: ritem, language: vdLang(rv), status: "pending",
          createdAt: firebase.firestore.FieldValue.serverTimestamp(),
          updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
          createdBy: (me && me.email) || "admin"
        }).then(function () {
          rm.textContent = "Reminder queued \u2713";
          logActivity("Queued a " + ritem + " reminder for vendor: " + (rv.business || rv.name || "vendor"));
        }).catch(function (err) {
          rm.disabled = false;
          rm.textContent = "Could not queue: " + (err.message || err);
        });
      }
      return;
    }
    var fs = t.closest("[data-vpfusave]");
    if (fs) {
      var id1 = fs.getAttribute("data-vpfusave");
      var panel1 = fs.closest(".vp-fu");
      var dateEl = panel1 ? panel1.querySelector(".vp-fudate") : null;
      var textEl = panel1 ? panel1.querySelector(".vp-futext") : null;
      var msg1 = panel1 ? panel1.querySelector(".vp-fumsg") : null;
      var key = dateEl ? dateEl.value : "";
      if (!key) { if (msg1) msg1.textContent = "Pick a follow-up date first."; return; }
      var rec1 = vpFind(id1);
      fs.disabled = true;
      saveItemNote({
        entityType: "vendor", entityId: id1, entityLabel: rec1 ? vpLabel(rec1.v) : "Vendor",
        kind: "note", outcome: "", text: textEl ? textEl.value.trim() : "",
        followUpOn: key
      }).then(function () {
        logActivity("Set a vendor follow-up (" + fmtFollowDate(key) + "): " + (rec1 ? vpLabel(rec1.v) : id1));
        if (msg1) msg1.textContent = "Follow-up saved for " + fmtFollowDate(key) + ". It is on the Tasks page too.";
        loadFollowUps();
      }).catch(function (err) {
        if (msg1) msg1.textContent = "Could not save: " + (err.message || err);
      }).finally(function () { fs.disabled = false; });
      return;
    }
    var ns = t.closest("[data-vpnotesave]");
    if (ns) {
      var id2 = ns.getAttribute("data-vpnotesave");
      var panel2 = ns.closest(".vp-fu");
      var noteEl = panel2 ? panel2.querySelector(".vp-notetext") : null;
      var msg2 = panel2 ? panel2.querySelector(".vp-fumsg") : null;
      var txt = noteEl ? noteEl.value.trim() : "";
      if (!txt) { if (msg2) msg2.textContent = "Write the note first."; return; }
      var rec2 = vpFind(id2);
      ns.disabled = true;
      saveItemNote({
        entityType: "vendor", entityId: id2, entityLabel: rec2 ? vpLabel(rec2.v) : "Vendor",
        kind: "note", outcome: "", text: txt, followUpOn: null
      }).then(function () {
        logActivity("Added a note on vendor " + (rec2 ? vpLabel(rec2.v) : id2));
        if (msg2) msg2.textContent = "Note saved.";
        if (noteEl) noteEl.value = "";
      }).catch(function (err) {
        if (msg2) msg2.textContent = "Could not save: " + (err.message || err);
      }).finally(function () { ns.disabled = false; });
    }
  });

  window.pg83 = { renderPageHeads: renderPageHeads, pgPeopleRows: pgPeopleRows, pgChipRoute: pgChipRoute, pgTileRoute: pgTileRoute, pgTaskItems: pgTaskItems };
  /* ---------- Conversations tab (v141, Dec 13 2026) ----------
     Phase 1 of the unified inbox Edwin approved (spec:
     CONVERSATIONS-TAB-SPEC.md). Messenger threads are mirrored into
     the `conversations` collection by
     primeguard-conversations/sync-conversations.mjs. Cards are
     COLLAPSIBLE (Edwin's standing rule): every card starts collapsed.
     Default sort: waiting threads first, longest waiting on top.
     Replies typed here are only QUEUED into `conversation_outbox`;
     Alfred sends and verifies them through Messenger separately.
     Nothing is sent to a customer or vendor from this tab. */
  var cvRows = []; // cached { id, d } rows from the last loadConversations()
  var cvSort = "waiting";
  var cvSearch = "";
  var cvOpen = {}; // conversation doc id -> true when expanded
  var cvDrafts = {}; // conversation doc id -> unsent reply text (kept across re-renders)
  var cvQueued = {}; // conversation doc id -> replies queued this session

  function cvMs(v) {
    if (!v) return 0;
    if (typeof v === "string") { var t = Date.parse(v); return isNaN(t) ? 0 : t; }
    return tsMs(v) || 0;
  }
  function cvWaitText(d) {
    var since = cvMs(d.waitingSince) || cvMs(d.lastActivityAt);
    if (!since) return "Waiting";
    var mins = Math.max(0, Math.floor((Date.now() - since) / 60000));
    if (mins < 60) return "waiting " + mins + "m";
    var hrs = Math.floor(mins / 60);
    if (hrs < 48) return "waiting " + hrs + "h " + (mins % 60) + "m";
    return "waiting " + Math.floor(hrs / 24) + "d " + (hrs % 24) + "h";
  }
  function cvSortedRows() {
    var rows = cvRows.slice();
    var q = cvSearch.trim().toLowerCase();
    if (q) rows = rows.filter(function (r) {
      var d = r.d || {};
      var hay = [d.personName, d.listingTitle, d.lastMessagePreview, d.channel, d.personType].join(" ").toLowerCase();
      if (hay.indexOf(q) !== -1) return true;
      var msgs = d.messages || [];
      for (var i = 0; i < msgs.length; i++) { if (String(msgs[i].body || "").toLowerCase().indexOf(q) !== -1) return true; }
      return false;
    });
    function act(r) { return cvMs(r.d.lastActivityAt); }
    function waitKey(r) { return cvMs(r.d.waitingSince) || act(r); }
    function openRank(r) { return r.d.status === "handled" ? 1 : 0; }
    rows.sort(function (a, b) {
      if (openRank(a) !== openRank(b)) return openRank(a) - openRank(b);
      if (cvSort === "newest") return act(b) - act(a);
      if (cvSort === "channel") {
        var c = String(a.d.channel || "").localeCompare(String(b.d.channel || ""));
        return c !== 0 ? c : act(b) - act(a);
      }
      if (cvSort === "type") {
        var order = { vendor: 0, customer: 1, lead: 2 };
        var ta = order[a.d.personType] != null ? order[a.d.personType] : 3;
        var tb = order[b.d.personType] != null ? order[b.d.personType] : 3;
        return ta !== tb ? ta - tb : act(b) - act(a);
      }
      // Default "waiting": waiting first, longest waiting on top, then newest.
      var wa = a.d.waiting ? 0 : 1, wb = b.d.waiting ? 0 : 1;
      if (wa !== wb) return wa - wb;
      if (a.d.waiting && b.d.waiting) return waitKey(a) - waitKey(b);
      return act(b) - act(a);
    });
    return rows;
  }
  // Person panel: only rendered when a dashboard record with the same
  // name actually exists (customer book first, then hot leads), and
  // only with the fields that record really carries. Nothing invented.
  function cvMatchRecord(d) {
    var nm = String(d.personName || "").trim().toLowerCase();
    if (!nm) return null;
    var i;
    for (i = 0; i < custRows.length; i++) {
      if (String((custRows[i].d || {}).name || "").trim().toLowerCase() === nm) return { kind: "Customer record", d: custRows[i].d };
    }
    for (i = 0; i < hlLeads.length; i++) {
      if (String((hlLeads[i].d || {}).name || "").trim().toLowerCase() === nm) return { kind: "Hot Lead record", d: hlLeads[i].d };
    }
    return null;
  }
  function cvPanelHtml(d) {
    var rec = cvMatchRecord(d);
    if (!rec) return "";
    var r = rec.d || {};
    var rows = [];
    if (r.address) rows.push("<p><strong>Address:</strong> " + esc(r.address) + "</p>");
    var tier = r.tier || r.yardTier || r.sizeTier || "";
    if (tier) rows.push("<p><strong>Tier:</strong> " + esc(tier) + "</p>");
    var st = r.quoteStatus || r.stage || r.status || "";
    if (st) rows.push("<p><strong>Status:</strong> " + esc(st) + "</p>");
    if (!rows.length) rows.push('<p style="color:var(--faint)">Record found; no address, tier or quote details on file.</p>');
    return '<div class="cv-panel"><h4>' + esc(rec.kind) + "</h4>" + rows.join("") + "</div>";
  }
  function cvCardHtml(r) {
    var d = r.d || {}, id = r.id;
    var open = Boolean(cvOpen[id]);
    var badges = '<span class="cv-chip">' + esc(d.channel || "") + "</span>";
    if (d.personType) badges += '<span class="cv-chip">' + esc(d.personType) + "</span>";
    if (d.reportOnly) badges += '<span class="cv-chip cv-chip-guard">Report only</span>';
    if (d.noPrices) badges += '<span class="cv-chip cv-chip-guard">No prices</span>';
    if (d.status === "handled") badges += '<span class="cv-chip cv-chip-done">Handled</span>';
    else if (d.waiting) badges += '<span class="cv-chip cv-chip-wait">' + esc(cvWaitText(d)) + "</span>";
    var when = cvMs(d.lastActivityAt) ? new Date(cvMs(d.lastActivityAt)).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) : "";
    var html = '<div class="acard cv-card">' +
      '<button type="button" class="cv-head" data-cvtoggle="' + esc(id) + '">' +
      '<span class="cv-name">' + esc(d.personName || "Unknown") + "</span>" + badges +
      '<span class="cv-when">' + esc(when) + '</span><span class="cv-chev">' + (open ? "&#9662;" : "&#9656;") + "</span></button>" +
      '<p class="cv-preview">' + esc(d.lastMessagePreview || "") + "</p>";
    if (open) {
      html += '<div class="cv-body">' + cvPanelHtml(d) + '<div class="cv-msgs">';
      var msgs = d.messages || [];
      if (!msgs.length) html += '<p style="color:var(--faint)">No messages stored for this thread yet.</p>';
      msgs.forEach(function (m) {
        var t = m.sentAt ? new Date(cvMs(m.sentAt)).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) : "";
        html += '<div class="cv-msg ' + (m.direction === "out" ? "out" : "in") + '"><span class="cv-meta">' +
          esc(m.senderName || "") + (t ? " · " + esc(t) : "") + "</span>" + esc(m.body || "") + "</div>";
      });
      html += "</div>";
      if (d.reportOnly) html += '<p class="cv-note">Report only: Edwin negotiates with this person himself. Replies are not queued from here.</p>';
      if (d.noPrices) html += '<p class="cv-note">Guardrail: never include price or quote numbers in a reply to this person.</p>';
      html += '<textarea class="cv-reply" id="cv-reply-' + esc(id) + '" placeholder="Type a reply. It is queued for Alfred to send and verify, not sent from here.">' + esc(cvDrafts[id] || "") + "</textarea>" +
        '<div class="cv-actions">' +
        '<button type="button" class="btn btn-gold btn-sm" data-cvqueue="' + esc(id) + '">Queue reply</button>' +
        (d.status === "handled"
          ? '<button type="button" class="btn btn-ghost btn-sm" data-cvreopen="' + esc(id) + '">Reopen</button>'
          : '<button type="button" class="btn btn-ghost btn-sm" data-cvhandled="' + esc(id) + '">Mark handled</button>') +
        (cvQueued[id] ? '<span class="cv-note">' + cvQueued[id] + " repl" + (cvQueued[id] === 1 ? "y" : "ies") + " queued this session</span>" : "") +
        "</div></div>";
    }
    return html + "</div>";
  }
  function renderConversations() {
    var box = $("ad-cv-list");
    if (!box) return;
    // Keep unsent reply drafts across re-renders (live snapshots can
    // land while someone is typing).
    box.querySelectorAll("textarea.cv-reply").forEach(function (ta) {
      var cid = ta.id.replace(/^cv-reply-/, "");
      cvDrafts[cid] = ta.value;
    });
    var rows = cvSortedRows();
    var cnt = $("cv-count");
    if (cnt) {
      var w = cvRows.filter(function (r) { return r.d.waiting && r.d.status !== "handled"; }).length;
      cnt.textContent = rows.length + " shown · " + w + " waiting";
    }
    if (!rows.length) {
      box.innerHTML = '<div class="acard"><p style="color:var(--faint);margin:0">No conversations match. Threads appear here after the Messenger sync runs.</p></div>';
      return;
    }
    box.innerHTML = rows.map(cvCardHtml).join("");
  }
  function updateConversationBadge() {
    var n = cvRows.filter(function (r) { return r.d.waiting && r.d.status !== "handled"; }).length;
    var b = $("pg-nav-b-conversations");
    if (b) { b.textContent = n; b.style.display = n ? "" : "none"; }
  }
  function loadConversations() {
    var box = $("ad-cv-list");
    if (!box) return;
    // v142 (Dec 14 2026): plain one-time read on every load and every
    // tab open. Edwin: the tab does not need to be live, it needs to be
    // dependable for Natasha to review threads later. The background
    // sync keeps the collection fresh; this just reads it, simply.
    db.collection("conversations").orderBy("lastActivityAt", "desc").limit(200).get().then(function (qs) {
      cvRows = [];
      qs.forEach(function (d) { cvRows.push({ id: d.id, d: d.data() }); });
      renderConversations();
      updateConversationBadge();
    }).catch(function (e) {
      box.innerHTML = '<p style="color:var(--faint)">Conversations could not load: ' + esc(e && e.message ? e.message : e) + '</p>';
    });
  }
  function cvQueueReply(id) {
    var ta = $("cv-reply-" + id);
    var body = ta ? ta.value.trim() : "";
    if (!body) { alert("Type the reply first."); return; }
    var row = null;
    cvRows.forEach(function (r) { if (r.id === id) row = r; });
    var d = row ? (row.d || {}) : {};
    if (d.reportOnly) { alert("Report only thread: Edwin handles this person himself, so replies are not queued."); return; }
    db.collection("conversation_outbox").add({
      threadId: d.threadId || id,
      channel: d.channel || "messenger",
      personName: d.personName || "",
      body: body,
      createdBy: me ? (me.email || "") : "",
      createdAt: firebase.firestore.FieldValue.serverTimestamp(),
      status: "queued"
    }).then(function () {
      cvQueued[id] = (cvQueued[id] || 0) + 1;
      cvDrafts[id] = "";
      renderConversations();
    }).catch(function (e) { alert("Could not queue the reply: " + (e.message || e)); });
  }
  function cvSetStatus(id, status) {
    var fields = { status: status, updatedAt: firebase.firestore.FieldValue.serverTimestamp() };
    if (status === "handled") {
      fields.handledAt = firebase.firestore.FieldValue.serverTimestamp();
      fields.handledBy = me ? (me.email || "") : "";
    }
    db.collection("conversations").doc(id).update(fields).catch(function (e) { alert("Could not update the conversation: " + (e.message || e)); });
  }
  (function cvWire() {
    var list = $("ad-cv-list");
    if (list) list.addEventListener("click", function (e) {
      var t = e.target;
      if (!t || !t.closest) return;
      var tog = t.closest("[data-cvtoggle]");
      if (tog) { var tid = tog.getAttribute("data-cvtoggle"); cvOpen[tid] = !cvOpen[tid]; renderConversations(); return; }
      var qb = t.closest("[data-cvqueue]");
      if (qb) { cvQueueReply(qb.getAttribute("data-cvqueue")); return; }
      var hb = t.closest("[data-cvhandled]");
      if (hb) { cvSetStatus(hb.getAttribute("data-cvhandled"), "handled"); return; }
      var rb = t.closest("[data-cvreopen]");
      if (rb) { cvSetStatus(rb.getAttribute("data-cvreopen"), "open"); return; }
    });
    var sortSel = $("cv-sort");
    if (sortSel) sortSel.addEventListener("change", function () { cvSort = sortSel.value; renderConversations(); });
    var searchInp = $("cv-search");
    if (searchInp) searchInp.addEventListener("input", function () { cvSearch = searchInp.value; renderConversations(); });
    // v142: every open of the Conversations tab re-reads the collection.
    document.querySelectorAll('[data-atab="conversations"]').forEach(function (b) {
      b.addEventListener("click", function () { loadConversations(); });
    });
  })();
  /* ================= Team Scorecard (v148, Edwin, Dec 20, 2026) ====
     One section, visual first: a closing-rate gauge against the 60%
     target, a won / lost / open donut, a revenue and margin trend,
     and a margin split bar per person. People carry a tier percent
     of margin (Founder 50%, Acquisition Specialist 25% default).
     A team member CLAIMS a contract (quote, hot lead, or work
     order); claims drive every number. Closing rate = closed won /
     decided claims, green at or above 60%, red below. Quarterly
     bonus (display only): the gate is a 60% quarterly closing rate;
     60 to 69% pays 5% of the quarter's collected margin from their
     claimed contracts, 70% and up pays 10%. Money math matches the
     home money panel: a quote counts as collected only on real
     payment proof, bucketed by the paid date; crew cost is the
     linked work order's agreed pay actually paid out. Where crew
     cost is not recorded, earnings show as pending, never invented.
     Data: scorecard_people, scorecard_claims, scorecard_snapshots.
     Charts are interactive: hover or tap shows exact values, and
     clicking a donut segment or a trend bar filters the claims
     list below.
     v162 (Edwin, Dec 25, 2026): the loose Won action on open
     claims is replaced by the gated Close out checklist (see the
     Close-out + pay period block below), and each person card
     gains a This pay period card on the Team Pay period math. */
  var TSC_GATE = 60;          // closing-rate target, percent
  var TSC_STALE_DAYS = 7;     // follow-through flag window, days
  var TSC_TIER_DEFAULTS = { "Founder": 50, "Acquisition Specialist": 25 };
  var tscPeriod = "quarter";
  var tscFilter = "all";      // claims list status filter
  var tscBucket = null;       // claims list time filter {start,end,label}
  var tscStarted = false;
  var tscPeopleSeen = false;  // people snapshot arrived at least once (v149)
  var tscWaitTimer = null;    // v150: still-waiting note if no snapshot lands
  var tscPeopleCache = [];    // { id, d }
  var tscClaimsCache = [];    // { id, d }

  function tscRangeFor(key, ref) {
    var y = ref.getFullYear(), mo = ref.getMonth(), d = ref.getDate();
    if (key === "day") return { start: new Date(y, mo, d).getTime(), end: new Date(y, mo, d + 1).getTime(), label: "Today" };
    if (key === "week") { var ws = new Date(y, mo, d - ref.getDay()); return { start: ws.getTime(), end: new Date(ws.getFullYear(), ws.getMonth(), ws.getDate() + 7).getTime(), label: "This week" }; }
    if (key === "month") return { start: new Date(y, mo, 1).getTime(), end: new Date(y, mo + 1, 1).getTime(), label: "This month" };
    if (key === "quarter") { var qm = Math.floor(mo / 3) * 3; return { start: new Date(y, qm, 1).getTime(), end: new Date(y, qm + 3, 1).getTime(), label: "This quarter" }; }
    if (key === "year") return { start: new Date(y, 0, 1).getTime(), end: new Date(y + 1, 0, 1).getTime(), label: "This year" };
    return { start: 0, end: Infinity, label: "All time" };
  }
  function tscInRange(ms, range, key) {
    if (key === "all") return true;
    return !!ms && ms >= range.start && ms < range.end;
  }
  function tscYoyRange(key) {
    if (key === "all") return null;
    var ref = new Date(); ref.setFullYear(ref.getFullYear() - 1);
    return tscRangeFor(key, ref);
  }
  function tscIdx() {
    var idx = { quotes: {}, wos: {}, leads: {}, quoteByWo: {} };
    pgSnapDocs("tsc-quotes").forEach(function (r) {
      idx.quotes[r.id] = r;
      var q = r.d || {};
      if (q.workOrderId) {
        var cur = idx.quoteByWo[q.workOrderId];
        if (!cur || (cur.d.status !== "signed" && q.status === "signed")) idx.quoteByWo[q.workOrderId] = r;
      }
    });
    pgSnapDocs("tsc-wo").forEach(function (r) { idx.wos[r.id] = r; });
    pgSnapDocs("tsc-leads").forEach(function (r) { idx.leads[r.id] = r; });
    return idx;
  }
  // Same payment proof rules as the home money panel (v139).
  function tscQuotePay(q) {
    if (!q || q.status !== "signed") return { amount: 0, ms: 0 };
    var chargeId = q.stripeChargeId || q.chargeId || q.paymentIntentId || "";
    var proof = q.paymentStatus === "paid" || Number(q.paidAmount) > 0 || !!chargeId || !!q.paymentDriveUrl;
    if (!proof) return { amount: 0, ms: 0 };
    var amt = Number(q.paidAmount) > 0 ? Number(q.paidAmount)
      : (q.paymentStatus === "paid" ? (Number(q.total) || 0)
      : (Number(q.amountDueNow) > 0 ? Number(q.amountDueNow) : (Number(q.total) || 0)));
    return { amount: amt, ms: tsMs(q.paidAt) || tsMs(q.paidDate) };
  }
  function tscWoPaidOut(w) {
    if (!w) return null;
    var pay = homeParsePay(w.payAgreed || w.pay);
    if (!pay) return null;
    return w.vendorPayStatus === "paid" ? pay : Math.min(pay, Number(w.vendorPaidAmount) || 0);
  }
  function tscClaimFin(c, idx) {
    var d = c.d || {};
    var fin = { collected: 0, paidMs: 0, margin: null, pipeline: 0, activityMs: tsMs(d.updatedAt) || tsMs(d.claimedAt) || tsMs(d.createdAt), title: d.label || d.customerName || "Contract" };
    function fromQuote(q) {
      var pay = tscQuotePay(q);
      fin.collected = pay.amount; fin.paidMs = pay.ms;
      var wo = q.workOrderId ? idx.wos[q.workOrderId] : null;
      var out = tscWoPaidOut(wo && wo.d);
      if (pay.amount > 0 && out != null) fin.margin = pay.amount - out;
      fin.activityMs = Math.max(fin.activityMs, tsMs(q.updatedAt));
      if (d.status === "open") fin.pipeline = Number(q.total) || 0;
    }
    function fromWo(w) {
      var qr = idx.quoteByWo[d.refId];
      if (qr) fromQuote(qr.d);
      var out = tscWoPaidOut(w);
      if (fin.collected > 0 && out != null) fin.margin = fin.collected - out;
      fin.activityMs = Math.max(fin.activityMs, tsMs(w.updatedAt));
      if (d.status === "open" && !fin.pipeline && qr) fin.pipeline = Number(qr.d.total) || 0;
    }
    if (d.refType === "quote") { var q = idx.quotes[d.refId]; if (q) fromQuote(q.d); }
    else if (d.refType === "work_order") { var w = idx.wos[d.refId]; if (w) fromWo(w.d); }
    else if (d.refType === "lead") {
      var l = idx.leads[d.refId];
      if (l) {
        fin.activityMs = Math.max(fin.activityMs, tsMs(l.d.updatedAt));
        var cw = l.d.convertedWorkOrderId && idx.wos[l.d.convertedWorkOrderId];
        if (cw) { var saveRef = d.refId; d = Object.assign({}, d, { refId: l.d.convertedWorkOrderId }); fromWo(cw.d); d.refId = saveRef; }
      }
    }
    return fin;
  }
  function tscCalc(person, claims, range, key, idx) {
    var r = { claims: 0, closes: 0, losses: 0, decided: 0, rate: null, revenue: 0,
      margin: 0, marginKnown: false, earnings: 0, earningsPending: false,
      pipeline: 0, stale: 0, finByClaim: {} };
    claims.forEach(function (c) {
      if (c.d.personId !== person.id) return;
      var fin = tscClaimFin(c, idx);
      r.finByClaim[c.id] = fin;
      var claimedMs = tsMs(c.d.claimedAt) || tsMs(c.d.createdAt);
      var decidedMs = tsMs(c.d.decidedAt);
      if (tscInRange(claimedMs, range, key)) r.claims++;
      if (c.d.status === "closed_won" && tscInRange(decidedMs, range, key)) r.closes++;
      if (c.d.status === "closed_lost" && tscInRange(decidedMs, range, key)) r.losses++;
      if (fin.collected > 0 && tscInRange(fin.paidMs, range, key)) {
        r.revenue += fin.collected;
        if (c.d.status === "closed_won") {
          if (fin.margin != null) { r.margin += fin.margin; r.marginKnown = true; }
          else r.earningsPending = true;
        }
      }
      if (c.d.status === "open") {
        r.pipeline += fin.pipeline;
        if (fin.activityMs && (Date.now() - fin.activityMs) > TSC_STALE_DAYS * 864e5) r.stale++;
      }
    });
    r.decided = r.closes + r.losses;
    r.rate = r.decided ? Math.round(100 * r.closes / r.decided) : null;
    r.earnings = r.marginKnown ? Math.max(0, r.margin) * (Number(person.d.marginPct) || 0) / 100 : 0;
    return r;
  }
  function tscBonus(person, claims, idx) {
    var now = new Date();
    var qr = tscRangeFor("quarter", now);
    var q = tscCalc(person, claims, qr, "quarter", idx);
    var tierPct = (q.rate != null && q.rate >= 70) ? 10 : (q.rate != null && q.rate >= TSC_GATE) ? 5 : 0;
    var bonus = tierPct ? Math.max(0, q.margin) * tierPct / 100 : 0;
    // Pace: project the quarter from decisions so far.
    var elapsed = Math.min(1, Math.max(0.03, (now.getTime() - qr.start) / (qr.end - qr.start)));
    var projCloses = Math.round(q.closes / elapsed);
    var openQ = 0;
    claims.forEach(function (c) {
      if (c.d.personId !== person.id || c.d.status !== "open") return;
      var cm = tsMs(c.d.claimedAt) || tsMs(c.d.createdAt);
      if (cm >= qr.start && cm < qr.end) openQ++;
    });
    var needed = Math.ceil(0.6 * (q.decided + openQ)) - q.closes;
    var pace;
    if (!q.decided && !openQ) pace = { label: "No claims yet this quarter", cls: "grey" };
    else if (q.rate != null && q.rate >= TSC_GATE) pace = { label: "On pace: clears the " + TSC_GATE + "% gate", cls: "green" };
    else if (needed <= 0) pace = { label: "On pace to clear the gate", cls: "green" };
    else if (needed > openQ) pace = { label: "Off pace: gate out of reach on current claims", cls: "red" };
    else pace = { label: "Off pace: needs " + needed + " of " + openQ + " open to close won", cls: "red" };
    return { q: q, tierPct: tierPct, bonus: bonus, projCloses: projCloses, pace: pace, openQ: openQ };
  }
  function tscBuckets(key, range) {
    var out = [];
    function push(start, end, label) { out.push({ start: start, end: end, label: label }); }
    if (key === "day") push(range.start, range.end, "Today");
    else if (key === "week") { for (var i = 0; i < 7; i++) { var s = range.start + i * 864e5; push(s, s + 864e5, new Date(s).toLocaleDateString([], { weekday: "short" })); } }
    else if (key === "month") { var s2 = range.start; while (s2 < range.end) { push(s2, Math.min(range.end, s2 + 7 * 864e5), new Date(s2).toLocaleDateString([], { month: "short", day: "numeric" })); s2 += 7 * 864e5; } }
    else if (key === "quarter" || key === "year") { var s3 = range.start; while (s3 < range.end) { var nx = new Date(new Date(s3).getFullYear(), new Date(s3).getMonth() + 1, 1).getTime(); push(s3, Math.min(range.end, nx), new Date(s3).toLocaleDateString([], { month: "short" })); s3 = nx; } }
    else { var y0 = new Date(range.start || new Date().setFullYear(new Date().getFullYear() - 2)).getFullYear(); var yn = new Date().getFullYear(); for (var y = y0; y <= yn; y++) push(new Date(y, 0, 1).getTime(), new Date(y + 1, 0, 1).getTime(), String(y)); }
    return out;
  }
  function tscTipShow(el, html) {
    var tip = $("tsc-tip");
    if (!tip) { tip = document.createElement("div"); tip.id = "tsc-tip"; tip.className = "tsc-tip"; document.body.appendChild(tip); }
    tip.innerHTML = html;
    var rc = el.getBoundingClientRect();
    tip.style.display = "block";
    var x = Math.min(window.innerWidth - 270, Math.max(8, rc.left + rc.width / 2 - 90));
    tip.style.left = x + "px";
    tip.style.top = Math.max(8, rc.top - 10 - tip.offsetHeight) + "px";
  }
  function tscTipHide() { var tip = $("tsc-tip"); if (tip) tip.style.display = "none"; }
  function tscGaugeSvg(rate, closes, decided) {
    var L = Math.PI * 80, frac = rate == null ? 0 : Math.max(0, Math.min(100, rate)) / 100;
    var col = rate == null ? "#8a8778" : (rate >= TSC_GATE ? "#1e8a4f" : "#c0392b");
    var ta = Math.PI * (1 - TSC_GATE / 100);
    var tx1 = 90 + 70 * Math.cos(ta), ty1 = 92 - 70 * Math.sin(ta), tx2 = 90 + 88 * Math.cos(ta), ty2 = 92 - 88 * Math.sin(ta);
    var tip = rate == null ? "No decided claims in this period yet." : "Closing rate <b>" + rate + "%</b>: " + closes + " won of " + decided + " decided. Target " + TSC_GATE + "%.";
    return '<svg width="180" height="106" viewBox="0 0 180 106" data-tsctip="' + esc(tip) + '" style="color:var(--text)">' +
      '<path d="M 10 92 A 80 80 0 0 1 170 92" fill="none" stroke="rgba(140,140,140,.35)" stroke-width="15" stroke-linecap="round"/>' +
      (rate != null ? '<path d="M 10 92 A 80 80 0 0 1 170 92" fill="none" stroke="' + col + '" stroke-width="15" stroke-linecap="round" stroke-dasharray="' + (frac * L).toFixed(1) + " " + L.toFixed(1) + '"/>' : "") +
      '<line x1="' + tx1.toFixed(1) + '" y1="' + ty1.toFixed(1) + '" x2="' + tx2.toFixed(1) + '" y2="' + ty2.toFixed(1) + '" stroke="#d4a843" stroke-width="3"/>' +
      '<text x="90" y="76" text-anchor="middle" font-family="Sora" font-weight="800" font-size="27" fill="currentColor">' + (rate == null ? "No data" : rate + "%") + '</text>' +
      '<text x="90" y="94" text-anchor="middle" font-size="10" fill="#8a8778">closing rate, target ' + TSC_GATE + '%</text></svg>';
  }
  function tscDonutSvg(person, claims) {
    var won = 0, lost = 0, open = 0, neverserved = 0;
    claims.forEach(function (c) {
      if (c.d.personId !== person.id) return;
      if (c.d.status === "closed_won") won++; else if (c.d.status === "closed_lost") lost++; else if (c.d.status === "never_served") neverserved++; else open++;
    });
    var total = won + lost + open + neverserved;
    var segs = [[won, "#1e8a4f", "closed_won", "Closed won"], [lost, "#c0392b", "closed_lost", "Closed lost"], [open, "#d9ab2b", "open", "Still open"], [neverserved, "#8a8778", "never_served", "Never served"]];
    var r = 52, circ = 2 * Math.PI * r, off = 0, out = "";
    segs.forEach(function (sg) {
      if (!sg[0]) return;
      var f = sg[0] / Math.max(1, total);
      var tip = sg[3] + ": <b>" + sg[0] + "</b> of " + total + " claims. Tap to filter the list.";
      out += '<circle class="tsc-seg' + (tscFilter === sg[2] ? " sel" : "") + '" data-tscfilter="' + sg[2] + '" data-tsctip="' + esc(tip) + '" cx="70" cy="70" r="' + r + '" fill="none" stroke="' + sg[1] + '" stroke-width="17" stroke-dasharray="' + Math.max(0, f * circ - 3) + " " + circ + '" stroke-dashoffset="' + (-off) + '" transform="rotate(-90 70 70)"/>';
      off += f * circ;
    });
    if (!total) out = '<circle cx="70" cy="70" r="' + r + '" fill="none" stroke="rgba(140,140,140,.35)" stroke-width="17"/>';
    return '<svg width="132" height="132" viewBox="0 0 140 140" style="color:var(--text)">' + out +
      '<text x="70" y="67" text-anchor="middle" font-family="Sora" font-weight="800" font-size="21" fill="currentColor">' + total + '</text>' +
      '<text x="70" y="86" text-anchor="middle" font-size="10" fill="#8a8778">claims</text></svg>' +
      '<div class="tsc-legend">' + segs.map(function (sg) { return '<span><b style="color:' + sg[1] + '">&#9632;</b> ' + sg[3] + " " + sg[0] + "</span>"; }).join("") + "</div>";
  }
  function tscTrendHtml(person, claims, idx, range, key) {
    var buckets = tscBuckets(key, range);
    var vals = buckets.map(function (b) {
      var rev = 0, mar = 0, n = 0;
      claims.forEach(function (c) {
        if (c.d.personId !== person.id) return;
        var fin = tscClaimFin(c, idx);
        if (fin.paidMs >= b.start && fin.paidMs < b.end) { rev += fin.collected; if (fin.margin != null && c.d.status === "closed_won") mar += fin.margin; }
        var cm = tsMs(c.d.claimedAt) || tsMs(c.d.createdAt);
        if (cm >= b.start && cm < b.end) n++;
      });
      return { b: b, rev: rev, mar: mar, n: n };
    });
    var max = Math.max.apply(null, vals.map(function (v) { return v.rev; }).concat([1]));
    return vals.map(function (v, i) {
      var tip = "<b>" + esc(v.b.label) + "</b>: collected " + homeMoney(v.rev) + ", margin " + homeMoney(v.mar) + ", " + v.n + " claimed. Tap to filter the list.";
      var sel = tscBucket && tscBucket.start === v.b.start && tscBucket.end === v.b.end;
      return '<div class="tsc-bar' + (sel ? " sel" : "") + '" data-tscbucket="' + i + '" data-tscbucketstart="' + v.b.start + '" data-tscbucketend="' + v.b.end + '" data-tscbucketlabel="' + esc(v.b.label) + '" data-tsctip="' + esc(tip) + '">' +
        homeBar(v.b.label + " in", homeMoney(v.rev), v.rev / max * 100, "linear-gradient(90deg,#ffd968,#d9ab2b)") +
        homeBar(v.b.label + " margin", homeMoney(v.mar), v.mar / max * 100, "linear-gradient(90deg,#1e8a4f,#177245)") + "</div>";
    }).join("");
  }
  function tscYoyLine(cur, yoy, isMoney, isRate) {
    if (!yoy) return '<div class="yoy">All time: no year comparison</div>';
    var has = yoy.claims > 0 || yoy.revenue > 0 || yoy.decided > 0;
    if (!has) return '<div class="yoy">First year: no comparison yet</div>';
    function fmt(v) { return isMoney ? homeMoney(v) : (isRate ? (v == null ? "no data" : v + "%") : String(v)); }
    var delta = "";
    if (typeof cur === "number" && typeof yoy === "number" && cur !== yoy) {
      var up = cur > yoy;
      delta = ' <span class="' + (up ? "tsc-up" : "tsc-down") + '">' + (up ? "&#9650;" : "&#9660;") + "</span>";
    }
    return '<div class="yoy">Last year: ' + fmt(yoy) + delta + "</div>";
  }
  // v158: Team Pay period math, the same anchor Books uses:
  // biweekly Sunday to Saturday periods starting Sun Dec 20, 2026.
  var TP_ANCHOR_YMD = [2026, 11, 20];
  function tpPeriodForDate(d) {
    var dayMs = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
    var anchorMs = new Date(TP_ANCHOR_YMD[0], TP_ANCHOR_YMD[1], TP_ANCHOR_YMD[2]).getTime();
    if (dayMs < anchorMs) return null;
    var idx = Math.floor((dayMs - anchorMs) / 864e5 / 14);
    var start = new Date(TP_ANCHOR_YMD[0], TP_ANCHOR_YMD[1], TP_ANCHOR_YMD[2] + idx * 14);
    var end = new Date(TP_ANCHOR_YMD[0], TP_ANCHOR_YMD[1], TP_ANCHOR_YMD[2] + idx * 14 + 13);
    function key(x) { return x.getFullYear() + "-" + String(x.getMonth() + 1).padStart(2, "0") + "-" + String(x.getDate()).padStart(2, "0"); }
    return { start: key(start), end: key(end), label: start.toLocaleDateString([], { month: "short", day: "numeric" }) + " to " + end.toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" }) };
  }
  // The teampay_summaries docs for one person (written by the
  // mirror from Books): the doc for the current pay period, and
  // the newest doc overall, whose pendingShare and paidToDate are
  // the current totals.
  function tscTpSummaryFor(personId) {
    var docs = pgSnapDocs("tsc-summaries").filter(function (s) { return s.d.personId === personId; });
    if (!docs.length) return null;
    var cur = tpPeriodForDate(new Date());
    var curDoc = null, latest = null;
    docs.forEach(function (s) {
      if (!latest || String(s.d.periodStart || "") > String(latest.d.periodStart || "")) latest = s;
      if (cur && s.d.periodStart === cur.start) curDoc = s;
    });
    return { cur: curDoc, latest: latest, period: cur };
  }
  function tscTpStripHtml(person) {
    var tp = tscTpSummaryFor(person.id);
    var head = '<div style="margin-top:14px;padding-top:12px;border-top:1px solid rgba(140,140,140,.18)">' +
      '<div style="font-size:.7rem;color:var(--faint);text-transform:uppercase;letter-spacing:.05em">Team Pay, from Books</div>';
    if (!tp) return head + '<p style="font-size:.85rem;color:var(--faint);margin:6px 0 0">No Team Pay summary has synced from Books yet. Pay is tracked in PrimeGuard Books.</p></div>';
    var accrued = tp.cur ? Number(tp.cur.d.accruedShare) || 0 : 0;
    var pending = tp.latest ? Number(tp.latest.d.pendingShare) || 0 : 0;
    var paid = tp.latest ? Number(tp.latest.d.paidToDate) || 0 : 0;
    return head +
      '<div class="tsc-grid" style="margin-top:8px">' +
      '<div class="tsc-stat"><div class="k">Accrued this period</div><div class="v">' + homeMoney(accrued) + '</div><div class="yoy">' + (tp.period ? esc(tp.period.label) : "") + '</div></div>' +
      '<div class="tsc-stat"><div class="k">Pending payout</div><div class="v">' + homeMoney(pending) + '</div><div class="yoy">Accrued in Books, not yet paid</div></div>' +
      '<div class="tsc-stat"><div class="k">Paid to date</div><div class="v">' + homeMoney(paid) + '</div><div class="yoy">From Books payout records</div></div>' +
      "</div>" +
      '<p style="font-size:.78rem;color:var(--faint);margin:6px 0 0">The earnings figure above is the live estimate from claims. These three are the pay record from Books, the money of record.</p></div>';
  }
  /* ================= Close-out + pay period (v162, Edwin, Dec 25, 2026) ====
     Edwin's close-out rule: a deal counts as closed only when the
     job is done AND the customer has paid, money in the bank. The
     loose Won action is gone from open claims; in its place, Close
     out opens a checklist (job done, contracts stored, hot lead
     cleaned up, work order closed, customer paid). The paid item
     is system verified from the same payment proof tscClaimFin
     uses: it is checked and locked only when collected > 0, and
     otherwise stays locked with "No payment on record yet". The
     Everything is closed button stays disabled until all five are
     green; pressing it asks once more (native confirm), then one
     update marks the claim closed_won with the close-out stamp,
     and one closeout_events doc records the press (Edwin's
     notification record). An open claim with payment on record
     carries a Ready to close out marker, so it pops for her.
     The This pay period card mirrors the Team Pay period math
     from Books: periods run Saturday to Friday in 14 day blocks
     anchored Sat Dec 26, 2026 (period 1: Dec 26, 2026 to Jan 8,
     2027), and payday is the Friday 7 days after the period ends
     (Jan 15, Jan 29, Feb 12, 2027). Money on the card uses
     tscCalc's exact rules via a custom range: margin only where
     crew cost is recorded, pending where it is not. */
  function tscPayDayNum(d) { return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5); }
  var TSC_PAY_ANCHOR_DAY = tscPayDayNum(new Date(2026, 11, 26));
  function tscPayPeriodFor(ref) {
    var base = ref ? new Date(ref.getFullYear(), ref.getMonth(), ref.getDate()) : new Date();
    var idx = Math.floor((tscPayDayNum(base) - TSC_PAY_ANCHOR_DAY) / 14);
    if (idx < 0) idx = 0; // before Dec 26, 2026 the coming first period is the current one
    return {
      index: idx,
      start: new Date(2026, 11, 26 + idx * 14).getTime(),
      end: new Date(2026, 11, 26 + idx * 14 + 14).getTime(),
      lastDay: new Date(2026, 11, 26 + idx * 14 + 13).getTime(),
      payday: new Date(2026, 11, 26 + idx * 14 + 20).getTime()
    };
  }
  function tscPayFmtDate(ms) { return new Date(ms).toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" }); }
  function tscPayPanelHtml(person, idx) {
    var per = tscPayPeriodFor(new Date());
    var c = tscCalc(person, tscClaimsCache, { start: per.start, end: per.end }, "payperiod", idx);
    var ready = 0;
    tscClaimsCache.forEach(function (cl) {
      if (cl.d.personId !== person.id || cl.d.status !== "open") return;
      var fin = c.finByClaim[cl.id] || tscClaimFin(cl, idx);
      if (fin.collected > 0) ready++;
    });
    var earn = c.earningsPending ? "Pending" : homeMoney(c.earnings);
    return '<div style="margin-top:14px;padding-top:12px;border-top:1px solid rgba(140,140,140,.18)">' +
      '<div style="font-size:.7rem;color:var(--faint);text-transform:uppercase;letter-spacing:.05em">This pay period</div>' +
      '<div class="tsc-grid" style="margin-top:8px">' +
      '<div class="tsc-stat"><div class="k">Period</div><div class="v" style="font-size:.95rem">' + tscPayFmtDate(per.start) + " to " + tscPayFmtDate(per.lastDay) + '</div><div class="yoy">Saturday to Friday, 14 days</div></div>' +
      '<div class="tsc-stat"><div class="k">Payday</div><div class="v" style="font-size:.95rem">' + tscPayFmtDate(per.payday) + '</div><div class="yoy">One week after the period ends</div></div>' +
      '<div class="tsc-stat"><div class="k">Closes</div><div class="v">' + c.closes + '</div><div class="yoy">Decided won in this period</div></div>' +
      '<div class="tsc-stat"><div class="k">Collected</div><div class="v">' + homeMoney(c.revenue) + '</div><div class="yoy">Paid in this period</div></div>' +
      '<div class="tsc-stat"><div class="k">Earnings</div><div class="v">' + earn + '</div><div class="yoy">' + (c.earningsPending ? "Crew cost not recorded yet" : "Share of margin, this period") + '</div></div>' +
      '<div class="tsc-stat"><div class="k">Ready to close</div><div class="v">' + ready + '</div><div class="yoy">Open claims with payment on record</div></div>' +
      "</div></div>";
  }
  var tscCloseoutState = null; // { claimId, claim, person, fin, overlay, items }
  function tscCloseoutAllGreen(st) {
    return !!(st && st.items.jobDone && st.items.contractsStored && st.items.hotLeadClean && st.items.workOrderClosed && st.items.customerPaid);
  }
  function tscCloseoutRefresh() {
    var st = tscCloseoutState;
    if (!st || !st.overlay) return;
    var btn = st.overlay.querySelector("[data-coconfirm]");
    if (btn) btn.disabled = !tscCloseoutAllGreen(st);
  }
  function tscCloseCloseout() {
    var st = tscCloseoutState;
    tscCloseoutState = null;
    if (st && st.overlay) {
      st.overlay.style.display = "none";
      if (st.overlay.remove) st.overlay.remove();
    }
  }
  function tscOpenCloseout(claimId) {
    var claim = null;
    tscClaimsCache.forEach(function (c) { if (c.id === claimId) claim = c; });
    if (!claim || claim.d.status !== "open") return;
    var idx = tscIdx();
    var fin = tscClaimFin(claim, idx);
    var paidVerified = fin.collected > 0;
    var person = null;
    tscPeopleCache.forEach(function (p) { if (p.id === claim.d.personId) person = p; });
    tscCloseCloseout();
    var st = { claimId: claimId, claim: claim, person: person, fin: fin, overlay: null,
      items: { jobDone: false, contractsStored: false, hotLeadClean: false, workOrderClosed: false, customerPaid: paidVerified } };
    function itemRow(key, label, locked, checked, note) {
      return '<label style="display:flex;gap:8px;align-items:flex-start;padding:7px 0;border-bottom:1px solid rgba(140,140,140,.14)">' +
        '<input type="checkbox" data-coitem="' + key + '"' + (locked ? " disabled" : "") + (checked ? " checked" : "") + ' style="margin-top:3px">' +
        "<span>" + label + (note ? '<br><span style="font-size:.78rem;color:var(--faint)">' + note + "</span>" : "") + "</span></label>";
    }
    var itemsHtml =
      itemRow("jobDone", "Job done", false, false, "") +
      itemRow("contractsStored", "Contracts stored", false, false, "") +
      itemRow("hotLeadClean", "Hot lead cleaned up", false, false, "") +
      itemRow("workOrderClosed", "Work order closed", false, false, "") +
      itemRow("customerPaid", "Customer paid, money in the bank", true, paidVerified,
        paidVerified ? "Verified from the payment record: " + homeMoney(fin.collected) + " collected." : "No payment on record yet");
    var ov = document.createElement("div");
    ov.className = "modal-overlay";
    ov.setAttribute("id", "tsc-closeout-modal");
    ov.innerHTML = '<div class="modal" role="dialog" aria-modal="true" style="max-width:520px;width:100%">' +
      '<h3 style="margin:0 0 4px">Close out: ' + esc(claim.d.customerName || fin.title || "Contract") + "</h3>" +
      '<p style="font-size:.85rem;color:var(--faint);margin:0 0 8px">A close counts only when the job is done and the customer has paid. Work the checklist, then press Everything is closed. The press date is what places the close in its pay period.</p>' +
      itemsHtml +
      '<div style="display:flex;gap:8px;justify-content:flex-end;margin-top:16px">' +
      '<button type="button" class="mini" data-cocancel="1">Cancel</button>' +
      '<button type="button" class="btn btn-gold" data-coconfirm="1" disabled>Everything is closed</button>' +
      "</div></div>";
    st.overlay = ov;
    tscCloseoutState = st;
    ov.addEventListener("change", function (e) {
      var t = e.target;
      if (!t || !t.getAttribute || !tscCloseoutState) return;
      var key = t.getAttribute("data-coitem");
      if (!key || key === "customerPaid") return; // the paid item is system verified, never hand-checked
      tscCloseoutState.items[key] = !!t.checked;
      tscCloseoutRefresh();
    });
    ov.addEventListener("click", function (e) {
      var t = e.target;
      if (!t || !t.closest) return;
      if (t.closest("[data-coconfirm]")) { tscSubmitCloseout(); return; }
      if (t.closest("[data-cocancel]") || t === ov) tscCloseCloseout();
    });
    document.body.appendChild(ov);
    tscCloseoutRefresh();
  }
  function tscSubmitCloseout() {
    var st = tscCloseoutState;
    if (!st || !tscCloseoutAllGreen(st)) return;
    var d = st.claim.d || {};
    var custName = d.customerName || st.fin.title || "this customer";
    if (!confirm("Are you sure? " + custName + " has paid and everything is closed. This marks the claim won and records the close-out.")) return;
    var now = firebase.firestore.FieldValue.serverTimestamp();
    var checklist = { jobDone: !!st.items.jobDone, contractsStored: !!st.items.contractsStored, hotLeadClean: !!st.items.hotLeadClean, workOrderClosed: !!st.items.workOrderClosed, customerPaid: !!st.items.customerPaid };
    db.collection("scorecard_claims").doc(st.claimId).update({
      status: "closed_won", decidedAt: now, closedOutAt: now,
      closedOutBy: me ? (me.email || "") : "",
      closeoutChecklist: checklist, updatedAt: now
    }).then(function () {
      return db.collection("closeout_events").add({
        personId: d.personId || "",
        personName: st.person ? (st.person.d.name || "") : (d.personName || ""),
        customerName: d.customerName || "",
        claimId: st.claimId,
        collected: Math.round((Number(st.fin.collected) || 0) * 100) / 100,
        at: firebase.firestore.FieldValue.serverTimestamp(),
        by: me ? (me.email || "") : ""
      });
    }).then(function () {
      tscCloseCloseout();
      renderScorecard();
    }).catch(function (err) { alert("Could not close out: " + (err.message || err)); });
  }
  function tscVisiblePeople() {
    if (isAdmin) return tscPeopleCache;
    return tscPeopleCache.filter(function (p) { return me && (p.d.email || "").toLowerCase() === (me.email || "").toLowerCase(); });
  }
  // v149: read the scorecard caches straight from the liveOn
  // store, so Hot Leads cards can use scorecard state even before
  // the Scorecard tab itself has rendered.
  function tscSyncCaches() {
    tscPeopleCache = pgSnapDocs("tsc-people");
    tscClaimsCache = pgSnapDocs("tsc-claims");
  }
  // The signed-in user's own scorecard_people record, matched by
  // sign-in email (the same match tscVisiblePeople uses). Null
  // when Edwin has not added them under Team members yet.
  function tscMyPerson() {
    tscSyncCaches();
    if (!me) return null;
    var em = String(me.email || "").toLowerCase();
    if (!em) return null;
    var hit = null;
    tscPeopleCache.forEach(function (p) { if (!hit && String(p.d.email || "").toLowerCase() === em) hit = p; });
    return hit;
  }
  // The scorecard claim on a hot lead, open or decided, if any.
  // scorecard_claims is the source of truth for lead ownership:
  // delete the claim on the Scorecard tab and the lead is open
  // again, no write to the lead doc needed.
  function tscLeadClaim(leadId) {
    tscSyncCaches();
    var hit = null;
    tscClaimsCache.forEach(function (c) {
      if (!hit && c.d.refType === "lead" && c.d.refId === leadId) hit = c;
    });
    return hit;
  }
  // The claim restricting this lead for the signed-in user, or
  // null: the admin always has full access, and so does the
  // claimer. Everyone else gets the restricted card.
  function tscLeadRestricted(leadId) {
    if (isAdmin) return null;
    var c = tscLeadClaim(leadId);
    if (!c) return null;
    var mine = tscMyPerson();
    if (mine && mine.id === c.d.personId) return null;
    return c;
  }
  // Claim a hot lead from its Hot Leads card. Writes the same
  // claim shape the Scorecard tab form writes; the claims
  // listener then re-renders the scorecard and the lead cards.
  function tscClaimLeadFromCard(leadId) {
    if (!me) return;
    var person = tscMyPerson();
    if (!person) { alert("You are not on the Team Scorecard yet. Edwin adds people under Team members on the Team Scorecard tab."); return; }
    if (tscLeadClaim(leadId)) { renderHotLeads(); return; }
    var lr = hlLeads.find(function (x) { return x.id === leadId; });
    var d = lr ? lr.d : {};
    var label = (d.name || "Lead") + (d.service ? " · " + d.service : "");
    db.collection("scorecard_claims").add({
      personId: person.id, personName: person.d.name || "", personEmail: person.d.email || "",
      refType: "lead", refId: leadId, customerName: d.name || "Lead", label: label,
      status: "open",
      claimedAt: firebase.firestore.FieldValue.serverTimestamp(),
      decidedAt: null,
      createdAt: firebase.firestore.FieldValue.serverTimestamp(),
      updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
      createdBy: me ? (me.email || "") : ""
    }).then(function () {
      logActivity("Claimed hot lead on the scorecard: " + (d.name || "lead"));
      renderHotLeads();
    }).catch(function (err) { alert("Could not claim lead: " + (err.message || err)); });
  }
  // v149: the scorecard's immediate empty state, painted the
  // moment loadScorecard runs, before any listener answers, so
  // the tab never sits on the static Loading placeholders from
  // the markup: a zeroed card shell, and No claims yet where the
  // claims will land. The first snapshot replaces it with real
  // data; the listener error handler still owns the summary
  // text when a load genuinely fails.
  function tscRenderShell() {
    tscSyncCaches();
    var sum = $("tsc-summary");
    if (sum && !tscPeopleCache.length && !tscPeopleSeen) sum.textContent = "Connecting to scorecard data...";
    var wrap = $("tsc-people");
    if (wrap && !tscPeopleCache.length && !wrap.querySelector("[data-tscperson]")) {
      wrap.innerHTML = '<div class="sr-card" style="margin-bottom:18px"><h4>Team member</h4>' +
        '<p style="color:var(--faint);margin:8px 0 0">Connecting to scorecard data...</p></div>';
    }
    var claimsBox = $("tsc-claims");
    if (claimsBox && !tscClaimsCache.length && !tscPeopleSeen) claimsBox.innerHTML = '<p style="color:var(--faint)">Connecting to scorecard data...</p>';
    var snapBox = $("tsc-snapshots");
    if (snapBox && !pgSnapDocs("tsc-snaps").length && !tscPeopleSeen) snapBox.innerHTML = '<p style="color:var(--faint)">Connecting to scorecard data...</p>';
    // v150: team members box and claim dropdowns get the same
    // connecting state, never the static Loading placeholders.
    var adminBox = $("tsc-admin");
    if (adminBox && isAdmin && !tscPeopleCache.length && adminBox.textContent.indexOf("Loading") !== -1) tscRenderAdmin([], true);
    var personSel = $("tsc-claim-person"), refSel = $("tsc-claim-ref");
    if (personSel && !personSel.options.length) personSel.innerHTML = '<option value="">Connecting...</option>';
    if (refSel && !refSel.options.length) refSel.innerHTML = '<option value="">Connecting...</option>';
    // v150: if no snapshot lands in 15 seconds, say so plainly
    // instead of sitting on a connecting note forever.
    if (!tscPeopleSeen && !tscWaitTimer) {
      tscWaitTimer = setTimeout(function () {
        tscWaitTimer = null;
        if (tscPeopleSeen) return;
        var note = "Still waiting on the database. Check the connection, then reload this page.";
        var s2 = $("tsc-summary"); if (s2) s2.textContent = note;
        var c2 = $("tsc-claims"); if (c2 && !tscClaimsCache.length) c2.innerHTML = '<p style="color:var(--faint)">' + note + '</p>';
        var n2 = $("tsc-snapshots"); if (n2 && !pgSnapDocs("tsc-snaps").length) n2.innerHTML = '<p style="color:var(--faint)">' + note + '</p>';
      }, 15000);
    }
  }
  // v150: a listener error surfaces in every scorecard box, so a
  // rules or connection failure never reads as endless loading.
  function tscLoadError(err) {
    if (tscWaitTimer) { clearTimeout(tscWaitTimer); tscWaitTimer = null; }
    var msg = "Scorecard data could not load: " + ((err && err.message) || err || "unknown error") + ". Reload the page; if it stays, the database rules may need publishing.";
    var sum = $("tsc-summary"); if (sum) sum.textContent = msg;
    var claimsBox = $("tsc-claims"); if (claimsBox && !tscClaimsCache.length) claimsBox.innerHTML = '<p style="color:var(--faint)">' + esc(msg) + '</p>';
    var snapBox = $("tsc-snapshots"); if (snapBox && !pgSnapDocs("tsc-snaps").length) snapBox.innerHTML = '<p style="color:var(--faint)">' + esc(msg) + '</p>';
  }
  function tscRenderPerson(person, idx) {
    var wrap = $("tsc-people"); if (!wrap) return;
    var card = wrap.querySelector('[data-tscperson="' + person.id + '"]');
    if (!card) {
      card = document.createElement("div");
      card.className = "sr-card";
      card.style.marginBottom = "18px";
      card.setAttribute("data-tscperson", person.id);
      card.innerHTML = '<h4><span class="tsc-h4txt"></span></h4><div class="tsc-pbody"></div>';
      wrap.appendChild(card);
    }
    var range = tscRangeFor(tscPeriod, new Date());
    var yoyR = tscYoyRange(tscPeriod);
    var cur = tscCalc(person, tscClaimsCache, range, tscPeriod, idx);
    var yoy = yoyR ? tscCalc(person, tscClaimsCache, yoyR, tscPeriod, idx) : null;
    var bn = tscBonus(person, tscClaimsCache, idx);
    var pct = Number(person.d.marginPct) || 0;
    var h4 = card.querySelector(".tsc-h4txt");
    var h4html = esc(person.d.name || "Team member") + ' <span class="tsc-chip tsc-chip-gold">' + esc(person.d.tier || "Team") + " · " + pct + "% of margin</span>" +
      (cur.stale ? ' <span class="tsc-chip tsc-chip-red">' + cur.stale + " need follow-up</span>" : "");
    if (h4 && h4.getAttribute("data-sig") !== h4html) { h4.setAttribute("data-sig", h4html); h4.innerHTML = h4html; }
    var rateChip = cur.rate == null ? '<span class="tsc-chip tsc-chip-grey">No decisions yet</span>'
      : '<span class="tsc-chip ' + (cur.rate >= TSC_GATE ? "tsc-chip-green" : "tsc-chip-red") + '">' + cur.rate + "% closing, target " + TSC_GATE + "%</span>";
    var earnVal = cur.earningsPending ? "Pending" : homeMoney(cur.earnings);
    var earnYoy = cur.earningsPending ? '<div class="yoy">Crew cost not recorded yet</div>' : tscYoyLine(cur.earnings, yoy && yoy.earnings, true, false);
    var split = "";
    if (cur.marginKnown && cur.margin > 0) {
      var mine = Math.max(0, cur.margin) * pct / 100, pg = Math.max(0, cur.margin) - mine;
      var wMine = Math.max(2, mine / cur.margin * 100), wPg = 100 - wMine;
      split = '<div class="cap" style="font-size:.72rem;color:var(--faint);text-transform:uppercase;letter-spacing:.05em">Margin split, ' + esc(range.label.toLowerCase()) + '</div>' +
        '<div class="tsc-split"><div style="width:' + wMine + '%;background:#1e8a4f" data-tsctip="' + esc(person.d.name || "They") + ' keep ' + homeMoney(mine) + ' (' + pct + '% of margin)."></div>' +
        '<div style="width:' + wPg + '%;background:#d9ab2b" data-tsctip="PrimeGuard keeps ' + homeMoney(pg) + '."></div></div>' +
        '<div class="tsc-legend"><span><b style="color:#1e8a4f">&#9632;</b> ' + esc((person.d.name || "Them").split(" ")[0]) + ' ' + homeMoney(mine) + '</span><span><b style="color:#d9ab2b">&#9632;</b> PrimeGuard ' + homeMoney(pg) + '</span></div>';
    } else if (cur.revenue > 0) {
      split = '<p style="font-size:.85rem;color:var(--faint);margin-top:10px">Margin split appears once a claimed contract is paid and its crew cost is recorded.</p>';
    }
    var bonusHtml = '<div style="display:flex;gap:14px;flex-wrap:wrap;align-items:center;margin-top:14px;padding-top:12px;border-top:1px solid rgba(140,140,140,.18)">' +
      '<div><div style="font-size:.7rem;color:var(--faint);text-transform:uppercase;letter-spacing:.05em">Quarter bonus (projected)</div>' +
      '<div style="font-family:Sora,sans-serif;font-weight:800;font-size:1.4rem">' + (bn.tierPct ? homeMoney(bn.bonus) : "$0") + "</div></div>" +
      '<div>' + (bn.tierPct ? '<span class="tsc-chip tsc-chip-green">Tier ' + (bn.tierPct === 10 ? "2" : "1") + ": " + bn.tierPct + "% of quarter margin</span>" : '<span class="tsc-chip tsc-chip-red">Gate not met: bonus locked</span>') +
      ' <span class="tsc-chip ' + (bn.pace.cls === "green" ? "tsc-chip-green" : bn.pace.cls === "red" ? "tsc-chip-red" : "tsc-chip-grey") + '">' + esc(bn.pace.label) + "</span>" +
      '<div style="font-size:.78rem;color:var(--faint);margin-top:5px">On pace for about ' + bn.projCloses + " closes this quarter. Bonus is shown for tracking only, not a payment.</div></div></div>";
    var body = card.querySelector(".tsc-pbody");
    body.innerHTML =
      '<div style="margin-bottom:6px">' + rateChip + "</div>" +
      '<div class="tsc-grid">' +
      '<div class="tsc-stat"><div class="k">Claims</div><div class="v">' + cur.claims + "</div>" + tscYoyLine(cur.claims, yoy && yoy.claims, false, false) + "</div>" +
      '<div class="tsc-stat"><div class="k">Closed won</div><div class="v">' + cur.closes + "</div>" + tscYoyLine(cur.closes, yoy && yoy.closes, false, false) + "</div>" +
      '<div class="tsc-stat"><div class="k">Revenue collected</div><div class="v">' + homeMoney(cur.revenue) + "</div>" + tscYoyLine(cur.revenue, yoy && yoy.revenue, true, false) + "</div>" +
      '<div class="tsc-stat"><div class="k">Earnings (' + pct + '%)</div><div class="v">' + earnVal + "</div>" + earnYoy + "</div>" +
      '<div class="tsc-stat"><div class="k">Pipeline (open)</div><div class="v">' + homeMoney(cur.pipeline) + "</div>" + tscYoyLine(cur.pipeline, yoy && yoy.pipeline, true, false) + "</div>" +
      "</div>" +
      '<div class="tsc-charts">' +
      '<div class="tsc-chart"><div class="cap">Closing rate</div>' + tscGaugeSvg(cur.rate, cur.closes, cur.decided) + "</div>" +
      '<div class="tsc-chart"><div class="cap">Claims split</div>' + tscDonutSvg(person, tscClaimsCache) + "</div>" +
      '<div class="tsc-chart" style="flex:2;min-width:260px"><div class="cap">Collected and margin, ' + esc(range.label.toLowerCase()) + "</div>" + tscTrendHtml(person, tscClaimsCache, idx, range, tscPeriod) + "</div>" +
      "</div>" + split + bonusHtml + tscTpStripHtml(person) + tscPayPanelHtml(person, idx);
  }
  function tscRenderLeaderboard(people, idx) {
    var box = $("tsc-leaderboard"); if (!box) return;
    if (people.length < 2) { box.innerHTML = ""; return; }
    var range = tscRangeFor(tscPeriod, new Date());
    var rows = people.map(function (p) { return { p: p, c: tscCalc(p, tscClaimsCache, range, tscPeriod, idx) }; });
    rows.sort(function (a, b) {
      var ra = a.c.rate == null ? -1 : a.c.rate, rb = b.c.rate == null ? -1 : b.c.rate;
      if (rb !== ra) return rb - ra;
      return b.c.revenue - a.c.revenue;
    });
    box.innerHTML = '<div class="sr-card" style="margin-bottom:18px"><h4>Leaderboard, ' + esc(range.label.toLowerCase()) + "</h4>" +
      rows.map(function (r, i) {
        return '<div class="tsc-lb-row"><span class="rk">' + (i + 1) + '</span><div class="grow" style="flex:1"><strong>' + esc(r.p.d.name || "") + '</strong> <span style="color:var(--faint);font-size:.8rem">' + esc(r.p.d.tier || "") + '</span></div>' +
          (r.c.rate == null ? '<span class="tsc-chip tsc-chip-grey">No decisions</span>' : '<span class="tsc-chip ' + (r.c.rate >= TSC_GATE ? "tsc-chip-green" : "tsc-chip-red") + '">' + r.c.rate + "% closing</span>") +
          "<span><strong>" + homeMoney(r.c.revenue) + "</strong> collected</span><span><strong>" + homeMoney(r.c.earnings) + "</strong> earned</span></div>";
      }).join("") + "</div>";
  }
  function tscRenderClaims(people, idx) {
    var box = $("tsc-claims"); if (!box) return;
    var ids = {};
    people.forEach(function (p) { ids[p.id] = p; });
    var rows = tscClaimsCache.filter(function (c) { return ids[c.d.personId]; });
    if (tscFilter !== "all") rows = rows.filter(function (c) { return c.d.status === tscFilter; });
    if (tscBucket) rows = rows.filter(function (c) {
      var fin = tscClaimFin(c, idx);
      var cm = tsMs(c.d.claimedAt) || tsMs(c.d.createdAt);
      return (cm >= tscBucket.start && cm < tscBucket.end) || (fin.paidMs >= tscBucket.start && fin.paidMs < tscBucket.end);
    });
    rows.sort(function (a, b) {
      var sa = a.d.status === "open" ? 0 : 1, sb = b.d.status === "open" ? 0 : 1;
      if (sa !== sb) return sa - sb;
      return (tsMs(b.d.claimedAt) || tsMs(b.d.createdAt)) - (tsMs(a.d.claimedAt) || tsMs(a.d.createdAt));
    });
    function fbtn(v, label) { return '<button type="button" class="tsc-fbtn' + (tscFilter === v ? " active" : "") + '" data-tscfilter="' + v + '">' + label + "</button>"; }
    var html = '<div class="tsc-filters">' + fbtn("all", "All") + fbtn("open", "Open") + fbtn("closed_won", "Won") + fbtn("closed_lost", "Lost") + fbtn("never_served", "Never served") +
      (tscBucket ? '<span class="tsc-chip tsc-chip-gold">' + esc(tscBucket.label) + ' <button type="button" data-tscbucketclear="1" style="background:none;border:0;color:inherit;cursor:pointer;font:inherit;padding:0 0 0 4px">&times;</button></span>' : "") +
      '<span style="font-size:.82rem;color:var(--faint)">' + rows.length + (rows.length === 1 ? " claim" : " claims") + "</span></div>";
    if (!rows.length) html += '<p style="color:var(--faint)">' + (tscClaimsCache.length ? "No claims match. Claim a contract above to start a scorecard." : "No claims yet. Claim a contract above, or claim a lead from Hot Leads, to start a scorecard.") + "</p>";
    rows.forEach(function (c) {
      var d = c.d, fin = tscClaimFin(c, idx);
      var person = ids[d.personId];
      var stale = d.status === "open" && fin.activityMs && (Date.now() - fin.activityMs) > TSC_STALE_DAYS * 864e5;
      var days = stale ? Math.floor((Date.now() - fin.activityMs) / 864e5) : 0;
      var pill = d.status === "closed_won" ? '<span class="tsc-chip tsc-chip-green">Won</span>' : d.status === "closed_lost" ? '<span class="tsc-chip tsc-chip-red">Lost</span>' : d.status === "never_served" ? '<span class="tsc-chip tsc-chip-grey">Never served</span>' : '<span class="tsc-chip tsc-chip-gold">Open</span>';
      // v162: an open claim with payment proof on record is ready
      // to close out; the marker is what pops for the specialist.
      var ready = d.status === "open" && fin.collected > 0;
      var canManage = isAdmin || (me && (d.personEmail || "").toLowerCase() === (me.email || "").toLowerCase());
      var when = tsMs(d.claimedAt) || tsMs(d.createdAt);
      html += '<div class="arow"><div class="grow"><strong>' + esc(fin.title) + "</strong>" + pill +
        (ready ? ' <span class="tsc-chip tsc-chip-green">Ready to close out</span>' : "") +
        (stale ? ' <span class="tsc-chip tsc-chip-red">Follow up: quiet ' + days + "d</span>" : "") +
        "<small>" + esc(person ? (person.d.name || "") : (d.personName || "")) + " · claimed " + (when ? new Date(when).toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" }) : "") +
        (fin.collected ? " · collected " + homeMoney(fin.collected) : "") + (fin.margin != null && d.status === "closed_won" ? " · margin " + homeMoney(fin.margin) : "") + "</small></div>" +
        (canManage ? '<span style="display:flex;gap:6px;flex-wrap:wrap">' +
          (d.status === "open" ? '<button type="button" class="mini" data-tscact="closeout" data-id="' + c.id + '">Close out</button><button type="button" class="mini" data-tscact="lost" data-id="' + c.id + '">Lost</button><button type="button" class="mini" data-tscact="neverserved" data-id="' + c.id + '">Never served</button>' : (d.status === "closed_won" ? '<button type="button" class="mini" data-tscact="neverserved" data-id="' + c.id + '">Never served</button>' : "") + '<button type="button" class="mini" data-tscact="reopen" data-id="' + c.id + '">Reopen</button>') +
          '<button type="button" class="mini danger" data-tscact="del" data-id="' + c.id + '">Delete</button></span>' : "") +
        "</div>";
    });
    box.innerHTML = html;
  }
  function tscRenderAdmin(people, connecting) {
    var card = $("tsc-admin-card"), box = $("tsc-admin");
    if (!card || !box) return;
    if (!isAdmin) { card.style.display = "none"; return; }
    card.style.display = "";
    var html = '<form id="tsc-person-form" class="aform"><div style="display:flex;gap:10px;flex-wrap:wrap;align-items:flex-end">' +
      '<label style="flex:1;min-width:170px;margin:0">Name<input type="text" id="tsc-p-name" required placeholder="Full name"></label>' +
      '<label style="flex:1;min-width:200px;margin:0">Email<input type="email" id="tsc-p-email" required placeholder="name@email.com"></label>' +
      '<label style="flex:1;min-width:160px;margin:0">Tier<select id="tsc-p-tier"><option value="Founder">Founder</option><option value="Acquisition Specialist">Acquisition Specialist</option><option value="Custom">Custom</option></select></label>' +
      '<label style="width:110px;margin:0">Margin %<input type="number" id="tsc-p-pct" min="0" max="100" step="1" value="50"></label>' +
      '<button class="btn btn-gold" type="submit">Add person</button></div>' +
      '<p class="aerr hidden" id="tsc-p-err"></p></form>';
    if (!tscPeopleCache.length) html += '<p style="color:var(--faint);margin-top:10px">' + (connecting ? "Connecting to scorecard data..." : "No scorecard people yet.") + '</p>';
    tscPeopleCache.forEach(function (p) {
      html += '<div class="arow"><div class="grow"><strong>' + esc(p.d.name || "") + '</strong><small>' + esc(p.d.email || "") + " · " + esc(p.d.tier || "") + '</small></div>' +
        '<label style="font-size:.78rem;color:var(--faint);margin:0">Margin % <input type="number" min="0" max="100" step="1" value="' + (Number(p.d.marginPct) || 0) + '" data-tscpct="' + p.id + '" style="width:70px;font:inherit;padding:5px 8px;border-radius:8px;border:1px solid var(--line);background:transparent;color:inherit"></label>' +
        ' <button type="button" class="mini" data-tscact="savepct" data-id="' + p.id + '">Save</button>' +
        ' <button type="button" class="mini danger" data-tscact="delperson" data-id="' + p.id + '">Remove</button></div>';
    });
    box.innerHTML = html;
  }
  function tscRenderSnapshots() {
    var box = $("tsc-snapshots"); if (!box) return;
    var snaps = pgSnapDocs("tsc-snaps");
    var html = "";
    if (isAdmin) html += '<div style="margin-bottom:10px"><button type="button" class="mini" data-tscact="freeze">Freeze last completed quarter</button> <span style="font-size:.8rem;color:var(--faint)">Saves a locked copy of each person\u2019s finished quarter.</span></div>';
    if (!snaps.length) html += '<p style="color:var(--faint)">No snapshots yet. Live numbers above always use current data; a snapshot freezes a finished quarter for year over year history.</p>';
    snaps.forEach(function (s) {
      var d = s.d || {};
      html += '<div class="arow"><div class="grow"><strong>' + esc(d.personName || "") + " · " + esc(d.periodKey || "") + "</strong><small>" +
        "Closing " + (d.closingRate == null ? "no data" : d.closingRate + "%") + " · " + (d.closes || 0) + " won of " + (d.decided || 0) + " decided · Collected " + homeMoney(d.revenue || 0) + " · Earned " + homeMoney(d.earnings || 0) + " · Bonus " + homeMoney(d.bonusAmount || 0) + "</small></div>" +
        (isAdmin ? ' <button type="button" class="mini danger" data-tscact="delsnap" data-id="' + s.id + '">Delete</button>' : "") + "</div>";
    });
    box.innerHTML = html;
  }
  function tscRenderClaimForm(people) {
    var personSel = $("tsc-claim-person"), typeSel = $("tsc-claim-type"), refSel = $("tsc-claim-ref");
    if (!personSel || !typeSel || !refSel) return;
    var cur = personSel.value;
    personSel.innerHTML = people.map(function (p) { return '<option value="' + p.id + '">' + esc(p.d.name || p.d.email || "Person") + "</option>"; }).join("");
    if (cur && people.some(function (p) { return p.id === cur; })) personSel.value = cur;
    $("tsc-claim-person-wrap").style.display = isAdmin ? "" : "none";
    var claimed = {};
    tscClaimsCache.forEach(function (c) { claimed[c.d.refType + ":" + c.d.refId] = c.d.personName || "someone"; });
    var type = typeSel.value, opts = [];
    function opt(id, label, takenBy) {
      opts.push('<option value="' + esc(id) + '"' + (takenBy ? " disabled" : "") + ">" + esc(label) + (takenBy ? " (claimed by " + esc(takenBy) + ")" : "") + "</option>");
    }
    if (type === "quote") pgSnapDocs("tsc-quotes").forEach(function (r) { var q = r.d || {}; opt(r.id, (q.customerName || "Customer") + " · " + homeMoney(Number(q.total) || 0) + " · " + (q.status || ""), claimed["quote:" + r.id]); });
    else if (type === "lead") pgSnapDocs("tsc-leads").forEach(function (r) { var l = r.d || {}; opt(r.id, (l.name || "Lead") + (l.service ? " · " + l.service : ""), claimed["lead:" + r.id]); });
    else pgSnapDocs("tsc-wo").forEach(function (r) { var w = r.d || {}; opt(r.id, (w.ticket ? w.ticket + " · " : "") + (w.customerName || w.customer || w.title || "Work order"), claimed["work_order:" + r.id]); });
    refSel.innerHTML = opts.length ? opts.join("") : '<option value="">Nothing available to claim</option>';
  }
  function renderScorecard() {
    var sec = $("atab-scorecard"); if (!sec) return;
    if (document.activeElement && document.activeElement.hasAttribute && document.activeElement.hasAttribute("data-tscpct")) return;
    var idx = tscIdx();
    tscPeopleCache = pgSnapDocs("tsc-people");
    tscClaimsCache = pgSnapDocs("tsc-claims");
    var people = tscVisiblePeople();
    var sum = $("tsc-summary");
    if (sum) {
      if (!tscPeopleCache.length) sum.textContent = tscPeopleSeen ? "No scorecard people yet. The owner adds people under Team members below." : "Connecting to scorecard data...";
      else if (!people.length) sum.textContent = "Your scorecard is not set up yet. Ask Edwin to add you under Team members.";
      else {
        var range = tscRangeFor(tscPeriod, new Date());
        var tc = 0, tw = 0, trev = 0;
        people.forEach(function (p) { var c = tscCalc(p, tscClaimsCache, range, tscPeriod, idx); tc += c.claims; tw += c.closes; trev += c.revenue; });
        sum.textContent = range.label + ": " + people.length + (people.length === 1 ? " person" : " people") + " · " + tc + " claims · " + tw + " closed won · " + homeMoney(trev) + " collected.";
      }
    }
    tscRenderLeaderboard(people, idx);
    var wrap = $("tsc-people");
    if (wrap) {
      var seen = {};
      people.forEach(function (p) { seen[p.id] = true; tscRenderPerson(p, idx); });
      Array.prototype.slice.call(wrap.querySelectorAll("[data-tscperson]")).forEach(function (el) {
        if (!seen[el.getAttribute("data-tscperson")]) el.remove();
      });
      if (!people.length && !wrap.querySelector("[data-tscperson]")) {
        if (tscPeopleSeen) wrap.innerHTML = '<div class="acard"><p style="color:var(--faint);margin:0">Nothing to show yet.</p></div>';
        else tscRenderShell();
      }
    }
    tscRenderClaims(people, idx);
    tscRenderAdmin(people);
    tscRenderSnapshots();
    tscRenderClaimForm(people);
  }
  function tscErr(msg) { var e = $("tsc-claim-err"); if (e) { e.textContent = msg; e.classList.remove("hidden"); } }
  function loadScorecard() {
    // v149: paint the empty state first, so a slow listener can
    // never leave the section sitting on the bare Loading
    // placeholders from the static markup.
    tscRenderShell();
    if (!tscStarted) {
      tscStarted = true;
      var err = function (e) { tscLoadError(e); };
      liveOn("tsc-people", db.collection("scorecard_people"), function () { tscPeopleSeen = true; if (tscWaitTimer) { clearTimeout(tscWaitTimer); tscWaitTimer = null; } renderScorecard(); renderHotLeads(); }, err);
      liveOn("tsc-claims", db.collection("scorecard_claims").orderBy("createdAt", "desc").limit(500), function () { renderScorecard(); renderHotLeads(); }, err);
      liveOn("tsc-quotes", db.collection("customer_quotes").orderBy("createdAt", "desc").limit(500), function () { renderScorecard(); }, function () {});
      liveOn("tsc-wo", db.collection("work_orders").orderBy("createdAt", "desc").limit(500), function () { renderScorecard(); }, function () {});
      liveOn("tsc-leads", db.collection("hot_leads").orderBy("createdAt", "desc").limit(300), function () { renderScorecard(); }, function () {});
      liveOn("tsc-snaps", db.collection("scorecard_snapshots").orderBy("createdAt", "desc").limit(100), function () { renderScorecard(); }, function () {});
      liveOn("tsc-summaries", db.collection("teampay_summaries").orderBy("periodStart", "desc").limit(200), function () { renderScorecard(); }, function () {});
      var sec = $("atab-scorecard");
      var periodSel = $("tsc-period");
      if (periodSel) periodSel.addEventListener("change", function () { tscPeriod = periodSel.value; tscBucket = null; renderScorecard(); });
      var typeSel = $("tsc-claim-type");
      if (typeSel) typeSel.addEventListener("change", function () { tscRenderClaimForm(tscVisiblePeople()); });
      if (sec) {
        sec.addEventListener("submit", function (e) {
          if (e.target && e.target.id === "tsc-claim-form") {
            e.preventDefault();
            var personSel = $("tsc-claim-person"), refSel = $("tsc-claim-ref"), tSel = $("tsc-claim-type");
            var people = tscVisiblePeople();
            var person = people.filter(function (p) { return p.id === (isAdmin ? personSel.value : (people[0] && people[0].id)); })[0];
            if (!person) { tscErr("Pick a person first."); return; }
            if (!refSel.value) { tscErr("Pick a contract to claim."); return; }
            var label = refSel.selectedOptions && refSel.selectedOptions[0] ? refSel.selectedOptions[0].textContent : "Contract";
            var cust = label.split(" · ")[0];
            db.collection("scorecard_claims").add({
              personId: person.id, personName: person.d.name || "", personEmail: person.d.email || "",
              refType: tSel.value, refId: refSel.value, customerName: cust, label: label,
              status: "open",
              claimedAt: firebase.firestore.FieldValue.serverTimestamp(),
              decidedAt: null,
              createdAt: firebase.firestore.FieldValue.serverTimestamp(),
              updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
              createdBy: me ? (me.email || "") : ""
            }).then(function () {
              var ok = $("tsc-claim-ok"); if (ok) { ok.textContent = "Claimed: " + label + " is now on " + (person.d.name || "the scorecard") + "."; ok.classList.remove("hidden"); }
              var er = $("tsc-claim-err"); if (er) er.classList.add("hidden");
            }).catch(function (err2) { tscErr("Could not save the claim: " + (err2.message || err2)); });
          }
          if (e.target && e.target.id === "tsc-person-form") {
            e.preventDefault();
            var nm = $("tsc-p-name").value.trim(), em = $("tsc-p-email").value.trim().toLowerCase();
            var tier = $("tsc-p-tier").value, pct = Number($("tsc-p-pct").value) || 0;
            if (!nm || !em) return;
            db.collection("scorecard_people").add({
              name: nm, email: em, tier: tier, marginPct: pct, active: true,
              createdAt: firebase.firestore.FieldValue.serverTimestamp(),
              createdBy: me ? (me.email || "") : ""
            }).then(function () { var f = $("tsc-person-form"); if (f) f.reset(); var p2 = $("tsc-p-pct"); if (p2) p2.value = 50; })
              .catch(function (err3) { var pe = $("tsc-p-err"); if (pe) { pe.textContent = "Could not add: " + (err3.message || err3); pe.classList.remove("hidden"); } });
          }
        });
        sec.addEventListener("change", function (e) {
          if (e.target && e.target.id === "tsc-p-tier") {
            var t = e.target.value, pEl = $("tsc-p-pct");
            if (pEl && TSC_TIER_DEFAULTS[t] != null) pEl.value = TSC_TIER_DEFAULTS[t];
          }
        });
        sec.addEventListener("click", function (e) {
          var t = e.target;
          if (!t || !t.closest) return;
          var fb = t.closest("[data-tscfilter]");
          if (fb) { tscFilter = fb.getAttribute("data-tscfilter"); renderScorecard(); return; }
          var bc = t.closest("[data-tscbucketclear]");
          if (bc) { tscBucket = null; renderScorecard(); return; }
          var bb = t.closest("[data-tscbucket]");
          if (bb) {
            var s0 = Number(bb.getAttribute("data-tscbucketstart")), e0 = Number(bb.getAttribute("data-tscbucketend"));
            if (tscBucket && tscBucket.start === s0 && tscBucket.end === e0) tscBucket = null;
            else tscBucket = { start: s0, end: e0, label: bb.getAttribute("data-tscbucketlabel") || "Period" };
            renderScorecard(); return;
          }
          var tipEl = t.closest("[data-tsctip]");
          if (tipEl) tscTipShow(tipEl, tipEl.getAttribute("data-tsctip"));
          var act = t.closest("[data-tscact]");
          if (!act) return;
          var kind = act.getAttribute("data-tscact"), id = act.getAttribute("data-id");
          var now = firebase.firestore.FieldValue.serverTimestamp();
          if (kind === "closeout") tscOpenCloseout(id);
          else if (kind === "lost") db.collection("scorecard_claims").doc(id).update({ status: "closed_lost", decidedAt: now, updatedAt: now }).catch(function (err4) { alert("Could not update: " + (err4.message || err4)); });
          else if (kind === "neverserved") db.collection("scorecard_claims").doc(id).update({ status: "never_served", decidedAt: now, updatedAt: now }).catch(function (errNs) { alert("Could not update: " + (errNs.message || errNs)); });
          else if (kind === "reopen") db.collection("scorecard_claims").doc(id).update({ status: "open", decidedAt: null, updatedAt: now }).catch(function (err5) { alert("Could not update: " + (err5.message || err5)); });
          else if (kind === "del") { if (confirm("Delete this claim? The contract goes back to unclaimed.")) db.collection("scorecard_claims").doc(id).delete().catch(function (err6) { alert("Could not delete: " + (err6.message || err6)); }); }
          else if (kind === "savepct") {
            var inp = sec.querySelector('[data-tscpct="' + id + '"]');
            var v = inp ? Number(inp.value) : NaN;
            if (isNaN(v) || v < 0 || v > 100) { alert("Margin percent must be between 0 and 100."); return; }
            db.collection("scorecard_people").doc(id).update({ marginPct: v, updatedAt: now }).catch(function (err7) { alert("Could not save: " + (err7.message || err7)); });
          }
          else if (kind === "delperson") { if (confirm("Remove this person from the scorecard? Their past claims stay on record under their name.")) db.collection("scorecard_people").doc(id).delete().catch(function (err8) { alert("Could not remove: " + (err8.message || err8)); }); }
          else if (kind === "delsnap") { if (confirm("Delete this snapshot?")) db.collection("scorecard_snapshots").doc(id).delete().catch(function (err9) { alert("Could not delete: " + (err9.message || err9)); }); }
          else if (kind === "freeze") {
            var nowD = new Date();
            var qStartMonth = Math.floor(nowD.getMonth() / 3) * 3;
            var end = new Date(nowD.getFullYear(), qStartMonth, 1);
            var start = new Date(end.getFullYear(), end.getMonth() - 3, 1);
            var key = start.getFullYear() + "-Q" + (Math.floor(start.getMonth() / 3) + 1);
            var range = { start: start.getTime(), end: end.getTime(), label: key };
            var idx = tscIdx();
            var existing = {};
            pgSnapDocs("tsc-snaps").forEach(function (s) { existing[(s.d.personId || "") + "|" + (s.d.periodKey || "")] = true; });
            var writes = [];
            tscPeopleCache.forEach(function (p) {
              if (existing[p.id + "|" + key]) return;
              var c = tscCalc(p, tscClaimsCache, range, "quarter", idx);
              var bn = (function () {
                var tp = (c.rate != null && c.rate >= 70) ? 10 : (c.rate != null && c.rate >= TSC_GATE) ? 5 : 0;
                return { tp: tp, amt: tp ? Math.max(0, c.margin) * tp / 100 : 0 };
              })();
              writes.push(db.collection("scorecard_snapshots").add({
                personId: p.id, personName: p.d.name || "", periodType: "quarter", periodKey: key,
                claims: c.claims, closes: c.closes, losses: c.losses, decided: c.decided,
                closingRate: c.rate, revenue: Math.round(c.revenue * 100) / 100,
                margin: Math.round(c.margin * 100) / 100, earnings: Math.round(c.earnings * 100) / 100,
                bonusPct: bn.tp, bonusAmount: Math.round(bn.amt * 100) / 100,
                createdAt: firebase.firestore.FieldValue.serverTimestamp(),
                createdBy: me ? (me.email || "") : ""
              }));
            });
            Promise.all(writes).then(function () { alert(writes.length ? ("Snapshot saved for " + key + ".") : ("A snapshot for " + key + " already exists for everyone.")); })
              .catch(function (errA) { alert("Could not save the snapshot: " + (errA.message || errA)); });
          }
        });
        sec.addEventListener("mouseover", function (e) {
          var el = e.target && e.target.closest ? e.target.closest("[data-tsctip]") : null;
          if (el) tscTipShow(el, el.getAttribute("data-tsctip"));
        });
        sec.addEventListener("mouseout", function (e) {
          if (e.target && e.target.closest && e.target.closest("[data-tsctip]")) tscTipHide();
        });
        sec.addEventListener("touchstart", function () { setTimeout(tscTipHide, 2600); }, { passive: true });
      }
      document.querySelectorAll('[data-atab="scorecard"]').forEach(function (b) {
        b.addEventListener("click", function () { renderScorecard(); });
      });
    }
    renderScorecard();
  }
  /* ================= /Team Scorecard ================= */

  /* ================= Site Visits: field photo module (v152, Dec 20, 2026) =================
     The field-agent photo tool Edwin approved on Dec 20, from the
     photo-app research (the CompanyCam pattern, inside our own
     dashboard): staff open a site visit tied to a customer or a hot
     lead, shoot photos from the phone camera, tag each photo Before
     or After, write a note per photo, and check off the visit
     checklist. Everything saves to the site_visits doc, so the office
     sees photos and notes live through the same snapshot listener.
     Photo files: compressed JPEGs (pgCompressPhotoFile) go through
     the same hosted upload endpoint as the work-order and lead
     photos, folder "site-visit-photos", and the doc carries the
     URLs. Firebase Storage is not provisioned on this project yet
     (no bucket exists for primeguard-83e88, checked Dec 20, 2026),
     so uploads sit behind svUploadOneVisitPhoto: when Storage is
     turned on in the Firebase console, that one function switches
     to firebase.storage() under visits/{visitId}/ and nothing else
     in this module changes. A ready storage.rules ships with v152.
     v157 (Dec 23, 2026, Natasha): video capture and upload beside
     the photos (same queue, tags and notes; doc-upload pattern,
     folder "site-visit-videos", 25 MB cap, saved as kind:"video"
     entries in the same photos array), plus the paired Visit PDF:
     a print-ready packet where every photo prints WITH its own
     note under it, under the same vendor scrub rules as the text
     packet. Part 4: visit checklists generated from the linked
     lead's own requested scope (service + notes), in the new-visit
     form and on existing visits, never a generic template. Part 5:
     site-visit photos are stamped with the capture date and time
     at compression (pgCompressPhotoFile opt-in, this intake only);
     Natasha approved the sample look on Dec 23, 2026. */
  var svVisits = [];
  var svOpenId = null;
  var svPending = []; // media waiting to save: photos {payload, dataUrl, tag, note}; videos {kind:"video", file, objectUrl, tag, note} (v157)
  var svWired = false;
  var SV_VIDEO_MAX_BYTES = 25 * 1024 * 1024; // v157: same 25 MB cap as the customer account page videos

  function svUploadOneVisitPhoto(payload) {
    var endpoint = (window.SITE_CONFIG && window.SITE_CONFIG.photoEndpoint) || "";
    if (!endpoint) return Promise.reject(new Error("Photo upload is not configured."));
    return fetch(endpoint, { method: "POST", mode: "cors", headers: { "Content-Type": "text/plain" },
      body: JSON.stringify({ type: "photo-upload", folder: "site-visit-photos", photos: [payload] }) })
      .then(function (r) { return r.json(); })
      .then(function (out) { return (out.urls && out.urls[0]) || null; });
  }
  // v157: one visit video via the generic doc-upload pattern the
  // customer account page already uses for videos (FileReader ->
  // POST {type:"doc-upload"}); the saved URL comes back as
  // out.urls[0]. Resolves null on any failure so the save chain can
  // report it and keep going, exactly like a failed photo.
  function svReadFileAsDataUrl(file) {
    return new Promise(function (resolve) {
      var r = new FileReader();
      r.onload = function () { resolve(r.result); };
      r.onerror = function () { resolve(null); };
      r.readAsDataURL(file);
    });
  }
  function svUploadOneVisitVideo(file) {
    var endpoint = (window.SITE_CONFIG && window.SITE_CONFIG.photoEndpoint) || "";
    if (!endpoint) return Promise.resolve(null);
    return svReadFileAsDataUrl(file).then(function (dataUrl) {
      if (!dataUrl) return null;
      return fetch(endpoint, { method: "POST", mode: "cors", headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({ type: "doc-upload", folder: "site-visit-videos", name: file.name, mime: file.type, data: dataUrl }) })
        .then(function (r) { return r.json(); })
        .then(function (out) { return (out && out.ok && out.urls && out.urls.length) ? out.urls[0] : null; })
        .catch(function () { return null; });
    });
  }
  function svVisitData(id) {
    for (var i = 0; i < svVisits.length; i++) if (svVisits[i].id === id) return svVisits[i].d;
    return null;
  }
  function svWhen(d) {
    if (d.visitLabel) return d.visitLabel;
    if (!d.visitAt) return "";
    var dt = new Date(d.visitAt);
    if (isNaN(dt.getTime())) return "";
    return dt.toLocaleString("en-US", { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
  }
  function svPill(status) {
    return status === "done"
      ? '<span style="background:#1e7d46;color:#fff;border-radius:980px;padding:2px 10px;font-size:.75rem;font-weight:600">Done</span>'
      : '<span style="background:#b8860b;color:#fff;border-radius:980px;padding:2px 10px;font-size:.75rem;font-weight:600">Scheduled</span>';
  }
  function loadSiteVisits() {
    var box = $("sv-list");
    if (!box) return;
    svWireOnce();
    liveOn("sitevisits", db.collection("site_visits").orderBy("visitAt", "desc").limit(100), function (qs) {
      svVisits = [];
      qs.forEach(function (doc) { svVisits.push({ id: doc.id, d: doc.data() }); });
      renderSiteVisits();
    }, function () {
      box.innerHTML = '<p style="color:var(--faint)">Site visits could not load yet. The database rules update may still need to be published.</p>';
    });
  }
  function renderSiteVisits() {
    var box = $("sv-list");
    if (!box) return;
    var sel = $("sv-f-lead");
    if (sel && typeof hlLeads !== "undefined") {
      var cur = sel.value;
      var opts = '<option value="">No lead linked</option>' + hlLeads.map(function (r) {
        return '<option value="' + r.id + '">' + esc((r.d && r.d.name) || "Lead") + "</option>";
      }).join("");
      if (sel.innerHTML !== opts) sel.innerHTML = opts;
      if (cur) sel.value = cur;
    }
    if (!svVisits.length) {
      box.innerHTML = '<p class="sr-faint">No site visits yet. Open one with the form above and it shows here for the whole team, live.</p>';
    } else {
      box.innerHTML = svVisits.map(function (v) {
        var d = v.d, photos = Array.isArray(d.photos) ? d.photos : [];
        var items = Array.isArray(d.checklist) ? d.checklist : [];
        var done = 0;
        items.forEach(function (i) { if (i && i.done) done++; });
        return '<button type="button" class="home-row" data-svopen="' + v.id + '">' +
          '<span class="who"><span class="t">' + esc(d.customerName || "Site visit") + "</span><br>" +
          '<span class="s">' + esc(d.address || "") + (svWhen(d) ? " · " + esc(svWhen(d)) : "") + "</span></span>" +
          '<span class="home-amt">' + svPill(d.status) +
          '<span class="s" style="display:block;margin-top:4px">' + photos.length + " photos · " + done + "/" + items.length + " checked</span></span>" +
          '<span class="go">&#8250;</span></button>';
      }).join("");
    }
    if (svOpenId) renderSiteVisitDetail();
  }
  /* ---- v154: customer media, send to vendor, convert to work order ---- */
  var svVendorPanel = { open: false, vendorId: "", fullAddress: false, packet: null, packetKey: "" };
  var svFormAutoText = null; // v157 part 4: exact text last auto-filled into #sv-f-items from a lead's scope (null = none yet)
  var svChecklistMsg = ""; // v157 part 4: last Generate-from-scope result, shown in the visit checklist card
  var svConvertResult = null; // {visitId, woId, ticket}
  var svConverting = false;
  var svVendorFetchTried = false;

  function svLinkedLead(d) {
    if (typeof hlLeads === "undefined") return null;
    var i;
    if (d.leadId) {
      var byId = hlLeadData(d.leadId);
      if (byId) return { id: d.leadId, d: byId };
    }
    var want = String(d.customerName || d.leadName || "").trim().toLowerCase();
    if (!want) return null;
    for (i = 0; i < hlLeads.length; i++) {
      if (String((hlLeads[i].d && hlLeads[i].d.name) || "").trim().toLowerCase() === want) return hlLeads[i];
    }
    return null;
  }
  function svLeadById(id) {
    if (typeof hlLeads === "undefined" || !id) return null;
    for (var i = 0; i < hlLeads.length; i++) if (hlLeads[i].id === id) return hlLeads[i];
    return null;
  }
  // v157 part 4 (Natasha): build a visit checklist from the
  // customer's OWN requested scope on the linked lead (its service
  // text plus its notes), never a generic template. The scope text
  // is split into discrete asks: on line breaks, semicolons and
  // commas, and on " and " only where what follows starts a task
  // verb, so "remove trash and debris and haul it away" splits
  // before "haul", not before "debris". Segments that are just a
  // price, a phone number or an email are dropped, duplicates are
  // removed, and each surviving ask becomes one field item in the
  // customer's own words. No usable scope text -> empty list.
  var SV_SCOPE_VERBS = ["trim", "remove", "cut", "mow", "clean", "cleanup", "haul", "plant", "prune", "rake", "blow", "edge", "weed", "mulch", "fertilize", "spray", "wash", "pressure", "install", "repair", "fix", "clear", "pick", "take", "move", "level", "grade", "seed", "sod", "aerate", "dethatch", "grind", "dig", "lay", "spread", "water", "sweep", "dispose", "load", "pull", "replace", "apply", "treat"];
  function svScopeSegments(text) {
    var andSplit = new RegExp("\\s+and\\s+(?=(?:" + SV_SCOPE_VERBS.join("|") + ")\\b)", "i");
    var out = [];
    String(text || "").split(/[\n;]+/).forEach(function (clause) {
      clause.split(",").forEach(function (piece) {
        piece.split(andSplit).forEach(function (part) { out.push(part); });
      });
    });
    return out;
  }
  function svScopeJunk(seg) {
    var s = String(seg || "").trim();
    if (!s) return true;
    if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)) return true; // just an email
    if (/^\+?[\d\s()./-]+$/.test(s) && s.replace(/\D/g, "").length >= 7) return true; // just a phone number
    if (/^\$?\s?[\d,]+(?:\.\d{1,2})?\s*(?:dollars?|usd|per\s+(?:visit|month|cut)|a\s+(?:visit|month|cut)|\/\s?(?:visit|month|cut))?$/i.test(s)) return true; // just a price
    return false;
  }
  function svScopeChecklist(leadRec) {
    if (!leadRec || !leadRec.d) return [];
    var raw = [leadRec.d.service || "", leadRec.d.notes || ""].join("\n");
    if (!String(raw).trim()) return [];
    var seen = {}, items = [];
    svScopeSegments(raw).forEach(function (seg) {
      if (items.length >= 12) return;
      var s = String(seg || "").replace(/\s+/g, " ").trim().replace(/^and\s+/i, "").replace(/\.+$/, "").trim();
      if (s.length < 3 || !/[A-Za-z]/.test(s)) return;
      if (svScopeJunk(s)) return;
      var key = s.toLowerCase();
      if (seen[key]) return;
      seen[key] = true;
      items.push("Check and photograph: " + s);
    });
    return items;
  }
  function svScopeKey(label) {
    return String(label || "").replace(/\s+/g, " ").trim().toLowerCase().replace(/\.+$/, "");
  }
  function svMediaKind(url, hint) {
    var clean = String(url || "").split(/[?#]/)[0].toLowerCase();
    if (/\.(mp4|mov|webm|m4v)$/.test(clean)) return "video";
    if (/\.(jpg|jpeg|png|gif|webp|heic)$/.test(clean)) return "image";
    if (/drive\.google\.com\/thumbnail/.test(clean)) return "image";
    return hint || "link";
  }
  // Render-time pull only: customer photos and videos already live on
  // the linked hot lead, so nothing is copied into the visit doc.
  // URLs dedupe within customer media (photos often repeat inside
  // mediaLinks) and against the site photos already on the visit.
  function svCustomerMedia(d, leadRec) {
    var out = [], seen = {};
    (Array.isArray(d.photos) ? d.photos : []).forEach(function (p) { if (p && p.url) seen[String(p.url).trim()] = true; });
    if (!leadRec) return out;
    function add(url, hint) {
      var u = String(url || "").trim();
      if (!u || seen[u]) return;
      seen[u] = true;
      out.push({ url: u, kind: svMediaKind(u, hint) });
    }
    (Array.isArray(leadRec.d.photos) ? leadRec.d.photos : []).forEach(function (u) { add(u, "image"); });
    (Array.isArray(leadRec.d.mediaLinks) ? leadRec.d.mediaLinks : []).forEach(function (u) { add(u, "link"); });
    return out;
  }
  function svEscapeRe(s) { return String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }
  // Contact and money scrub for any free text that leaves the office.
  function svScrubContact(text) {
    return String(text || "")
      .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, "")
      .replace(/(?:\+?1[\s.-]?)?(?:\(\d{3}\)|\d{3})[\s.-]\d{3}[\s.-]\d{4}\b/g, "")
      .replace(/\b\d{10,11}\b/g, "")
      .replace(/\$\s?[\d,]+(?:\.\d+)?/g, "")
      .replace(/\$/g, "");
  }
  // Full vendor scrub: contact details, dollar amounts, and the
  // customer name (full name first, then each name word).
  function svScrubForVendor(text, d, leadRec) {
    var out = svScrubContact(text);
    var names = [];
    [d.customerName, d.leadName, leadRec && leadRec.d.name].forEach(function (n) {
      n = String(n || "").trim();
      if (n && names.indexOf(n) < 0) names.push(n);
    });
    names.forEach(function (n) {
      out = out.replace(new RegExp("\\b" + svEscapeRe(n) + "\\b", "gi"), "the customer");
    });
    var words = {};
    names.forEach(function (n) {
      n.split(/\s+/).forEach(function (w) { if (w.length >= 3) words[w] = true; });
    });
    Object.keys(words).forEach(function (w) {
      out = out.replace(new RegExp("\\b" + svEscapeRe(w) + "\\b", "gi"), "the customer");
    });
    return out.replace(/[ \t]{2,}/g, " ").replace(/ +([.,;:])/g, "$1").trim();
  }
  // ZIP and town only, the standing rule until a crew accepts.
  function svAreaOnly(d, leadRec) {
    var address = String(d.address || (leadRec && leadRec.d.address) || "").trim();
    var street = address.split(",")[0].trim();
    var area = String((leadRec && leadRec.d.area) || "").trim();
    if (area && !/^\d+\s/.test(area) && (!street || area.toLowerCase().indexOf(street.toLowerCase()) < 0)) {
      return svScrubForVendor(area, d, leadRec);
    }
    var zip = (address.match(/\b\d{5}(?:-\d{4})?\b/) || [])[0] || "";
    var parts = address.split(",").map(function (s) { return s.trim(); }).filter(Boolean);
    var city = parts.length >= 2 ? parts[parts.length - 2] : "";
    if (/^[A-Z]{2}\b/.test(city)) city = parts.length >= 3 ? parts[parts.length - 3] : "";
    if (/^\d/.test(city)) city = "";
    var out = [city, zip].filter(Boolean).join(" ");
    return out ? svScrubForVendor(out, d, leadRec) : "Miami area";
  }
  // Crews a packet may go to: never archived or rejected, never the
  // banned names, never demo, test, or preview crews.
  function svVendorOptions() {
    var banned = /(wilmer|trejo|angel\s+maldonado|naturascape|edwin\s+i\s+lora|\bdemo\b|\btest\b|\btesting\b|\bpreview\b)/i;
    return (typeof woVendorCache !== "undefined" ? woVendorCache : []).filter(function (v) {
      if (!v || v.status === "archived" || v.status === "rejected") return false;
      return !banned.test(String(v.business || "") + " " + String(v.name || ""));
    });
  }
  function svEnsureVendors() {
    if ((typeof woVendorCache !== "undefined" && woVendorCache.length) || svVendorFetchTried) return;
    svVendorFetchTried = true;
    db.collection("vendors").get().then(function (qs) {
      var rows = [];
      qs.forEach(function (doc) {
        var v = doc.data() || {};
        rows.push({ id: doc.id, business: v.business || v.name || "Vendor", name: v.name || "",
          email: v.email || "", phone: v.phone || "", status: v.status || "" });
      });
      woVendorCache = rows;
      renderSiteVisitDetail();
    }).catch(function () {});
  }
  function svSelectedVendor() {
    var list = svVendorOptions();
    for (var i = 0; i < list.length; i++) if (list[i].id === svVendorPanel.vendorId) return list[i];
    return null;
  }
  // The exact text a crew receives. Free text is scrubbed; media
  // links ride as they are, because a scrubbed link is a dead link.
  function svPacketText(d, leadRec, media, vendor, fullAddress) {
    var first = String(vendor.name || vendor.business || "").trim().split(/\s+/)[0] || "there";
    var photos = Array.isArray(d.photos) ? d.photos : [];
    var items = Array.isArray(d.checklist) ? d.checklist : [];
    var lines = [];
    lines.push("Hi " + first + ",");
    lines.push("");
    lines.push("This is PrimeGuard Preservation LLC. We have a job we would like you to price.");
    lines.push("");
    if (fullAddress && d.address) lines.push("Address: " + d.address);
    else lines.push("Area: " + svAreaOnly(d, leadRec) + ". The full address comes once the job is confirmed.");
    var service = leadRec ? svScrubForVendor(leadRec.d.service || "", d, leadRec) : "";
    if (service) { lines.push(""); lines.push("Work wanted: " + service); }
    if (items.length) {
      lines.push(""); lines.push("Scope from our site visit:");
      items.forEach(function (it) {
        var label = svScrubForVendor((it && it.label) || "", d, leadRec);
        if (label) lines.push("- " + label);
      });
    }
    var vn = svScrubForVendor(d.visitNotes || "", d, leadRec);
    if (vn) { lines.push(""); lines.push("Visit notes:"); lines.push(vn); }
    var bn = svScrubForVendor(d.notes || "", d, leadRec);
    if (bn) { lines.push(""); lines.push("Briefing notes:"); lines.push(bn); }
    if (d.satelliteImageUrl) { lines.push(""); lines.push("Satellite image of the property:"); lines.push(d.satelliteImageUrl); }
    if (photos.length) {
      lines.push(""); lines.push("Taken on site (" + photos.length + "):");
      photos.forEach(function (p, i) {
        lines.push((i + 1) + ". " + p.url);
        var note = svScrubForVendor(p.note || "", d, leadRec);
        if (note) lines.push("   Note: " + note);
      });
    }
    if (media.length) {
      lines.push(""); lines.push("Sent by customer (" + media.length + "):");
      [["image", "Photos"], ["video", "Videos"], ["link", "Links"]].forEach(function (pair) {
        var rows = media.filter(function (m) { return m.kind === pair[0]; });
        if (!rows.length) return;
        lines.push(pair[1] + ":");
        rows.forEach(function (m) { lines.push("- " + m.url); });
      });
    }
    lines.push("");
    lines.push("Can you send us your price for this job and your earliest availability? The work order is in writing before the job starts, and crews are paid per job completed, after before and after photos and confirmation.");
    lines.push("");
    lines.push("Thank you,");
    lines.push("PrimeGuard Preservation LLC");
    lines.push("Office: (305) 930-1922");
    return lines.join("\n");
  }
  function svCurrentPacket(d, leadRec, media, vendor) {
    var key = [svOpenId, vendor.id, svVendorPanel.fullAddress ? "full" : "area",
      (Array.isArray(d.photos) ? d.photos.length : 0), media.length,
      String(d.visitNotes || "").length, String(d.notes || "").length].join("|");
    if (svVendorPanel.packet == null || svVendorPanel.packetKey !== key) {
      svVendorPanel.packet = svPacketText(d, leadRec, media, vendor, svVendorPanel.fullAddress);
      svVendorPanel.packetKey = key;
    }
    return svVendorPanel.packet;
  }
  // v157 (Natasha): the paired visit PDF. The text packet lists
  // photo links in one place and their notes in another, so crews
  // cannot tell which note belongs to which picture. This builds a
  // standalone print-ready HTML document where every photo appears
  // WITH its own note directly under it. Privacy rules are the
  // packet's rules, unchanged: every text field goes through
  // svScrubForVendor with the same (d, leadRec) inputs svPacketText
  // uses, area only unless the vendor panel full-address toggle is
  // on, and no customer name, phone, email, or prices anywhere.
  function svPdfTagLabel(p) {
    if (p.tag === "before") return "Before";
    if (p.tag === "after") return "After";
    return p.kind === "video" ? "Video" : "Photo";
  }
  function svVisitPdfHtml(d, leadRec, media) {
    var photos = Array.isArray(d.photos) ? d.photos : [];
    var items = Array.isArray(d.checklist) ? d.checklist : [];
    var css =
      "@page{margin:16mm 14mm}" +
      "*{box-sizing:border-box}" +
      "body{font-family:-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1c2420;margin:0;padding:24px;font-size:14px;line-height:1.5}" +
      ".band{background:#17251e;color:#fff;border-radius:12px;padding:20px 22px;border-bottom:5px solid #b8860b}" +
      ".band .co{font-size:21px;font-weight:800;letter-spacing:.2px}" +
      ".band .doc{color:#d8b25c;font-size:15px;font-weight:700;margin-top:2px}" +
      ".band .when{color:#cfd8d2;font-size:12.5px;margin-top:4px}" +
      "h2{font-size:16px;margin:22px 0 8px;color:#17251e;border-bottom:2px solid #b8860b;padding-bottom:4px}" +
      "h3{font-size:13px;margin:14px 0 4px;color:#5a4632;text-transform:uppercase;letter-spacing:.6px}" +
      ".row{margin:3px 0}.row b{display:inline-block;min-width:86px;color:#444}" +
      "ul.scope{margin:4px 0 4px 18px;padding:0}ul.scope li{margin:2px 0}" +
      ".note-text{white-space:pre-wrap;background:#f6f3ec;border:1px solid #e4ddcb;border-radius:8px;padding:8px 10px;margin:4px 0}" +
      ".pair{border:1px solid #d9d9d9;border-radius:12px;padding:12px;margin:0 0 16px;page-break-inside:avoid;break-inside:avoid}" +
      ".pair img{display:block;max-width:100%;max-height:330px;width:auto;margin:0 auto;border-radius:8px}" +
      ".tag{display:inline-block;background:#17251e;color:#fff;border-radius:980px;padding:2px 11px;font-size:11.5px;font-weight:700;margin-bottom:8px}" +
      ".tag.video{background:#7a4b00}.tag.cust{background:#1d5fa8}" +
      ".pair .pnote{margin:9px 0 0;white-space:pre-wrap}" +
      ".pair .pnote:empty{display:none}" +
      ".vlink{display:block;text-align:center;background:#17251e;color:#fff;border-radius:8px;padding:26px 10px;text-decoration:none;font-weight:700}" +
      ".vlink .play{font-size:30px;display:block;margin-bottom:4px}" +
      ".cap{color:#666;font-size:12.5px;margin-top:6px;text-align:center}" +
      ".sat img{max-height:300px}" +
      ".foot{margin-top:26px;border-top:1px solid #ccc;padding-top:8px;color:#555;font-size:12.5px;text-align:center}" +
      ".printbtn{background:#b8860b;color:#fff;border:0;border-radius:10px;padding:13px 20px;font-size:15px;font-weight:700;cursor:pointer;margin:0 0 16px}" +
      "@media print{.noprint{display:none!important}body{padding:0}}";
    var h = '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">' +
      '<meta name="viewport" content="width=device-width, initial-scale=1">' +
      "<title>Site Visit Packet · PrimeGuard Preservation LLC</title><style>" + css + "</style></head><body>";
    h += '<button type="button" class="printbtn noprint" onclick="window.print()">Print / Save as PDF</button>';
    h += '<div class="band"><div class="co">PrimeGuard Preservation LLC</div>' +
      '<div class="doc">Site Visit Packet</div>' +
      (svWhen(d) ? '<div class="when">Visit: ' + esc(svWhen(d)) + "</div>" : "") + "</div>";
    h += "<h2>Job summary</h2>";
    if (svVendorPanel.fullAddress && d.address) h += '<p class="row"><b>Address:</b> ' + esc(d.address) + "</p>";
    else h += '<p class="row"><b>Area:</b> ' + esc(svAreaOnly(d, leadRec)) + ". The full address comes once the job is confirmed.</p>";
    var service = leadRec ? svScrubForVendor(leadRec.d.service || "", d, leadRec) : "";
    if (service) h += '<p class="row"><b>Work wanted:</b> ' + esc(service) + "</p>";
    if (items.length) {
      var lis = items.map(function (it) {
        var label = svScrubForVendor((it && it.label) || "", d, leadRec);
        return label ? "<li>" + esc(label) + "</li>" : "";
      }).join("");
      if (lis) h += "<h3>Scope from our site visit</h3><ul class=\"scope\">" + lis + "</ul>";
    }
    var vn = svScrubForVendor(d.visitNotes || "", d, leadRec);
    if (vn) h += "<h3>Visit notes</h3><div class=\"note-text\">" + esc(vn) + "</div>";
    var bn = svScrubForVendor(d.notes || "", d, leadRec);
    if (bn) h += "<h3>Briefing notes</h3><div class=\"note-text\">" + esc(bn) + "</div>";
    if (d.satelliteImageUrl) {
      h += '<div class="pair sat" style="margin-top:14px"><img src="' + esc(woPhotoBigUrl(d.satelliteImageUrl)) + '" alt="Satellite image of the property">' +
        '<p class="cap">Satellite image of the property</p></div>';
    }
    if (photos.length) {
      h += "<h2>Taken on site (" + photos.length + ")</h2>";
      photos.forEach(function (p) {
        var note = svScrubForVendor(p.note || "", d, leadRec);
        h += '<div class="pair"><span class="tag' + (p.kind === "video" ? " video" : "") + '">' + svPdfTagLabel(p) + "</span>";
        if (p.kind === "video") {
          h += '<a class="vlink" href="' + esc(p.url) + '" target="_blank" rel="noopener"><span class="play">&#9654;</span>Video: tap to watch</a>';
        } else {
          h += '<img src="' + esc(woPhotoBigUrl(p.url)) + '" alt="Site visit photo">';
        }
        if (note) h += '<p class="pnote">' + esc(note) + "</p>";
        h += "</div>";
      });
    }
    if (media.length) {
      h += "<h2>Sent by customer (" + media.length + ")</h2>";
      media.forEach(function (m) {
        h += '<div class="pair"><span class="tag cust">Sent by customer</span>';
        if (m.kind === "video") {
          h += '<a class="vlink" href="' + esc(m.url) + '" target="_blank" rel="noopener"><span class="play">&#9654;</span>Video: tap to watch</a>';
        } else if (m.kind === "image") {
          h += '<img src="' + esc(woPhotoBigUrl(m.url)) + '" alt="Photo sent by the customer">';
        } else {
          h += '<p style="word-break:break-all;margin:0"><a href="' + esc(m.url) + '" target="_blank" rel="noopener">' + esc(m.url) + "</a></p>";
        }
        h += '<p class="cap">Sent by customer</p></div>';
      });
    }
    h += '<p style="margin-top:18px">Can you send us your price for this job and your earliest availability? The work order is in writing before the job starts, and crews are paid per job completed, after before and after photos and confirmation.</p>';
    h += '<div class="foot">PrimeGuard Preservation LLC · Office: (305) 930-1922</div>';
    h += "</body></html>";
    return h;
  }
  function svOpenVisitPdf() {
    var d = svVisitData(svOpenId);
    var st = $("sv-action-status");
    if (!d) return;
    var leadRec = svLinkedLead(d);
    var media = svCustomerMedia(d, leadRec);
    var w = window.open("", "_blank");
    if (!w || !w.document) {
      if (st) st.textContent = "The visit PDF window was blocked. Allow popups for this site, then tap Visit PDF again.";
      return;
    }
    w.document.write(svVisitPdfHtml(d, leadRec, media));
    w.document.close();
    if (w.focus) w.focus();
    logActivity("Opened a paired site visit PDF");
    if (st) st.textContent = "Visit PDF opened in a new tab. Use its Print / Save as PDF button to save it.";
  }
  function svCustomerMediaHtml(media, leadRec) {
    var chip = '<span style="background:#1d5fa8;color:#fff;border-radius:980px;padding:2px 10px;font-size:.75rem;font-weight:700">Customer sent</span>';
    var head = '<div class="sr-card" style="margin-bottom:18px;border:2px solid #1d5fa8"><h4>Sent by customer (' + media.length + ") " + chip + "</h4>";
    if (!leadRec) return head + '<p class="sr-faint">No linked lead on this visit, so there are no customer photos or videos to pull in.</p></div>';
    if (!media.length) return head + '<p class="sr-faint">The customer has not sent any photos or videos yet.</p></div>';
    return head + '<p class="sr-faint" style="margin:0 0 10px">Pulled from the linked lead. These are the customer\'s own pictures, not the site photos below.</p>' +
      '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:12px">' + media.map(function (m) {
        if (m.kind === "video") {
          return '<div style="border:2px solid #1d5fa8;border-radius:12px;padding:8px">' + chip +
            '<video controls preload="metadata" src="' + esc(m.url) + '" style="width:100%;height:200px;object-fit:cover;border-radius:10px;display:block;margin-top:8px;background:#111"></video></div>';
        }
        if (m.kind === "image") {
          return '<div style="border:2px solid #1d5fa8;border-radius:12px;padding:8px">' + chip +
            '<button type="button" class="woq-thumb-btn" data-wophoto="' + esc(woPhotoBigUrl(m.url)) + '" data-wophotoorig="' + esc(m.url) + '" aria-label="View customer photo full size" style="display:block;width:100%;margin-top:8px"><img src="' + esc(m.url) + '" alt="photo sent by the customer" loading="lazy" style="width:100%;height:200px;object-fit:cover;border-radius:10px;display:block"></button></div>';
        }
        return '<div style="border:2px solid #1d5fa8;border-radius:12px;padding:8px">' + chip +
          '<p style="margin:8px 0 0;word-break:break-all"><a href="' + esc(m.url) + '" target="_blank" rel="noopener">' + esc(m.url) + "</a></p></div>";
      }).join("") + "</div></div>";
  }
  function svVendorHistoryHtml(d) {
    var sends = Array.isArray(d.vendorSends) ? d.vendorSends : [];
    if (!sends.length) return "";
    return '<h4 style="margin-top:16px">Sent history</h4>' + sends.slice().reverse().map(function (s) {
      var when = s.at ? new Date(s.at).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) : "";
      return '<p class="sr-faint" style="margin:4px 0">Packet sent to ' + esc(s.vendorName || "a crew") +
        " by " + esc(s.channel || "copy") + (when ? ", " + esc(when) : "") +
        (s.fullAddress ? " (full address included)" : " (area only)") + ".</p>";
    }).join("");
  }
  function svActionsHtml(d, leadRec, media) {
    var existingWo = d.workOrderId || (leadRec && leadRec.d.convertedWorkOrderId) || (svConvertResult && svConvertResult.visitId === svOpenId ? svConvertResult.woId : "");
    var html = '<div class="sr-card" style="margin-bottom:18px"><h4>Next step</h4>' +
      '<div style="display:flex;gap:10px;flex-wrap:wrap">' +
      '<button type="button" class="btn btn-gold" data-svvendoropen="1" style="padding:14px 20px;font-weight:700">' +
      (svVendorPanel.open ? "Close vendor packet" : "Send to vendor") + "</button>" +
      (existingWo
        ? '<button type="button" class="btn btn-ghost" data-svopenwo="' + esc(existingWo) + '" style="padding:14px 20px;font-weight:700">Open work order' + (d.workOrderTicket ? " " + esc(d.workOrderTicket) : "") + "</button>"
        : '<button type="button" class="btn btn-ghost" data-svconvert="1" style="padding:14px 20px;font-weight:700"' + (svConverting ? " disabled" : "") + ">" + (svConverting ? "Creating work order..." : "Convert to work order") + "</button>") +
      '<button type="button" class="btn btn-ghost" data-svpdf="1" style="padding:14px 20px;font-weight:700">Visit PDF</button>' +
      "</div>";
    if (svConvertResult && svConvertResult.visitId === svOpenId) {
      html += '<p style="margin:12px 0 0;font-weight:600">Work order ' + esc(svConvertResult.ticket || "") +
        ' created, open and unassigned. Nothing was sent to anyone.</p>' +
        '<button type="button" class="btn btn-gold btn-sm" data-svopenwo="' + esc(svConvertResult.woId) + '" style="margin-top:8px">Open work order</button>';
    }
    html += '<p class="sr-faint" id="sv-action-status" style="margin:8px 0 0"></p>';
    if (svVendorPanel.open) {
      var vendors = svVendorOptions();
      var vendor = svSelectedVendor();
      html += '<div style="margin-top:16px;border-top:1px solid var(--line);padding-top:14px">' +
        '<label style="display:block;font-weight:600">Crew' +
        '<select id="sv-vendor-pick" style="display:block;width:100%;box-sizing:border-box;margin-top:6px;font:inherit;font-size:16px;padding:12px;border-radius:10px;border:1px solid var(--line);background:transparent;color:inherit">' +
        '<option value="">Choose a crew</option>' + vendors.map(function (v) {
          return '<option value="' + esc(v.id) + '"' + (v.id === svVendorPanel.vendorId ? " selected" : "") + ">" +
            esc(v.business || v.name) + (v.name && v.name !== v.business ? " (" + esc(v.name) + ")" : "") + "</option>";
        }).join("") + "</select></label>" +
        '<label style="display:flex;gap:10px;align-items:center;margin-top:12px;font-weight:600">' +
        '<input type="checkbox" id="sv-vendor-full"' + (svVendorPanel.fullAddress ? " checked" : "") + ' style="width:20px;height:20px"> Include full address</label>' +
        '<p class="sr-faint" style="margin:4px 0 0">Off by default: the packet shows the town and ZIP only, never the customer name, phone, email, or any price.</p>';
      if (!vendors.length) html += '<p class="sr-faint" style="margin-top:10px">No eligible crews loaded yet.</p>';
      if (vendor) {
        html += '<label style="display:block;margin-top:14px;font-weight:600">Packet preview (this is the exact text that goes out, edit it here)' +
          '<textarea id="sv-vendor-packet" rows="16" style="display:block;width:100%;box-sizing:border-box;margin-top:6px;font:inherit;font-size:15px;line-height:1.45;padding:12px;border-radius:10px;border:1px solid var(--line);background:rgba(127,127,127,.08);color:inherit">' +
          esc(svCurrentPacket(d, leadRec, media, vendor)) + "</textarea></label>" +
          '<div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:12px">' +
          '<button type="button" class="btn btn-gold" data-svvendorsend="text" style="padding:13px 18px;font-weight:700"' + (vendor.phone ? "" : " disabled") + ">Text</button>" +
          '<button type="button" class="btn btn-gold" data-svvendorsend="email" style="padding:13px 18px;font-weight:700"' + (vendor.email ? "" : " disabled") + ">Email</button>" +
          '<button type="button" class="btn btn-ghost" data-svvendorsend="copy" style="padding:13px 18px;font-weight:700">Copy</button></div>' +
          '<p class="sr-faint" style="margin:6px 0 0">Copy is for Messenger or WhatsApp: it puts the packet on the clipboard, then paste it into the crew thread yourself.' +
          (vendor.phone ? "" : " This crew has no phone on file, so Text is off.") +
          (vendor.email ? "" : " This crew has no email on file, so Email is off.") + "</p>";
      }
      html += svVendorHistoryHtml(d) + "</div>";
    }
    return html + "</div>";
  }
  function svRecordVendorSend(channel, vendor) {
    var d = svVisitData(svOpenId);
    if (!d || !svOpenId) return;
    var sends = (Array.isArray(d.vendorSends) ? d.vendorSends : []).concat([{
      vendorId: vendor.id,
      vendorName: vendor.business || vendor.name || "Vendor",
      channel: channel,
      at: new Date().toISOString(),
      by: me ? (me.email || "") : "",
      fullAddress: !!svVendorPanel.fullAddress
    }]);
    db.collection("site_visits").doc(svOpenId).update({
      vendorSends: sends,
      updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    }).catch(function () {});
    logActivity("Sent a site visit vendor packet by " + channel);
  }
  function svSendVendorPacket(channel) {
    var d = svVisitData(svOpenId);
    var vendor = svSelectedVendor();
    var box = $("sv-vendor-packet");
    var st = $("sv-action-status");
    if (!d || !vendor || !box) return;
    var text = box.value;
    svVendorPanel.packet = text;
    if (channel === "text" && vendor.phone) {
      var digits = String(vendor.phone).replace(/\D+/g, "");
      if (digits.length === 10) digits = "1" + digits;
      svRecordVendorSend("text", vendor);
      window.location.href = "sms:+" + digits + "?&body=" + encodeURIComponent(text);
      return;
    }
    if (channel === "email" && vendor.email) {
      var leadRec = svLinkedLead(d);
      var subject = "PrimeGuard job to price: " + svAreaOnly(d, leadRec);
      svRecordVendorSend("email", vendor);
      window.location.href = "mailto:" + vendor.email + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(text);
      return;
    }
    if (channel === "copy") {
      function done() {
        svRecordVendorSend("copy", vendor);
        var s2 = $("sv-action-status");
        if (s2) s2.textContent = "Packet copied. Paste it into the crew thread on Messenger or WhatsApp.";
      }
      function fallback() {
        try { box.focus(); box.select(); document.execCommand("copy"); done(); }
        catch (e) { if (st) st.textContent = "Copy did not work here. Long press the packet text and copy it by hand."; }
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done).catch(fallback);
      } else fallback();
    }
  }
  function svConvertVisit() {
    var d = svVisitData(svOpenId);
    if (!d || !svOpenId || svConverting) return;
    var leadRec = svLinkedLead(d);
    var existing = d.workOrderId || (leadRec && leadRec.d.convertedWorkOrderId) || (svConvertResult && svConvertResult.visitId === svOpenId ? svConvertResult.woId : "");
    if (existing) { gotoWorkOrders(); openWorkOrderNotes(existing); return; }
    var visitId = svOpenId;
    var media = svCustomerMedia(d, leadRec);
    var photos = Array.isArray(d.photos) ? d.photos : [];
    var items = Array.isArray(d.checklist) ? d.checklist : [];
    var service = String((leadRec && leadRec.d.service) || "").trim();
    var hay = (service + " " + items.map(function (i) { return (i && i.label) || ""; }).join(" ") +
      " " + (d.visitNotes || "")).toLowerCase();
    var category = /palm|tree/.test(hay) ? "Tree trimming"
      : /pressure|power wash/.test(hay) ? "Pressure washing"
      : /cleanup|clean up|cleanout/.test(hay) ? "Cleanups" : "Lawn care";
    var shortService = (service.split(":")[0] || category).trim().slice(0, 70);
    // Internal details, names kept for the office, but contact
    // details and dollar amounts scrubbed: a work order can later
    // be shown to a crew, and crews never get the customer phone.
    var det = [];
    if (items.length) det.push("Checklist from the site visit:\n" + items.map(function (i) {
      return "- [" + (i.done ? "x" : " ") + "] " + (i.label || "");
    }).join("\n"));
    if (d.visitNotes) det.push("Visit notes:\n" + d.visitNotes);
    if (d.notes) det.push("Briefing notes:\n" + d.notes);
    var noteRows = photos.filter(function (p) { return p.note; }).map(function (p) { return "- " + p.note + " (" + p.url + ")"; });
    if (noteRows.length) det.push("Site photo notes:\n" + noteRows.join("\n"));
    if (d.satelliteImageUrl) det.push("Satellite image: " + d.satelliteImageUrl);
    var wo = {
      title: (d.customerName || "Site visit") + " - " + shortService,
      kind: "quote_request",
      category: category,
      area: String((leadRec && leadRec.d.area) || "").trim() || svAreaOnly(d, leadRec),
      details: svScrubContact(det.join("\n\n")),
      pay: "",
      broadcast: false,
      vendorId: null,
      vendorBusiness: null,
      status: "open",
      photos: photos.map(function (p) { return p.url; }).filter(Boolean)
        .concat(media.filter(function (m) { return m.kind === "image"; }).map(function (m) { return m.url; })),
      videos: media.filter(function (m) { return m.kind === "video"; }).map(function (m) { return m.url; }),
      satelliteImageUrl: d.satelliteImageUrl || "",
      address: d.address || "",
      sourceLeadId: leadRec ? leadRec.id : "",
      sourceLeadName: leadRec ? (leadRec.d.name || "") : (d.leadName || ""),
      sourceVisitId: visitId,
      vendorNotifyPending: false,
      createdBy: me ? (me.email || "") : "",
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    };
    svConverting = true;
    renderSiteVisitDetail();
    addWorkOrderWithTicket(wo).then(function (ref) {
      var steps = [db.collection("site_visits").doc(visitId).update({
        workOrderId: ref.id,
        workOrderTicket: wo.ticket || "",
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      })];
      if (leadRec && !leadRec.d.convertedWorkOrderId) {
        steps.push(db.collection("hot_leads").doc(leadRec.id).update({
          stage: "quoted",
          convertedWorkOrderId: ref.id,
          convertedAt: firebase.firestore.FieldValue.serverTimestamp(),
          updatedAt: firebase.firestore.FieldValue.serverTimestamp()
        }));
      }
      return Promise.all(steps).then(function () { return ref; });
    }).then(function (ref) {
      svConverting = false;
      svConvertResult = { visitId: visitId, woId: ref.id, ticket: wo.ticket || "" };
      logActivity("Converted a site visit to work order " + (wo.ticket || ref.id));
      renderSiteVisitDetail();
    }).catch(function (e) {
      svConverting = false;
      renderSiteVisitDetail();
      var st = $("sv-action-status");
      if (st) st.textContent = "Could not create the work order: " + (e.message || e);
    });
  }
  function renderSiteVisitDetail() {
    var wrap = $("sv-detail");
    if (!wrap) return;
    var d = svOpenId ? svVisitData(svOpenId) : null;
    if (!d) { wrap.innerHTML = ""; return; }
    // Never clobber a note someone is typing when a snapshot lands.
    var ae = document.activeElement;
    if (ae && wrap.contains && wrap.contains(ae) && (ae.tagName === "TEXTAREA" || (ae.tagName === "INPUT" && ae.type === "text"))) return;
    var items = Array.isArray(d.checklist) ? d.checklist : [];
    var photos = Array.isArray(d.photos) ? d.photos : [];
    var leadRec = svLinkedLead(d);
    var scopeItems = svScopeChecklist(leadRec);
    var customerMedia = svCustomerMedia(d, leadRec);
    var checkHtml = items.length ? items.map(function (it, idx) {
      return '<label style="display:flex;gap:10px;align-items:flex-start;padding:7px 0;border-bottom:1px solid var(--line)">' +
        '<input type="checkbox" data-svcheck="' + idx + '"' + (it.done ? " checked" : "") + ' style="width:20px;height:20px;margin-top:1px;flex:none">' +
        '<span style="' + (it.done ? "text-decoration:line-through;color:var(--faint)" : "") + '">' + esc(it.label || "") + "</span></label>";
    }).join("") : '<p class="sr-faint">No checklist items yet. Add the first one below.</p>';
    var photoHtml = photos.length ? '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:14px">' + photos.map(function (p, idx) {
      if (p.kind === "video") {
        // v157: saved video entry. A labeled link tile, never an
        // <img> and never the photo lightbox (no data-wophoto): the
        // link opens the video itself in a new tab. Tag, note and
        // Remove ride the same per-index flows as photos.
        return '<div class="sr-card" style="padding:12px;margin:0">' +
          '<a href="' + esc(p.url) + '" target="_blank" rel="noopener" aria-label="Play site visit video" style="display:flex;align-items:center;justify-content:center;flex-direction:column;gap:6px;width:100%;height:230px;border-radius:10px;background:#111;color:#fff;text-decoration:none">' +
          '<span style="font-size:2.6rem;line-height:1">&#9654;</span>' +
          '<span style="font-weight:700">&#127909; Video: tap to play</span></a>' +
          (p.aiVideo ? '<p style="margin:8px 0 0;font-weight:700">AI before / after video</p>' : "") +
          '<div style="display:flex;gap:8px;align-items:center;margin-top:10px">' +
          '<select data-svtag="' + idx + '" style="flex:1;font:inherit;font-size:1rem;padding:10px;border-radius:8px;border:1px solid var(--line);background:transparent;color:inherit">' +
          '<option value=""' + (!p.tag ? " selected" : "") + ">Video</option>" +
          '<option value="before"' + (p.tag === "before" ? " selected" : "") + ">Before</option>" +
          '<option value="after"' + (p.tag === "after" ? " selected" : "") + ">After</option></select>" +
          '<button type="button" class="btn btn-ghost btn-sm" data-svphotodel="' + idx + '">Remove</button></div>' +
          '<label style="display:block;margin-top:12px;font-weight:600">Note for this video' +
          '<textarea data-svnote="' + idx + '" rows="3" placeholder="Type a note about this video" style="display:block;width:100%;box-sizing:border-box;margin-top:6px;font:inherit;font-size:16px;line-height:1.4;padding:12px;border-radius:10px;border:1px solid var(--line);background:rgba(127,127,127,.08);color:inherit">' + esc(p.note || "") + '</textarea></label>' +
          '<button type="button" class="btn btn-gold" data-svnotesave="' + idx + '" style="width:100%;margin-top:8px;padding:12px">Save note</button>' +
          '<p class="sr-faint" data-svnotestatus="' + idx + '" style="margin:6px 0 0"></p>' +
          (p.by ? '<p class="sr-faint" style="margin:6px 0 0">' + esc(p.by) + "</p>" : "") +
          "</div>";
      }
      return '<div class="sr-card" style="padding:12px;margin:0">' +
        '<button type="button" class="woq-thumb-btn" data-wophoto="' + esc(woPhotoBigUrl(p.url)) + '" data-wophotoorig="' + esc(p.url) + '" aria-label="View photo full size" style="display:block;width:100%"><img src="' + esc(p.url) + '" alt="site visit photo" loading="lazy" style="width:100%;height:230px;object-fit:cover;border-radius:10px;display:block"></button>' +
        '<div style="display:flex;gap:8px;align-items:center;margin-top:10px">' +
        '<select data-svtag="' + idx + '" style="flex:1;font:inherit;font-size:1rem;padding:10px;border-radius:8px;border:1px solid var(--line);background:transparent;color:inherit">' +
        '<option value=""' + (!p.tag ? " selected" : "") + ">Photo</option>" +
        '<option value="before"' + (p.tag === "before" ? " selected" : "") + ">Before</option>" +
        '<option value="after"' + (p.tag === "after" ? " selected" : "") + ">After</option></select>" +
        '<button type="button" class="btn btn-ghost btn-sm" data-svphotodel="' + idx + '">Remove</button></div>' +
        '<label style="display:block;margin-top:12px;font-weight:600">Note for this photo' +
        '<textarea data-svnote="' + idx + '" rows="3" placeholder="Type a note about this photo, for example: both palms, dead fronds underneath" style="display:block;width:100%;box-sizing:border-box;margin-top:6px;font:inherit;font-size:16px;line-height:1.4;padding:12px;border-radius:10px;border:1px solid var(--line);background:rgba(127,127,127,.08);color:inherit">' + esc(p.note || "") + '</textarea></label>' +
        '<button type="button" class="btn btn-gold" data-svnotesave="' + idx + '" style="width:100%;margin-top:8px;padding:12px">Save note</button>' +
        '<p class="sr-faint" data-svnotestatus="' + idx + '" style="margin:6px 0 0"></p>' +
        (p.by ? '<p class="sr-faint" style="margin:6px 0 0">' + esc(p.by) + "</p>" : "") +
        svAiPhotoHtml(p, idx, d, leadRec) +
        "</div>";
    }).join("") + "</div>" : '<p class="sr-faint">No photos yet. Tap Take a photo below. Every photo gets its own big note box right under it.</p>';
    var satHtml = '<div class="sr-card" style="margin-bottom:18px"><h4>Property satellite</h4>' +
      (d.satelliteImageUrl
        ? '<button type="button" class="woq-thumb-btn" data-wophoto="' + esc(woPhotoBigUrl(d.satelliteImageUrl)) + '" data-wophotoorig="' + esc(d.satelliteImageUrl) + '" aria-label="View satellite image full size" style="display:block;width:100%"><img src="' + esc(d.satelliteImageUrl) + '" alt="Satellite image of this property" loading="lazy" style="width:100%;max-height:520px;object-fit:contain;border-radius:10px;display:block;background:#111"></button>' +
          '<p class="sr-faint" style="margin:8px 0 0">Tap the image to see it large. Use it to reference the driveway, beds, palms, and pool.</p>'
        : '<p class="sr-faint">No satellite image saved for this property yet.</p>') +
      '<label style="display:block;margin-top:12px;font-weight:600">' + (d.satelliteImageUrl ? "Replace satellite image (paste image link)" : "Add satellite image (paste image link)") +
      '<input type="text" id="sv-sat-url" placeholder="https://..." style="display:block;width:100%;box-sizing:border-box;margin-top:6px;font:inherit;font-size:16px;padding:12px;border-radius:10px;border:1px solid var(--line);background:rgba(127,127,127,.08);color:inherit"></label>' +
      '<div style="display:flex;gap:8px;margin-top:8px;flex-wrap:wrap"><button type="button" class="btn btn-gold btn-sm" data-svsatsave="1">Save satellite image</button>' +
      (d.satelliteImageUrl ? '<button type="button" class="btn btn-ghost btn-sm" data-svsatdel="1">Remove satellite image</button>' : "") + "</div></div>";
    wrap.innerHTML =
      '<div class="sr-card" style="margin-bottom:18px">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px">' +
      '<button type="button" class="btn btn-ghost btn-sm" data-svclose="1">&#8249; All visits</button>' +
      (d.address ? '<a class="btn btn-gold" href="https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(d.address) + '" target="_blank" rel="noopener" style="padding:14px 22px;font-size:1.05rem;font-weight:700;text-decoration:none;border-radius:12px">&#10148; Navigate</a>' : "") +
      "</div>" +
      '<h4 style="margin-top:12px">' + esc(d.customerName || "Site visit") + "</h4>" +
      '<p style="margin:2px 0">' + esc(d.address || "") + "</p>" +
      '<p class="sr-faint" style="margin:2px 0">' + esc(svWhen(d)) + (d.phone ? " · " + esc(d.phone) : "") + "</p>" +
      '<p style="margin:8px 0">' + svPill(d.status) +
      ' <button type="button" class="btn btn-ghost btn-sm" data-svstatus="1">' + (d.status === "done" ? "Reopen visit" : "Mark visit done") + "</button></p>" +
      (d.notes ? '<p style="white-space:pre-wrap;margin:8px 0">' + esc(d.notes) + "</p>" : "") +
      "</div>" + svActionsHtml(d, leadRec, customerMedia) + satHtml + svCustomerMediaHtml(customerMedia, leadRec) +
      '<div class="sr-card" style="margin-bottom:18px"><h4>Visit notes</h4>' +
      '<label style="display:block;font-weight:600">Notes from this visit' +
      '<textarea id="sv-visit-notes" rows="5" placeholder="Type anything from the visit here: what the customer said, measurements, gate code, what to quote" style="display:block;width:100%;box-sizing:border-box;margin-top:6px;font:inherit;font-size:16px;line-height:1.4;padding:12px;border-radius:10px;border:1px solid var(--line);background:rgba(127,127,127,.08);color:inherit">' + esc(d.visitNotes || "") + '</textarea></label>' +
      '<button type="button" class="btn btn-gold" data-svvisitnotesave="1" style="width:100%;margin-top:8px;padding:12px">Save visit notes</button>' +
      '<p class="sr-faint" id="sv-visit-notes-status" style="margin:6px 0 0"></p></div>' +
      '<div class="sr-card" style="margin-bottom:18px"><h4>Visit checklist</h4>' + checkHtml +
      '<div style="display:flex;gap:8px;margin-top:10px">' +
      '<input type="text" id="sv-additem" placeholder="Add a checklist item" style="flex:1;font:inherit;font-size:.9rem;padding:8px 10px;border-radius:8px;border:1px solid var(--line);background:transparent;color:inherit">' +
      '<button type="button" class="btn btn-gold btn-sm" data-svadditem="1">Add</button></div>' +
      (scopeItems.length ? '<button type="button" class="btn btn-ghost btn-sm" data-svscopegen="1" style="margin-top:10px">Generate from customer scope</button>' : "") +
      '<p class="sr-faint" id="sv-checklist-status" style="margin:6px 0 0">' + esc(svChecklistMsg) + '</p></div>' +
      '<div class="sr-card" style="margin-bottom:18px;border:2px solid #b8860b"><h4>Taken on site (' + photos.length + ') <span style="background:#1e7d46;color:#fff;border-radius:980px;padding:2px 10px;font-size:.75rem;font-weight:700">On site</span></h4>' + photoHtml +
      '<div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:12px">' +
      '<label class="btn btn-gold" for="sv-photo-cam">Take a photo</label>' +
      '<input type="file" id="sv-photo-cam" accept="image/*" capture="environment" class="hidden">' +
      '<label class="btn btn-ghost" for="sv-photo-lib">Add from gallery</label>' +
      '<input type="file" id="sv-photo-lib" accept="image/*" multiple class="hidden">' +
      '<label class="btn btn-gold" for="sv-video-cam">Record a video</label>' +
      '<input type="file" id="sv-video-cam" accept="video/*" capture="environment" class="hidden">' +
      '<label class="btn btn-ghost" for="sv-video-lib">Add videos</label>' +
      '<input type="file" id="sv-video-lib" accept="video/*" multiple class="hidden"></div>' +
      '<p class="sr-faint" style="margin:8px 0 0">Videos up to 25 MB each. Keep them short: a slow walk-through is plenty.</p>' +
      '<div id="sv-pending" style="margin-top:12px"></div>' +
      '<p class="sr-faint" id="sv-upload-status" style="margin:8px 0 0"></p></div>' + svAiVideoHtml(d);
    svRenderPending();
  }
  function svRenderPending() {
    var box = $("sv-pending");
    if (!box) return;
    if (!svPending.length) { box.innerHTML = ""; return; }
    var hasVideo = svPending.some(function (p) { return p.kind === "video"; });
    box.innerHTML = '<h4 style="margin:0 0 8px">Ready to save (' + svPending.length + ")</h4>" +
      svPending.map(function (p, idx) {
        var isVideo = p.kind === "video";
        return '<div class="sr-card" style="padding:12px;margin:0 0 14px">' +
          (isVideo
            ? '<video controls preload="metadata" src="' + p.objectUrl + '" style="width:100%;height:230px;object-fit:cover;border-radius:10px;display:block;background:#111"></video>'
            : '<img src="' + p.dataUrl + '" alt="pending photo" style="width:100%;height:230px;object-fit:cover;border-radius:10px;display:block">') +
          '<div style="display:flex;gap:8px;align-items:center;margin-top:10px">' +
          '<select data-svptag="' + idx + '" style="flex:1;font:inherit;font-size:1rem;padding:10px;border-radius:8px;border:1px solid var(--line);background:transparent;color:inherit">' +
          '<option value=""' + (!p.tag ? " selected" : "") + ">" + (isVideo ? "Video" : "Photo") + "</option>" +
          '<option value="before"' + (p.tag === "before" ? " selected" : "") + ">Before</option>" +
          '<option value="after"' + (p.tag === "after" ? " selected" : "") + ">After</option></select>" +
          '<button type="button" class="btn btn-ghost btn-sm" data-svpdel="' + idx + '">Drop</button></div>' +
          '<label style="display:block;margin-top:12px;font-weight:600">Note for this ' + (isVideo ? "video" : "photo") +
          '<textarea data-svpnote="' + idx + '" rows="3" placeholder="Type a note about this ' + (isVideo ? "video" : "photo") + '" style="display:block;width:100%;box-sizing:border-box;margin-top:6px;font:inherit;font-size:16px;line-height:1.4;padding:12px;border-radius:10px;border:1px solid var(--line);background:rgba(127,127,127,.08);color:inherit">' + esc(p.note || "") + '</textarea></label>' +
          "</div>";
      }).join("") +
      '<button type="button" class="btn btn-gold" data-svupload="1" style="margin-top:12px;width:100%;padding:14px">Save ' + (hasVideo ? "photos and videos" : "photos") + ' to this visit</button>';
  }
  function svSavePhotoNote(idx, value, statusEl) {
    var d = svVisitData(svOpenId); if (!d) return;
    var photos = (Array.isArray(d.photos) ? d.photos : []).map(function (p, i) {
      if (i === idx) { var c = {}; for (var k in p) c[k] = p[k]; c.note = String(value || "").trim(); return c; }
      return p;
    });
    if (statusEl) statusEl.textContent = "Saving note...";
    db.collection("site_visits").doc(svOpenId).update({ photos: photos, updatedAt: firebase.firestore.FieldValue.serverTimestamp() })
      .then(function () { if (statusEl) statusEl.textContent = "Note saved."; logActivity("Updated a photo note on a site visit"); })
      .catch(function (e2) { if (statusEl) statusEl.textContent = "Could not save the note: " + (e2.message || e2); });
  }
  function svSaveVisitNotes() {
    var inp = $("sv-visit-notes"); if (!inp || !svOpenId) return;
    var st = $("sv-visit-notes-status"); if (st) st.textContent = "Saving visit notes...";
    db.collection("site_visits").doc(svOpenId).update({ visitNotes: inp.value, updatedAt: firebase.firestore.FieldValue.serverTimestamp() })
      .then(function () { var s2 = $("sv-visit-notes-status"); if (s2) s2.textContent = "Visit notes saved."; })
      .catch(function (e2) { var s3 = $("sv-visit-notes-status"); if (s3) s3.textContent = "Could not save visit notes: " + (e2.message || e2); });
  }
  function svSavePhotos() {
    var status = $("sv-upload-status");
    function say(m) { if (status) status.textContent = m; }
    if (!svOpenId || !svPending.length) return;
    var queue = svPending.slice();
    svPending = [];
    svRenderPending();
    var nPhotos = queue.filter(function (p) { return p.kind !== "video"; }).length;
    var nVideos = queue.length - nPhotos;
    function svCounts(np, nv) {
      var parts = [];
      if (np) parts.push(np + " photo" + (np === 1 ? "" : "s"));
      if (nv) parts.push(nv + " video" + (nv === 1 ? "" : "s"));
      return parts.join(" and ");
    }
    say("Uploading " + svCounts(nPhotos, nVideos) + "...");
    var saved = [];
    var chain = Promise.resolve();
    queue.forEach(function (p) {
      chain = chain.then(function () {
        if (p.kind === "video") {
          return svUploadOneVisitVideo(p.file).then(function (url) {
            if (url) saved.push({ id: "p" + Date.now() + Math.floor(Math.random() * 100000), url: url, kind: "video", tag: p.tag || "", note: p.note || "", by: me ? (me.email || "") : "", at: new Date().toISOString() });
          });
        }
        return svUploadOneVisitPhoto(p.payload).then(function (url) {
          if (url) saved.push({ id: "p" + Date.now() + Math.floor(Math.random() * 100000), url: url, tag: p.tag || "", note: p.note || "", by: me ? (me.email || "") : "", at: new Date().toISOString() });
        });
      });
    });
    chain.then(function () {
      if (!saved.length) { say("Upload failed. Check the connection and try again."); svPending = queue; svRenderPending(); return; }
      var d = svVisitData(svOpenId);
      var photos = (d && Array.isArray(d.photos) ? d.photos : []).concat(saved);
      return db.collection("site_visits").doc(svOpenId).update({ photos: photos, updatedAt: firebase.firestore.FieldValue.serverTimestamp() })
        .then(function () {
          var sp = saved.filter(function (p) { return p.kind !== "video"; }).length;
          logActivity("Added " + svCounts(sp, saved.length - sp) + " to a site visit");
          var msg = "Saved " + svCounts(sp, saved.length - sp) + ". The office can see them now.";
          if (saved.length < queue.length) msg += " " + (queue.length - saved.length) + " did not upload; check the connection and add those again.";
          say(msg);
        });
    }).catch(function (e) { say("Could not save media: " + (e.message || e)); });
  }
  function svWireOnce() {
    if (svWired) return;
    var sec = $("atab-sitevisits");
    if (!sec) return;
    svWired = true;
    var form = $("sv-form");
    if (form) form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var err = $("sv-f-err");
      var name = $("sv-f-name").value.trim();
      if (!name) { err.textContent = "Give the visit a customer name first."; err.classList.remove("hidden"); return; }
      err.classList.add("hidden");
      var whenVal = $("sv-f-when").value;
      var leadSel = $("sv-f-lead");
      var leadId = leadSel ? leadSel.value : "";
      var leadName = "";
      if (leadId && typeof hlLeads !== "undefined") {
        for (var i = 0; i < hlLeads.length; i++) if (hlLeads[i].id === leadId) leadName = (hlLeads[i].d && hlLeads[i].d.name) || "";
      }
      var items = $("sv-f-items").value.split("\n").map(function (s) { return s.trim(); }).filter(Boolean)
        .map(function (s) { return { label: s, done: false }; });
      var btn = $("sv-f-save"); btn.disabled = true;
      db.collection("site_visits").add({
        customerName: name,
        address: $("sv-f-address").value.trim(),
        phone: "",
        leadId: leadId || "",
        leadName: leadName,
        visitAt: whenVal ? new Date(whenVal).toISOString() : new Date().toISOString(),
        visitLabel: "",
        status: "scheduled",
        checklist: items,
        photos: [],
        notes: "",
        createdBy: me ? (me.email || "") : "",
        createdAt: firebase.firestore.FieldValue.serverTimestamp(),
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      }).then(function (ref) {
        logActivity("Opened a site visit: " + name);
        form.reset();
        svFormAutoText = null;
        svOpenId = ref.id;
        renderSiteVisits();
      }).catch(function (e) {
        err.textContent = "Could not save the visit: " + (e.message || e);
        err.classList.remove("hidden");
      }).finally(function () { btn.disabled = false; });
    });
    sec.addEventListener("click", function (e) {
      var t = e.target;
      var openBtn = t.closest ? t.closest("[data-svopen]") : null;
      if (openBtn) { svOpenId = openBtn.getAttribute("data-svopen"); svPending = []; svChecklistMsg = ""; svVendorPanel = { open: false, vendorId: "", fullAddress: false, packet: null, packetKey: "" }; svAiResetPanel(); renderSiteVisitDetail(); window.scrollTo({ top: 0, behavior: "smooth" }); return; }
      if (t.closest && t.closest("[data-svclose]")) { svOpenId = null; svPending = []; svChecklistMsg = ""; svAiResetPanel(); var w = $("sv-detail"); if (w) w.innerHTML = ""; return; }
      if (t.closest && t.closest("[data-svstatus]")) {
        var d0 = svVisitData(svOpenId); if (!d0) return;
        db.collection("site_visits").doc(svOpenId).update({ status: d0.status === "done" ? "scheduled" : "done", updatedAt: firebase.firestore.FieldValue.serverTimestamp() })
          .catch(function (e2) { alert("Could not update the visit: " + (e2.message || e2)); });
        return;
      }
      if (t.closest && t.closest("[data-svadditem]")) {
        var inp = $("sv-additem"); var d1 = svVisitData(svOpenId);
        if (!inp || !d1 || !inp.value.trim()) return;
        var items1 = (Array.isArray(d1.checklist) ? d1.checklist : []).concat([{ label: inp.value.trim(), done: false }]);
        db.collection("site_visits").doc(svOpenId).update({ checklist: items1, updatedAt: firebase.firestore.FieldValue.serverTimestamp() })
          .catch(function (e2) { alert("Could not add the item: " + (e2.message || e2)); });
        return;
      }
      if (t.closest && t.closest("[data-svscopegen]")) {
        var dG = svVisitData(svOpenId); if (!dG) return;
        var genG = svScopeChecklist(svLinkedLead(dG));
        if (!genG.length) { svChecklistMsg = "No customer scope found on the linked lead to build from."; renderSiteVisitDetail(); return; }
        var curG = Array.isArray(dG.checklist) ? dG.checklist : [];
        var haveG = {};
        curG.forEach(function (it) { haveG[svScopeKey(it && it.label)] = true; });
        var addedG = [];
        genG.forEach(function (label) {
          var kG = svScopeKey(label);
          if (!haveG[kG]) { haveG[kG] = true; addedG.push({ label: label, done: false }); }
        });
        if (!addedG.length) { svChecklistMsg = "The checklist already covers the customer scope. Nothing added."; renderSiteVisitDetail(); return; }
        db.collection("site_visits").doc(svOpenId).update({ checklist: curG.concat(addedG), updatedAt: firebase.firestore.FieldValue.serverTimestamp() })
          .then(function () {
            svChecklistMsg = "Added " + addedG.length + " item" + (addedG.length === 1 ? "" : "s") + " from the customer scope.";
            logActivity("Generated site visit checklist items from the customer scope");
            renderSiteVisitDetail();
          })
          .catch(function (e2) { svChecklistMsg = "Could not add the scope items: " + (e2.message || e2); renderSiteVisitDetail(); });
        return;
      }
      var delBtn = t.closest ? t.closest("[data-svphotodel]") : null;
      if (delBtn) {
        var d2 = svVisitData(svOpenId); if (!d2) return;
        if (!window.confirm("Remove this photo from the visit?")) return;
        var photos2 = (Array.isArray(d2.photos) ? d2.photos : []).slice();
        photos2.splice(Number(delBtn.getAttribute("data-svphotodel")), 1);
        db.collection("site_visits").doc(svOpenId).update({ photos: photos2, updatedAt: firebase.firestore.FieldValue.serverTimestamp() })
          .catch(function (e2) { alert("Could not remove the photo: " + (e2.message || e2)); });
        return;
      }
      var noteBtn = t.closest ? t.closest("[data-svnotesave]") : null;
      if (noteBtn) {
        var idxN = Number(noteBtn.getAttribute("data-svnotesave"));
        var inpN = document.querySelector('[data-svnote="' + idxN + '"]');
        if (inpN) svSavePhotoNote(idxN, inpN.value, document.querySelector('[data-svnotestatus="' + idxN + '"]'));
        return;
      }
      var aiOpenBtn = t.closest ? t.closest("[data-svaiopen]") : null;
      if (aiOpenBtn) {
        var aiIdx = Number(aiOpenBtn.getAttribute("data-svaiopen"));
        if (svAiPanel.photoIdx === aiIdx) { svAiPanel.photoIdx = -1; }
        else { svAiPanel.photoIdx = aiIdx; svAiPanel.preset = "trim_hedges"; svAiPanel.custom = ""; svAiPanel.status = ""; svAiPanel.result = null; }
        renderSiteVisitDetail();
        return;
      }
      var aiPresetBtn = t.closest ? t.closest("[data-svaipreset]") : null;
      if (aiPresetBtn) {
        var aiKey = aiPresetBtn.getAttribute("data-svaipreset");
        svAiPanel.preset = svAiPanel.preset === aiKey ? "" : aiKey;
        renderSiteVisitDetail();
        return;
      }
      if (t.closest && t.closest("[data-svaigenerate]")) { svAiGenerate(); return; }
      var aiSendBtn = t.closest ? t.closest("[data-svaisend]") : null;
      if (aiSendBtn) {
        var aiPair = aiSendBtn.closest ? aiSendBtn.closest(".sv-ai-pair") : null;
        var aiSendStatus = aiPair && aiPair.querySelector ? aiPair.querySelector("[data-svaisendstatus]") : null;
        svAiSend(aiSendBtn.getAttribute("data-svaisend"), Number(aiSendBtn.getAttribute("data-svaip")), Number(aiSendBtn.getAttribute("data-svaiv")), aiSendStatus);
        return;
      }
      if (t.closest && t.closest("[data-svaimakevideo]")) { svAiMakeVideo(); return; }
      var aiVideoSendBtn = t.closest ? t.closest("[data-svaivideosend]") : null;
      if (aiVideoSendBtn) {
        var aiVideoCard = aiVideoSendBtn.closest ? aiVideoSendBtn.closest(".sr-card") : null;
        var aiVideoStatus = aiVideoCard && aiVideoCard.querySelector ? aiVideoCard.querySelector("[data-svaivsendstatus]") : null;
        svAiVideoSend(aiVideoSendBtn.getAttribute("data-svaivideosend"), aiVideoStatus);
        return;
      }
      if (t.closest && t.closest("[data-svvisitnotesave]")) { svSaveVisitNotes(); return; }
      if (t.closest && t.closest("[data-svsatsave]")) {
        var satInp = $("sv-sat-url"); var satUrl = satInp ? satInp.value.trim() : "";
        if (!satUrl || !svOpenId) { alert("Paste a satellite image link first."); return; }
        db.collection("site_visits").doc(svOpenId).update({ satelliteImageUrl: satUrl, updatedAt: firebase.firestore.FieldValue.serverTimestamp() })
          .catch(function (e2) { alert("Could not save the satellite image: " + (e2.message || e2)); });
        return;
      }
      if (t.closest && t.closest("[data-svsatdel]")) {
        if (!svOpenId || !window.confirm("Remove the satellite image from this visit?")) return;
        db.collection("site_visits").doc(svOpenId).update({ satelliteImageUrl: "", updatedAt: firebase.firestore.FieldValue.serverTimestamp() })
          .catch(function (e2) { alert("Could not remove the satellite image: " + (e2.message || e2)); });
        return;
      }
      if (t.closest && t.closest("[data-svvendoropen]")) {
        svVendorPanel.open = !svVendorPanel.open;
        if (svVendorPanel.open) svEnsureVendors();
        renderSiteVisitDetail();
        return;
      }
      if (t.closest && t.closest("[data-svpdf]")) { svOpenVisitPdf(); return; }
      var sendBtn = t.closest ? t.closest("[data-svvendorsend]") : null;
      if (sendBtn) { if (!sendBtn.disabled) svSendVendorPacket(sendBtn.getAttribute("data-svvendorsend")); return; }
      if (t.closest && t.closest("[data-svconvert]")) { svConvertVisit(); return; }
      var woBtn = t.closest ? t.closest("[data-svopenwo]") : null;
      if (woBtn) { gotoWorkOrders(); openWorkOrderNotes(woBtn.getAttribute("data-svopenwo")); return; }
      var pdel = t.closest ? t.closest("[data-svpdel]") : null;
      if (pdel) { svPending.splice(Number(pdel.getAttribute("data-svpdel")), 1); svRenderPending(); return; }
      if (t.closest && t.closest("[data-svupload]")) { svSavePhotos(); return; }
    });
    sec.addEventListener("change", function (e) {
      var t = e.target;
      if (t.id === "sv-f-lead") {
        // v157 part 4: prefill the checklist box from the picked
        // lead's requested scope, but only into an empty box or one
        // still holding the last auto-fill, never over hand typing.
        var boxF = $("sv-f-items");
        if (boxF) {
          var linesF = svScopeChecklist(svLeadById(t.value)).join("\n");
          if (boxF.value.trim() === "" || (svFormAutoText !== null && boxF.value === svFormAutoText)) {
            boxF.value = linesF;
            svFormAutoText = linesF;
          }
        }
        return;
      }
      if (t.id === "sv-vendor-pick") { svVendorPanel.vendorId = t.value; svVendorPanel.packet = null; renderSiteVisitDetail(); return; }
      if (t.id === "sv-vendor-full") { svVendorPanel.fullAddress = !!t.checked; svVendorPanel.packet = null; renderSiteVisitDetail(); return; }
      if (t.id === "sv-photo-cam" || t.id === "sv-photo-lib") {
        var files = Array.prototype.slice.call(t.files || []);
        t.value = "";
        if (!files.length) return;
        var status = $("sv-upload-status");
        if (status) status.textContent = "Preparing " + files.length + " photo" + (files.length === 1 ? "" : "s") + "...";
        files.forEach(function (f) {
          pgCompressPhotoFile(f, { stamp: true }).then(function (payload) {
            svPending.push({ payload: payload, dataUrl: "data:image/jpeg;base64," + payload.data, tag: "", note: "" });
            if (status) status.textContent = "";
            svRenderPending();
          }).catch(function () { if (status) status.textContent = "One photo could not be read. Try it again."; });
        });
        return;
      }
      if (t.id === "sv-video-cam" || t.id === "sv-video-lib") {
        var vfiles = Array.prototype.slice.call(t.files || []);
        t.value = "";
        if (!vfiles.length) return;
        var vstatus = $("sv-upload-status");
        var rejected = [];
        vfiles.forEach(function (f) {
          if (f.size > SV_VIDEO_MAX_BYTES) { rejected.push(f.name || "A video"); return; }
          svPending.push({ kind: "video", file: f, objectUrl: URL.createObjectURL(f), tag: "", note: "" });
        });
        if (rejected.length && vstatus) {
          vstatus.textContent = rejected.join(", ") + (rejected.length === 1 ? " is" : " are") + " over the 25 MB video limit and could not be added. Record a shorter clip and try again.";
        } else if (vstatus) vstatus.textContent = "";
        svRenderPending();
        return;
      }
      if (t.hasAttribute && t.hasAttribute("data-svcheck")) {
        var d4 = svVisitData(svOpenId); if (!d4) return;
        var idxC = Number(t.getAttribute("data-svcheck"));
        var items4 = (Array.isArray(d4.checklist) ? d4.checklist : []).map(function (it, i) {
          if (i === idxC) { var c2 = {}; for (var k2 in it) c2[k2] = it[k2]; c2.done = !!t.checked; return c2; }
          return it;
        });
        db.collection("site_visits").doc(svOpenId).update({ checklist: items4, updatedAt: firebase.firestore.FieldValue.serverTimestamp() })
          .catch(function (e2) { alert("Could not save the checklist: " + (e2.message || e2)); });
        return;
      }
      if (t.hasAttribute && t.hasAttribute("data-svtag")) {
        var d5 = svVisitData(svOpenId); if (!d5) return;
        var idxT = Number(t.getAttribute("data-svtag"));
        var photos5 = (Array.isArray(d5.photos) ? d5.photos : []).map(function (p, i) {
          if (i === idxT) { var c3 = {}; for (var k3 in p) c3[k3] = p[k3]; c3.tag = t.value; return c3; }
          return p;
        });
        db.collection("site_visits").doc(svOpenId).update({ photos: photos5, updatedAt: firebase.firestore.FieldValue.serverTimestamp() })
          .catch(function (e2) { alert("Could not save the tag: " + (e2.message || e2)); });
        return;
      }
      if (t.hasAttribute && t.hasAttribute("data-svptag")) {
        var p6 = svPending[Number(t.getAttribute("data-svptag"))];
        if (p6) p6.tag = t.value;
        return;
      }
    });
    sec.addEventListener("input", function (e) {
      var t = e.target;
      if (t.id === "sv-vendor-packet") { svVendorPanel.packet = t.value; return; }
      if (t.hasAttribute && t.hasAttribute("data-svpnote")) {
        var p7 = svPending[Number(t.getAttribute("data-svpnote"))];
        if (p7) p7.note = t.value;
      }
      if (t.hasAttribute && t.hasAttribute("data-svaicustom")) { svAiPanel.custom = t.value; return; }
      if (t.hasAttribute && t.hasAttribute("data-svaicompare")) {
        var aiPairEl = t.closest ? t.closest(".sv-ai-pair") : null;
        var aiBeforeImg = aiPairEl && aiPairEl.querySelector ? aiPairEl.querySelector("[data-svaibefore]") : null;
        if (aiBeforeImg) {
          var aiPct = Math.max(0, Math.min(100, 100 - Number(t.value || 0)));
          aiBeforeImg.style.clipPath = "inset(0 " + aiPct + "% 0 0)";
        }
        return;
      }
    });
    sec.addEventListener("focusout", function (e) {
      var t = e.target;
      if (t.hasAttribute && t.hasAttribute("data-svnote")) {
        var idxB = Number(t.getAttribute("data-svnote"));
        var dB = svVisitData(svOpenId);
        var cur = dB && Array.isArray(dB.photos) && dB.photos[idxB] ? (dB.photos[idxB].note || "") : "";
        if (t.value.trim() !== cur) svSavePhotoNote(idxB, t.value, document.querySelector('[data-svnotestatus="' + idxB + '"]'));
      }
      if (t.id === "sv-visit-notes") {
        var dV = svVisitData(svOpenId);
        if (dV && t.value !== (dV.visitNotes || "")) svSaveVisitNotes();
      }
    });
  }
  /* ================= Site Visits: AI Preview (v161, Dec 25, 2026) =================
     Edwin's ask: while Natasha is on a site visit she should be
     able to show the customer the finished result before any work
     is sold. She picks one of the visit photos, taps a preset
     (Trim hedges, Lush green lawn, Add flower beds, Remove
     clutter, Fresh mulch) or describes the change in her own
     words, and the AI returns a photorealistic "after" version
     of the same photo. The before / after pair (with a compare
     slider) renders right on the photo card, saves onto the
     photo entry as aiPreviews, and can be sent to the customer
     from the same card (Email / Text / Copy link / Download),
     stamping the visit the way the vendor packet and the
     work-order photo sends stamp theirs.
     The edit itself runs on a small Cloudflare Worker
     (primeguard-ai-preview-worker) that holds the OpenAI key
     server-side; the dashboard never sees the key. The worker
     returns the generated image as base64 and the dashboard
     uploads it through the SAME hosted photo endpoint as every
     other visit photo (svUploadOneVisitPhoto, folder
     "site-visit-photos"), so a preview is stored exactly like a
     photo: a hosted URL on the visit doc. No new storage scheme. */
  // TODO(wiring): after the worker is deployed, put its URL and
  // the shared secret here (the secret must match the worker's
  // PREVIEW_SHARED_SECRET). SITE_CONFIG in config.js can carry
  // the same pair as aiPreviewWorkerUrl / aiPreviewSharedSecret
  // and wins when both are set; svAiConfig resolves at call time.
  var SV_AI_WORKER_URL = "https://primeguard-ai-preview.edblucorp.workers.dev";
  var SV_AI_SHARED_SECRET = "2e81a2c64cd98ff466feb9021134400f82076fa4ad6e71f3f0ffab7354dff414";
  var SV_AI_PRESETS = [
    { key: "trim_hedges", label: "Trim hedges", edit: "Neatly trim and shape the hedges and shrubs to a clean, manicured finish with crisp, even edges" },
    { key: "lush_lawn", label: "Lush green lawn", edit: "Restore the lawn to thick, healthy, evenly green grass with no bare, brown or patchy spots" },
    { key: "flower_beds", label: "Add flower beds", edit: "Add tidy, colorful flower beds with fresh blooming flowers along the existing planting bed edges and borders" },
    { key: "remove_clutter", label: "Remove clutter", edit: "Remove all clutter, debris, trash, hoses, bins and stray objects from the yard, leaving it clean and tidy" },
    { key: "fresh_mulch", label: "Fresh mulch", edit: "Refresh the planting beds with a clean, even layer of rich dark-brown mulch with neat, sharp bed edges" }
  ];
  var SV_AI_PRESERVE = "Keep everything else in the scene exactly the same: the same house, driveway, walkways, trees, sky, lighting, camera angle and perspective. The result must look like a real photograph of the same yard after the work is done. No people, no text, no watermarks.";
  var svAiPanel = { photoIdx: -1, preset: "trim_hedges", custom: "", busy: false, status: "", result: null };
  function svAiResetPanel() {
    svAiPanel = { photoIdx: -1, preset: "trim_hedges", custom: "", busy: false, status: "", result: null };
    svAiVideo = { busy: false, status: "" };
  }
  function svAiConfig() {
    var cfg = (typeof window !== "undefined" && window.SITE_CONFIG) || {};
    return {
      url: String(cfg.aiPreviewWorkerUrl || SV_AI_WORKER_URL || "").trim(),
      secret: String(cfg.aiPreviewSharedSecret || SV_AI_SHARED_SECRET || "")
    };
  }
  function svAiPreset(key) {
    for (var i = 0; i < SV_AI_PRESETS.length; i++) if (SV_AI_PRESETS[i].key === key) return SV_AI_PRESETS[i];
    return null;
  }
  function svAiBuildPrompt(presetKey, customText) {
    var pr = svAiPreset(presetKey);
    var base = pr ? pr.edit : "";
    var custom = String(customText || "").trim();
    if (custom) base = base ? base + ". Also: " + custom : custom;
    if (!base) base = "Improve the yard to a clean, finished, professionally maintained result";
    return "Edit this photo of a customer's yard. " + base + ". " + SV_AI_PRESERVE;
  }
  function svAiWhenText(v) {
    var ms = tsMs(v);
    if (ms) return new Date(ms).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
    return v ? String(v) : "";
  }
  function svAiCustomerEmail(d, leadRec) {
    var cands = [d && d.customerEmail, leadRec && leadRec.d && leadRec.d.email, leadRec && leadRec.d && leadRec.d.contact];
    for (var i = 0; i < cands.length; i++) {
      var s = String(cands[i] || "").trim();
      if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)) return s;
    }
    return "";
  }
  function svAiCustomerPhone(d, leadRec) {
    return String((d && d.phone) || (leadRec && leadRec.d && leadRec.d.phone) || "").trim();
  }
  function svAiPhotoBase64(url) {
    // Best effort: hand the worker the photo bytes so it never
    // has to fetch a Drive link itself. Any failure resolves ""
    // and the worker falls back to fetching imageUrl on its own.
    return fetch(url).then(function (r) {
      if (!r || !r.ok || typeof r.blob !== "function") return null;
      return r.blob();
    }).then(function (blob) {
      if (!blob) return "";
      return svReadFileAsDataUrl(blob).then(function (dataUrl) {
        var s = String(dataUrl || "");
        var comma = s.indexOf(",");
        return comma > -1 ? s.slice(comma + 1) : "";
      });
    }).catch(function () { return ""; });
  }
  function svAiSavePreview(photoIdx, entry) {
    var d = svVisitData(svOpenId); if (!d || !svOpenId) return Promise.resolve(false);
    var photos = (Array.isArray(d.photos) ? d.photos : []).map(function (p, i) {
      if (i !== photoIdx) return p;
      var c = {}; for (var k in p) c[k] = p[k];
      c.aiPreviews = (Array.isArray(p.aiPreviews) ? p.aiPreviews : []).concat([entry]);
      return c;
    });
    return db.collection("site_visits").doc(svOpenId).update({ photos: photos, updatedAt: firebase.firestore.FieldValue.serverTimestamp() })
      .then(function () { return true; });
  }
  function svAiGenerate() {
    var d = svVisitData(svOpenId);
    var idx = svAiPanel.photoIdx;
    if (!d || idx < 0 || svAiPanel.busy) return;
    var photos = Array.isArray(d.photos) ? d.photos : [];
    var photo = photos[idx];
    if (!photo || !photo.url || photo.kind === "video") return;
    var cfg = svAiConfig();
    if (!cfg.url) {
      svAiPanel.status = "AI Preview is not switched on yet. The office still has to connect it (worker URL missing).";
      renderSiteVisitDetail();
      return;
    }
    var prompt = svAiBuildPrompt(svAiPanel.preset, svAiPanel.custom);
    var presetKey = svAiPanel.preset || "custom";
    var visitId = svOpenId;
    svAiPanel.busy = true;
    svAiPanel.status = "Creating the preview, this can take up to a minute...";
    svAiPanel.result = null;
    renderSiteVisitDetail();
    svAiPhotoBase64(photo.url).then(function (b64) {
      var payload = { imageUrl: photo.url, prompt: prompt };
      if (b64) payload.imageBase64 = b64;
      return fetch(cfg.url, { method: "POST", mode: "cors",
        headers: { "Content-Type": "application/json", "X-Preview-Secret": cfg.secret },
        body: JSON.stringify(payload) });
    }).then(function (r) { return r.json(); }).then(function (out) {
      if (!out || !out.ok || !out.imageBase64) throw new Error((out && out.error) || "The AI did not return an image.");
      return svUploadOneVisitPhoto({ filename: "ai-preview-" + Date.now() + ".png", mimeType: out.mimeType || "image/png", data: out.imageBase64 });
    }).then(function (url) {
      if (!url) throw new Error("The preview image could not be saved.");
      var entry = { url: url, preset: presetKey, prompt: prompt, createdAt: new Date().toISOString(), createdBy: me ? (me.email || "") : "" };
      return svAiSavePreview(idx, entry).then(function (ok) {
        if (!ok) throw new Error("The preview could not be saved to the visit.");
        svAiPanel.result = { photoIdx: idx, entry: entry };
        svAiPanel.status = "Preview saved on this photo. Send it to the customer below.";
        logActivity("Created an AI preview on a site visit photo");
      });
    }).catch(function (e) {
      svAiPanel.status = "Could not create the preview: " + (e.message || e);
    }).then(function () {
      svAiPanel.busy = false;
      if (svOpenId === visitId) renderSiteVisitDetail();
    });
  }
  function svAiSendText(d, entry) {
    var first = String(d.customerName || "").trim().split(/\s+/)[0];
    var pr = svAiPreset(entry.preset);
    var lines = [];
    lines.push(first ? "Hi " + first + "," : "Hi,");
    lines.push("");
    lines.push("Here is a preview of how your yard could look after the work" + (pr ? " (" + pr.label.toLowerCase() + ")" : "") + ":");
    lines.push(entry.url);
    lines.push("");
    lines.push("This is an AI preview to show the idea; the exact scope is confirmed on your quote.");
    lines.push("");
    lines.push("Thank you,");
    lines.push("PrimeGuard Preservation LLC, (305) 930-1922");
    return lines.join("\n");
  }
  function svAiRecordSend(via, to) {
    if (!svOpenId) return;
    db.collection("site_visits").doc(svOpenId).update({
      previewSentAt: firebase.firestore.FieldValue.serverTimestamp(),
      previewSentVia: via,
      previewSentTo: to || "",
      updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    }).catch(function () { /* the send already opened in the staff app; the stamp is best-effort */ });
    logActivity("Sent a site visit AI preview by " + via);
  }
  function svAiPreviewEntry(photoIdx, prevIdx) {
    // prevIdx -1 is the just-generated preview still riding in
    // panel state; the snapshot puts it on the doc a moment
    // later and the saved list takes over (deduped by URL in
    // svAiPhotoHtml, so it never renders twice).
    if (prevIdx === -1) return (svAiPanel.result && svAiPanel.result.photoIdx === photoIdx) ? svAiPanel.result.entry : null;
    var d = svVisitData(svOpenId); if (!d) return null;
    var photos = Array.isArray(d.photos) ? d.photos : [];
    var p = photos[photoIdx];
    var list = p && Array.isArray(p.aiPreviews) ? p.aiPreviews : [];
    return list[prevIdx] || null;
  }
  function svAiSend(channel, photoIdx, prevIdx, statusEl) {
    var d = svVisitData(svOpenId); if (!d) return;
    var leadRec = svLinkedLead(d);
    var entry = svAiPreviewEntry(photoIdx, prevIdx);
    if (!entry || !entry.url) { if (statusEl) statusEl.textContent = "That preview is not available anymore."; return; }
    if (channel === "email") {
      var email = svAiCustomerEmail(d, leadRec);
      if (!email) { if (statusEl) statusEl.textContent = "No customer email on file for this visit, so Email is off."; return; }
      svAiRecordSend("email", email);
      window.location.href = "mailto:" + email + "?subject=" + encodeURIComponent("Your PrimeGuard yard preview") + "&body=" + encodeURIComponent(svAiSendText(d, entry));
      return;
    }
    if (channel === "text") {
      var phone = svAiCustomerPhone(d, leadRec);
      if (!phone) { if (statusEl) statusEl.textContent = "No customer phone on file for this visit, so Text is off."; return; }
      var digits = String(phone).replace(/\D+/g, "");
      if (digits.length === 10) digits = "1" + digits;
      svAiRecordSend("text", phone);
      window.location.href = "sms:+" + digits + "?&body=" + encodeURIComponent(svAiSendText(d, entry));
      return;
    }
    if (channel === "copy") {
      function done() {
        svAiRecordSend("copy", "");
        if (statusEl) statusEl.textContent = "Preview link copied. Paste it into any message to the customer.";
      }
      function fallback() {
        if (statusEl) statusEl.textContent = "Copy did not work here. The preview link is: " + entry.url;
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(entry.url).then(done).catch(fallback);
      } else fallback();
    }
  }
  function svAiPairHtml(photo, entry, photoIdx, prevIdx) {
    var pr = svAiPreset(entry.preset);
    var label = pr ? pr.label : (entry.preset === "custom" ? "Custom" : entry.preset || "Preview");
    var whenTxt = entry.createdAt ? svAiWhenText(entry.createdAt) : "";
    return '<div class="sv-ai-pair" style="margin-top:12px;border-top:1px solid var(--line);padding-top:12px">' +
      '<p style="margin:0 0 8px;font-weight:600">AI preview: ' + esc(label) +
      (whenTxt ? ' <span class="sr-faint" style="font-weight:400">' + esc(whenTxt) + (entry.createdBy ? " · " + esc(entry.createdBy) : "") + "</span>" : "") + "</p>" +
      '<div style="position:relative;border-radius:10px;overflow:hidden;background:#111">' +
      '<img src="' + esc(entry.url) + '" alt="AI preview of the finished work" loading="lazy" style="width:100%;height:230px;object-fit:cover;display:block">' +
      '<img src="' + esc(photo.url) + '" alt="Original site photo" data-svaibefore="1" style="position:absolute;left:0;top:0;width:100%;height:230px;object-fit:cover;clip-path:inset(0 50% 0 0)">' +
      '<span style="position:absolute;left:8px;top:8px;background:rgba(0,0,0,.65);color:#fff;border-radius:980px;padding:2px 10px;font-size:.72rem;font-weight:700">Before</span>' +
      '<span style="position:absolute;right:8px;top:8px;background:#1e7d46;color:#fff;border-radius:980px;padding:2px 10px;font-size:.72rem;font-weight:700">After</span>' +
      "</div>" +
      '<label class="sr-faint" style="display:block;margin-top:6px">Slide to compare before and after' +
      '<input type="range" min="0" max="100" value="50" data-svaicompare="1" style="width:100%"></label>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px">' +
      '<button type="button" class="btn btn-gold btn-sm" data-svaisend="email" data-svaip="' + photoIdx + '" data-svaiv="' + prevIdx + '">Email</button>' +
      '<button type="button" class="btn btn-gold btn-sm" data-svaisend="text" data-svaip="' + photoIdx + '" data-svaiv="' + prevIdx + '">Text</button>' +
      '<button type="button" class="btn btn-ghost btn-sm" data-svaisend="copy" data-svaip="' + photoIdx + '" data-svaiv="' + prevIdx + '">Copy link</button>' +
      '<a class="btn btn-ghost btn-sm" href="' + esc(entry.url) + '" download target="_blank" rel="noopener">Download</a>' +
      "</div>" +
      '<p class="sr-faint" data-svaisendstatus="1" style="margin:6px 0 0"></p>' +
      "</div>";
  }
  function svAiPhotoHtml(p, idx, d, leadRec) {
    var list = Array.isArray(p.aiPreviews) ? p.aiPreviews : [];
    var open = svAiPanel.photoIdx === idx;
    var html = '<div style="margin-top:12px;border-top:1px solid var(--line);padding-top:10px">' +
      '<button type="button" class="btn btn-ghost btn-sm" data-svaiopen="' + idx + '">' +
      (open ? "Close AI Preview" : "&#10024; AI Preview") + (list.length ? " (" + list.length + ")" : "") + "</button>";
    if (d.previewSentAt) {
      html += ' <span class="sr-faint">Preview sent ' + esc(svAiWhenText(d.previewSentAt)) +
        (d.previewSentVia ? " by " + esc(d.previewSentVia) : "") +
        (d.previewSentTo ? " to " + esc(d.previewSentTo) : "") + "</span>";
    }
    if (open) {
      html += '<div style="margin-top:10px">' +
        '<p style="margin:0 0 8px;font-weight:600">Show the finished result</p>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
        SV_AI_PRESETS.map(function (pr) {
          var on = svAiPanel.preset === pr.key;
          return '<button type="button" class="btn ' + (on ? "btn-gold" : "btn-ghost") + ' btn-sm" data-svaipreset="' + pr.key + '">' + esc(pr.label) + "</button>";
        }).join("") + "</div>" +
        '<label style="display:block;margin-top:10px;font-weight:600">Or describe the change' +
        '<textarea data-svaicustom="' + idx + '" rows="2" placeholder="For example: add a stone border and two palm trees by the pool" style="display:block;width:100%;box-sizing:border-box;margin-top:6px;font:inherit;font-size:16px;line-height:1.4;padding:12px;border-radius:10px;border:1px solid var(--line);background:rgba(127,127,127,.08);color:inherit">' + esc(svAiPanel.custom) + "</textarea></label>" +
        '<button type="button" class="btn btn-gold" data-svaigenerate="' + idx + '" style="width:100%;margin-top:8px;padding:12px"' + (svAiPanel.busy ? " disabled" : "") + ">" +
        (svAiPanel.busy ? "Creating the preview..." : "Generate preview") + "</button>" +
        '<p class="sr-faint" data-svaistatus="' + idx + '" style="margin:6px 0 0">' + esc(svAiPanel.status || "") + "</p>" +
        "</div>";
      if (svAiPanel.result && svAiPanel.result.photoIdx === idx) html += svAiPairHtml(p, svAiPanel.result.entry, idx, -1);
    }
    list.forEach(function (entry, v) {
      if (!entry || !entry.url) return;
      if (svAiPanel.result && svAiPanel.result.photoIdx === idx && svAiPanel.result.entry.url === entry.url) return; // just generated; shown above
      html += svAiPairHtml(p, entry, idx, v);
    });
    return html + "</div>";
  }

  /* ================= Site Visits: AI before/after video (v161, Dec 25, 2026) =================
     Edwin's follow-on to AI Preview: once a visit has AI
     previews, a "Make video" action in the visit detail assembles
     a short vertical (9:16) before/after video for the customer:
     each photo with a preview shows the original, wipes or
     crossfades into its AI version, holds, and the video ends on
     the PrimeGuard end card (palms logo, the tagline, the office
     phone, the website). The shot list (storyboard) is generated
     in the dashboard and saved on the visit doc as
     aiVideoStoryboard, so the plan is on the record whether or
     not the render has run yet. The finished MP4 is saved onto
     the visit through the exact v157 video path
     (svUploadOneVisitVideo, the doc-upload pattern into
     "site-visit-videos") as a kind:"video" photos entry flagged
     aiVideo, with aiVideoUrl mirrored on the doc, and it gets the
     same send treatment as the previews (Email / Text / WhatsApp /
     Copy link / Download), stamping aiVideoSentAt/Via/To.
     Rendering is client-side ffmpeg.wasm, loaded lazily only when
     Make video is tapped, never in the main bundle. */
  // TODO(wiring): ffmpeg.wasm CDN URLs, loaded lazily by the
  // render step when it is built (see svAiRenderVideo). UMD build
  // plus its core JS and WASM, e.g. the @ffmpeg/ffmpeg@0.12.x and
  // @ffmpeg/core@0.12.x dist files on unpkg or jsdelivr.
  var SV_VIDEO_FFMPEG_UMD_URL = "";
  var SV_VIDEO_FFMPEG_CORE_URL = "";
  var SV_VIDEO_FFMPEG_WASM_URL = "";
  // The palms logo the end card draws, the same hosted asset the
  // Books branded PDFs use.
  var SV_AI_ENDCARD_LOGO_URL = "https://primeguard-books.web.app/assets/primeguard-logo.png";
  var svAiVideo = { busy: false, status: "" };
  function svAiBuildStoryboard(d) {
    // Pure: visit doc in, storyboard out (null when no photo has
    // a preview yet). One shot per saved AI preview, in photo
    // order; transitions alternate wipe / crossfade so the plan
    // uses both, starting with a wipe.
    var photos = Array.isArray(d.photos) ? d.photos : [];
    var shots = [];
    photos.forEach(function (p, idx) {
      if (!p || p.kind === "video" || !p.url) return;
      var list = Array.isArray(p.aiPreviews) ? p.aiPreviews : [];
      list.forEach(function (entry) {
        if (!entry || !entry.url) return;
        shots.push({
          photoIndex: idx,
          beforeUrl: p.url,
          afterUrl: entry.url,
          preset: entry.preset || "",
          transition: shots.length % 2 === 0 ? "wipe" : "crossfade",
          beforeHoldSec: 1.2,
          transitionSec: 0.8,
          afterHoldSec: 1.4
        });
      });
    });
    if (!shots.length) return null;
    return {
      version: 1,
      createdAt: new Date().toISOString(),
      createdBy: me ? (me.email || "") : "",
      format: { width: 1080, height: 1920, fps: 30, orientation: "vertical-9:16" },
      shots: shots,
      endCard: {
        logoUrl: SV_AI_ENDCARD_LOGO_URL,
        tagline: "We design it. We build it. We maintain it.",
        phone: "(305) 930-1922",
        website: "primeguardmia.com",
        holdSec: 2.5
      }
    };
  }
  function svAiSaveStoryboard(sb) {
    if (!svOpenId) return Promise.resolve(false);
    return db.collection("site_visits").doc(svOpenId).update({
      aiVideoStoryboard: sb,
      updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    }).then(function () { return true; });
  }
  /* STUB (v161 staging): the ffmpeg.wasm encode step is NOT built
     in this pass, deliberately. The storyboard svAiBuildStoryboard
     produces is the contract. When this is wired, this function
     will:
       1. lazy-load the ffmpeg.wasm UMD script plus core JS/WASM
          from SV_VIDEO_FFMPEG_*_URL (config above), only on tap;
       2. fetch each shot's before and after images, letterbox
          them onto 1080x1920 canvases (dark backdrop, image
          centered, never cropped), and write them as PNG inputs;
       3. build one segment per shot: before image held for
          beforeHoldSec, an xfade (wipeleft for "wipe", fade for
          "crossfade") of transitionSec into the after image, held
          for afterHoldSec; concat the segments and the end card
          (palms logo, tagline, phone and website drawn on a
          1080x1920 canvas, held for endCard.holdSec);
       4. encode with libx264, pix_fmt yuv420p, +faststart so the
          MP4 plays on phones, and resolve a File named
          "primeguard-before-after.mp4" for svUploadOneVisitVideo.
     Until then it rejects with the message below, and Make video
     stops after saving the storyboard, saying exactly that. */
  function svAiRenderVideo(sb) {
    return Promise.reject(new Error("The video renderer is not wired yet in this staging build (the ffmpeg.wasm encode step is still to come)."));
  }
  function svAiSaveVideoEntry(visitId, url, sb) {
    var d = svVisitData(visitId); if (!d) return Promise.resolve(false);
    var entry = {
      id: "p" + Date.now() + Math.floor(Math.random() * 100000),
      url: url, kind: "video", tag: "after", note: "AI before/after video",
      by: me ? (me.email || "") : "", at: new Date().toISOString(), aiVideo: true
    };
    var photos = (Array.isArray(d.photos) ? d.photos : []).concat([entry]);
    return db.collection("site_visits").doc(visitId).update({
      photos: photos, aiVideoUrl: url,
      updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    }).then(function () { return true; });
  }
  function svAiMakeVideo() {
    var d = svVisitData(svOpenId);
    if (!d || !svOpenId || svAiVideo.busy) return;
    var sb = svAiBuildStoryboard(d);
    if (!sb) {
      svAiVideo.status = "Create an AI preview on a photo first; the video is built from previews.";
      renderSiteVisitDetail();
      return;
    }
    var visitId = svOpenId;
    svAiVideo.busy = true;
    svAiVideo.status = "Saving the video plan...";
    renderSiteVisitDetail();
    svAiSaveStoryboard(sb).then(function () {
      svAiVideo.status = "Plan saved. Rendering the video...";
      if (svOpenId === visitId) renderSiteVisitDetail();
      return svAiRenderVideo(sb);
    }).then(function (file) {
      return svUploadOneVisitVideo(file).then(function (url) {
        if (!url) throw new Error("The finished video could not be uploaded.");
        return svAiSaveVideoEntry(visitId, url, sb).then(function (ok) {
          if (!ok) throw new Error("The finished video could not be saved to the visit.");
          svAiVideo.status = "Video saved on this visit. Send it to the customer below.";
          logActivity("Created an AI before/after video on a site visit");
        });
      });
    }).catch(function (e) {
      svAiVideo.status = "Video plan saved (" + sb.shots.length + " shot" + (sb.shots.length === 1 ? "" : "s") + "). " + (e.message || e);
    }).then(function () {
      svAiVideo.busy = false;
      if (svOpenId === visitId) renderSiteVisitDetail();
    });
  }
  function svAiVideoSendText(d) {
    var first = String(d.customerName || "").trim().split(/\s+/)[0];
    var lines = [];
    lines.push(first ? "Hi " + first + "," : "Hi,");
    lines.push("");
    lines.push("Here is a short before and after video of your yard, so you can see the finished result:");
    lines.push(d.aiVideoUrl);
    lines.push("");
    lines.push("The previews are AI, to show the idea; the exact scope is confirmed on your quote.");
    lines.push("");
    lines.push("Thank you,");
    lines.push("PrimeGuard Preservation LLC, (305) 930-1922");
    return lines.join("\n");
  }
  function svAiRecordVideoSend(via, to) {
    if (!svOpenId) return;
    db.collection("site_visits").doc(svOpenId).update({
      aiVideoSentAt: firebase.firestore.FieldValue.serverTimestamp(),
      aiVideoSentVia: via,
      aiVideoSentTo: to || "",
      updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    }).catch(function () { /* the send already opened in the staff app; the stamp is best-effort */ });
    logActivity("Sent a site visit AI video by " + via);
  }
  function svAiVideoSend(channel, statusEl) {
    var d = svVisitData(svOpenId); if (!d || !d.aiVideoUrl) return;
    var leadRec = svLinkedLead(d);
    if (channel === "email") {
      var email = svAiCustomerEmail(d, leadRec);
      if (!email) { if (statusEl) statusEl.textContent = "No customer email on file for this visit, so Email is off."; return; }
      svAiRecordVideoSend("email", email);
      window.location.href = "mailto:" + email + "?subject=" + encodeURIComponent("Your PrimeGuard before and after video") + "&body=" + encodeURIComponent(svAiVideoSendText(d));
      return;
    }
    if (channel === "text") {
      var phone = svAiCustomerPhone(d, leadRec);
      if (!phone) { if (statusEl) statusEl.textContent = "No customer phone on file for this visit, so Text is off."; return; }
      var digits = String(phone).replace(/\D+/g, "");
      if (digits.length === 10) digits = "1" + digits;
      svAiRecordVideoSend("text", phone);
      window.location.href = "sms:+" + digits + "?&body=" + encodeURIComponent(svAiVideoSendText(d));
      return;
    }
    if (channel === "whatsapp") {
      var phone2 = svAiCustomerPhone(d, leadRec);
      var digits2 = String(phone2).replace(/\D+/g, "");
      if (digits2.length === 10) digits2 = "1" + digits2;
      svAiRecordVideoSend("whatsapp", phone2);
      window.open("https://wa.me/" + digits2 + "?text=" + encodeURIComponent(svAiVideoSendText(d)), "_blank");
      return;
    }
    if (channel === "copy") {
      function done() {
        svAiRecordVideoSend("copy", "");
        if (statusEl) statusEl.textContent = "Video link copied. Paste it into any message to the customer.";
      }
      function fallback() {
        if (statusEl) statusEl.textContent = "Copy did not work here. The video link is: " + d.aiVideoUrl;
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(d.aiVideoUrl).then(done).catch(fallback);
      } else fallback();
    }
  }
  function svAiVideoHtml(d) {
    var photos = Array.isArray(d.photos) ? d.photos : [];
    var previewCount = 0;
    photos.forEach(function (p) {
      if (p && Array.isArray(p.aiPreviews)) previewCount += p.aiPreviews.filter(function (e) { return e && e.url; }).length;
    });
    if (!previewCount && !d.aiVideoUrl) return "";
    var sb = d.aiVideoStoryboard;
    var html = '<div class="sr-card" style="margin-bottom:18px"><h4>Before / after video</h4>';
    if (previewCount) {
      html += '<p class="sr-faint" style="margin:2px 0 10px">Assemble a short vertical (9:16) video: each photo, then a wipe into its AI preview, ending on the PrimeGuard card. Made for texting and social.</p>' +
        '<button type="button" class="btn btn-gold" data-svaimakevideo="1" style="padding:12px 18px;font-weight:700"' + (svAiVideo.busy ? " disabled" : "") + ">" +
        (svAiVideo.busy ? "Working..." : (d.aiVideoUrl ? "Remake the video" : "Make video")) + "</button>";
    }
    if (svAiVideo.status) html += '<p class="sr-faint" data-svaivideostatus="1" style="margin:8px 0 0">' + esc(svAiVideo.status) + "</p>";
    if (sb && Array.isArray(sb.shots) && sb.shots.length) {
      html += '<p class="sr-faint" style="margin:8px 0 0">Video plan saved: ' + sb.shots.length + " shot" + (sb.shots.length === 1 ? "" : "s") + " · vertical 9:16" +
        (sb.createdAt ? " · " + esc(svAiWhenText(sb.createdAt)) : "") + "</p>";
    }
    if (d.aiVideoUrl) {
      html += '<p style="margin:12px 0 0"><a href="' + esc(d.aiVideoUrl) + '" target="_blank" rel="noopener" style="font-weight:700">&#9654; Watch the before / after video</a></p>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">' +
        '<button type="button" class="btn btn-gold btn-sm" data-svaivideosend="email">Email</button>' +
        '<button type="button" class="btn btn-gold btn-sm" data-svaivideosend="text">Text</button>' +
        '<button type="button" class="btn btn-gold btn-sm" data-svaivideosend="whatsapp">WhatsApp</button>' +
        '<button type="button" class="btn btn-ghost btn-sm" data-svaivideosend="copy">Copy link</button>' +
        '<a class="btn btn-ghost btn-sm" href="' + esc(d.aiVideoUrl) + '" download target="_blank" rel="noopener">Download</a></div>' +
        '<p class="sr-faint" data-svaivsendstatus="1" style="margin:6px 0 0">' +
        (d.aiVideoSentAt ? "Video sent " + esc(svAiWhenText(d.aiVideoSentAt)) + (d.aiVideoSentVia ? " by " + esc(d.aiVideoSentVia) : "") + (d.aiVideoSentTo ? " to " + esc(d.aiVideoSentTo) : "") : "") + "</p>";
    }
    return html + "</div>";
  }

  /* ================= /Site Visits ================= */



})();

// ---------- Calendar: month + agenda on the PrimeGuard Google calendar ----------
// Transport (rebuilt Oct 19, 2026): NO browser-side Google sign-in.
// The previous version used a GIS token client whose token lived only in
// memory, so every visit to this tab forced the full interactive Google
// connect flow (prompt: "consent") and the connection never persisted,
// which is exactly what Edwin reported as "the calendar doesn't work".
// All reads and writes now go through the PrimeGuard Lead Capture Apps
// Script (the same /exec endpoint config.js already exposes for photo
// uploads); its CalendarApi.gs handlers use CalendarApp server-side
// against the PrimeGuard calendar, and stamp every created/updated
// event with popup reminders 12 hours and 1 hour before. The Firebase
// sign-in the rest of the admin uses is untouched.
(function () {
  var grid = document.getElementById("cal2-grid");
  if (!grid) return;
  var ENDPOINT = (window.SITE_CONFIG && (window.SITE_CONFIG.photoEndpoint || window.SITE_CONFIG.leadEndpoint)) || "";
  var CAL_API_KEY = ""; // optional shared key; must match Script Property PG_CAL_KEY when that is set
  var COLORS = { "1": "#7986cb", "2": "#33b679", "3": "#8e24aa", "4": "#e67c73", "5": "#f6bf26", "6": "#f4511e", "7": "#039be5", "8": "#616161", "9": "#3f51b5", "10": "#188038", "11": "#d50000" };
  function inferEvColor(ev) {
    var t = ((ev && ev.summary) || "") + " " + ((ev && ev.description) || "");
    t = t.toLowerCase();
    if (/estimat|evaluat|walkthrough|walk-through|site visit/.test(t)) return "#8e24aa";
    if (/pressure|power wash|driveway wash/.test(t)) return "#039be5";
    if (/junk|haul|debris removal/.test(t)) return "#f6bf26";
    if (/lawn|mow|grass|yard|landscap/.test(t)) return "#188038";
    if (/maintenance|handyman|repair|install|cleaning|cleanout|make-ready|make ready/.test(t)) return "#f4511e";
    return "#616161";
  }
  function evColor(ev) { return COLORS[ev.colorId] || inferEvColor(ev); }
  var MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  var DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  var now = new Date();
  var viewY = now.getFullYear(), viewM = now.getMonth();
  var events = []; // backend events covering the grid window + the next 45 days
  var started = false, loading = false, loadError = null;
  var editingId = null, detailEv = null, selDay = null;
  var calView = "month", weekAnchor = new Date(), agendaOpen = false;
  var fromExternal = false; // editor was opened via window.openApptEditor (another admin section)

  function $(id) { return document.getElementById(id); }
  function status(t) { var s = $("cal2-status"); if (s) s.textContent = t; }
  function pad(n) { return String(n).padStart(2, "0"); }
  function dayKey(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  // ---- Backend transport (Apps Script exec endpoint, same lane as photo uploads) ----
  function calApi(payload) {
    if (!ENDPOINT) return Promise.reject(new Error("Calendar backend is not configured: config.js has no photoEndpoint/leadEndpoint."));
    var body = {};
    Object.keys(payload).forEach(function (k) { body[k] = payload[k]; });
    if (CAL_API_KEY) body.key = CAL_API_KEY;
    return fetch(ENDPOINT, {
      method: "POST", mode: "cors",
      headers: { "Content-Type": "text/plain" },
      body: JSON.stringify(body),
    }).then(function (r) { return r.json(); }).then(function (out) {
      if (!out || out.ok !== true) {
        throw new Error((out && out.error) || "The calendar backend answered without an ok flag.");
      }
      return out;
    });
  }
  function calList(fromIso, toIso) {
    var attempt = function () { return calApi({ type: "cal-list", from: fromIso, to: toIso }); };
    // One retry: Apps Script cold starts occasionally drop the first hit.
    return attempt().catch(function () { return attempt(); });
  }

  // ---- Data ----
  function gridWindow() {
    var first = new Date(viewY, viewM, 1);
    var start = new Date(first); start.setDate(1 - first.getDay());
    var end = new Date(start); end.setDate(start.getDate() + 42);
    return { start: start, end: end };
  }
  function loadWindow() {
    // Union of the visible month grid and the agenda horizon (today + 45d),
    // so both views render from a single fetch.
    var w = gridWindow();
    var today = new Date(); today.setHours(0, 0, 0, 0);
    var agendaEnd = new Date(today); agendaEnd.setDate(agendaEnd.getDate() + 45);
    var wkS = weekStartOf(weekAnchor);
    var wkE = new Date(wkS); wkE.setDate(wkS.getDate() + 7);
    var st = w.start < today ? w.start : today; if (wkS < st) st = wkS;
    var en = w.end > agendaEnd ? w.end : agendaEnd; if (wkE > en) en = wkE;
    return { start: st, end: en };
  }
  function loadEvents() {
    if (loading) return;
    loading = true; loadError = null;
    renderState();
    status("Loading appointments...");
    var w = loadWindow();
    calList(w.start.toISOString(), w.end.toISOString()).then(function (out) {
      events = out.events || [];
      loading = false;
      renderState();
      render();
      status("Tap a day to see its hours. Tap an hour to add an appointment at that time. Everything saves to the real PrimeGuard Google calendar.");
    }).catch(function (e) {
      events = [];
      loading = false;
      loadError = (e && e.message) ? e.message : "The calendar backend did not answer.";
      renderState();
      render();
      status("The calendar did not load. Use Try again above; if it keeps failing, the Apps Script calendar API may need redeploying.");
    });
  }
  function evDay(ev) {
    if (ev.start && ev.start.date) return ev.start.date; // all-day
    if (ev.start && ev.start.dateTime) return ev.start.dateTime.slice(0, 10);
    return "";
  }
  function evStart(ev) {
    if (ev.start && ev.start.dateTime) return new Date(ev.start.dateTime);
    if (ev.start && ev.start.date) return new Date(ev.start.date + "T00:00:00");
    return null;
  }
  function evTime(ev) {
    if (!ev.start || !ev.start.dateTime) return "All day";
    return evTimeStr(new Date(ev.start.dateTime));
  }
  function evTimeStr(d) {
    var h = d.getHours(), m = d.getMinutes(), ap = h >= 12 ? "PM" : "AM";
    h = h % 12; if (h === 0) h = 12;
    return h + (m ? ":" + pad(m) : "") + " " + ap;
  }
  function weekStartOf(d) {
    var x = new Date(d); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() - x.getDay());
    return x;
  }
  function evRangeLabel(ev) {
    if (!ev.start || !ev.start.dateTime) return "All day";
    var a = evTimeStr(new Date(ev.start.dateTime));
    if (!ev.end || !ev.end.dateTime) return a;
    return a + " to " + evTimeStr(new Date(ev.end.dateTime));
  }
  function evDurLabel(ev) {
    if (!ev.start || !ev.start.dateTime || !ev.end || !ev.end.dateTime) return "";
    var mins = Math.round((new Date(ev.end.dateTime) - new Date(ev.start.dateTime)) / 60000);
    if (mins <= 0) return "";
    if (mins < 60) return mins + "m";
    var h = mins / 60;
    return (Math.round(h * 10) / 10).toString().replace(/\.0$/, "") + "h";
  }
  function hourLabel(h) {
    var ap = h >= 12 ? "PM" : "AM"; var hh = h % 12; if (hh === 0) hh = 12;
    return hh + " " + ap;
  }
  function evWhenLabel(ev) {
    var d = evStart(ev);
    if (!d) return "";
    var s = DAYS[d.getDay()] + ", " + MONTHS[d.getMonth()].slice(0, 3) + " " + d.getDate();
    if (ev.start && ev.start.date) return s + " · All day";
    s += " · " + evTime(ev);
    if (ev.end && ev.end.dateTime) s += " to " + evTimeStr(new Date(ev.end.dateTime));
    return s;
  }
  function findEv(id) {
    var hit = events.filter(function (x) { return x.id === id; });
    return hit.length ? hit[0] : null;
  }

  // ---- Load / error banner (never a silent blank) ----
  function renderState() {
    var b = $("cal2-banner");
    if (!b) return;
    if (loading) {
      b.className = "cal2-banner loading";
      b.textContent = "Loading appointments from the PrimeGuard calendar...";
      return;
    }
    if (loadError) {
      b.className = "cal2-banner error";
      b.innerHTML = "<span><strong>Calendar did not load.</strong> " + esc(loadError) + "</span>" +
        '<button type="button" class="btn btn-gold btn-sm" id="cal2-retry">Try again</button>';
      $("cal2-retry").addEventListener("click", loadEvents);
      return;
    }
    b.className = "cal2-banner hidden";
    b.innerHTML = "";
  }

  // ---- Render ----
  function render() {
    var wrapEl = $("cal2-wrap");
    if (wrapEl) wrapEl.classList.toggle("view-week", calView === "week");
    if (calView === "week") {
      var ws0 = weekStartOf(weekAnchor), we0 = new Date(ws0); we0.setDate(ws0.getDate() + 6);
      $("cal2-title").textContent = MONTHS[ws0.getMonth()].slice(0, 3) + " " + ws0.getDate() +
        (ws0.getMonth() === we0.getMonth() ? " \u2013 " + we0.getDate() : " \u2013 " + MONTHS[we0.getMonth()].slice(0, 3) + " " + we0.getDate()) + ", " + we0.getFullYear();
    } else {
      $("cal2-title").textContent = MONTHS[viewM] + " " + viewY;
    }
    var w = gridWindow();
    var byDay = {};
    events.forEach(function (ev) {
      var k = evDay(ev);
      if (!byDay[k]) byDay[k] = [];
      byDay[k].push(ev);
    });
    var todayK = dayKey(new Date());
    var html = "";
    for (var i = 0; i < 42; i++) {
      var d = new Date(w.start); d.setDate(w.start.getDate() + i);
      var k = dayKey(d);
      var list = byDay[k] || [];
      html += '<div class="cal2-cell' + (d.getMonth() !== viewM ? " dim" : "") + (k === todayK ? " today" : "") + (k === selDay ? " sel" : "") + '" data-day="' + k + '">' +
        '<span class="cal2-dnum">' + d.getDate() + "</span>";
      list.slice(0, 3).forEach(function (ev) {
        var c = evColor(ev);
        html += '<span class="cal2-ev" data-ev="' + esc(ev.id) + '" style="background:' + c + '">' + esc(evTime(ev)) + " " + esc(ev.summary || "(no title)") + "</span>";
      });
      if (list.length > 3) html += '<div class="cal2-more">+ ' + (list.length - 3) + " more below</div>";
      html += "</div>";
    }
    grid.innerHTML = html;
    grid.querySelectorAll(".cal2-cell").forEach(function (cell) {
      cell.addEventListener("click", function (e) {
        if (e.target.classList.contains("cal2-ev")) return;
        selDay = cell.getAttribute("data-day");
        render();
        renderDayList(selDay);
      });
    });
    grid.querySelectorAll(".cal2-ev").forEach(function (chip) {
      chip.addEventListener("click", function (e) {
        e.stopPropagation();
        var ev = findEv(chip.getAttribute("data-ev"));
        if (ev) openDetail(ev);
      });
    });
    if (calView === "week") renderWeek();
    renderAgenda();
  }
  function evButtonHtml(ev) {
    var c = evColor(ev);
    return '<button type="button" class="cal2-dayitem" data-ev="' + esc(ev.id) + '"><span><i style="display:inline-block;width:10px;height:10px;border-radius:3px;background:' + c + ';margin-right:8px"></i>' + esc(ev.summary || "(no title)") + (ev.location ? ' <span style="opacity:.7">· ' + esc(ev.location) + "</span>" : "") + '</span><span style="opacity:.8;white-space:nowrap">' + esc(evWhenLabel(ev)) + (evDurLabel(ev) ? " \u00b7 " + esc(evDurLabel(ev)) : "") + "</span></button>";
  }
  function bindEvButtons(scope) {
    scope.querySelectorAll(".cal2-dayitem").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var ev = findEv(btn.getAttribute("data-ev"));
        if (ev) openDetail(ev);
      });
    });
  }
  function renderAgenda() {
    var box = $("cal2-agenda");
    if (!box) return;
    var t0 = new Date(); t0.setHours(0, 0, 0, 0);
    var allUp = events.filter(function (ev) {
      var s = evStart(ev);
      return s && s >= t0;
    }).sort(function (a, b) { return evStart(a) - evStart(b); });
    var cntEl = $("cal2-agenda-count");
    if (cntEl) cntEl.textContent = allUp.length ? allUp.length + " coming up" : "";
    var up = allUp.slice(0, 8);
    if (!up.length) {
      box.innerHTML = '<p class="sub" style="margin:6px 0 0">Nothing coming up in the next 45 days. Use + Add appointment to schedule the next visit.</p>';
      return;
    }
    box.innerHTML = up.map(evButtonHtml).join("");
    bindEvButtons(box);
  }
  function renderDayList(k) {
    var box = $("cal2-daylist");
    var list = events.filter(function (ev) { return evDay(ev) === k; });
    list.sort(function (a, b) { return (evStart(a) || 0) - (evStart(b) || 0); });
    var parts = k.split("-");
    var label = MONTHS[Number(parts[1]) - 1] + " " + Number(parts[2]) + ", " + parts[0];
    var allDay = list.filter(function (ev) { return ev.start && ev.start.date; });
    var timed = list.filter(function (ev) { return ev.start && ev.start.dateTime; });
    var html = '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin:16px 0 4px"><h4 style="margin:0">' + esc(label) + '</h4><button type="button" class="btn btn-gold btn-sm" id="cal2-day-add">+ Add appointment</button></div>';
    if (!list.length) html += '<p class="sub" style="margin:4px 0 8px">No appointments this day. Tap any hour to add one.</p>';
    allDay.forEach(function (ev) { html += evButtonHtml(ev); });
    function hourItem(ev) {
      var c = evColor(ev);
      var dur = evDurLabel(ev);
      return '<button type="button" class="cal2-dayitem" data-ev="' + esc(ev.id) + '" style="margin-top:0;margin-bottom:6px"><span><i style="display:inline-block;width:10px;height:10px;border-radius:3px;background:' + c + ';margin-right:8px"></i>' + esc(ev.summary || "(no title)") + (ev.location ? ' <span style="opacity:.7">\u00b7 ' + esc(ev.location) + "</span>" : "") + '</span><span style="opacity:.8;white-space:nowrap">' + esc(evRangeLabel(ev)) + (dur ? " \u00b7 " + esc(dur) : "") + "</span></button>";
    }
    for (var h = 6; h <= 20; h++) {
      var inHour = timed.filter(function (ev) { return new Date(ev.start.dateTime).getHours() === h; });
      html += '<div class="cal2-hourrow" data-hour="' + h + '"><div class="cal2-hourlab">' + hourLabel(h) + '</div><div class="cal2-hourslot">' +
        (inHour.length ? inHour.map(hourItem).join("") : '<div class="cal2-hourhint">Tap to add</div>') +
        "</div></div>";
    }
    var outside = timed.filter(function (ev) { var hh = new Date(ev.start.dateTime).getHours(); return hh < 6 || hh > 20; });
    if (outside.length) {
      html += '<h5 style="margin:12px 0 2px">Also this day</h5>';
      outside.forEach(function (ev) { html += evButtonHtml(ev); });
    }
    box.innerHTML = html;
    $("cal2-day-add").addEventListener("click", function () { openEditor(null, k); });
    box.querySelectorAll(".cal2-hourrow").forEach(function (row) {
      row.addEventListener("click", function (e) {
        if (e.target && e.target.closest && e.target.closest("[data-ev]")) return;
        openEditor(null, k, Number(row.getAttribute("data-hour")));
      });
    });
    bindEvButtons(box);
  }
  function renderWeek() {
    var box = $("cal2-week");
    if (!box) return;
    var ws = weekStartOf(weekAnchor);
    var todayK = dayKey(new Date());
    var totalMin = 0;
    var cols = "";
    for (var i = 0; i < 7; i++) {
      var d = new Date(ws); d.setDate(ws.getDate() + i);
      var k = dayKey(d);
      var list = events.filter(function (ev) { return evDay(ev) === k; });
      list.sort(function (a, b) { return (evStart(a) || 0) - (evStart(b) || 0); });
      list.forEach(function (ev) {
        if (ev.start && ev.start.dateTime && ev.end && ev.end.dateTime) {
          totalMin += (new Date(ev.end.dateTime) - new Date(ev.start.dateTime)) / 60000;
        }
      });
      cols += '<div class="cal2-wcol' + (k === todayK ? " today" : "") + '"><div class="cal2-wday" data-wday="' + k + '">' + DAYS[d.getDay()] + '</div><div class="cal2-wdate" data-wday="' + k + '">' + d.getDate() + "</div>" +
        (list.length ? list.map(function (ev) {
          var c = evColor(ev);
          var dur = evDurLabel(ev);
          return '<button type="button" class="cal2-wev" data-ev="' + esc(ev.id) + '" style="background:' + c + '">' + esc(ev.summary || "(no title)") + "<small>" + esc(evRangeLabel(ev)) + (dur ? " \u00b7 " + esc(dur) : "") + "</small></button>";
        }).join("") : '<div class="sub" style="font-size:12px">No appointments</div>') +
        "</div>";
    }
    var hrs = (Math.round(totalMin / 6) / 10).toString().replace(/\.0$/, "");
    box.innerHTML = '<div style="display:flex;align-items:baseline;gap:10px;flex-wrap:wrap"><h4 style="margin:10px 0 2px">Week of ' + MONTHS[ws.getMonth()].slice(0, 3) + " " + ws.getDate() + '</h4><span class="sub">' + (totalMin > 0 ? hrs + " h scheduled this week" : "Nothing scheduled this week") + '</span></div><div class="cal2-weekgrid">' + cols + "</div>";
    box.querySelectorAll(".cal2-wev").forEach(function (b) {
      b.addEventListener("click", function () {
        var ev = findEv(b.getAttribute("data-ev"));
        if (ev) openDetail(ev);
      });
    });
    box.querySelectorAll("[data-wday]").forEach(function (el) {
      el.addEventListener("click", function () {
        var k = el.getAttribute("data-wday");
        selDay = k;
        var pp = k.split("-");
        viewY = Number(pp[0]); viewM = Number(pp[1]) - 1;
        setView("month");
        renderDayList(k);
        var dl = $("cal2-daylist");
        if (dl && dl.scrollIntoView) dl.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    });
  }

  // ---- Detail view (tap an event) ----
  function openDetail(ev) {
    detailEv = ev;
    $("cal2-d-title").textContent = ev.summary || "(no title)";
    $("cal2-d-when").textContent = evWhenLabel(ev);
    var where = $("cal2-d-where");
    where.textContent = ev.location || "";
    where.style.display = ev.location ? "" : "none";
    var guestsEl = $("cal2-d-guests");
    if (guestsEl) {
      var gl = (ev.guests || []).filter(function (x) { return !!x; });
      guestsEl.textContent = gl.length ? "Guests: " + gl.join(", ") : "";
      guestsEl.style.display = gl.length ? "" : "none";
    }
    var notes = $("cal2-d-notes");
    notes.textContent = ev.description || "";
    notes.style.display = ev.description ? "" : "none";
    $("cal2-d-msg").textContent = "";
    var recur = !!ev.recurring;
    $("cal2-d-recur").classList.toggle("hidden", !recur);
    $("cal2-d-edit").classList.toggle("hidden", recur);
    $("cal2-d-delete").classList.toggle("hidden", recur);
    var linkBox = $("cal2-d-link");
    linkBox.innerHTML = "";
    var link = null;
    if (typeof window.pgCalFindLink === "function") {
      try { link = window.pgCalFindLink(ev); } catch (e) { link = null; }
    }
    if (link && link.id) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn btn-gold btn-sm";
      btn.textContent = link.kind === "work_order" ? "Open work order" : "Open lead";
      btn.addEventListener("click", function () {
        closeDetail();
        if (typeof window.pgCalJump === "function") window.pgCalJump(link.kind, link.id);
      });
      linkBox.appendChild(btn);
    }
    $("cal2Detail").classList.remove("hidden");
  }
  function closeDetail() { $("cal2Detail").classList.add("hidden"); detailEv = null; }
  $("cal2-d-close").addEventListener("click", closeDetail);
  $("cal2Detail").addEventListener("click", function (e) { if (e.target === $("cal2Detail")) closeDetail(); });
  $("cal2-d-edit").addEventListener("click", function () {
    if (!detailEv) return;
    var ev = detailEv;
    closeDetail();
    openEditor(ev, evDay(ev));
  });
  $("cal2-d-delete").addEventListener("click", function () {
    if (!detailEv) return;
    deleteEvent(detailEv.id, $("cal2-d-msg"), closeDetail);
  });

  // ---- Editor modal ----
  function openEditor(ev, dateStr, hour) {
    fromExternal = false;
    editingId = ev ? ev.id : null;
    $("cal2-m-title").textContent = ev ? "Edit appointment" : "New appointment";
    $("cal2-f-delete").classList.toggle("hidden", !ev);
    $("cal2-f-msg").textContent = ev && ev.recurring
      ? "This is a repeating event. Edit it in the Google Calendar app so the whole series stays in sync."
      : "";
    $("cal2-f-save").disabled = !!(ev && ev.recurring);
    $("cal2-f-title").value = ev ? (ev.summary || "") : "";
    $("cal2-f-type").value = ev && ev.colorId ? String(ev.colorId) : "10";
    $("cal2-f-date").value = dateStr || dayKey(new Date());
    if (ev && ev.start && ev.start.dateTime) {
      var s = new Date(ev.start.dateTime), en = new Date(ev.end.dateTime);
      $("cal2-f-start").value = pad(s.getHours()) + ":" + pad(s.getMinutes());
      $("cal2-f-end").value = pad(en.getHours()) + ":" + pad(en.getMinutes());
    } else if (hour != null) {
      $("cal2-f-start").value = pad(hour) + ":00";
      $("cal2-f-end").value = pad(Math.min(hour + 1, 23)) + ":00";
    } else {
      $("cal2-f-start").value = "09:00";
      $("cal2-f-end").value = "10:00";
    }
    $("cal2-f-addr").value = ev ? (ev.location || "") : "";
    $("cal2-f-guests").value = ev && ev.guests ? ev.guests.join(", ") : "";
    $("cal2-f-notes").value = ev ? (ev.description || "") : "";
    $("cal2Modal").classList.remove("hidden");
  }
  function closeEditor() { $("cal2Modal").classList.add("hidden"); }
  $("cal2-m-close").addEventListener("click", closeEditor);
  $("cal2Modal").addEventListener("click", function (e) { if (e.target === $("cal2Modal")) closeEditor(); });

  // ---- Shared entry point: any admin section can open the editor prefilled ----
  // Saving goes through the normal form handler to the Apps Script backend;
  // no Google sign-in is involved at any point.
  window.openApptEditor = function (prefill) {
    prefill = prefill || {};
    start();
    openEditor(null, prefill.date || dayKey(new Date()));
    if (prefill.title != null) $("cal2-f-title").value = prefill.title;
    if (prefill.colorId != null) $("cal2-f-type").value = String(prefill.colorId);
    if (prefill.address != null) $("cal2-f-addr").value = prefill.address;
    if (prefill.notes != null) $("cal2-f-notes").value = prefill.notes;
    fromExternal = true;
  };
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    if (!$("cal2Modal").classList.contains("hidden")) closeEditor();
    if (!$("cal2Detail").classList.contains("hidden")) closeDetail();
  });
  $("cal2-form").addEventListener("submit", function (e) {
    e.preventDefault();
    var title = $("cal2-f-title").value.trim();
    var date = $("cal2-f-date").value, startT = $("cal2-f-start").value, endT = $("cal2-f-end").value;
    if (!title || !date || !startT || !endT) { $("cal2-f-msg").textContent = "Fill in the title, date, and both times."; return; }
    if (endT <= startT) { $("cal2-f-msg").textContent = "End time has to be after the start time."; return; }
    // Reminders (popup 12h + 1h before) are stamped server-side by
    // CalendarApi.gs on every create/update; nothing to send from here.
    var evBody = {
      summary: title,
      colorId: $("cal2-f-type").value,
      location: $("cal2-f-addr").value.trim(),
      description: $("cal2-f-notes").value.trim(),
      start: { dateTime: date + "T" + startT + ":00", timeZone: "America/New_York" },
      end: { dateTime: date + "T" + endT + ":00", timeZone: "America/New_York" },
    };
    var guestList = $("cal2-f-guests").value.split(/[,;]/).map(function (x) { return x.trim(); }).filter(function (x) { return !!x; });
    if (guestList.length) evBody.guests = guestList;
    var btn = $("cal2-f-save"); btn.disabled = true;
    $("cal2-f-msg").textContent = "Saving...";
    var call = editingId
      ? calApi({ type: "cal-update", id: editingId, event: evBody })
      : calApi({ type: "cal-create", event: evBody });
    call.then(function () {
      btn.disabled = false;
      if (fromExternal) {
        // Opened from another section: confirm in place, then close without
        // moving the user to the Calendar tab.
        fromExternal = false;
        $("cal2-f-msg").textContent = "Saved ✓ Added to the calendar.";
        setTimeout(function () { closeEditor(); loadEvents(); }, 1100);
      } else {
        closeEditor();
        loadEvents();
      }
    }).catch(function (err) {
      btn.disabled = false;
      $("cal2-f-msg").textContent = err && err.message ? err.message : "Something went wrong saving that appointment.";
    });
  });
  function deleteEvent(id, msgEl, onDone) {
    if (!id) return;
    if (!confirm("Delete this appointment?")) return;
    calApi({ type: "cal-delete", id: id }).then(function () {
      if (onDone) onDone();
      loadEvents();
    }).catch(function (err) {
      if (msgEl) msgEl.textContent = err && err.message ? err.message : "Could not delete that appointment.";
    });
  }
  $("cal2-f-delete").addEventListener("click", function () {
    deleteEvent(editingId, $("cal2-f-msg"), closeEditor);
  });

  // ---- Header controls ----
  function calNavReset() { $("cal2-daylist").innerHTML = ""; selDay = null; }
  $("cal2-prev").addEventListener("click", function () { calNavReset(); if (calView === "week") { weekAnchor.setDate(weekAnchor.getDate() - 7); viewY = weekAnchor.getFullYear(); viewM = weekAnchor.getMonth(); } else { viewM--; if (viewM < 0) { viewM = 11; viewY--; } } loadEvents(); });
  $("cal2-next").addEventListener("click", function () { calNavReset(); if (calView === "week") { weekAnchor.setDate(weekAnchor.getDate() + 7); viewY = weekAnchor.getFullYear(); viewM = weekAnchor.getMonth(); } else { viewM++; if (viewM > 11) { viewM = 0; viewY++; } } loadEvents(); });
  $("cal2-today").addEventListener("click", function () { var n = new Date(); weekAnchor = n; viewY = n.getFullYear(); viewM = n.getMonth(); calNavReset(); loadEvents(); });
  $("cal2-refresh").addEventListener("click", loadEvents);
  var addBtn = $("cal2-add");
  if (addBtn) addBtn.addEventListener("click", function () { openEditor(null, selDay || dayKey(new Date())); });

  // ---- View controls: Month / Week switch; Up next lives at the bottom
  // of the page, collapsed by default (Edwin's final calendar spec). ----
  var wrap = $("cal2-wrap");
  var vMonth = $("cal2-view-month"), vWeek = $("cal2-view-week"), vAgenda = $("cal2-view-agenda");
  function setView(name) {
    calView = name;
    if (wrap) wrap.classList.toggle("view-week", name === "week");
    if (vMonth) vMonth.classList.toggle("active", name === "month");
    if (vWeek) vWeek.classList.toggle("active", name === "week");
    render();
  }
  function toggleAgenda(open) {
    agendaOpen = open != null ? !!open : !agendaOpen;
    var body = $("cal2-agenda-body");
    if (body) body.classList.toggle("hidden", !agendaOpen);
    var ch = $("cal2-agenda-chev");
    if (ch) ch.innerHTML = agendaOpen ? "&#9662;" : "&#9656;";
    if (vAgenda) vAgenda.classList.toggle("active", agendaOpen);
    if (agendaOpen) {
      var blk = $("cal2-agenda-block");
      if (blk && blk.scrollIntoView) blk.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }
  if (vMonth) vMonth.addEventListener("click", function () { setView("month"); });
  if (vWeek) vWeek.addEventListener("click", function () { setView("week"); });
  if (vAgenda) vAgenda.addEventListener("click", function () { toggleAgenda(); });
  var agT = $("cal2-agenda-toggle");
  if (agT) agT.addEventListener("click", function () { toggleAgenda(); });
  setView("month");

  // ---- Start when the Calendar tab is first opened ----
  // Any [data-atab="calendar"] control counts (top bar, drawer, home rows):
  // listening to only the first matching button is how the old module
  // could sit blank when the tab was opened from the drawer. A
  // MutationObserver on the section covers every other show path.
  function start() { if (started) return; started = true; loadEvents(); }
  document.addEventListener("click", function (e) {
    var b = e.target && e.target.closest ? e.target.closest('[data-atab="calendar"]') : null;
    if (b) start();
  });
  if (typeof MutationObserver !== "undefined") {
    var sec = $("atab-calendar");
    if (sec) new MutationObserver(function () {
      if (!sec.classList.contains("hidden")) start();
    }).observe(sec, { attributes: true, attributeFilter: ["class"] });
  }
  if ($("atab-calendar") && !$("atab-calendar").classList.contains("hidden")) start();
  render(); // paint the empty grid immediately

})();
