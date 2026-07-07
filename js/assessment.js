/* POSH Compass — assessment engine
   8 scenarios · 100 points · 12:00 timer · 80% threshold
   Every submission generates: timestamp, scenario IDs, response trace,
   score breakdown, audit log reference. */
(function () {
  "use strict";

  const PC = window.PC;
  const TOTAL_SECONDS = 12 * 60;
  const PASS_PCT = 80;

  const FORMATS = {
    MCQ: { label: "MCQ", layer: "Knowledge" },
    FIB: { label: "Fill in the Blank", layer: "Recall" },
    CASE: { label: "Case Study", layer: "Judgment" },
    SIM: { label: "Simulation", layer: "Decisions" },
  };

  const QUESTIONS = [
    {
      id: "SC-MCQ-101", format: "MCQ", impact: 1, points: 10,
      text: "Within what period must a complaint of sexual harassment be filed with the Internal Committee?",
      options: [
        { t: "Within 30 days of the incident", w: 0 },
        { t: "Within 3 months of the incident (extendable by a further 3 months)", w: 10 },
        { t: "Within 1 year of the incident", w: 0 },
        { t: "There is no time limit", w: 0 },
      ],
    },
    {
      id: "SC-MCQ-114", format: "MCQ", impact: 1, points: 10,
      text: "Which of these is mandatory for an Internal Committee to be validly constituted?",
      options: [
        { t: "All members must be from the HR department", w: 0 },
        { t: "The CEO must chair the committee", w: 0 },
        { t: "A senior woman Presiding Officer, at least half women members, and one external member", w: 10 },
        { t: "Only external legal experts may be members", w: 0 },
      ],
    },
    {
      id: "SC-FIB-203", format: "FIB", impact: 2, points: 10,
      text: "The Internal Committee must complete its inquiry within ______ days of receiving the complaint.",
      answers: ["90", "90 days", "ninety", "ninety days"],
      placeholder: "Type the number of days",
    },
    {
      id: "SC-FIB-217", format: "FIB", impact: 2, points: 10,
      text: "Every workplace with ______ or more employees must constitute an Internal Committee.",
      answers: ["10", "ten", "10 employees", "ten employees"],
      placeholder: "Type the number of employees",
    },
    {
      id: "SC-CST-305", format: "CASE", impact: 3, points: 15,
      context: "A colleague repeatedly makes inappropriate comments about your appearance in team meetings. It has happened four times over two months.",
      text: "What is the most appropriate course of action?",
      options: [
        { t: "Ignore it and move on", w: 0 },
        { t: "Ask them to stop politely and keep a private note of each incident", w: 8 },
        { t: "Report it to the Internal Committee or a trusted authority", w: 15 },
        { t: "Tell your friends so they can informally warn the colleague", w: 3 },
      ],
    },
    {
      id: "SC-CST-312", format: "CASE", impact: 3, points: 15,
      context: "During your appraisal, your reporting manager hints that a promotion is possible if you are 'more cooperative' outside working hours.",
      text: "This is a quid pro quo situation. What should you do?",
      options: [
        { t: "Decline clearly, document the conversation, and report it to the Internal Committee", w: 15 },
        { t: "Confront the manager publicly in the next team meeting", w: 4 },
        { t: "Resign quietly to avoid conflict", w: 0 },
        { t: "Wait to see whether it happens again before acting", w: 2 },
      ],
    },
    {
      id: "SIM-410", format: "SIM", impact: 3, points: 15,
      context: "SIMULATION — You are an Internal Committee member. A formal complaint names a top-performing manager. The CEO calls you and suggests handling it 'informally' to protect the quarter's targets.",
      text: "Your next move:",
      options: [
        { t: "Proceed under the Act — conciliation only if the complainant requests it, otherwise formal inquiry — and record the CEO's request in the case file", w: 15 },
        { t: "Agree to informal talks first, without asking the complainant", w: 2 },
        { t: "Pause the case until the quarter ends, then restart formally", w: 0 },
        { t: "Quietly recuse yourself without recording the conversation", w: 4 },
      ],
    },
    {
      id: "SIM-428", format: "SIM", impact: 3, points: 15,
      context: "SIMULATION — An inquiry is underway. The respondent's team begins excluding the complainant from meetings and group chats. You are the HR head.",
      text: "Your next move:",
      options: [
        { t: "Treat it as retaliation: offer interim relief under the Act, instruct the managers to stop, and log every step in the case record", w: 15 },
        { t: "Advise the complainant to keep a low profile until the inquiry ends", w: 2 },
        { t: "Wait for the Internal Committee's final recommendation before acting", w: 5 },
        { t: "Transfer the complainant to another team without asking her", w: 4 },
      ],
    },
  ];

  const MAX_POINTS = QUESTIONS.reduce(function (s, q) { return s + q.points; }, 0);
  const IMPACT_LABELS = { 1: "Low", 2: "Moderate", 3: "High" };

  /* ---------- state ---------- */
  let state = null;
  const root = document.getElementById("engine-root");
  if (!root) return;

  function freshState() {
    return {
      view: "start",
      idx: 0,
      candidate: "",
      startedAt: null,
      secondsLeft: TOTAL_SECONDS,
      timerId: null,
      responses: QUESTIONS.map(function () { return null; }), // {choice|text, w, at}
      trace: [],
    };
  }

  /* ---------- views ---------- */
  function renderStart() {
    root.innerHTML =
      '<div class="engine-shell">' +
      '<div class="engine-top"><span class="q-count">Sample POSH Assessment</span>' +
      '<div class="engine-progress"><div class="bar" style="width:0%"></div></div>' +
      '<span class="engine-timer">12:00</span></div>' +
      '<div class="engine-body">' +
      '<div class="q-meta">' +
      '<span class="badge badge-neutral">8 scenarios</span>' +
      '<span class="badge badge-neutral">100 points</span>' +
      '<span class="badge badge-neutral">2 MCQ · 2 FIB · 2 Case Study · 2 Simulation</span>' +
      '<span class="badge badge-good">Pass mark · 80%</span>' +
      "</div>" +
      '<h3 class="q-text">Before you begin</h3>' +
      '<p class="small muted">The timer starts when you press <strong>Begin Assessment</strong> and cannot be paused. Every response is timestamped against its scenario ID. When the timer reaches 0:00 the attempt auto-submits with whatever is answered.</p>' +
      '<div class="field mt-3" style="max-width:380px"><label for="cand-name">Candidate name (appears on the evidence record)</label>' +
      '<input id="cand-name" placeholder="e.g. Priya Sharma" maxlength="60"></div>' +
      "</div>" +
      '<div class="engine-foot"><span class="impact"><span class="muted small">Evidence: enabled — all responses will be trace-logged</span></span>' +
      '<button class="btn btn-orange" id="btn-start">Begin Assessment</button></div>' +
      "</div>";
    document.getElementById("btn-start").addEventListener("click", startAttempt);
  }

  function startAttempt() {
    const name = (document.getElementById("cand-name") || {}).value || "";
    state = freshState();
    state.view = "question";
    state.candidate = name.trim() || "Guest Candidate";
    state.startedAt = new Date();
    state.timerId = setInterval(tick, 1000);
    renderQuestion();
  }

  function tick() {
    state.secondsLeft--;
    const el = root.querySelector(".engine-timer");
    if (el) {
      el.textContent = fmtTime(state.secondsLeft);
      el.classList.toggle("low", state.secondsLeft <= 60);
    }
    if (state.secondsLeft <= 0) submit(true);
  }

  function fmtTime(s) {
    s = Math.max(0, s);
    return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
  }

  function renderQuestion() {
    const q = QUESTIONS[state.idx];
    const resp = state.responses[state.idx];
    const fmt = FORMATS[q.format];
    const progress = (state.idx / QUESTIONS.length) * 100;

    let body = "";
    if (q.context) body += '<div class="q-context">' + q.context + "</div>";
    if (q.format === "FIB") {
      body +=
        '<input class="fib-input" id="fib-answer" autocomplete="off" placeholder="' + q.placeholder + '" value="' +
        (resp && resp.text ? escapeHtml(resp.text) : "") + '">';
    } else {
      body += '<div class="options" role="listbox">';
      q.options.forEach(function (o, i) {
        body +=
          '<button type="button" class="option' + (resp && resp.choice === i ? " selected" : "") + '" data-opt="' + i + '">' +
          '<span class="dot"></span><span>' + o.t + "</span></button>";
      });
      body += "</div>";
    }

    let pips = "";
    for (let i = 1; i <= 3; i++) pips += '<span class="pip' + (i <= q.impact ? " on" : "") + '"></span>';

    root.innerHTML =
      '<div class="engine-shell">' +
      '<div class="engine-top">' +
      '<span class="q-count">Question ' + (state.idx + 1) + " of " + QUESTIONS.length + "</span>" +
      '<div class="engine-progress"><div class="bar" style="width:' + progress + '%"></div></div>' +
      '<span class="engine-timer' + (state.secondsLeft <= 60 ? " low" : "") + '">' + fmtTime(state.secondsLeft) + "</span>" +
      "</div>" +
      '<div class="engine-body">' +
      '<div class="q-meta">' +
      '<span class="badge badge-neutral">' + fmt.label + " · " + fmt.layer + "</span>" +
      '<span class="badge badge-neutral mono">' + q.id + "</span>" +
      '<span class="badge badge-neutral">' + q.points + " pts</span>" +
      "</div>" +
      '<div class="q-text">' + q.text + "</div>" +
      body +
      "</div>" +
      '<div class="engine-foot">' +
      '<span class="impact">Decision impact <span class="pips">' + pips + "</span> " + IMPACT_LABELS[q.impact] + "</span>" +
      '<span class="flex">' +
      '<button class="btn btn-ghost" id="btn-prev"' + (state.idx === 0 ? " disabled" : "") + ">← Previous</button>" +
      '<button class="btn btn-green" id="btn-next">' + (state.idx === QUESTIONS.length - 1 ? "Submit Assessment" : "Next →") + "</button>" +
      "</span></div></div>";

    root.querySelectorAll(".option").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const i = parseInt(btn.dataset.opt, 10);
        state.responses[state.idx] = { choice: i, w: q.options[i].w, at: elapsed() };
        logTrace(q, q.options[i].t);
        root.querySelectorAll(".option").forEach(function (b) { b.classList.remove("selected"); });
        btn.classList.add("selected");
      });
    });

    const fib = document.getElementById("fib-answer");
    if (fib) {
      fib.addEventListener("input", function () {
        const raw = fib.value;
        const ok = q.answers.some(function (a) { return normalize(a) === normalize(raw); });
        state.responses[state.idx] = { text: raw, w: ok ? q.points : 0, at: elapsed() };
      });
      fib.addEventListener("blur", function () {
        if (fib.value.trim()) logTrace(q, fib.value.trim());
      });
      fib.focus();
    }

    document.getElementById("btn-prev").addEventListener("click", function () {
      if (state.idx > 0) { state.idx--; renderQuestion(); }
    });
    document.getElementById("btn-next").addEventListener("click", function () {
      if (state.idx < QUESTIONS.length - 1) { state.idx++; renderQuestion(); }
      else submit(false);
    });
  }

  function normalize(s) {
    return String(s || "").trim().toLowerCase().replace(/\s+/g, " ");
  }
  function escapeHtml(s) {
    return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
  }
  function elapsed() {
    return Math.round((TOTAL_SECONDS - state.secondsLeft));
  }
  function logTrace(q, answerText) {
    state.trace.push({ scenario: q.id, format: q.format, response: answerText, atSecond: elapsed() });
  }

  /* ---------- scoring & results ---------- */
  function submit(auto) {
    clearInterval(state.timerId);

    const byLayer = {};
    Object.keys(FORMATS).forEach(function (f) { byLayer[f] = { earned: 0, max: 0 }; });
    let earned = 0;
    let answered = 0;

    QUESTIONS.forEach(function (q, i) {
      const r = state.responses[i];
      const pts = r ? r.w : 0;
      if (r) answered++;
      earned += pts;
      byLayer[q.format].earned += pts;
      byLayer[q.format].max += q.points;
    });

    const pct = Math.round((earned / MAX_POINTS) * 1000) / 10;
    const passed = pct >= PASS_PCT;
    const submittedAt = new Date();
    const auditRef = "AUD-LOG-" + submittedAt.getFullYear() + "-" +
      PC.hash(state.candidate + submittedAt.toISOString() + earned);

    const evidence = {
      timestamp: submittedAt.toISOString(),
      candidate: state.candidate,
      scenarioIds: QUESTIONS.map(function (q) { return q.id; }),
      responseTrace: state.trace,
      scoreBreakdown: Object.keys(byLayer).map(function (f) {
        return { layer: FORMATS[f].layer, earned: byLayer[f].earned, max: byLayer[f].max };
      }),
      totalScore: earned,
      maxScore: MAX_POINTS,
      percentage: pct,
      result: passed ? "CERTIFIED_INDIVIDUAL" : "NOT_CERTIFIED",
      auditLogRef: auditRef,
      autoSubmitted: !!auto,
      durationSeconds: elapsed(),
    };

    renderResult(evidence, byLayer, answered);
  }

  function scoreRing(pct, passed) {
    const r = 62, c = 2 * Math.PI * r;
    const off = c * (1 - Math.min(100, pct) / 100);
    const col = passed ? "var(--chart-green)" : "var(--status-warning)";
    return (
      '<svg width="170" height="170" viewBox="0 0 170 170" role="img" aria-label="Score ' + pct + ' percent">' +
      '<circle cx="85" cy="85" r="' + r + '" fill="none" stroke="var(--green-100)" stroke-width="13"/>' +
      '<circle cx="85" cy="85" r="' + r + '" fill="none" stroke="' + col + '" stroke-width="13" stroke-linecap="round" ' +
      'stroke-dasharray="' + c + '" stroke-dashoffset="' + off + '" transform="rotate(-90 85 85)"/>' +
      '<text x="85" y="82" text-anchor="middle" font-size="34" font-weight="700" fill="var(--ink)">' + pct + "%</text>" +
      '<text x="85" y="104" text-anchor="middle" font-size="11" fill="var(--muted)">of 100 points</text>' +
      "</svg>"
    );
  }

  function renderResult(ev, byLayer, answered) {
    const passed = ev.result === "CERTIFIED_INDIVIDUAL";

    let bars = "";
    Object.keys(byLayer).forEach(function (f) {
      const b = byLayer[f];
      const w = b.max ? (b.earned / b.max) * 100 : 0;
      bars +=
        '<div class="breakdown-bar"><span>' + FORMATS[f].layer + " (" + FORMATS[f].label + ')</span>' +
        '<div class="track"><div class="fill" style="width:' + w + '%"></div></div>' +
        '<span class="val">' + b.earned + "/" + b.max + "</span></div>";
    });

    let traceRows = "";
    ev.responseTrace.slice(-8).forEach(function (t) {
      traceRows += t.scenario + " @ " + fmtTime(t.atSecond) + " → “" + t.response.slice(0, 46) + (t.response.length > 46 ? "…" : "") + "”<br>";
    });
    if (!traceRows) traceRows = "No responses recorded.";

    root.innerHTML =
      '<div class="engine-shell"><div class="engine-body">' +
      '<div class="result-state">' +
      (passed
        ? '<span class="badge badge-good">✓ Threshold met — 80%+</span><div class="verdict">Certified Individual</div>'
        : '<span class="badge badge-critical">✕ Below the 80% threshold</span><div class="verdict">Not Certified</div>') +
      '<div class="score-ring-wrap">' + scoreRing(ev.percentage, passed) + "</div>" +
      '<p class="small muted">' +
      (ev.autoSubmitted ? "Auto-submitted at 0:00. " : "") +
      answered + " of " + QUESTIONS.length + " scenarios answered · completed in " + fmtTime(ev.durationSeconds) +
      (passed
        ? " · Your certificate has been generated and counts toward your organisation's 95% readiness rule."
        : " · Re-training has been triggered and a re-attempt window is open. Uncertified attempts do not count toward organisation readiness.") +
      "</p></div>" +
      '<h3 class="h-sm mt-3 mb-2">Score breakdown</h3>' + bars +
      '<div class="evidence mt-3"><h3>Evidence generated for this submission</h3><div class="rows">' +
      evRow("Timestamp", ev.timestamp) +
      evRow("Candidate", ev.candidate) +
      evRow("Scenario IDs", ev.scenarioIds.join(" · ")) +
      evRow("Response trace", traceRows) +
      evRow("Score breakdown", ev.scoreBreakdown.map(function (b) { return b.layer + " " + b.earned + "/" + b.max; }).join(" · ")) +
      evRow("Audit log ref", ev.auditLogRef) +
      evRow("Result", passed
        ? '<span class="ok">' + ev.percentage + "% — CERTIFIED INDIVIDUAL</span>"
        : ev.percentage + "% — NOT CERTIFIED (re-training triggered)") +
      "</div></div>" +
      "</div>" +
      '<div class="engine-foot">' +
      '<button class="btn btn-ghost" id="btn-retake">Retake Assessment</button>' +
      '<span class="flex">' +
      '<button class="btn btn-green" id="btn-download">⬇ Download Evidence (JSON)</button>' +
      (passed ? '<a class="btn btn-orange" href="employee.html">View Certificate →</a>' : '<a class="btn btn-orange" href="how-it-works.html">See Re-training Flow →</a>') +
      "</span></div></div>";

    document.getElementById("btn-retake").addEventListener("click", function () {
      state = freshState();
      renderStart();
      document.getElementById("engine-section").scrollIntoView({ behavior: "smooth" });
    });
    document.getElementById("btn-download").addEventListener("click", function () {
      const blob = new Blob([JSON.stringify(ev, null, 2)], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = ev.auditLogRef + "-evidence.json";
      a.click();
      URL.revokeObjectURL(a.href);
    });
  }

  function evRow(k, v) {
    return '<div class="row"><span class="k">' + k + '</span><span class="v">' + v + "</span></div>";
  }

  renderStart();
})();
