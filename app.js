/* Clean air on the go: gamified survey.
 * Question wording, options, scale points and order follow
 * survey/google-form-build-sheet.md exactly. The game layer (AQI meter, levels,
 * mascot, confetti) only reacts to progress, never to which answer is picked. */
(function () {
  "use strict";

  const APP_VERSION = "1.3.0";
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
  const THANKS = "Thank you! Your answers have been recorded. Feel free to share this survey with friends and family who live in an Indian city or town.";
  const SCREENOUT = "Thank you for your interest. This survey is for adults aged 18 to 60 who live or work in an Indian city or town.";

  // Same wording as the build sheet, split into short bullets for easier reading.
  const CONCEPT_INTRO = "Imagine a new personal air purifier: an ultra-light device worn around the neck like a small pendant.";
  const CONCEPT_FEATURES = [
    ["🌿", "No filter to replace", "It uses ion-neutralizing technology, so there is no filter to replace."],
    ["🎯", "Cleans the air near your face", "It is designed to reduce airborne pollutants within about 1.5 feet (45 cm) of you, close to your nose and mouth."],
    ["🔌", "Charges like a phone", "It recharges from any 5V USB charger, such as a phone charger, in about 2 hours."],
  ];
  const CONCEPT_CLAIM = "The company says the device removes PM2.5 particles, smoke, pollen, dust, viruses, bacteria and other harmful substances from the air around you.";
  const CONCEPT_B_EXTRA = [
    ["🔬", "These results have been confirmed by an independent, government-accredited testing laboratory."],
    ["✅", "The laboratory also certified that the device releases no harmful ozone. The test certificate is published."],
    ["📱", "A built-in sensor shows the live air quality around you in a phone app."],
  ];

  const LEVEL_LOOK = {
    1: ["#14a37f", "#e3f6ef", "👋"], 2: ["#2f80ed", "#e6f0fe", "🙋"], 3: ["#d9660f", "#fdeee0", "🏙️"],
    4: ["#7c4dff", "#efe9ff", "💡"], 5: ["#d6336c", "#fde8ef", "💬"], 6: ["#2e9e4f", "#e5f6ea", "🎒"], 7: ["#3f51b5", "#e8ebf8", "📝"],
  };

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

  const OTHER_CITY = "Another city or town";
  const VILLAGE = "A village or rural area";
  // Suggestions only (the person can type any name). Keeps spellings consistent in the data.
  const CITY_SUGGESTIONS = ["Ahmedabad", "Agra", "Amritsar", "Bhopal", "Bhubaneswar", "Chandigarh", "Coimbatore", "Dehradun", "Guwahati", "Hyderabad", "Indore", "Jaipur", "Jodhpur", "Kanpur", "Kochi", "Kolkata", "Lucknow", "Ludhiana", "Madurai", "Mysuru", "Nagpur", "Nashik", "Patna", "Prayagraj", "Pune", "Raipur", "Ranchi", "Surat", "Thiruvananthapuram", "Vadodara", "Varanasi", "Vijayawada", "Visakhapatnam"];

  const SCREENS = [
    { id: "S1", level: 1, type: "single", key: "S1_consent", welcome: true, title: "Do you agree to take part?",
      options: ["Yes, I agree", "No"], icons: { "Yes, I agree": "👍", "No": "✋" } },
    { id: "S2", level: 2, type: "single", key: "S2_age", title: "What is your age?",
      options: ["Under 18", "18–24", "25–34", "35–44", "45–60", "Over 60"] },
    { id: "S3", level: 2, type: "single", key: "S3_city", title: "Which city do you live or work in?", hint: "(in India)",
      options: ["Delhi NCR (Delhi, Gurugram, Noida, Ghaziabad, Faridabad)", "Mumbai (incl. Thane, Navi Mumbai)", "Bengaluru", "Chennai", OTHER_CITY, VILLAGE],
      otherOption: OTHER_CITY, otherKey: "S3_city_other", otherPlaceholder: "Type the name of your city or town", otherList: "cities-list",
      icons: { "Delhi NCR (Delhi, Gurugram, Noida, Ghaziabad, Faridabad)": "🏛️", "Mumbai (incl. Thane, Navi Mumbai)": "🌊", "Bengaluru": "🌳", "Chennai": "🏖️", [OTHER_CITY]: "📍", [VILLAGE]: "🌾" } },

    { id: "Q1", level: 3, type: "single", key: "Q1_travel", title: "How do you usually travel on most days?", hint: "(pick the one you use most)",
      options: ["Two-wheeler (riding or pillion)", "Walking or cycling", "Bus", "Auto-rickshaw or shared auto", "Metro or local train", "Car or cab", "I mostly work or study from home"],
      icons: { "Two-wheeler (riding or pillion)": "🛵", "Walking or cycling": "🚶", "Bus": "🚌", "Auto-rickshaw or shared auto": "🛺", "Metro or local train": "🚇", "Car or cab": "🚗", "I mostly work or study from home": "🏠" } },
    { id: "Q2", level: 3, type: "multi", key: "Q2_bad_air_months", compact: true, title: "In which months does the air in your city feel harmful to breathe?", hint: "(select all that apply)",
      options: MONTHS.concat(["None, the air feels fine all year"]), exclusive: "None, the air feels fine all year" },
    { id: "Q3", level: 3, type: "multi", key: "Q3_bad_air_actions", title: "What do you usually do on days when the air is bad?", hint: "(select all that apply)",
      options: ["Wear a mask outdoors", "Use an air purifier at home", "Use an air purifier in the car", "Stay indoors more than usual", "Avoid outdoor exercise or sport", "Check an AQI app or website", "Nothing in particular", "Other:"],
      exclusive: "Nothing in particular", otherOption: "Other:", otherKey: "Q3_other_text",
      icons: { "Wear a mask outdoors": "😷", "Use an air purifier at home": "🏠", "Use an air purifier in the car": "🚗", "Stay indoors more than usual": "🛋️", "Avoid outdoor exercise or sport": "🏃", "Check an AQI app or website": "📱", "Nothing in particular": "🤷", "Other:": "✏️" } },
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
        "I would consider buying this product even if other options were available.", "I intend to try this product in the near future."],
      // Attention check sits inside this grid, between the real statements (checked later as attention_pass).
      attention: { key: "Q6a_attention", after: 2, label: "To show you are reading carefully, please select “Disagree” for this row." } },
    { id: "Q7", level: 5, type: "grid", prefix: "Q7", scale: IMP, shuffle: true,
      title: "If you were buying a personal air purifier, how important would each of these be to you?",
      rows: ["Works even when I am walking or riding", "Certified by an independent testing lab", "Shows the live air quality around me", "Small and discreet", "Quiet",
        "No running cost (no filters to replace)", "Long battery life", "Easy to carry, so I won't forget it", "Safe to wear near my face (no ozone or radiation)"] },
    { id: "Q8", level: 5, type: "bipolar", prefix: "Q8", title: "Compared with an N95 mask, this device would be…",
      hint: "−3 means much more like the left word, +3 much more like the right word, 0 means about the same.",
      rows: [["Less comfortable", "More comfortable"], ["Less protective", "More protective"], ["Worse-looking", "Better-looking"],
        ["Costlier to run", "Cheaper to run"], ["Harder to carry", "Easier to carry"]] },
    // Van Westendorp price sensitivity meter: asked before Q9 so Q9's price bands cannot anchor it.
    { id: "VW", level: 5, type: "vw",
      title: "Thinking about the pendant you read about, what would you think about its price?",
      hint: "Type a price in rupees (₹) for each question. There are no right or wrong answers. Each price should be higher than the one above it.",
      vwRows: [
        ["VW_too_cheap", "At what price would it be so cheap that you would doubt its quality and not buy it?"],
        ["VW_cheap", "At what price would it be a bargain, a really good buy for the money?"],
        ["VW_expensive", "At what price would it start to feel expensive, but you would still think about buying it?"],
        ["VW_too_expensive", "At what price would it be so expensive that you would not consider buying it?"],
      ] },
    { id: "Q9", level: 5, type: "single", key: "Q9_max_price", title: "What is the most you would pay for this device?",
      options: ["Under ₹1,000", "₹1,000 – ₹1,999", "₹2,000 – ₹2,999", "₹3,000 – ₹4,999", "₹5,000 – ₹7,999", "₹8,000 or more", "I would not buy it at any price"] },

    // Asked of everyone; the follow-up appears only for people who look after someone aged 60+.
    { id: "CARE", level: 5, type: "single", key: "H1_cares_for_60plus", title: "Do you look after anyone aged 60 or over?",
      hint: "(for example a parent, grandparent or other relative; in person or from a distance)", options: ["Yes", "No"] },
    { id: "HYMN", level: 5, type: "grid", prefix: "H2", scale: LIK, shuffle: false,
      showIf: function (a) { return a.H1_cares_for_60plus === "Yes"; }, img: "images/hymn-feature.png",
      note: "Think about the person aged 60 or over that you look after.",
      title: "Imagine the pendant could also play devotional music chosen by the wearer, such as hymns, bhajans, kirtans, shlokas or prayers. How much do you agree?",
      rows: ["This feature would make the pendant more appealing for them.", "They would actually use this feature.", "I would be more likely to buy the pendant for them because of this feature."] },

    { id: "FORMS", level: 6, type: "gallery" },
    { id: "Q10", level: 6, type: "rank", prefix: "Q10", shuffle: true,
      title: "If this technology came in each of these forms, rank them from the one you would be most likely to use (1st) to the least likely (4th)." },

    { id: "P1", level: 7, type: "single", key: "P1_gender", title: "Gender", options: ["Woman", "Man", "Non-binary", "Prefer not to say"] },
    { id: "P2", level: 7, type: "single", key: "P2_occupation", title: "What do you currently do?",
      options: ["Student", "Salaried employee", "Self-employed or business", "Homemaker", "Retired", "Other"],
      icons: { "Student": "🎓", "Salaried employee": "💼", "Self-employed or business": "🏪", "Homemaker": "🏡", "Retired": "🌅", "Other": "✏️" } },
    { id: "P3", level: 7, type: "single", key: "P3_income", title: "Monthly household income",
      options: ["Under ₹25,000", "₹25,000 – ₹49,999", "₹50,000 – ₹99,999", "₹1,00,000 – ₹1,99,999", "₹2,00,000 or more", "Prefer not to say"] },
    { id: "P4", level: 7, type: "multi", key: "P4_household_groups", title: "Does anyone in your household fall in these groups?", hint: "(select all that apply)",
      options: ["Aged 60 or over", "Under 12 years old", "Has asthma, allergies or another breathing condition", "None of these"], exclusive: "None of these" },
    { id: "P5", level: 7, type: "single", key: "P5_glasses", title: "Do you wear glasses?", options: ["Yes", "No", "Only sometimes"] },
  ];

  const SCREENOUT_RULES = {
    S1_consent: { "No": "no_consent" },
    S2_age: { "Under 18": "age_under_18", "Over 60": "age_over_60" },
    S3_city: { [VILLAGE]: "non_city" },
  };

  // Fixed column order sent to the sheet (every submission has every column).
  const COLUMNS = (function () {
    const c = ["response_id", "status", "screenout_reason", "is_test", "arm", "arm_label", "started_at", "finished_at",
      "duration_sec", "concept_view_sec", "device", "app_version",
      "S1_consent", "S2_age", "S3_city", "S3_city_other", "Q1_travel", "Q2_bad_air_months", "Q2_month_count", "Q3_bad_air_actions", "Q3_other_text"];
    SCREENS.forEach(function (s) {
      if (s.prefix === "Q4" || s.prefix === "Q5" || s.prefix === "Q6" || s.prefix === "Q7" || s.prefix === "Q8" || s.prefix === "H2") {
        s.rows.forEach(function (_, i) { c.push(s.prefix + "_" + (i + 1)); });
        if (s.shuffle) c.push(s.prefix + "_row_order");
        if (s.prefix === "Q6") c.push("Q6a_attention", "attention_pass");
      }
    });
    c.push("VW_too_cheap", "VW_cheap", "VW_expensive", "VW_too_expensive", "VW_none", "Q9_max_price", "H1_cares_for_60plus");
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
    const look = LEVEL_LOOK[s.level] || LEVEL_LOOK[1];
    root.setProperty("--accent", look[0]);
    root.setProperty("--accent-soft", look[1]);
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

  // Stays on screen until the person taps Continue, so the AQI message can be read.
  function showLevelUp(fromLevel, toLevel, aqiFrom, aqiTo) {
    return new Promise(function (resolve) {
      const box = document.getElementById("levelup");
      const btn = document.getElementById("levelup-btn");
      document.getElementById("levelup-title").textContent = "Level " + fromLevel + " cleared!";
      document.getElementById("levelup-aqi").innerHTML = "AQI <b>" + aqiFrom + "</b> → <b>" + aqiTo + "</b> ▼";
      document.getElementById("levelup-sub").textContent = "Next: " + LEVELS[toLevel];
      box.hidden = false;
      btn.focus({ preventScroll: true });
      const done = function () { box.hidden = true; btn.removeEventListener("click", done); resolve(); };
      btn.addEventListener("click", done);
    });
  }

  // Small message under the header after each screen; lingers a few seconds and never blocks.
  let toastTimer;
  function showAqiToast(from, to) {
    if (from === to) return;
    let t = document.getElementById("aqi-toast");
    if (!t) { t = el("div", { class: "aqi-toast", id: "aqi-toast", role: "status", "aria-live": "polite" }); document.getElementById("hud").appendChild(t); }
    t.innerHTML = "🌬️ Air getting cleaner: AQI <b>" + from + "</b> → <b>" + to + "</b> ▼";
    t.classList.remove("show"); void t.offsetWidth; t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove("show"); }, 4500);
  }

  // Decorative skyline for each level: the haze clears as the person progresses.
  function heroArt(level) {
    const p = progress();
    const look = LEVEL_LOOK[level] || LEVEL_LOOK[1];
    const bld = [[10, 34, 50], [48, 26, 74], [78, 40, 44], [122, 30, 88], [156, 38, 58], [200, 24, 70], [228, 44, 40], [276, 30, 84], [310, 36, 52], [350, 28, 66], [382, 40, 46], [426, 32, 78], [462, 34, 56], [500, 28, 68], [532, 42, 48], [578, 22, 60]];
    const wall = mix("#6b6258", "#3b6f8f", p), wall2 = mix("#5a5148", "#2f5f7a", p);
    let g = '<svg viewBox="0 0 600 120" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs><linearGradient id="hg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + mix("#9a8b78", "#7cc4f0", p) + '"/><stop offset="1" stop-color="' + mix("#c7b79c", "#eaf8ff", p) + '"/></linearGradient></defs>';
    g += '<rect width="600" height="120" fill="url(#hg)"/>';
    g += '<circle cx="470" cy="34" r="20" fill="#ffd166" opacity="' + lerp(.4, 1, p).toFixed(2) + '"/>';
    bld.forEach(function (b, i) { g += '<rect x="' + b[0] + '" y="' + (120 - b[2]) + '" width="' + b[1] + '" height="' + b[2] + '" rx="2" fill="' + (i % 2 ? wall : wall2) + '"/>'; });
    g += '<rect width="600" height="120" fill="#8a7d6b" opacity="' + ((1 - p) * .5).toFixed(2) + '"/>';
    g += '<text x="76" y="66" font-size="44">' + look[2] + '</text></svg>';
    const d = el("div", { class: "hero" }); d.innerHTML = g; return d;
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
    else if (s.type === "gallery") { card.appendChild(heroArt(s.level)); renderGallery(card); }
    else {
      card.appendChild(heroArt(s.level));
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
      // optional picture for a screen; hides itself if the file has not been added yet
      if (s.img) card.appendChild(el("figure", { class: "screen-fig" }, [el("img", { src: s.img, alt: "", onerror: function () { this.parentNode.remove(); } })]));
      if (s.type === "single") renderSingle(card, s);
      else if (s.type === "multi") renderMulti(card, s);
      else if (s.type === "grid") renderGrid(card, s);
      else if (s.type === "bipolar") renderBipolar(card, s);
      else if (s.type === "rank") renderRank(card, s);
      else if (s.type === "vw") renderVW(card, s);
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

  function optionButton(label, selected, multi, onClick, icon) {
    const b = el("button", { class: "opt" + (multi ? " multi" : "") + (selected ? " sel" : ""), type: "button",
      role: multi ? "checkbox" : "radio", "aria-checked": selected ? "true" : "false", onclick: onClick },
    [el("span", { class: "mark", "aria-hidden": "true" }), icon ? el("span", { class: "ico", "aria-hidden": "true", text: icon }) : null, el("span", { class: "olabel", text: label })]);
    b.dataset.v = label;
    return b;
  }

  function renderSingle(card, s) {
    const wrap = el("div", { class: "opts", role: "radiogroup", "aria-labelledby": "qtitle" });
    s.options.forEach(function (o) {
      // No auto-advance: the person taps Next, so a mis-tap can be corrected.
      wrap.appendChild(optionButton(o, state.answers[s.key] === o, false, function () {
        state.answers[s.key] = o; saveState();
        wrap.querySelectorAll(".opt").forEach(function (b) {
          const on = b.dataset.v === o; b.classList.toggle("sel", on); b.setAttribute("aria-checked", on);
        });
        refreshNext();
        if (other) { other.hidden = o !== s.otherOption; if (o === s.otherOption) other.focus(); }
      }, s.icons && s.icons[o]));
    });
    card.appendChild(wrap);
    let other;
    if (s.otherOption) {
      if (s.otherList && !document.getElementById(s.otherList)) {
        const dl = el("datalist", { id: s.otherList }); CITY_SUGGESTIONS.forEach(function (c) { dl.appendChild(el("option", { value: c })); }); document.body.appendChild(dl);
      }
      other = el("input", { class: "other-input", type: "text", maxlength: "80", placeholder: s.otherPlaceholder || "Please describe", "aria-label": s.otherPlaceholder || "Other", autocomplete: "off" });
      if (s.otherList) other.setAttribute("list", s.otherList);
      other.value = state.answers[s.otherKey] || "";
      other.hidden = state.answers[s.key] !== s.otherOption;
      other.addEventListener("input", function () { state.answers[s.otherKey] = other.value; saveState(); refreshNext(); });
      card.appendChild(other);
    }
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
      }, s.icons && s.icons[o]);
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
    function addRow(key, label) {
      const r = el("div", { class: "row" + (state.answers[key] ? " done" : ""), "data-key": key });
      r.appendChild(el("p", { class: "row-label" }, [label, el("span", { class: "tick", "aria-hidden": "true", text: "✓" })]));
      r.appendChild(scaleRow(null, key, vals, s.scale, "", r));
      rows.appendChild(r);
    }
    rowOrder(s, s.rows.length).forEach(function (ri, pos) {
      addRow(s.prefix + "_" + (ri + 1), s.rows[ri]);
      if (s.attention && pos === s.attention.after - 1) addRow(s.attention.key, s.attention.label);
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

  // Van Westendorp: four typed prices that must rise in order, or a "would not buy at any price" box.
  const VW_MAX = 200000;
  function vwProblem(s, a) {
    if (a.VW_none === "Yes") return "";
    const v = s.vwRows.map(function (r) { return a[r[0]]; });
    if (v.some(function (x) { return x === undefined || x === "" || x === null; })) return "incomplete";
    if (v.some(function (x) { return !(x > 0) || x > VW_MAX; })) return "Please type a price between ₹1 and ₹2,00,000.";
    for (let i = 1; i < v.length; i++) if (!(v[i] > v[i - 1])) return "Each price should be higher than the one above it. Please check your answers.";
    return "";
  }
  function renderVW(card, s) {
    const err = el("p", { class: "vw-err", role: "alert" });
    const inputs = [];
    function check() {
      const m = vwProblem(s, state.answers);
      const filled = s.vwRows.every(function (r) { return state.answers[r[0]] !== undefined; });
      err.textContent = m && m !== "incomplete" && filled ? m : "";
      refreshNext();
    }
    const wrap = el("div", { class: "vw" });
    s.vwRows.forEach(function (r) {
      const inp = el("input", { class: "vw-input", type: "text", inputmode: "numeric", pattern: "[0-9]*", maxlength: "6", placeholder: "e.g. 1500", "aria-label": r[1] });
      inp.value = state.answers[r[0]] !== undefined ? state.answers[r[0]] : "";
      inp.disabled = state.answers.VW_none === "Yes";
      inp.addEventListener("input", function () {
        const clean = inp.value.replace(/[^0-9]/g, "");
        if (clean !== inp.value) inp.value = clean;
        if (clean === "") delete state.answers[r[0]]; else state.answers[r[0]] = parseInt(clean, 10);
        saveState(); check();
      });
      inputs.push(inp);
      wrap.appendChild(el("label", { class: "vw-row" }, [el("span", { class: "vw-q", text: r[1] }),
        el("span", { class: "vw-field" }, [el("span", { class: "vw-rs", "aria-hidden": "true", text: "₹" }), inp])]));
    });
    card.appendChild(wrap);
    const none = optionButton("I would not buy a device like this at any price", state.answers.VW_none === "Yes", true, function () {
      const on = state.answers.VW_none !== "Yes";
      if (on) { state.answers.VW_none = "Yes"; s.vwRows.forEach(function (r) { delete state.answers[r[0]]; }); }
      else delete state.answers.VW_none;
      inputs.forEach(function (i) { i.disabled = on; if (on) i.value = ""; });
      none.classList.toggle("sel", on); none.setAttribute("aria-checked", on);
      saveState(); check();
    });
    none.classList.add("vw-none");
    card.appendChild(none);
    card.appendChild(err);
  }

  function renderConcept(card) {
    assignArm();
    card.appendChild(el("p", { class: "eyebrow", text: LEVELS[4] }));
    card.appendChild(el("h1", { class: "qtitle", id: "qtitle", text: "A new product idea" }));
    card.appendChild(el("figure", { class: "concept-fig" }, [
      el("img", { src: "images/pendant.png", alt: "Illustration of a small purifier pendant worn around the neck", width: "800", height: "600" }),
      el("figcaption", { text: "Illustration only" }),
    ]));
    const feats = el("ul", { class: "feat-list" });
    CONCEPT_FEATURES.forEach(function (f) {
      feats.appendChild(el("li", {}, [el("span", { class: "feat-ico", "aria-hidden": "true", text: f[0] }),
        el("div", {}, [el("b", { text: f[1] }), el("span", { text: f[2] })])]));
    });
    const claim = el("div", { class: "claim-box" }, [el("p", { class: "claim-head", text: "What the company says" }), el("p", { text: CONCEPT_CLAIM })]);
    if (state.arm === "B") {
      const ul = el("ul", { class: "proof-list" });
      CONCEPT_B_EXTRA.forEach(function (x) { ul.appendChild(el("li", {}, [el("span", { "aria-hidden": "true", text: x[0] }), el("span", { text: x[1] })])); });
      claim.appendChild(ul);
    }
    card.appendChild(el("div", { class: "concept" }, [el("p", { class: "concept-intro", text: CONCEPT_INTRO }), feats, claim]));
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
      case "single": return !!a[s.key] && !(s.otherOption && a[s.key] === s.otherOption && !(a[s.otherKey] || "").trim());
      case "multi": {
        const v = a[s.key] || [];
        if (!v.length) return false;
        if (s.otherOption && v.indexOf(s.otherOption) >= 0 && !(a[s.otherKey] || "").trim()) return false;
        return true;
      }
      case "grid": case "bipolar": return s.rows.every(function (_, i) { return a[s.prefix + "_" + (i + 1)] !== undefined; }) && (!s.attention || a[s.attention.key] !== undefined);
      case "vw": return vwProblem(s, a) === "";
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
      if (s.type === "vw") { const m = vwProblem(s, state.answers); navMsg.textContent = m && m !== "incomplete" ? m : "Please type a price for every question, or tick the box below."; return; }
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
      // skip screens whose condition is not met (e.g. the 60+ follow-up)
      while (SCREENS[state.idx].showIf && !SCREENS[state.idx].showIf(state.answers)) state.idx += 1;
      saveState();
      bouncePuff();
      const nextLevel = SCREENS[state.idx].level;
      if (nextLevel !== s.level) {
        updateHud();
        await showLevelUp(s.level, nextLevel, fromAqi, aqiFor(progress()));
      } else {
        updateHud();
        showAqiToast(fromAqi, aqiFor(progress()));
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
    out.S3_city_other = a.S3_city === OTHER_CITY ? (a.S3_city_other || "").trim() : "";
    out.Q2_month_count = Array.isArray(a.Q2_bad_air_months) ? a.Q2_bad_air_months.filter(function (m) { return MONTHS.indexOf(m) >= 0; }).length : "";
    if (a.Q6a_attention !== undefined) {
      out.Q6a_attention = LIK[a.Q6a_attention - 1];
      out.attention_pass = a.Q6a_attention === 2 ? "TRUE" : "FALSE";
    }
    if (a.VW_none === "Yes") { out.VW_none = "TRUE"; ["VW_too_cheap", "VW_cheap", "VW_expensive", "VW_too_expensive"].forEach(function (k) { out[k] = ""; }); }
    if (a.H1_cares_for_60plus !== "Yes") { ["H2_1", "H2_2", "H2_3"].forEach(function (k) { out[k] = ""; }); }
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
