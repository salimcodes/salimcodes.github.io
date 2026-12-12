/* AfriTaboo Grid · "Is this a taboo in your culture?" */
(function () {
  "use strict";

  const CFG = window.AFRITABOO_GRID_CONFIG || {};
  const DATA = window.AFRITABOO_DATA;
  const I18N = window.AFRITABOO_GRID_I18N;
  const TAB = window.AFRITABOO_GRID_TABOOS || { SET_VERSION: "", items: [] };
  const ENDPOINT = (CFG.ENDPOINT || "").trim();
  const KEY = "afritaboo.grid.v1";
  const OUTBOX = "afritaboo.grid.outbox.v1";
  const ARCHIVE = "afritaboo.grid.archive.v1";
  const TABOO_FORM_KEY = "afritaboo.v1"; // the Phase 1 form on the same site: reuse its ID and profile
  const BATCH = Math.max(0, Number(CFG.BATCH_SIZE) || 0);
  // Five-point norm scale (most forbidden → most expected). There is no "Not sure" option; the backend
  // still accepts "unsure" for older answers.
  const SCALE = ["strongly_forbidden", "frowned_upon", "neutral", "encouraged", "expected"];
  const ANSWERS = [...SCALE];
  const ANSWER_KEY = {
    strongly_forbidden: "ansForbidden", frowned_upon: "ansFrowned", neutral: "ansNeutral",
    encouraged: "ansEncouraged", expected: "ansExpected", unsure: "ansUnsure"
  };
  // What each answer means: the hover / focus tooltip on every button, and the answer key above the grid.
  const TIP_KEY = {
    strongly_forbidden: "tipForbidden", frowned_upon: "tipFrowned", neutral: "tipNeutral",
    encouraged: "tipEncouraged", expected: "tipExpected"
  };
  const STEP_HASH = ["welcome", "culture", "taboos", "done"];

  /* ---------------------------------------------------------- utils */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const nowISO = () => new Date().toISOString();
  const debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
  const uuid = () => (window.crypto && crypto.randomUUID)
    ? crypto.randomUUID()
    : "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => { const r = (Math.random() * 16) | 0; return (c === "x" ? r : (r & 3) | 8).toString(16); });
  function shuffle(a) {
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }

  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } },
    del(k) { try { localStorage.removeItem(k); } catch (e) { /* ignore */ } }
  };

  /* ------------------------------------------- participant IDs (same scheme as the Taboo form) */
  const ALPH = "23456789ABCDEFGHJKMNPQRSTUVWXYZ"; // 31 symbols, no 0/1/I/L/O
  function checksum(s) { let t = 0; for (let i = 0; i < s.length; i++) t += (i + 1) * ALPH.indexOf(s[i]); return ALPH[t % 31]; }
  function newUid() {
    const a = new Uint32Array(5);
    (window.crypto || {}).getRandomValues ? crypto.getRandomValues(a) : a.forEach((_, i) => (a[i] = Math.random() * 1e9));
    let s = ""; for (const x of a) s += ALPH[x % 31];
    return "AT-" + s.slice(0, 4) + "-" + s[4] + checksum(s);
  }
  function normUid(v) {
    const m = String(v || "").toUpperCase().replace(/[^A-Z0-9]/g, "").replace(/^AT/, "");
    if (m.length !== 6) return null;
    for (const ch of m) if (ALPH.indexOf(ch) < 0) return null;
    const body = m.slice(0, 5);
    if (checksum(body) !== m[5]) return null;
    return "AT-" + body.slice(0, 4) + "-" + body[4] + m[5];
  }

  /* ---------------------------------------------------------- state */
  const blankProfile = () => ({ ethnic_groups: [], languages: [], religions: [] });
  function blankState() {
    return {
      v: 1, lang: null, uid: null, consent: null, imported: false, noImport: false,
      profileOnFile: false, // typed an ID that already has a profile in the backend: skip "your culture"
      profile: blankProfile(),
      order: [],     // this participant's random order of taboo ids
      round: [],     // ids shown in the current round
      answers: {},   // id -> { answer, lang, at, sec, changes } for the current round
      done: {},      // id -> true once submitted
      maxStep: 0, step: 0, startedAt: nowISO(), roundStartedAt: null, ref: "", feedback: "",
      rounds: 0, submittedCount: 0
    };
  }
  let S = store.get(KEY, null);
  if (!S || S.v !== 1) S = blankState();
  S = Object.assign(blankState(), S);

  const params = new URLSearchParams(location.search);
  if (params.get("ref")) S.ref = params.get("ref").slice(0, 60);
  const paramUid = normUid(params.get("uid"));

  // Someone who already did the Taboo form on this device keeps the same ID and profile.
  function importFromTabooForm() {
    if (S.uid || S.noImport) return;
    const T = store.get(TABOO_FORM_KEY, null);
    const id = T && normUid(T.uid);
    if (!id || !T.profile || !T.profile.country) return;
    if (paramUid && paramUid !== id) return;
    S.uid = id;
    S.profile = Object.assign(blankProfile(), JSON.parse(JSON.stringify(T.profile)));
    delete S.profile.residence; delete S.profile.residence_other;
    S.imported = true;
    if (!S.lang && T.lang) S.lang = T.lang;
  }
  importFromTabooForm();

  const save = debounce(() => store.set(KEY, S), 300);
  const saveNow = () => store.set(KEY, S);

  /* ---------------------------------------------------------- i18n */
  let LANG = (params.get("lang") || S.lang || (navigator.language || "en")).slice(0, 2).toLowerCase();
  if (!I18N[LANG]) LANG = "en";
  function t(key, vars) {
    let s = (I18N[LANG] && I18N[LANG][key]) ?? I18N.en[key] ?? key;
    if (vars) for (const k in vars) s = s.replace(new RegExp("\\{" + k + "\\}", "g"), vars[k]);
    return s;
  }
  const relLabel = (id) => { const r = DATA.RELIGIONS.find((x) => x.id === id); return r ? r[LANG] || r.en : id; };

  function applyI18n() {
    document.documentElement.lang = LANG;
    document.documentElement.dir = LANG === "ar" ? "rtl" : "ltr";
    $$("[data-i18n]").forEach((el) => (el.textContent = t(el.dataset.i18n)));
    $$("[data-i18n-html]").forEach((el) => (el.innerHTML = t(el.dataset.i18nHtml)));
    $$("[data-i18n-ph]").forEach((el) => (el.placeholder = t(el.dataset.i18nPh)));
    $$(".lang button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.lang === LANG)));
    if (CFG.CONTACT_EMAIL) {
      const c = $("#contactLine"); c.hidden = false;
      c.innerHTML = esc(t("contact")) + ' <a href="mailto:' + esc(CFG.CONTACT_EMAIL) + '">' + esc(CFG.CONTACT_EMAIL) + "</a>";
    }
    renderAllDynamic();
  }

  /* ---------------------------------------------------------- toast */
  let toastTimer;
  function toast(msg) {
    const el = $("#toast");
    el.innerHTML = "<span>" + esc(msg) + "</span>";
    el.hidden = false; clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (el.hidden = true), 2800);
  }
  async function copyText(s) {
    try { await navigator.clipboard.writeText(s); return true; } catch (e) {
      const ta = document.createElement("textarea"); ta.value = s; document.body.appendChild(ta); ta.select();
      let ok = false; try { ok = document.execCommand("copy"); } catch (e2) { /* ignore */ }
      ta.remove(); return ok;
    }
  }

  /* ---------------------------------------------------------- taboo items */
  const ACTIVE = (TAB.items || []).filter((x) => x && x.id && !x.retired && (x.text || x.en || x.fr || x.ar));
  const ITEM = new Map(ACTIVE.map((x) => [String(x.id), x]));
  // Attention checks: each set shows one of these twice, the second time keyed "<id>#repeat", so we
  // can see whether people answer the same taboo the same way. The repeat is sent with that key.
  const REPEAT = "#repeat";
  const CHECKS = (TAB.checks || []).map(String).filter((id) => ITEM.has(id));
  const baseId = (key) => String(key).replace(REPEAT, "");
  const itemOf = (key) => ITEM.get(baseId(key));
  function itemText(x) {
    // Show the taboo in the interface language when a translation exists (fr / ar), else its main text.
    if (x[LANG]) return { text: x[LANG], lang: LANG };
    if (x.text) return { text: x.text, lang: x.lang || "en" };
    for (const l of [LANG, "en", "fr", "ar"]) if (x[l]) return { text: x[l], lang: l };
    return { text: "", lang: "" };
  }
  // Keep each participant's order stable; new taboos join in random order at the end.
  function syncOrder() {
    S.order = S.order.filter((id) => ITEM.has(id));
    const known = new Set(S.order);
    S.order.push(...shuffle(ACTIVE.map((x) => String(x.id)).filter((id) => !known.has(id))));
  }
  const pendingIds = () => S.order.filter((id) => !S.done[id]);
  function ensureRound() {
    syncOrder();
    S.round = S.round.filter((id) => ITEM.has(baseId(id)) && !S.done[id]);
    // Drop answers for items no longer in the round, and any saved on an older answer scale.
    for (const id of Object.keys(S.answers)) if (!S.round.includes(id) || !ANSWERS.includes(S.answers[id].answer)) delete S.answers[id];
    if (!S.round.length) {
      S.round = newRound(pendingIds());
      S.answers = {}; S.roundStartedAt = S.round.length ? nowISO() : null; S.feedback = "";
    }
  }
  // Fixed sets (taboos.js `sets`): everyone gets the same taboos in set 1, then set 2, then set 3,
  // each shuffled into this person's own random order. Set i holds attention check i, which is shown
  // twice: once in the first third of the set and again in the last third, as "<id>#repeat".
  // Taboos added later that are in no set come last, BATCH_SIZE at a time.
  const SETS = (TAB.sets || []).map((st) => st.map(String).filter((id) => ITEM.has(id))).filter((st) => st.length);
  function newRound(p) {
    const pending = new Set(p);
    const set = SETS.find((st) => st.some((id) => pending.has(id)));
    const inSets = new Set(SETS.flat());
    const ids = set ? set.filter((id) => pending.has(id))
      : (BATCH ? p.filter((id) => !inSets.has(id)).slice(0, BATCH) : p.filter((id) => !inSets.has(id)));
    const check = set && CHECKS.find((id) => ids.includes(id));
    const round = shuffle(ids.filter((id) => id !== check));
    if (!check) return round;
    const rand = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
    const n = round.length;
    round.splice(rand(0, Math.floor(n / 3)), 0, check);
    round.splice(rand(Math.ceil((2 * (n + 1)) / 3), n + 1), 0, check + REPEAT);
    return round;
  }

  /* ---------------------------------------------------------- navigation */
  const PROGRESS = [8, 40, 75, 100];
  function go(n, opts = {}) {
    if (n > S.maxStep + 1 && n !== 3) return;
    S.step = n; if (n < 3) S.maxStep = Math.max(S.maxStep, n);
    $$(".step").forEach((sec) => (sec.hidden = Number(sec.dataset.step) !== n));
    $("#stepNav").hidden = n === 3;
    $$("#stepNav li").forEach((li) => {
      const i = Number(li.dataset.step);
      li.classList.toggle("current", i === n);
      li.classList.toggle("done", i < n || (i <= S.maxStep && i !== n));
      li.classList.toggle("reachable", !!(i <= S.maxStep && S.consent));
    });
    $("#progressBar").style.width = PROGRESS[n] + "%";
    if (n === 1) fillProfile();
    if (n === 2) { ensureRound(); renderGrid(); lastAnswerTs = Date.now(); }
    if (!opts.noHistory) { try { history.pushState({ step: n }, "", location.search + "#" + STEP_HASH[n]); } catch (e) { /* ignore */ } }
    window.scrollTo({ top: 0, behavior: "smooth" });
    const h = $("#step" + n + " h1"); if (h) { h.setAttribute("tabindex", "-1"); h.focus({ preventScroll: true }); }
    saveNow();
  }
  window.addEventListener("popstate", (e) => {
    const n = e.state && typeof e.state.step === "number" ? e.state.step : 0;
    if (S.step === 3) return go(pendingIds().length ? 2 : 1, { noHistory: true });
    if (n === 3) return;
    if (n === 0 || S.consent) go(n, { noHistory: true });
  });
  document.addEventListener("click", (e) => {
    const g = e.target.closest("[data-go]");
    if (g) { e.preventDefault(); go(Number(g.dataset.go)); return; }
    const li = e.target.closest("#stepNav li.reachable");
    if (li) go(Number(li.dataset.step));
  });

  /* ---------------------------------------------------------- step 0: consent */
  const hasLocalProfile = () => !!(S.profile.country && (S.profile.languages || []).length);
  const hasProfile = () => hasLocalProfile() || !!S.profileOnFile;
  function initWelcome() {
    const known = S.uid && S.consent && hasProfile();
    $("#returning").hidden = !known;
    if (known) $("#returningId").textContent = S.uid;
    if (paramUid && !known && !S.imported) {
      $("#existingId").value = paramUid;
      $("#existingId").closest("details").open = true;
    }
    if (CFG.SHOW_PUBLIC_COUNT && ENDPOINT) {
      fetch(ENDPOINT + "?action=stats", { method: "GET" })
        .then((r) => r.json())
        .then((d) => { if (d && d.ok && d.grid_responses > 0) { const el = $("#publicCount"); el.dataset.n = d.grid_responses; el.textContent = t("publicCount", { n: d.grid_responses.toLocaleString() }); el.hidden = false; } })
        .catch(() => {});
    }
  }
  function renderImportedNote() {
    const el = $("#importedNote");
    el.hidden = !(S.imported && !S.consent && S.uid);
    if (!el.hidden) el.innerHTML = t("importedNote", { id: esc(S.uid) });
  }
  $("#continueReturning").addEventListener("click", () => go(2));
  $("#startFresh").addEventListener("click", () => {
    const keepLang = LANG, keepRef = S.ref;
    S = blankState(); S.lang = keepLang; S.ref = keepRef; S.noImport = true; saveNow();
    $("#returning").hidden = true;
    $("#consentForm").reset();
    renderImportedNote();
    toast("✓");
  });
  // Ask the relay whether an ID typed by the person already has a profile on file. Yes / no only.
  async function profileOnFile(uid) {
    if (!ENDPOINT) return false;
    try {
      const ctl = new AbortController(); const timer = setTimeout(() => ctl.abort(), 8000);
      const r = await fetch(ENDPOINT + "?action=known&uid=" + encodeURIComponent(uid), { method: "GET", signal: ctl.signal });
      clearTimeout(timer);
      const d = await r.json();
      return !!(d && d.ok && d.known);
    } catch (e) { return false; } // unsure: just ask for the profile
  }
  $("#consentForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const f = e.target;
    const allOk = ["c_age", "c_read", "c_sensitive", "c_share"].every((n) => f.elements[n].checked);
    const err = $("#consentError");
    if (!allOk) { err.textContent = t("consentError"); err.hidden = false; return; }
    const typed = $("#existingId").value.trim();
    if (typed) {
      const id = normUid(typed);
      if (!id) { err.textContent = t("badId"); err.hidden = false; $("#existingId").focus(); return; }
      if (id !== S.uid) {
        // A different person from the one whose profile we imported: don't keep their answers.
        if (S.imported) { S.profile = blankProfile(); S.imported = false; }
        S.uid = id; S.profileOnFile = false;
      }
    }
    err.hidden = true;
    const btn = f.querySelector('[type="submit"]');
    if (typed && !hasProfile()) {
      if (btn) btn.disabled = true;
      S.profileOnFile = await profileOnFile(S.uid);
      if (btn) btn.disabled = false;
    }
    if (!S.uid) S.uid = newUid();
    S.consent = { age: true, read: true, sensitive: true, share: true, at: nowISO(), form_version: CFG.FORM_VERSION };
    if (hasProfile()) S.maxStep = Math.max(S.maxStep, 1); // profile already known: straight to the taboos
    go(hasProfile() ? 2 : 1);
  });

  /* ---------------------------------------------------------- step 1: your culture */
  const countryByName = (n) => DATA.COUNTRIES.find((c) => c.name === n);

  function fillSelect(sel, options, value) {
    sel.innerHTML = options.map((o) => `<option value="${esc(o.v)}">${esc(o.l)}</option>`).join("");
    if (value != null) sel.value = value;
  }
  function renderProfileSelects() {
    const p = S.profile;
    const cs = DATA.COUNTRIES.map((c) => ({ v: c.name, l: c.name }));
    fillSelect($("#country"), [{ v: "", l: t("selectPh") }, ...cs, { v: "__other", l: t("countryOtherOpt") }], p.country || "");
    const rel = DATA.RELIGIONS.filter((r) => r.id !== "prefer_not").map((r) => ({ v: r.id, l: r[LANG] || r.en }));
    fillSelect($("#religionRaised"), [{ v: "", l: t("sameAsAbove") }, ...rel], p.religion_raised || "");
    $("#religionGrid").innerHTML = DATA.RELIGIONS.map((r) =>
      `<label class="check"><input type="checkbox" name="religion" value="${r.id}"${(p.religions || []).includes(r.id) ? " checked" : ""}/> <span>${esc(r[LANG] || r.en)}</span></label>`
    ).join("");
    $("#ageBand").options[0].textContent = t("selectPh");
  }

  function updateCountryDependent() {
    const c = countryByName($("#country").value);
    const eth = c ? c.ethnic : DATA.COUNTRIES.flatMap((x) => x.ethnic);
    $("#ethnicList").innerHTML = [...new Set(eth)].map((x) => `<option value="${esc(x)}">`).join("");
    const langs = [...new Set([...(c ? c.languages : []), ...DATA.COMMON_LANGUAGES, ...DATA.COUNTRIES.flatMap((x) => x.languages)])];
    $("#langList").innerHTML = langs.map((x) => `<option value="${esc(x)}">`).join("");
    $("#countryOther").hidden = $("#country").value !== "__other";
  }

  /* Tag input component (same behaviour as the Taboo form) */
  function TagInput(root, getArr, setArr, opts = {}) {
    const list = $(".tag-list", root);
    const input = $("input", root);
    const max = opts.max || 8;
    const render = () => {
      const arr = getArr();
      list.innerHTML = arr.map((v, i) =>
        `<span class="tag${i === 0 && opts.firstBadge ? " tag-first" : ""}" data-i="${i}">` +
        (opts.firstBadge ? `<button type="button" class="tag-main" data-act="first" title="${esc(t("makeFirst"))}">${esc(v)}${i === 0 ? ` <small>${esc(t("firstLang"))}</small>` : ""}</button>` : `<span>${esc(v)}</span>`) +
        `<button type="button" class="tag-x" data-act="x" aria-label="${esc(t("remove"))} ${esc(v)}">×</button></span>`
      ).join("");
      input.disabled = !!(opts.isDisabled && opts.isDisabled());
      root.classList.toggle("disabled", input.disabled);
    };
    const add = (raw) => {
      const vals = String(raw).split(/[,;]/).map((x) => x.trim().replace(/\s+/g, " ")).filter(Boolean);
      if (!vals.length) return false;
      const arr = getArr().slice();
      for (const v of vals) {
        if (arr.length >= max) break;
        if (!arr.some((x) => x.toLowerCase() === v.toLowerCase())) arr.push(v.slice(0, 80));
      }
      setArr(arr); input.value = ""; render(); opts.onChange && opts.onChange(); return true;
    };
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === "," || e.key === ";") { if (input.value.trim()) { e.preventDefault(); add(input.value); } else if (e.key === "Enter") e.preventDefault(); }
      else if (e.key === "Backspace" && !input.value) { const arr = getArr().slice(); arr.pop(); setArr(arr); render(); opts.onChange && opts.onChange(); }
    });
    input.addEventListener("input", (e) => {
      // Picking an item from the datalist inserts it in one go: add it immediately.
      if (!e.inputType || e.inputType === "insertReplacementText") {
        const dl = input.list; const v = input.value.trim();
        if (dl && Array.from(dl.options).some((o) => o.value === v)) add(v);
      }
    });
    list.addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b) return;
      const i = Number(b.closest(".tag").dataset.i); const arr = getArr().slice();
      if (b.dataset.act === "x") arr.splice(i, 1);
      else if (b.dataset.act === "first" && i > 0) arr.unshift(arr.splice(i, 1)[0]);
      setArr(arr); render(); opts.onChange && opts.onChange();
    });
    return { render, flush: () => (input.value.trim() ? (add(input.value), true) : false) };
  }

  const ethnicTags = TagInput($("#ethnicTags"), () => S.profile.ethnic_groups || [], (a) => (S.profile.ethnic_groups = a), {
    max: 6, isDisabled: () => !!S.profile.ethnic_prefer_not, onChange: save
  });
  const langTags = TagInput($("#langTags"), () => S.profile.languages || [], (a) => (S.profile.languages = a), {
    max: 8, firstBadge: true, onChange: save
  });

  function fillProfile() {
    const p = S.profile, f = $("#profileForm");
    $("#uidDisplay").textContent = S.uid || "";
    renderProfileSelects();
    $("#countryOther").value = p.country_other || "";
    $("#ethnicPreferNot").checked = !!p.ethnic_prefer_not;
    $("#religionDetail").value = p.religion_detail || "";
    $("#region").value = p.region || "";
    $("#ageBand").value = p.age_band || "";
    ["years_in_country", "settlement", "gender"].forEach((n) => {
      $$(`input[name="${n}"]`, f).forEach((r) => (r.checked = r.value === p[n]));
    });
    updateCountryDependent();
    ethnicTags.render(); langTags.render();
  }

  function collectProfile() {
    const p = S.profile, f = $("#profileForm");
    p.country = $("#country").value;
    p.country_other = p.country === "__other" ? $("#countryOther").value.trim() : "";
    p.ethnic_prefer_not = $("#ethnicPreferNot").checked;
    p.religions = $$('input[name="religion"]:checked', f).map((x) => x.value);
    p.religion_detail = $("#religionDetail").value.trim();
    p.religion_raised = $("#religionRaised").value;
    p.region = $("#region").value.trim();
    p.age_band = $("#ageBand").value;
    ["years_in_country", "settlement", "gender"].forEach((n) => {
      const r = $(`input[name="${n}"]:checked`, f); p[n] = r ? r.value : "";
    });
  }

  $("#profileForm").addEventListener("change", (e) => {
    const tgt = e.target;
    if (tgt.name === "religion") {
      // "Prefer not to say" and "No religion" are exclusive with the others.
      const excl = ["prefer_not", "none"];
      const boxes = $$('input[name="religion"]');
      if (tgt.checked && excl.includes(tgt.value)) boxes.forEach((b) => { if (b !== tgt) b.checked = false; });
      else if (tgt.checked) boxes.forEach((b) => { if (excl.includes(b.value)) b.checked = false; });
    }
    if (tgt.id === "country") updateCountryDependent();
    if (tgt.id === "ethnicPreferNot") { S.profile.ethnic_prefer_not = tgt.checked; ethnicTags.render(); }
    collectProfile(); save();
  });
  $("#profileForm").addEventListener("input", debounce(() => { collectProfile(); save(); }, 300));

  $("#profileForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const notes = [];
    if (ethnicTags.flush()) notes.push(t("pendingTagAdded", { v: S.profile.ethnic_groups.slice(-1)[0] }));
    if (langTags.flush()) notes.push(t("pendingTagAdded", { v: S.profile.languages.slice(-1)[0] }));
    collectProfile();
    const p = S.profile, errs = [];
    let focus = null;
    if (!p.country) { errs.push(t("errCountry")); focus = focus || $("#country"); }
    else if (p.country === "__other" && !p.country_other) { errs.push(t("errCountryOther")); focus = focus || $("#countryOther"); }
    if (!p.ethnic_prefer_not && !(p.ethnic_groups || []).length) { errs.push(t("errEthnic")); focus = focus || $("#ethnicInput"); }
    if (!(p.languages || []).length) { errs.push(t("errLang")); focus = focus || $("#langInput"); }
    if (!(p.religions || []).length) { errs.push(t("errReligion")); focus = focus || $("#religionGrid input"); }
    const box = $("#profileError");
    if (errs.length) { box.innerHTML = errs.map(esc).join("<br>"); box.hidden = false; focus && focus.focus(); return; }
    box.hidden = true;
    if (notes.length) toast(notes.join(" "));
    go(2);
  });

  $("#copyId").addEventListener("click", async () => { if (await copyText(S.uid)) toast(t("copied") + ": " + S.uid); });
  $("#copyId2").addEventListener("click", async () => { if (await copyText(S.uid)) toast(t("copied") + ": " + S.uid); });

  /* ---------------------------------------------------------- step 2: the grid */
  const countryDisplay = (p = S.profile) => (p.country === "__other" ? p.country_other : p.country || "");
  function cultureSummary() {
    const p = S.profile;
    const eth = p.ethnic_prefer_not ? "" : (p.ethnic_groups || []).join(", ");
    return [eth, countryDisplay()].filter(Boolean).join(" · ") || t("notGiven");
  }
  let lastAnswerTs = Date.now();

  function renderGrid() {
    $("#cultureLine").textContent = hasLocalProfile() ? cultureSummary() : t("profileOnFile", { id: S.uid });
    const n = S.round.length;
    const empty = !n;
    $("#gridWrap").hidden = empty;
    $("#gridEmpty").hidden = !empty;
    if (empty) {
      const finished = ACTIVE.length > 0;
      $("#gridEmptyTitle").textContent = t(finished ? "gridAllDoneTitle" : "gridEmptyTitle");
      $("#gridEmptyText").textContent = t(finished ? "gridAllDone" : "gridEmpty");
      return;
    }
    const q = esc(t("question"));
    $("#gridList").innerHTML = S.round.map((id, i) => {
      const it = itemOf(id), tx = itemText(it), a = S.answers[id];
      const radio = (v) => `<label><input type="radio" name="g_${esc(id)}" value="${v}"${a && a.answer === v ? " checked" : ""}/><span data-tip="${esc(t(TIP_KEY[v]))}">${esc(t(ANSWER_KEY[v]))}</span></label>`;
      return `<li class="grid-item${a ? " answered" : ""}" data-id="${esc(id)}" data-i="${i}">
        <p class="grid-text" lang="${tx.lang}" dir="auto">${esc(tx.text)}</p>
        <fieldset class="grid-q">
          <legend>${q}</legend>
          <div class="grid-scale">${SCALE.map(radio).join("")}</div>
        </fieldset>
      </li>`;
    }).join("");
    $("#feedback").value = S.feedback || "";
    $("#submitError").hidden = true;
    const first = S.round.findIndex((id) => !S.answers[id]);
    cur = first < 0 ? n - 1 : first;
    applySolo();
    updateGridStatus();
  }

  /* One taboo at a time on phones: tapping an answer moves to the next one. */
  const soloMQ = window.matchMedia ? window.matchMedia("(max-width: 520px)") : { matches: false };
  let cur = 0;
  const isSolo = () => !!soloMQ.matches;
  function applySolo() {
    const solo = isSolo(), n = S.round.length;
    cur = Math.max(0, Math.min(cur, n - 1));
    $("#gridList").classList.toggle("solo", solo);
    $$("#gridList .grid-item").forEach((li) => li.classList.toggle("current", Number(li.dataset.i) === cur));
    $("#soloNav").hidden = !solo;
    // On phones the feedback box and the send button appear once the last taboo is reached.
    $("#gridWrap").classList.toggle("solo-mid", solo && cur < n - 1 && !S.round.every((id) => S.answers[id]));
    if (!solo) return;
    $("#soloPrev").disabled = cur === 0;
    $("#soloNext").disabled = cur >= n - 1;
  }
  function soloGo(i) {
    cur = i; applySolo();
    const li = cardFor(S.round[cur]);
    if (li) li.scrollIntoView({ behavior: "smooth", block: "center" });
  }
  $("#soloPrev").addEventListener("click", () => soloGo(cur - 1));
  $("#soloNext").addEventListener("click", () => soloGo(cur + 1));
  if (soloMQ.addEventListener) soloMQ.addEventListener("change", () => { if (S.step === 2 && S.round.length) { applySolo(); updateGridStatus(); } });

  /* Sets: the taboos come in sets of BATCH_SIZE; each set is sent when it is finished. */
  function setInfo() {
    const done = S.rounds || 0, left = pendingIds().length;
    const per = BATCH || Math.max(left, 1);
    return { s: done + 1, t: done + Math.max(1, Math.ceil(left / per)) };
  }

  function updateGridStatus() {
    const n = S.round.length, a = S.round.filter((id) => S.answers[id]).length;
    $("#gridBar").style.width = (n ? (100 * a) / n : 0) + "%";
    $("#jumpNext").hidden = a === n || isSolo();
  }

  function nextUnanswered(afterId) {
    const start = afterId ? S.round.indexOf(afterId) + 1 : 0;
    const order = [...S.round.slice(start), ...S.round.slice(0, start)];
    return order.find((id) => !S.answers[id]);
  }
  const cardFor = (id) => $$("#gridList .grid-item").find((li) => li.dataset.id === id);
  function revealCard(id, focus) {
    const li = id && cardFor(id); if (!li) return;
    const r = li.getBoundingClientRect();
    if (r.top < $(".topbar").offsetHeight + 50 || r.bottom > window.innerHeight - 110) li.scrollIntoView({ behavior: "smooth", block: "center" });
    if (focus) $("input", li).focus({ preventScroll: true });
  }

  $("#gridList").addEventListener("change", (e) => {
    const input = e.target; if (input.type !== "radio") return;
    const li = input.closest(".grid-item"), id = li.dataset.id;
    const prev = S.answers[id], now = Date.now();
    const tx = itemText(itemOf(id));
    S.answers[id] = {
      answer: input.value,
      lang: tx.lang,
      text: tx.text, // the exact wording they answered, in case they switch language before submitting
      at: nowISO(),
      sec: prev ? prev.sec : Math.round((now - lastAnswerTs) / 100) / 10,
      changes: prev ? prev.changes + 1 : 0
    };
    if (!prev) lastAnswerTs = now;
    li.classList.add("answered"); li.classList.remove("missing");
    updateGridStatus(); save();
    // Move gently to the next question the first time an item is answered.
    if (isSolo()) {
      // Move straight on to the next taboo (or stay on the last one, where the send button is).
      const i = S.round.indexOf(id);
      setTimeout(() => soloGo(i < S.round.length - 1 ? i + 1 : i), 220);
    } else if (!prev) { const nx = nextUnanswered(id); if (nx) setTimeout(() => revealCard(nx, false), 120); }
  });
  $("#jumpNext").addEventListener("click", () => revealCard(nextUnanswered(), true));
  $("#feedback").addEventListener("input", (e) => { S.feedback = e.target.value; save(); });

  /* ---------------------------------------------------------- submit */
  function deviceType() {
    try { return window.matchMedia("(pointer:coarse)").matches ? "touch" : "desktop"; } catch (e) { return ""; }
  }
  function buildPayload() {
    const p = S.profile;
    return {
      action: "grid_submit",
      submission_id: uuid(),
      form_version: CFG.FORM_VERSION || "",
      set_version: TAB.SET_VERSION || "",
      user_id: S.uid,
      consent: S.consent,
      participant: {
        country: p.country === "__other" ? "Other" : p.country,
        country_other: p.country_other || "",
        years_in_country: p.years_in_country || "",
        ethnic_groups: p.ethnic_prefer_not ? [] : (p.ethnic_groups || []),
        ethnic_prefer_not: !!p.ethnic_prefer_not,
        languages: p.languages || [],
        first_language: (p.languages || [])[0] || "",
        religions: p.religions || [],
        religion_detail: p.religion_detail || "",
        religion_raised: p.religion_raised || "",
        region: p.region || "",
        age_band: p.age_band || "",
        settlement: p.settlement || "",
        gender: p.gender || ""
      },
      responses: S.round.map((id, i) => {
        const a = S.answers[id], it = itemOf(id);
        return {
          taboo_id: id,
          answer: a.answer,
          shown_lang: a.lang,
          shown_text: a.text || (a.lang && it[a.lang]) || it.text || itemText(it).text,
          scale_value: SCALE.includes(a.answer) ? SCALE.indexOf(a.answer) - 2 : null, // -2 strongly forbidden … +2 expected
          position: i + 1,
          sec: a.sec,
          changes: a.changes,
          answered_at: a.at
        };
      }),
      feedback: S.feedback || "",
      meta: {
        ui_lang: LANG,
        ref: S.ref || "",
        round: (S.rounds || 0) + 1,
        batch_size: BATCH,
        imported_from_taboo_form: !!S.imported,
        profile_on_file: !!S.profileOnFile && !hasLocalProfile(), // empty participant block: profile is in the backend
        started_at: S.roundStartedAt || S.startedAt,
        submitted_at: nowISO(),
        duration_sec: Math.round((Date.now() - new Date(S.roundStartedAt || S.startedAt).getTime()) / 1000),
        device: deviceType(),
        browser_lang: navigator.language || "",
        previous_responses: S.submittedCount || 0
      }
    };
  }

  async function send(payload) {
    const res = await fetch(ENDPOINT, {
      method: "POST",
      // text/plain avoids a CORS preflight, which Apps Script does not answer.
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(payload),
      redirect: "follow"
    });
    const data = await res.json();
    if (!data || !data.ok) throw new Error((data && data.error) || "server_error");
    return data;
  }
  let flushing = false;
  async function flushOutbox() {
    if (!ENDPOINT || flushing) return true;
    flushing = true;
    let box = store.get(OUTBOX, []);
    for (const item of box.slice()) {
      try { await send(item); box = box.filter((x) => x.submission_id !== item.submission_id); store.set(OUTBOX, box); }
      catch (e) { break; }
    }
    flushing = false;
    renderOutboxBanner();
    return box.length === 0;
  }
  function renderOutboxBanner() {
    const n = store.get(OUTBOX, []).length;
    $("#outboxBanner").hidden = !(ENDPOINT && n);
    if (n) $("#outboxText").textContent = t("outboxPending", { n });
  }
  $("#retryOutbox").addEventListener("click", () => flushOutbox());
  window.addEventListener("online", () => flushOutbox());

  let lastPayloads = [];
  $("#submitAll").addEventListener("click", async () => {
    const btn = $("#submitAll");
    if (btn.disabled || !S.round.length) return;
    const missing = S.round.filter((id) => !S.answers[id]);
    if (missing.length) {
      $$("#gridList .grid-item").forEach((li) => li.classList.toggle("missing", missing.includes(li.dataset.id)));
      const box = $("#submitError"); box.textContent = t("errUnanswered", { n: missing.length }); box.hidden = false;
      if (isSolo()) soloGo(S.round.indexOf(missing[0]));
      revealCard(missing[0], true);
      return;
    }
    const n = S.round.length;
    const honeypot = $("#hp_website").value;
    const payload = buildPayload();
    btn.disabled = true; btn.textContent = t("submitting");
    let queued = false;
    if (honeypot) {
      // Silently drop bot submissions.
    } else if (!ENDPOINT) {
      const arch = store.get(ARCHIVE, []); arch.push(payload); store.set(ARCHIVE, arch);
    } else {
      const box = store.get(OUTBOX, []); box.push(payload); store.set(OUTBOX, box);
      queued = !(await flushOutbox());
    }
    lastPayloads = [payload];
    S.round.forEach((id) => (S.done[id] = true));
    S.round = []; S.answers = {}; S.feedback = ""; S.roundStartedAt = null;
    S.rounds = (S.rounds || 0) + 1;
    S.submittedCount = (S.submittedCount || 0) + n;
    S.maxStep = 2;
    saveNow();
    btn.disabled = false; btn.textContent = t("submit");
    $("#doneText").dataset.n = n;
    finished = false;
    renderDoneText();
    $("#uidDone").textContent = S.uid;
    $("#doneQueued").hidden = !queued;
    $("#downloadBtn").hidden = !(queued || !ENDPOINT);
    go(3);
  });

  // After a set: "Set 2 of 7 done" with Keep going / Finish here. After the last set, or after
  // "Finish here": the full thank-you.
  let finished = false;
  function renderDoneText() {
    const dt = $("#doneText"); if (!dt.dataset.n) return;
    const r = pendingIds().length, between = r > 0 && !finished;
    const done = S.rounds || 0, total = done + (r ? Math.ceil(r / (BATCH || r)) : 0);
    $("#doneTitle").textContent = between ? t("setDoneTitle", { s: done, t: total }) : t("doneTitle");
    dt.textContent = between ? t("setDoneText", { n: S.submittedCount || 0 })
      : t("doneText", { n: S.submittedCount || dt.dataset.n }) + (r ? " " + t("doneTextMore", { r }) : "");
    $("#nextRound").hidden = !r;
    $("#nextRound").textContent = t(between ? "keepGoing" : "nextRound");
    $("#finishHere").hidden = !between;
    $("#shareBtn").hidden = between;
  }

  $("#nextRound").addEventListener("click", () => go(2));
  $("#finishHere").addEventListener("click", () => { finished = true; renderDoneText(); window.scrollTo({ top: 0, behavior: "smooth" }); });
  $("#shareBtn").addEventListener("click", async () => {
    const url = location.origin + location.pathname + (S.ref ? "?ref=" + encodeURIComponent(S.ref) : "");
    const text = t("shareText");
    if (navigator.share) { try { await navigator.share({ title: "AfriTaboo Grid", text, url }); return; } catch (e) { /* fall through */ } }
    if (await copyText(text + " " + url)) toast(t("linkCopied"));
  });
  $("#downloadBtn").addEventListener("click", () => {
    const all = [...store.get(ARCHIVE, []), ...store.get(OUTBOX, [])];
    const data = all.length ? all : lastPayloads;
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob);
    a.download = "afritaboo-grid-" + (S.uid || "submission") + ".json"; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  });

  /* ---------------------------------------------------------- language switch */
  $$(".lang button").forEach((b) => b.addEventListener("click", () => {
    if (S.step === 1) collectProfile();
    LANG = b.dataset.lang; S.lang = LANG; saveNow(); applyI18n();
  }));
  function renderAllDynamic() {
    renderOutboxBanner();
    renderImportedNote();
    const pc = $("#publicCount"); if (pc.dataset.n) pc.textContent = t("publicCount", { n: Number(pc.dataset.n).toLocaleString() });
    renderDoneText();
    if (S.step === 1) fillProfile();
    if (S.step === 2) renderGrid();
  }

  /* ---------------------------------------------------------- boot */
  $("#testBanner").hidden = !!ENDPOINT;
  window.addEventListener("beforeunload", saveNow);
  // The grid's progress bar sticks just below the (sticky) top bar, whose height varies with screen width.
  const setTopbarH = () => document.documentElement.style.setProperty("--topbar-h", $(".topbar").offsetHeight + "px");
  setTopbarH(); window.addEventListener("resize", debounce(setTopbarH, 150));
  syncOrder();
  initWelcome();
  fillProfile(); // populates country-dependent suggestion lists
  applyI18n();
  // Resume where the person left off (never past consent, never on the "done" screen).
  let resume = S.consent ? Math.min(S.step || 0, 2) : 0;
  if (resume === 2 && !hasProfile()) resume = 1;
  go(resume, { noHistory: true });
  try { history.replaceState({ step: S.step }, "", location.search + "#" + STEP_HASH[S.step]); } catch (e) { /* ignore */ }
  flushOutbox();
})();
