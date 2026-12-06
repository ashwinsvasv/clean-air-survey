/* Clean air on the go: gamified survey.
 * Question wording, options, scale points and order follow
 * survey/google-form-build-sheet.md exactly. The game layer (AQI meter, levels,
 * mascot, confetti) only reacts to progress, never to which answer is picked. */
(function () {
  "use strict";

  const APP_VERSION = "1.0.0";
  const CFG = window.SURVEY_CONFIG || {};
  const ENDPOINT = (CFG.ENDPOINT_URL || "").trim();
  const PARAMS = new URLSearchParams(location.search);
  const IS_TEST = PARAMS.get("test") === "1";
  const STORE_KEY = "cleanair_survey_state_v1";
  const QUEUE_KEY = "cleanair_survey_queue_v1";

  // ---------------------------------------------------------------- content
  const LIK = ["Strongly disagree", "Disagree", "Neither agree nor disagree", "Agree", "Strongly agree"];
  const IMP = ["Not at all important", "Not important", "Neutral", "Important", "Very important"];
  const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

  const SURVEY_TITLE = "Clean air on the go: a 7-minute student survey";
  const WELCOME = "We are MBA students at IIM Lucknow studying how people in Indian cities deal with air pollution, and their views on a new personal air purifier. The survey takes about 7 minutes. There are no right or wrong answers. Your answers are anonymous and will only be used for our course project. You can stop at any time.";
  const THANKS = "Thank you! Your answers have been recorded. Feel free to share this survey with friends and family in Delhi NCR, Mumbai, Bengaluru or Chennai.";
  const SCREENOUT = "Thank you for your interest. This survey is for adults aged 18 to 60 who live or work in Delhi NCR, Mumbai, Bengaluru or Chennai.";

  const CONCEPT_P1 = "Imagine a new personal air purifier: an ultra-light device worn around the neck like a small pendant. It uses ion-neutralizing technology, so there is no filter to replace. It is designed to reduce airborne pollutants within about 1.5 feet (45 cm) of you, close to your nose and mouth. It recharges from any 5V USB charger, such as a phone charger, in about 2 hours.";
  const CONCEPT_A = "The company says the device removes PM2.5 particles, smoke, pollen, dust, viruses, bacteria and other harmful substances from the air around you.";
  const CONCEPT_B = CONCEPT_A + " These results have been confirmed by an independent, government-accredited testing laboratory, which also certified that the device releases no harmful ozone. The test certificate is published. A built-in sensor shows the live air quality around you in a phone app.";

  const FORMS = [
    { key: "pendant", name: "Pendant purifier", img: "images/pendant.png", title: "Pendant purifier: an ultra-light purifier worn around the neck that cleans the air close to your face." },
    { key: "phone_module", name: "Phone-back module", img: "images/phone-module.png", title: "Phone-back module: a slim purifier that attaches magnetically to the back of your phone and cleans the air around you." },
    { key: "hand_fan", name: "Handheld fan purifier", img: "images/hand-fan.png", title: "Handheld fan purifier: a handheld fan with a built-in purifier that blows cooling, cleaned air towards your face." },
    { key: "helmet", name: "Helmet purifier", img: "images/helmet.png", title: "Helmet purifier: a purifier built into the chin of a two-wheeler helmet that cleans the air you breathe while riding." },
  ];

  const LEVELS = {
    1: "Welcome",
    2: "About you",
    3: "Your day and the air around you",
    4: "A new product idea",
    5: "Your views on this device",
    6: "Four ways to carry it",
    7: "A few details about you",
  };

  const SCREENS = [
    { id: "S1", level: 1, type: "single", key: "S1_consent", welcome: true, title: "Do you agree to take part?",
      options: ["Yes, I agree", "No"] },
    { id: "S2", level: 2, type: "single", key: "S2_age", title: "What is your age?",
      options: ["Under 18", "18–24", "25–34", "35–44", "45–60", "Over 60"] },
    { id: "S3", level: 2, type: "single", key: "S3_city", title: "Which city do you live or work in?",
      options: ["Delhi NCR (Delhi, Gurugram, Noida, Ghaziabad, Faridabad)", "Mumbai (incl. Thane, Navi Mumbai)", "Bengaluru", "Chennai", "Other city"] },

    { id: "Q1", level: 3, type: "single", key: "Q1_travel", title: "How do you usually travel on most days?", hint: "(pick the one you use most)",
      options: ["Two-wheeler (riding or pillion)", "Walking or cycling", "Bus", "Auto-rickshaw or shared auto", "Metro or local train", "Car or cab", "I mostly work or study from home"] },
    { id: "Q2", level: 3, type: "multi", key: "Q2_bad_air_months", compact: true, title: "In which months does the air in your city feel harmful to breathe?", hint: "(select all that apply)",
      options: MONTHS.concat(["None, the air feels fine all year"]), exclusive: "None, the air feels fine all year" },
    { id: "Q3", level: 3, type: "multi", key: "Q3_bad_air_actions", title: "What do you usually do on days when the air is bad?", hint: "(select all that apply)",
      options: ["Wear a mask outdoors", "Use an air purifier at home", "Use an air purifier in the car", "Stay indoors more than usual", "Avoid outdoor exercise or sport", "Check an AQI app or website", "Nothing in particular", "Other:"],
      exclusive: "Nothing in particular", otherOption: "Other:", otherKey: "Q3_other_text" },
    { id: "Q4", level: 3, type: "grid", prefix: "Q4", scale: LIK, shuffle: true, title: "How much do you agree with each statement?",
      rows: ["I am used to the air in my city.", "Air pollution affects my health on a day-to-day basis.", "I trust the official AQI figures I see.",
        "Wearing a mask is uncomfortable for me (heat, fogged glasses or difficulty breathing).", "I would feel awkward wearing a visible device in public.",
        "I worry more about the air my parents or children breathe than about my own."] },

    { id: "CONCEPT", level: 4, type: "concept" },

    { id: "Q5", level: 5, type: "grid", prefix: "Q5", scale: LIK, shuffle: true, note: "Answer based on the device you just read about.",
      title: "How much do you agree with each statement about this device?",
      rows: ["It would clean the air I breathe even while I am moving around.", "I believe the claims made about this device.",
        "It would protect me better than a mask does.", "With this device, I would spend more time outdoors on bad-air days."] },
    { id: "Q6", level: 5, type: "grid", prefix: "Q6", scale: LIK, shuffle: false, title: "How much do you agree with each statement?",
      rows: ["I am likely to buy this product the next time I need protection from air pollution.",
        "I would consider buying this product even if other options were available.", "I intend to try this product in the near future."] },
    { id: "Q6a", level: 5, type: "single", key: "Q6a_attention", title: "To show that you are reading carefully, please select Disagree for this question.", options: LIK },
    { id: "Q7", level: 5, type: "grid", prefix: "Q7", scale: IMP, shuffle: true,
      title: "If you were buying a personal air purifier, how important would each of these be to you?",
      rows: ["Works even when I am walking or riding", "Certified by an independent testing lab", "Shows the live air quality around me", "Small and discreet", "Quiet",
        "No running cost (no filters to replace)", "Long battery life", "Easy to carry, so I won't forget it", "Safe to wear near my face (no ozone or radiation)"] },
    { id: "Q8", level: 5, type: "bipolar", prefix: "Q8", title: "Compared with an N95 mask, this device would be…",
      hint: "−3 means much more like the left word, +3 much more like the right word, 0 means about the same.",
      rows: [["Less comfortable", "More comfortable"], ["Less protective", "More protective"], ["Worse-looking", "Better-looking"],
        ["Costlier to run", "Cheaper to run"], ["Harder to carry", "Easier to carry"]] },
    { id: "Q9", level: 5, type: "single", key: "Q9_max_price", title: "What is the most you would pay for this device?",
      options: ["Under ₹1,000", "₹1,000 – ₹1,999", "₹2,000 – ₹2,999", "₹3,000 – ₹4,999", "₹5,000 – ₹7,999", "₹8,000 or more", "I would not buy it at any price"] },

    { id: "FORMS", level: 6, type: "gallery" },
    { id: "Q10", level: 6, type: "rank", prefix: "Q10", shuffle: true,
      title: "If this technology came in each of these forms, rank them from the one you would be most likely to use (1st) to the least likely (4th)." },

    { id: "P1", level: 7, type: "single", key: "P1_gender", title: "Gender", options: ["Woman", "Man", "Non-binary", "Prefer not to say"] },
    { id: "P2", level: 7, type: "single", key: "P2_occupation", title: "What do you currently do?",
      options: ["Student", "Salaried employee", "Self-employed or business", "Homemaker", "Retired", "Other"] },
    { id: "P3", level: 7, type: "single", key: "P3_income", title: "Monthly household income",
      options: ["Under ₹25,000", "₹25,000 – ₹49,999", "₹50,000 – ₹99,999", "₹1,00,000 – ₹1,99,999", "₹2,00,000 or more", "Prefer not to say"] },
    { id: "P4", level: 7, type: "multi", key: "P4_household_groups", title: "Does anyone in your household fall in these groups?", hint: "(select all that apply)",
      options: ["Aged 60 or over", "Under 12 years old", "Has asthma, allergies or another breathing condition", "None of these"], exclusive: "None of these" },
    { id: "P5", level: 7, type: "single", key: "P5_glasses", title: "Do you wear glasses?", options: ["Yes", "No", "Only sometimes"] },
  ];

  const SCREENOUT_RULES = {
    S1_consent: { "No": "no_consent" },
    S2_age: { "Under 18": "age_under_18", "Over 60": "age_over_60" },
    S3_city: { "Other city": "city_other" },
  };

  // Fixed column order sent to the sheet (every submission has every column).
  const COLUMNS = (function () {
    const c = ["response_id", "status", "screenout_reason", "is_test", "arm", "arm_label", "started_at", "finished_at",
      "duration_sec", "concept_view_sec", "device", "app_version",
      "S1_consent", "S2_age", "S3_city", "Q1_travel", "Q2_bad_air_months", "Q2_month_count", "Q3_bad_air_actions", "Q3_other_text"];
    SCREENS.forEach(function (s) {
      if (s.prefix === "Q4" || s.prefix === "Q5" || s.prefix === "Q6" || s.prefix === "Q7" || s.prefix === "Q8") {
        s.rows.forEach(function (_, i) { c.push(s.prefix + "_" + (i + 1)); });
        if (s.shuffle) c.push(s.prefix + "_row_order");
        if (s.prefix === "Q6") c.push("Q6a_attention", "attention_pass");
      }
    });
    c.push("Q9_max_price");
    FORMS.forEach(function (f) { c.push("Q10_rank_" + f.key); });
    c.push("Q10_first_choice", "Q10_row_order", "P1_gender", "P2_occupation", "P3_income", "P4_household_groups", "P5_glasses");
    return c;
  })();

  const FACTS = [
    "PM2.5 particles are about 30 times thinner than a human hair, which is why they can travel deep into the lungs.",
    "An adult breathes in roughly 11,000 litres of air every day.",
    "India's AQI has six bands: Good, Satisfactory, Moderate, Poor, Very Poor and Severe.",
    "The word “smog” is a blend of “smoke” and “fog”, first used in the early 1900s.",
  ];

  // ------------------------------------------------------------------ state
  let state = loadState() || freshState();
  function freshState() {
    return {
      id: uuid(), idx: 0, history: [], answers: {}, rowOrders: {}, arm: null,
      startedAt: new Date().toISOString(), conceptStart: null, conceptSec: null, done: null,
    };
  }
  function loadState() {
    try { const s = JSON.parse(localStorage.getItem(STORE_KEY)); return s && s.id && !s.done ? s : null; } catch (e) { return null; }
  }
  function saveState() { try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) { /* private mode */ } }
  function clearState() { try { localStorage.removeItem(STORE_KEY); } catch (e) { /* ignore */ } }

  function uuid() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return "r" + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
  }
  function randomUnit() {
    if (window.crypto && crypto.getRandomValues) { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] / 4294967296; }
    return Math.random();
  }
  function shuffled(n) {
    const a = []; for (let i = 0; i < n; i++) a.push(i);
    for (let i = n - 1; i > 0; i--) { const j = Math.floor(randomUnit() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function rowOrder(s, n) {
    if (!state.rowOrders[s.id]) state.rowOrders[s.id] = s.shuffle ? shuffled(n) : Array.from({ length: n }, function (_, i) { return i; });
    return state.rowOrders[s.id];
  }

  // -------------------------------------------------------------- utilities
  const $app = document.getElementById("app");
  function el(tag, attrs, children) {
    const e = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      if (k === "class") e.className = attrs[k];
      else if (k === "text") e.textContent = attrs[k];
      else if (k.slice(0, 2) === "on") e.addEventListener(k.slice(2), attrs[k]);
      else e.setAttribute(k, attrs[k]);
    });
    (children || []).forEach(function (c) { if (c) e.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return e;
  }
  const TOTAL = SCREENS.length;
  function progress() { return state.done === "complete" ? 1 : Math.min(1, state.idx / TOTAL); }

  // ---------------------------------------------------------- game visuals
  const AQI_BANDS = [
    [50, "Good", "#2e9e4f"], [100, "Satisfactory", "#8bc34a"], [200, "Moderate", "#d4a017"],
    [300, "Poor", "#ef7d22"], [400, "Very Poor", "#d32f2f"], [999, "Severe", "#7e0023"],
  ];
  function lerp(a, b, t) { return a + (b - a) * t; }
  function mix(c1, c2, t) {
    const p = function (c) { return [1, 3, 5].map(function (i) { return parseInt(c.slice(i, i + 2), 16); }); };
    const a = p(c1), b = p(c2);
    return "#" + a.map(function (v, i) { return Math.round(lerp(v, b[i], t)).toString(16).padStart(2, "0"); }).join("");
  }
  function aqiFor(p) { return Math.round(lerp(420, 18, p)); }

  function updateHud() {
    const p = progress();
    const aqi = aqiFor(p);
    const band = AQI_BANDS.find(function (b) { return aqi <= b[0]; });
    document.getElementById("aqi-num").textContent = aqi;
    document.getElementById("aqi-cat").textContent = band[1];
    document.getElementById("aqi").style.background = band[2];
    document.getElementById("bar-fill").style.width = Math.round(p * 100) + "%";
    document.getElementById("bar").setAttribute("aria-valuenow", Math.round(p * 100));
    const s = SCREENS[Math.min(state.idx, TOTAL - 1)];
    document.getElementById("level-chip").textContent = state.done === "complete" ? "All levels cleared" : state.done ? "Thanks!" : "Level " + s.level + " of 7";
    const root = document.documentElement.style;
    root.setProperty("--sky-top", mix("#5d5448", "#3aa0e0", p));
    root.setProperty("--sky-bottom", mix("#8a7d6b", "#c9ecff", p));
    document.querySelector('meta[name="theme-color"]').setAttribute("content", mix("#5d5448", "#3aa0e0", p));
    // mascot
    const curve = lerp(-12, 16, p);
    document.getElementById("puff-mouth").setAttribute("d", "M34 66 Q50 " + (66 + curve).toFixed(1) + " 66 66");
    document.getElementById("puff-body").style.fill = mix("#a79a87", "#67d4b4", p);
    document.getElementById("puff").classList.toggle("happy", p > 0.55);
    smog.target = p;
  }
  function bouncePuff() {
    const pf = document.getElementById("puff");
    pf.classList.remove("bounce"); void pf.getBoundingClientRect(); pf.classList.add("bounce");
  }

  // drifting smog particles that thin out as the air clears
  const smog = (function () {
    const cv = document.getElementById("smog");
    const ctx = cv.getContext("2d");
    const reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    const MAX = 70;
    let w, h, parts = [], cur = 0;
    const api = { target: 0 };
    function resize() { w = cv.width = innerWidth * devicePixelRatio; h = cv.height = innerHeight * devicePixelRatio; }
    function spawn() {
      return { x: Math.random() * w, y: Math.random() * h, r: (6 + Math.random() * 26) * devicePixelRatio,
        vx: (Math.random() - .5) * .25 * devicePixelRatio, vy: (-.05 - Math.random() * .2) * devicePixelRatio, a: .05 + Math.random() * .12 };
    }
    for (let i = 0; i < MAX; i++) parts.push(spawn());
    function frame() {
      cur += (api.target - cur) * 0.03;
      const n = Math.min(MAX, Math.round((MAX - 4) * Math.pow(1 - cur, 1.3)) + 4);
      ctx.clearRect(0, 0, w, h);
      for (let i = 0; i < n; i++) {
        const q = parts[i];
        q.x += q.vx; q.y += q.vy;
        if (q.y < -q.r) { q.y = h + q.r; q.x = Math.random() * w; }
        if (q.x < -q.r) q.x = w + q.r; if (q.x > w + q.r) q.x = -q.r;
        const shade = Math.round(lerp(70, 255, cur));
        ctx.beginPath();
        ctx.fillStyle = "rgba(" + Math.round(lerp(60, 255, cur)) + "," + Math.round(lerp(52, 255, cur)) + "," + shade + "," + (q.a * (1 - cur * .5)).toFixed(3) + ")";
        ctx.arc(q.x, q.y, q.r, 0, Math.PI * 2);
        ctx.fill();
      }
      if (!reduce) requestAnimationFrame(frame);
    }
    addEventListener("resize", function () { resize(); if (reduce) frame(); });
    resize(); frame();
    return api;
  })();

  function showLevelUp(fromLevel, toLevel, aqiFrom, aqiTo) {
    return new Promise(function (resolve) {
      const box = document.getElementById("levelup");
      document.getElementById("levelup-title").textContent = "Level " + fromLevel + " cleared!";
      document.getElementById("levelup-sub").textContent = "AQI " + aqiFrom + " → " + aqiTo + " · Next: " + LEVELS[toLevel];
      box.hidden = false;
      let finished = false;
      const done = function () { if (finished) return; finished = true; box.hidden = true; box.removeEventListener("click", done); resolve(); };
      box.addEventListener("click", done);
      setTimeout(done, 1300);
    });
  }

  function confetti() {
    const c = document.getElementById("confetti");
    const colors = ["#67d4b4", "#4cc9f0", "#ffd166", "#ff8fa3", "#14a37f"];
    for (let i = 0; i < 70; i++) {
      const d = el("div", { class: "confetto" });
      d.style.left = Math.random() * 100 + "vw";
      d.style.background = colors[i % colors.length];
      d.style.animationDuration = (2 + Math.random() * 2.2) + "s";
      d.style.animationDelay = (Math.random() * .6) + "s";
      c.appendChild(d);
    }
    setTimeout(function () { c.innerHTML = ""; }, 5200);
  }

  // ------------------------------------------------------------- rendering
  let navMsg, nextBtn;

  function render() {
    updateHud();
    $app.innerHTML = "";
    if (state.done) return renderEnd();
    const s = SCREENS[state.idx];
    const card = el("section", { class: "card", "aria-labelledby": "qtitle" });
    if (s.type === "concept") renderConcept(card);
    else if (s.type === "gallery") renderGallery(card);
    else {
      if (s.welcome) {
        card.appendChild(el("p", { class: "eyebrow", text: "Welcome, clean-air explorer" }));
        card.appendChild(el("h2", { class: "welcome-title", text: SURVEY_TITLE }));
        card.appendChild(el("p", { class: "intro", text: WELCOME }));
      } else {
        card.appendChild(el("p", { class: "eyebrow", text: LEVELS[s.level] }));
      }
      if (s.note) card.appendChild(el("p", { class: "section-note", text: s.note }));
      card.appendChild(el("h1", { class: "qtitle", id: "qtitle", text: s.title }));
      if (s.hint) card.appendChild(el("p", { class: "hint", text: s.hint }));
      if (s.type === "single") renderSingle(card, s);
      else if (s.type === "multi") renderMulti(card, s);
      else if (s.type === "grid") renderGrid(card, s);
      else if (s.type === "bipolar") renderBipolar(card, s);
      else if (s.type === "rank") renderRank(card, s);
    }
    $app.appendChild(card);
    renderNav(s);
    window.scrollTo({ top: 0, behavior: "instant" in window ? "instant" : "auto" });
    $app.focus({ preventScroll: true });
    if (s.type === "concept" && !state.conceptStart) { state.conceptStart = Date.now(); saveState(); }
  }

  function renderNav(s) {
    const old = document.querySelector(".nav"); if (old) old.remove();
    navMsg = el("div", { class: "nav-msg", role: "status", "aria-live": "polite" });
    nextBtn = el("button", { class: "btn btn-primary", type: "button", onclick: next },
      [s.id === "P5" ? "Finish and clear the air ✨" : s.welcome ? "Start" : "Next"]);
    const inner = el("div", { class: "nav-inner" }, [
      state.history.length ? el("button", { class: "btn btn-ghost", type: "button", "aria-label": "Back", onclick: back }, ["←"]) : null,
      nextBtn,
    ]);
    document.body.appendChild(el("nav", { class: "nav" }, [navMsg, inner]));
    refreshNext();
  }
  function refreshNext() {
    const s = SCREENS[state.idx];
    if (nextBtn) nextBtn.disabled = !isValid(s);
    if (navMsg) navMsg.textContent = "";
  }

  function optionButton(label, selected, multi, onClick) {
    return el("button", { class: "opt" + (multi ? " multi" : "") + (selected ? " sel" : ""), type: "button",
      role: multi ? "checkbox" : "radio", "aria-checked": selected ? "true" : "false", onclick: onClick },
    [el("span", { class: "mark", "aria-hidden": "true" }), el("span", { text: label })]);
  }

  function renderSingle(card, s) {
    const wrap = el("div", { class: "opts", role: "radiogroup", "aria-labelledby": "qtitle" });
    s.options.forEach(function (o) {
      wrap.appendChild(optionButton(o, state.answers[s.key] === o, false, function () {
        state.answers[s.key] = o; saveState();
        wrap.querySelectorAll(".opt").forEach(function (b) {
          const on = b.textContent === o; b.classList.toggle("sel", on); b.setAttribute("aria-checked", on);
        });
        refreshNext();
        clearTimeout(renderSingle.t);
        renderSingle.t = setTimeout(function () { if (SCREENS[state.idx] === s) next(); }, 380);
      }));
    });
    card.appendChild(wrap);
  }

  function renderMulti(card, s) {
    const wrap = el("div", { class: "opts" + (s.compact ? " compact" : ""), role: "group", "aria-labelledby": "qtitle" });
    const cur = function () { return state.answers[s.key] || []; };
    let other;
    function paint() {
      wrap.querySelectorAll(".opt").forEach(function (b) {
        const on = cur().indexOf(b.dataset.v) >= 0; b.classList.toggle("sel", on); b.setAttribute("aria-checked", on);
      });
      if (other) other.hidden = cur().indexOf(s.otherOption) < 0;
      refreshNext();
    }
    s.options.forEach(function (o) {
      const b = optionButton(o, cur().indexOf(o) >= 0, true, function () {
        let v = cur().slice();
        if (v.indexOf(o) >= 0) v = v.filter(function (x) { return x !== o; });
        else if (o === s.exclusive) v = [o];
        else { v = v.filter(function (x) { return x !== s.exclusive; }); v.push(o); }
        v.sort(function (a, b2) { return s.options.indexOf(a) - s.options.indexOf(b2); });
        state.answers[s.key] = v; saveState(); paint();
        if (o === s.otherOption && v.indexOf(o) >= 0 && other) other.focus();
      });
      b.dataset.v = o;
      if (s.compact && o === s.exclusive) b.classList.add("wide");
      wrap.appendChild(b);
    });
    card.appendChild(wrap);
    if (s.otherOption) {
      other = el("input", { class: "other-input", type: "text", maxlength: "200", placeholder: "Please describe", "aria-label": "Other, please describe" });
      other.value = state.answers[s.otherKey] || "";
      other.addEventListener("input", function () { state.answers[s.otherKey] = other.value; saveState(); refreshNext(); });
      wrap.appendChild(other);
    }
    paint();
  }

  function scaleRow(labelNode, key, values, labels, extraClass, rowEl) {
    const sc = el("div", { class: "scale " + (extraClass || ""), role: "radiogroup" });
    sc.style.gridTemplateColumns = "repeat(" + values.length + ", 1fr)";
    values.forEach(function (v, i) {
      const b = el("button", { class: "scale-btn" + (state.answers[key] === v ? " sel" : ""), type: "button", role: "radio",
        "aria-checked": state.answers[key] === v ? "true" : "false", "aria-label": labels[i],
        onclick: function () {
          state.answers[key] = v; saveState();
          sc.querySelectorAll(".scale-btn").forEach(function (x, j) { x.classList.toggle("sel", j === i); x.setAttribute("aria-checked", j === i); });
          rowEl.classList.add("done"); rowEl.classList.remove("missing");
          refreshNext();
          const nxt = rowEl.nextElementSibling;
          if (nxt && !nxt.classList.contains("done")) setTimeout(function () { nxt.scrollIntoView({ behavior: "smooth", block: "center" }); }, 160);
        } }, [el("span", { class: "dot", text: extraClass === "seven" ? String(v > 0 ? "+" + v : v).replace("-", "−") : "" }),
        extraClass === "seven" ? null : el("span", { text: labels[i] })]);
      sc.appendChild(b);
    });
    return sc;
  }

  function renderGrid(card, s) {
    const rows = el("div", { class: "rows" });
    const vals = s.scale.map(function (_, i) { return i + 1; });
    rowOrder(s, s.rows.length).forEach(function (ri) {
      const key = s.prefix + "_" + (ri + 1);
      const r = el("div", { class: "row" + (state.answers[key] ? " done" : ""), "data-key": key });
      r.appendChild(el("p", { class: "row-label" }, [s.rows[ri], el("span", { class: "tick", "aria-hidden": "true", text: "✓" })]));
      r.appendChild(scaleRow(null, key, vals, s.scale, "", r));
      rows.appendChild(r);
    });
    card.appendChild(rows);
  }

  function renderBipolar(card, s) {
    const rows = el("div", { class: "rows" });
    const vals = [-3, -2, -1, 0, 1, 2, 3];
    s.rows.forEach(function (pair, ri) {
      const key = s.prefix + "_" + (ri + 1);
      const r = el("div", { class: "row" + (state.answers[key] !== undefined ? " done" : ""), "data-key": key });
      r.appendChild(el("div", { class: "bipolar-ends" }, [el("span", { text: pair[0] }), el("span", { text: pair[1] })]));
      const labels = vals.map(function (v) { return (v > 0 ? "+" + v : String(v)) + " (" + pair[0] + " to " + pair[1] + ")"; });
      r.appendChild(scaleRow(null, key, vals, labels, "seven", r));
      rows.appendChild(r);
    });
    card.appendChild(rows);
  }

  function renderRank(card, s) {
    const rows = el("div", { class: "rows" });
    const ranks = ["1st", "2nd", "3rd", "4th"];
    const keyOf = function (f) { return "Q10_rank_" + f.key; };
    function paint() {
      const taken = FORMS.map(function (f) { return state.answers[keyOf(f)]; });
      rows.querySelectorAll(".row").forEach(function (r) {
        const mine = state.answers[r.dataset.key];
        r.classList.toggle("done", !!mine);
        r.querySelectorAll(".rank-btn").forEach(function (b) {
          const v = +b.dataset.v;
          b.classList.toggle("sel", mine === v);
          b.setAttribute("aria-checked", mine === v);
          b.classList.toggle("taken", taken.indexOf(v) >= 0);
        });
      });
      refreshNext();
    }
    rowOrder(s, FORMS.length).forEach(function (fi) {
      const f = FORMS[fi];
      const r = el("div", { class: "row", "data-key": keyOf(f) });
      r.appendChild(el("div", { class: "rank-row" }, [el("img", { class: "rank-thumb", src: f.img, alt: "" }),
        el("p", { class: "row-label", style: "margin:0" }, [f.name, el("span", { class: "tick", "aria-hidden": "true", text: "✓" })])]));
      const btns = el("div", { class: "rank-btns", role: "radiogroup", "aria-label": f.name });
      ranks.forEach(function (lab, i) {
        const v = i + 1;
        const b = el("button", { class: "rank-btn", type: "button", role: "radio", "aria-label": f.name + ": " + lab, text: lab,
          onclick: function () {
            // one response per column: taking a rank frees it from any other row
            FORMS.forEach(function (o) { if (o !== f && state.answers[keyOf(o)] === v) delete state.answers[keyOf(o)]; });
            state.answers[keyOf(f)] = v; saveState(); paint();
          } });
        b.dataset.v = v;
        btns.appendChild(b);
      });
      r.appendChild(btns);
      rows.appendChild(r);
    });
    card.appendChild(rows);
    paint();
  }

  function renderConcept(card) {
    assignArm();
    card.appendChild(el("p", { class: "eyebrow", text: LEVELS[4] }));
    card.appendChild(el("h1", { class: "qtitle", id: "qtitle", text: "A new product idea" }));
    card.appendChild(el("div", { class: "concept" }, [
      el("p", { text: CONCEPT_P1 }),
      el("p", { text: state.arm === "B" ? CONCEPT_B : CONCEPT_A }),
    ]));
    card.appendChild(el("p", { class: "read-note", text: "Please read this description carefully, then click Next." }));
  }

  function renderGallery(card) {
    card.appendChild(el("p", { class: "eyebrow", text: LEVELS[6] }));
    card.appendChild(el("h1", { class: "qtitle", id: "qtitle", text: "Four ways to carry it" }));
    card.appendChild(el("p", { class: "hint", text: "The device you read about is a pendant. The same technology could also come in other forms. Please look at the four ideas below." }));
    const g = el("div", { class: "gallery" });
    FORMS.forEach(function (f) {
      g.appendChild(el("figure", { class: "gcard", style: "margin:0" }, [el("img", { src: f.img, alt: f.name, loading: "lazy", width: "800", height: "600" }),
        el("figcaption", {}, [el("p", { text: f.title })])]));
    });
    card.appendChild(g);
  }

  function assignArm() {
    if (state.arm) return;
    const forced = IS_TEST ? (PARAMS.get("arm") || "").toUpperCase() : "";
    state.arm = forced === "A" || forced === "B" ? forced : (randomUnit() < 0.5 ? "A" : "B");
    saveState();
  }

  // ------------------------------------------------------------ validation
  function isValid(s) {
    const a = state.answers;
    switch (s.type) {
      case "single": return !!a[s.key];
      case "multi": {
        const v = a[s.key] || [];
        if (!v.length) return false;
        if (s.otherOption && v.indexOf(s.otherOption) >= 0 && !(a[s.otherKey] || "").trim()) return false;
        return true;
      }
      case "grid": case "bipolar": return s.rows.every(function (_, i) { return a[s.prefix + "_" + (i + 1)] !== undefined; });
      case "rank": return FORMS.every(function (f) { return a["Q10_rank_" + f.key]; });
      default: return true;
    }
  }

  // ------------------------------------------------------------ navigation
  let busy = false;
  async function next() {
    if (busy) return;
    const s = SCREENS[state.idx];
    if (!isValid(s)) {
      document.querySelectorAll(".row").forEach(function (r) {
        const k = r.dataset.key;
        if (k && state.answers[k] === undefined) { r.classList.remove("missing"); void r.offsetWidth; r.classList.add("missing"); }
      });
      const firstMissing = document.querySelector(".row.missing");
      if (firstMissing) firstMissing.scrollIntoView({ behavior: "smooth", block: "center" });
      navMsg.textContent = s.type === "multi" && s.otherOption ? "Please pick at least one, and fill in “Other” if you ticked it." : "Please answer every part to continue.";
      return;
    }
    busy = true;
    try {
      if (s.type === "concept" && state.conceptStart && state.conceptSec === null) {
        state.conceptSec = Math.round((Date.now() - state.conceptStart) / 1000);
      }
      const rule = SCREENOUT_RULES[s.key];
      if (rule && rule[state.answers[s.key]]) {
        await finish("screened_out", rule[state.answers[s.key]]);
        return;
      }
      if (state.idx === TOTAL - 1) { await finish("complete", ""); return; }
      const fromAqi = aqiFor(progress());
      await leave();
      state.history.push(state.idx);
      state.idx += 1;
      saveState();
      bouncePuff();
      const nextLevel = SCREENS[state.idx].level;
      if (nextLevel !== s.level) {
        updateHud();
        await showLevelUp(s.level, nextLevel, fromAqi, aqiFor(progress()));
      }
      render();
    } finally { busy = false; }
  }
  async function back() {
    if (busy || !state.history.length) return;
    busy = true;
    await leave();
    state.idx = state.history.pop();
    saveState(); render();
    busy = false;
  }
  function leave() {
    return new Promise(function (r) {
      const c = $app.querySelector(".card");
      if (!c) return r();
      c.classList.add("out"); setTimeout(r, 200);
    });
  }

  // ------------------------------------------------------------ submission
  function buildPayload(status, reason) {
    const a = state.answers;
    const out = {};
    COLUMNS.forEach(function (c) { out[c] = ""; });
    Object.keys(a).forEach(function (k) {
      if (!(k in out)) return;
      out[k] = Array.isArray(a[k]) ? a[k].join("; ") : a[k];
    });
    out.response_id = state.id;
    out.status = status;
    out.screenout_reason = reason || "";
    out.is_test = IS_TEST ? "TRUE" : "FALSE";
    out.arm = state.arm || "";
    out.arm_label = state.arm === "A" ? "Claims only" : state.arm === "B" ? "Certified + live sensor" : "";
    out.started_at = state.startedAt;
    out.finished_at = new Date().toISOString();
    out.duration_sec = Math.round((Date.now() - new Date(state.startedAt).getTime()) / 1000);
    out.concept_view_sec = state.conceptSec === null ? "" : state.conceptSec;
    out.device = /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent) ? "mobile" : "desktop";
    out.app_version = APP_VERSION;
    out.Q2_month_count = Array.isArray(a.Q2_bad_air_months) ? a.Q2_bad_air_months.filter(function (m) { return MONTHS.indexOf(m) >= 0; }).length : "";
    if (a.Q6a_attention) out.attention_pass = a.Q6a_attention === "Disagree" ? "TRUE" : "FALSE";
    ["Q4", "Q5", "Q7"].forEach(function (id) {
      if (state.rowOrders[id] && a[id + "_1"] !== undefined) out[id + "_row_order"] = state.rowOrders[id].map(function (i) { return i + 1; }).join(",");
    });
    if (state.rowOrders.Q10 && a.Q10_rank_pendant) {
      out.Q10_row_order = state.rowOrders.Q10.map(function (i) { return FORMS[i].key; }).join(",");
      const first = FORMS.find(function (f) { return a["Q10_rank_" + f.key] === 1; });
      out.Q10_first_choice = first ? first.name : "";
    }
    return out;
  }

  function post(payload) {
    if (!ENDPOINT) return Promise.reject(new Error("no endpoint"));
    // text/plain avoids a CORS preflight, which Apps Script cannot answer.
    return fetch(ENDPOINT, { method: "POST", mode: "no-cors", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(payload), keepalive: true });
  }
  function queue() { try { return JSON.parse(localStorage.getItem(QUEUE_KEY)) || []; } catch (e) { return []; } }
  function setQueue(q) { try { localStorage.setItem(QUEUE_KEY, JSON.stringify(q)); } catch (e) { /* ignore */ } }
  async function flushQueue() {
    if (!ENDPOINT) return;
    const q = queue(); if (!q.length) return;
    const left = [];
    for (const p of q) { try { await post(p); } catch (e) { left.push(p); } }
    setQueue(left);
  }

  async function finish(status, reason) {
    const payload = buildPayload(status, reason);
    state.done = status;
    state.screenoutReason = reason;
    clearState();
    if (status === "complete") confetti();
    render();
    const msg = document.getElementById("saving");
    if (!ENDPOINT) {
      console.warn("[survey] DEMO MODE: no ENDPOINT_URL set in config.js. Payload:", payload);
      if (msg) msg.textContent = "Demo mode: this response was not saved.";
      return;
    }
    try {
      await post(payload);
      if (msg) msg.textContent = "";
    } catch (e) {
      const q = queue(); q.push(payload); setQueue(q);
      if (msg) msg.textContent = "You seem to be offline. Your answers are saved on this device and will be sent next time you open the survey.";
    }
  }

  function renderEnd() {
    const old = document.querySelector(".nav"); if (old) old.remove();
    const card = el("section", { class: "card end" });
    if (state.done === "complete") {
      card.appendChild(el("div", { class: "badge", "aria-hidden": "true" }));
      card.querySelector(".badge").innerHTML = '<svg viewBox="0 0 100 100"><circle cx="50" cy="52" r="40" fill="#e9fbf5"/><circle cx="36" cy="46" r="5.5" fill="#243b4a"/><circle cx="64" cy="46" r="5.5" fill="#243b4a"/><path d="M32 62 Q50 80 68 62" stroke="#243b4a" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="27" cy="60" r="5" fill="#ff8fa3" opacity=".6"/><circle cx="73" cy="60" r="5" fill="#ff8fa3" opacity=".6"/></svg>';
      card.appendChild(el("p", { class: "eyebrow", text: "Badge unlocked" }));
      card.appendChild(el("h1", { text: "Clean Air Champion" }));
      card.appendChild(el("div", { class: "stats" }, [
        el("div", { class: "stat" }, [el("b", { text: "420 → 18" }), el("span", { text: "AQI you cleared" })]),
        el("div", { class: "stat" }, [el("b", { text: "7 / 7" }), el("span", { text: "levels complete" })]),
      ]));
      card.appendChild(el("p", { class: "thanks", text: THANKS }));
      card.appendChild(el("div", { class: "fact" }, [el("b", { text: "Air fact: " }), FACTS[Math.floor(Math.random() * FACTS.length)]]));
    } else {
      card.appendChild(el("p", { class: "eyebrow", text: "Thanks for stopping by" }));
      card.appendChild(el("h1", { text: "That's all for now" }));
      card.appendChild(el("p", { class: "thanks", text: SCREENOUT }));
    }
    const shareUrl = location.origin + location.pathname;
    const shareBtn = el("button", { class: "btn btn-primary", type: "button", text: "Share the survey", onclick: async function () {
      const data = { title: SURVEY_TITLE, text: "Help clear the air! A 7-minute student survey on air pollution in Indian cities.", url: shareUrl };
      try {
        if (navigator.share) await navigator.share(data);
        else { await navigator.clipboard.writeText(shareUrl); shareBtn.textContent = "Link copied ✓"; }
      } catch (e) { /* user cancelled */ }
    } });
    const wa = el("a", { class: "btn btn-ghost", href: "https://wa.me/?text=" + encodeURIComponent("Help clear the air! A 7-minute student survey: " + shareUrl), target: "_blank", rel: "noopener", text: "WhatsApp", style: "text-decoration:none;text-align:center" });
    card.appendChild(el("div", { class: "share-row" }, [shareBtn, wa]));
    card.appendChild(el("p", { class: "saving", id: "saving", role: "status" }));
    $app.appendChild(card);
    window.scrollTo(0, 0);
  }

  // ------------------------------------------------------------------ boot
  (function boot() {
    const banner = document.getElementById("banner");
    const notes = [];
    if (!ENDPOINT) notes.push("Demo mode: responses are not being saved. Add the Google Sheets link in config.js.");
    if (IS_TEST) notes.push("Test mode: responses are marked is_test = TRUE.");
    if (notes.length) { banner.textContent = notes.join(" "); banner.hidden = false; }
    flushQueue();
    render();
  })();
})();
