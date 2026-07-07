/* POSH Compass — audit module
   Five sealed stages. Each stage records proof before the next unlocks.
   State persists in localStorage (demo only). */
(function () {
  "use strict";

  const PC = window.PC;
  const KEY = "pc-audit-state-v1";
  const root = document.getElementById("audit-flow-root");
  if (!root) return;

  const DOC_TYPES = [
    { id: "policy", label: "POSH Policy document", hint: "Signed & currently in force" },
    { id: "ic", label: "IC Constitution Order", hint: "With member names & designations" },
    { id: "annual", label: "Annual Report (Sec. 21)", hint: "Latest filing to the District Officer" },
    { id: "training", label: "Assessment & training records", hint: "Exported from POSH Compass" },
  ];

  const IC_CHECKS = [
    "Presiding Officer is a senior woman employee",
    "At least one-half of members are women",
    "One external member (NGO / legal background)",
    "Member tenure does not exceed 3 years",
  ];

  let S = load();

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) { /* fresh state */ }
    return { booking: null, docs: {}, ic: "pending", icAt: null, pack: null, report: null };
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }

  function stageStatus() {
    const s1 = S.booking ? "done" : "current";
    const docsDone = DOC_TYPES.every(function (d) { return S.docs[d.id]; });
    const s2 = !S.booking ? "locked" : docsDone ? "done" : "current";
    const s3 = s2 !== "done" ? "locked" : S.ic === "verified" ? "done" : "current";
    const s4 = s3 !== "done" ? "locked" : S.pack ? "done" : "current";
    const s5 = s4 !== "done" ? "locked" : S.report ? "done" : "current";
    return [s1, s2, s3, s4, s5];
  }

  function fmtDate(d) {
    return new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  }

  /* ---------------- render ---------------- */
  function render() {
    const st = stageStatus();
    const doneCount = st.filter(function (s) { return s === "done"; }).length;
    const lbl = document.getElementById("audit-progress-label");
    if (lbl) lbl.textContent = doneCount >= 5 ? "Complete — certificate issued" : "Stage " + Math.min(5, doneCount + 1) + " of 5";

    root.innerHTML = "";
    root.appendChild(stage1(st[0]));
    root.appendChild(stage2(st[1]));
    root.appendChild(stage3(st[2]));
    root.appendChild(stage4(st[3]));
    root.appendChild(stage5(st[4]));
    bind();
  }

  function shell(n, status, title, badge, bodyHtml) {
    const el = document.createElement("div");
    el.className = "audit-stage " + (status === "done" ? "done" : status === "current" ? "current" : "");
    el.innerHTML =
      '<div class="stage-node">' + (status === "done" ? "✓" : n) + "</div>" +
      '<div class="stage-card"' + (status === "locked" ? ' style="opacity:.55"' : "") + ">" +
      '<div class="s-head"><h2 class="h-md">' + title + "</h2>" + badge + "</div>" +
      bodyHtml + "</div>";
    return el;
  }

  function stage1(status) {
    let body;
    if (S.booking) {
      body =
        '<p class="small muted">Audit scheduled with Jijiwisha Society. This booking is recorded and referenced in every later stage.</p>' +
        '<div class="evidence mt-2"><h3>Booking record</h3><div class="rows">' +
        evRow("Booking ref", S.booking.ref) +
        evRow("Audit date", fmtDate(S.booking.date) + " · " + S.booking.slot) +
        evRow("Recorded", S.booking.at) +
        evRow("Auditor", "Jijiwisha Society · empanelled") +
        "</div></div>";
    } else {
      const min = new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10);
      body =
        '<p class="small muted">Select a date at least 7 days out so documentation can be verified first. The scope declaration is a formal undertaking and is recorded with the booking.</p>' +
        '<div class="card-grid cols-2 mt-2">' +
        '<div class="field"><label for="a-date">Audit date</label><input type="date" id="a-date" min="' + min + '" required></div>' +
        '<div class="field"><label for="a-slot">Time slot</label><select id="a-slot">' +
        "<option>10:00 AM – 12:00 PM</option><option>12:00 PM – 2:00 PM</option><option>2:30 PM – 4:30 PM</option></select></div></div>" +
        '<label class="small" style="display:flex;gap:9px;align-items:flex-start;cursor:pointer">' +
        '<input type="checkbox" id="a-scope" style="margin-top:3px">' +
        "<span>I declare on behalf of the organisation that the records submitted for this audit are complete and accurate, and I consent to verification of the Internal Committee's constitution and process. <em>(recorded with timestamp)</em></span></label>" +
        '<div class="mt-2"><button class="btn btn-orange" id="a-book">Book Audit with Jijiwisha Society</button></div>';
    }
    return shell(1, status, "Book the Audit",
      S.booking ? '<span class="badge badge-good">✓ Scheduled</span>' : '<span class="badge badge-warning">◷ Scheduling open</span>',
      body);
  }

  function stage2(status) {
    let rows = "";
    DOC_TYPES.forEach(function (d) {
      const f = S.docs[d.id];
      rows +=
        "<li><span data-icon='doc' data-size='17' data-color='" + (f ? "#0e7a3d" : "#75827a") + "'></span>" +
        "<span><strong>" + d.label + "</strong><br><span class='small muted'>" + (f ? escapeH(f.name) + " · " + f.at : d.hint) + "</span></span>" +
        '<span class="ref">' +
        (f ? '<span class="badge badge-good">✓ <span class="mono">' + f.ref + "</span></span>"
           : status === "current" ? '<button class="btn btn-ghost btn-sm" data-attach="' + d.id + '">Attach file</button>' : '<span class="badge badge-neutral">Locked</span>') +
        "</span></li>";
    });
    const body =
      '<p class="small muted">Four records are required. Each upload is fingerprinted (reference hash + timestamp) the moment it is received — files cannot be swapped later without breaking the reference.</p>' +
      '<ul class="doc-list mt-2">' + rows + "</ul>" +
      '<input type="file" id="a-file" hidden>';
    const n = DOC_TYPES.filter(function (d) { return S.docs[d.id]; }).length;
    return shell(2, status, "Upload Documentation",
      n === 4 ? '<span class="badge badge-good">✓ 4 of 4 verified</span>' : '<span class="badge badge-neutral">' + n + " of 4 received</span>",
      body);
  }

  function stage3(status) {
    let checks = "";
    IC_CHECKS.forEach(function (c) {
      checks +=
        "<li><span data-icon='" + (S.ic === "verified" ? "check" : "scale") + "' data-size='16' data-color='" + (S.ic === "verified" ? "#0e7a3d" : "#75827a") + "'></span>" +
        "<span>" + c + "</span><span class='ref'>" +
        (S.ic === "verified" ? '<span class="badge badge-good">✓ Verified</span>'
          : S.ic === "review" ? '<span class="badge badge-warning">◷ Under review</span>'
          : '<span class="badge badge-neutral">Awaiting roster</span>') +
        "</span></li>";
    });
    let action = "";
    if (status === "current" && S.ic === "pending") {
      action = '<div class="mt-2"><button class="btn btn-green" id="a-ic">Submit IC Roster for Verification</button></div>';
    } else if (S.ic === "review") {
      action = '<p class="small mt-2" style="color:var(--status-warning)"><strong>◷ Jijiwisha Society is verifying the roster against the constitution order…</strong></p>';
    } else if (S.ic === "verified") {
      action = '<div class="evidence mt-2"><h3>Verification record</h3><div class="rows">' +
        evRow("Verified", S.icAt) +
        evRow("Checks passed", "4 of 4 statutory requirements") +
        evRow("Verifier", "Jijiwisha Society · IC review desk") +
        "</div></div>";
    }
    return shell(3, status, "Internal Committee Verification",
      S.ic === "verified" ? '<span class="badge badge-good">✓ Compliant</span>' : '<span class="badge badge-neutral">Statutory checks · Sec. 4</span>',
      '<p class="small muted">The Internal Committee is verified against the POSH Act\'s constitution requirements. This is an external check — the organisation cannot self-attest it.</p>' +
      '<ul class="doc-list mt-2">' + checks + "</ul>" + action);
  }

  function stage4(status) {
    let body;
    if (S.pack) {
      body =
        '<p class="small muted">The evidence pack is sealed. Its reference is quoted in the final report — any change to the underlying records would invalidate it.</p>' +
        '<div class="evidence mt-2"><h3>Sealed evidence pack</h3><div class="rows">' +
        evRow("Pack ref", S.pack.ref) +
        evRow("Sealed", S.pack.at) +
        evRow("Contents", "Booking record · 4 documents · IC verification · readiness snapshot (95.2%) · 1,204 response traces") +
        "</div></div>" +
        '<div class="mt-2"><button class="btn btn-green" id="a-pack-dl">⬇ Download Evidence Pack (JSON)</button></div>';
    } else {
      body =
        '<p class="small muted">Compiles everything the auditor needs into one sealed pack: the booking record, fingerprinted documents, the IC verification record, the organisation readiness snapshot and all assessment evidence references.</p>' +
        (status === "current" ? '<div class="mt-2"><button class="btn btn-orange" id="a-pack">Generate &amp; Seal Evidence Pack</button></div>' : "");
    }
    return shell(4, status, "Evidence Pack Generation",
      S.pack ? '<span class="badge badge-good">✓ Sealed</span>' : '<span class="badge badge-neutral">Automatic compilation</span>', body);
  }

  function stage5(status) {
    let body;
    if (S.report) {
      body =
        '<div class="evidence mt-1"><h3>Final compliance report</h3><div class="rows">' +
        evRow("Report ref", S.report.ref) +
        evRow("Issued", S.report.at) +
        evRow("Documents", '<span class="ok">4/4 VERIFIED</span>') +
        evRow("Internal Committee", '<span class="ok">COMPLIANT — Sec. 4</span>') +
        evRow("Readiness", '<span class="ok">95.2% — POSH READY (≥95%)</span>') +
        evRow("Evidence pack", S.pack ? S.pack.ref : "—") +
        evRow("Determination", '<span class="ok">POSH COMPLIANCE CERTIFICATE ISSUED</span>') +
        "</div></div>" +
        '<div class="certificate mt-3">' +
        '<div class="c-brand">✦ POSH COMPASS × JIJIWISHA SOCIETY</div>' +
        "<h2>POSH Compliance Certificate</h2>" +
        '<p class="small muted">This is to certify that</p>' +
        '<div class="c-name">ABC Pvt. Ltd.</div>' +
        '<p class="c-score">has been audited and found compliant with the requirements of the<br>Sexual Harassment of Women at Workplace (Prevention, Prohibition and Redressal) Act, 2013</p>' +
        '<div class="c-ref">' + S.report.ref + " · Evidence pack " + (S.pack ? S.pack.ref : "") + " · Issued " + fmtDate(Date.now()) + "</div>" +
        '<div class="seal">Audited<br>&amp;<br>Verified</div>' +
        "</div>" +
        '<div class="flex mt-2 no-print"><button class="btn btn-orange" onclick="window.print()">Print / Save Certificate</button></div>';
    } else if (status === "current") {
      body =
        '<p class="small muted">Jijiwisha Society reviews the sealed pack and issues its determination. Positive findings result in the POSH Compliance Certificate.</p>' +
        '<div class="mt-2"><button class="btn btn-orange" id="a-report">Request Final Determination</button></div>';
    } else {
      body = '<p class="small muted">Unlocks after the evidence pack is sealed. The certificate is issued only on a positive determination by Jijiwisha Society.</p>';
    }
    return shell(5, status, "Final Compliance Report",
      S.report ? '<span class="badge badge-good">★ Certified</span>' : '<span class="badge badge-neutral">Issued by Jijiwisha Society</span>', body);
  }

  function evRow(k, v) {
    return '<div class="row"><span class="k">' + k + '</span><span class="v">' + v + "</span></div>";
  }
  function escapeH(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
  }
  function ref(prefix, seed) {
    return prefix + "-2026-" + PC.hash(seed + Date.now());
  }

  /* ---------------- events ---------------- */
  let pendingDoc = null;

  function bind() {
    // hydrate icons inside re-rendered content
    root.querySelectorAll("[data-icon]").forEach(function (el) {
      el.innerHTML = PC.icon(el.dataset.icon, el.dataset.size || 22, el.dataset.color || "currentColor");
    });

    const book = document.getElementById("a-book");
    if (book) book.addEventListener("click", function () {
      const date = document.getElementById("a-date").value;
      const scope = document.getElementById("a-scope").checked;
      if (!date) { alert("Select an audit date."); return; }
      if (!scope) { alert("The scope declaration must be accepted — it is recorded with the booking."); return; }
      S.booking = {
        ref: ref("PC-AUD", date),
        date: date,
        slot: document.getElementById("a-slot").value,
        at: new Date().toISOString(),
      };
      save(); render();
    });

    root.querySelectorAll("[data-attach]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        pendingDoc = btn.dataset.attach;
        document.getElementById("a-file").click();
      });
    });
    const file = document.getElementById("a-file");
    if (file) file.addEventListener("change", function () {
      if (!file.files.length || !pendingDoc) return;
      const f = file.files[0];
      S.docs[pendingDoc] = {
        name: f.name,
        ref: "DOC-" + PC.hash(f.name + f.size + Date.now()),
        at: new Date().toISOString(),
      };
      pendingDoc = null;
      file.value = "";
      save(); render();
    });

    const ic = document.getElementById("a-ic");
    if (ic) ic.addEventListener("click", function () {
      S.ic = "review"; save(); render();
      setTimeout(function () {
        S.ic = "verified";
        S.icAt = new Date().toISOString();
        save(); render();
      }, 1800);
    });

    const pack = document.getElementById("a-pack");
    if (pack) pack.addEventListener("click", function () {
      S.pack = { ref: ref("EVP", "pack"), at: new Date().toISOString() };
      save(); render();
    });

    const packDl = document.getElementById("a-pack-dl");
    if (packDl) packDl.addEventListener("click", function () {
      const payload = {
        packRef: S.pack.ref, sealedAt: S.pack.at,
        booking: S.booking, documents: S.docs,
        icVerification: { status: S.ic, verifiedAt: S.icAt, checks: IC_CHECKS },
        readinessSnapshot: { organisation: "ABC Pvt. Ltd.", employees: 1240, certified: 1181, readinessPct: 95.2, status: "POSH_READY" },
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = S.pack.ref + "-evidence-pack.json";
      a.click();
      URL.revokeObjectURL(a.href);
    });

    const rep = document.getElementById("a-report");
    if (rep) rep.addEventListener("click", function () {
      S.report = { ref: ref("PC-CERT", "report"), at: new Date().toISOString() };
      save(); render();
    });
  }

  const reset = document.getElementById("btn-audit-reset");
  if (reset) reset.addEventListener("click", function () {
    if (!confirm("Reset the audit demo? All demo progress on this page will be cleared.")) return;
    try { localStorage.removeItem(KEY); } catch (e) {}
    S = load(); render();
  });

  document.addEventListener("DOMContentLoaded", render);
})();
