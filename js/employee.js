/* POSH Compass — employee dashboard: attempts trend + certificate modal */
(function () {
  "use strict";

  const PC = window.PC;

  const ATTEMPTS = [
    { label: "14 Feb", name: "Baseline Assessment", v: 64 },
    { label: "10 Mar", name: "POSH Awareness Quiz", v: 71 },
    { label: "24 Apr", name: "POSH Act Recall — Basics", v: 76 },
    { label: "8 May", name: "IC Responsibilities", v: 81 },
    { label: "19 May", name: "Workplace Scenario Set 2", v: 84 },
    { label: "28 May", name: "Workplace Scenario Set 3", v: 86 },
  ];
  const THRESHOLD = 80;

  function svgEl(tag, attrs) {
    const el = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const k in attrs) el.setAttribute(k, attrs[k]);
    return el;
  }

  function attemptsChart() {
    const host = document.getElementById("chart-attempts");
    if (!host) return;

    const W = 520, H = 240, mL = 40, mR = 48, mT = 16, mB = 26;
    const pw = W - mL - mR, ph = H - mT - mB;
    const minV = 50, maxV = 100;
    const x = function (i) { return mL + (i / (ATTEMPTS.length - 1)) * pw; };
    const y = function (v) { return mT + ph - ((v - minV) / (maxV - minV)) * ph; };

    const svg = svgEl("svg", { viewBox: "0 0 " + W + " " + H, width: "100%", role: "img", "aria-label": "Score across six attempts, rising from 64 to 86 percent" });

    // gridlines + y ticks
    [50, 60, 70, 80, 90, 100].forEach(function (v) {
      const yy = y(v);
      svg.appendChild(svgEl("line", { x1: mL, x2: W - mR, y1: yy, y2: yy, stroke: v === minV ? "var(--axis)" : "var(--grid)", "stroke-width": 1 }));
      const lbl = svgEl("text", { x: mL - 8, y: yy + 4, "text-anchor": "end", "font-size": 10.5, fill: "var(--muted)" });
      lbl.textContent = v + "%";
      svg.appendChild(lbl);
    });

    // certification threshold — annotation line in ink, labeled
    const ty = y(THRESHOLD);
    svg.appendChild(svgEl("line", { x1: mL, x2: W - mR, y1: ty, y2: ty, stroke: "var(--ink)", "stroke-width": 1 }));
    const tl = svgEl("text", { x: W - mR - 4, y: ty - 6, "text-anchor": "end", "font-size": 9.5, "font-weight": 700, fill: "var(--ink)" });
    tl.textContent = "80% — certification threshold";
    svg.appendChild(tl);

    // x labels
    ATTEMPTS.forEach(function (d, i) {
      const lbl = svgEl("text", { x: x(i), y: H - 8, "text-anchor": "middle", "font-size": 10, fill: "var(--muted)" });
      lbl.textContent = d.label;
      svg.appendChild(lbl);
    });

    // line + area wash
    let dLine = "";
    ATTEMPTS.forEach(function (d, i) { dLine += (i ? " L" : "M") + x(i) + " " + y(d.v); });
    const dArea = dLine + " L" + x(ATTEMPTS.length - 1) + " " + (mT + ph) + " L" + x(0) + " " + (mT + ph) + " Z";
    svg.appendChild(svgEl("path", { d: dArea, fill: "#1e7a4e", opacity: 0.1 }));
    svg.appendChild(svgEl("path", { d: dLine, fill: "none", stroke: "#1e7a4e", "stroke-width": 2, "stroke-linejoin": "round", "stroke-linecap": "round" }));

    // markers with surface ring
    ATTEMPTS.forEach(function (d, i) {
      svg.appendChild(svgEl("circle", { cx: x(i), cy: y(d.v), r: 4.5, fill: "#1e7a4e", stroke: "var(--surface)", "stroke-width": 2 }));
    });
    // end label only (selective direct labeling)
    const last = ATTEMPTS[ATTEMPTS.length - 1];
    const endLbl = svgEl("text", { x: x(ATTEMPTS.length - 1) + 9, y: y(last.v) + 4, "font-size": 12, "font-weight": 700, fill: "var(--ink)" });
    endLbl.textContent = last.v + "%";
    svg.appendChild(endLbl);

    // hover
    const hit = svgEl("rect", { x: mL, y: mT, width: pw, height: ph, fill: "transparent" });
    const hoverDot = svgEl("circle", { r: 5.5, fill: "#1e7a4e", stroke: "var(--surface)", "stroke-width": 2, opacity: 0 });
    svg.appendChild(hoverDot);
    svg.appendChild(hit);
    hit.addEventListener("mousemove", function (e) {
      const r = svg.getBoundingClientRect();
      const px = ((e.clientX - r.left) / r.width) * W;
      let i = Math.round(((px - mL) / pw) * (ATTEMPTS.length - 1));
      i = Math.max(0, Math.min(ATTEMPTS.length - 1, i));
      const d = ATTEMPTS[i];
      hoverDot.setAttribute("cx", x(i)); hoverDot.setAttribute("cy", y(d.v)); hoverDot.setAttribute("opacity", 1);
      PC.tooltip.show(host,
        d.name + " · " + d.label + " 2026<br><strong>" + d.v + "%</strong>" + (d.v >= THRESHOLD ? " — passed" : " — below threshold"),
        (x(i) / W) * r.width, (y(d.v) / H) * r.height);
    });
    hit.addEventListener("mouseleave", function () { hoverDot.setAttribute("opacity", 0); PC.tooltip.hide(); });

    host.appendChild(svg);

    document.getElementById("table-attempts").innerHTML =
      '<table class="data-table"><thead><tr><th>Date</th><th>Assessment</th><th class="num">Score</th></tr></thead><tbody>' +
      ATTEMPTS.map(function (d) {
        return "<tr><td>" + d.label + " 2026</td><td>" + d.name + '</td><td class="num">' + d.v + "%</td></tr>";
      }).join("") +
      "</tbody></table>";
  }

  /* Certificate modal + print */
  function certSetup() {
    const modal = document.getElementById("cert-modal");
    const open = document.getElementById("btn-cert");
    if (!modal || !open) return;
    open.addEventListener("click", function () { modal.classList.add("open"); });
    modal.addEventListener("click", function (e) {
      if (e.target === modal || e.target.closest("[data-close-cert]")) modal.classList.remove("open");
    });
    document.getElementById("btn-print-cert").addEventListener("click", function () {
      document.body.classList.add("print-cert");
      window.print();
    });
    window.addEventListener("afterprint", function () { document.body.classList.remove("print-cert"); });
  }

  document.addEventListener("DOMContentLoaded", function () {
    attemptsChart();
    certSetup();
  });
})();
