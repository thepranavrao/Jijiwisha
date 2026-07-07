/* POSH Compass — admin dashboard charts (hand-rolled SVG, no libraries)
   Palette validated: green #1e7a4e (series), ordinal ramp 7bb897→14532f. */
(function () {
  "use strict";

  const PC = window.PC;

  /* ---------------- data ---------------- */
  const TREND = [
    { week: "6 Apr", v: 58 }, { week: "13 Apr", v: 64 }, { week: "20 Apr", v: 71 },
    { week: "27 Apr", v: 69 }, { week: "4 May", v: 82 }, { week: "11 May", v: 90 },
    { week: "18 May", v: 96 }, { week: "25 May", v: 104 }, { week: "1 Jun", v: 98 },
    { week: "8 Jun", v: 112 }, { week: "15 Jun", v: 118 }, { week: "22 Jun", v: 116 },
  ];

  const DIST = [
    { band: "Below 60%", v: 4, color: "#7bb897" },
    { band: "60–69%", v: 8, color: "#57a47c" },
    { band: "70–79%", v: 11, color: "#35905d" },
    { band: "80–89%", v: 534, color: "#1e7a4e" },
    { band: "90–100%", v: 647, color: "#14532f" },
  ];
  const DIST_TOTAL = DIST.reduce(function (s, d) { return s + d.v; }, 0);

  /* ---------------- helpers ---------------- */
  function niceMax(v) {
    const steps = [10, 20, 25, 40, 50, 100, 200, 250, 400, 500, 800, 1000];
    for (let i = 0; i < steps.length; i++) {
      const m = Math.ceil(v / steps[i]) * steps[i];
      if (m >= v && m / 4 === Math.round(m / 4) && m <= v * 1.6) return m;
    }
    return Math.ceil(v / 100) * 100;
  }
  function svgEl(tag, attrs) {
    const el = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const k in attrs) el.setAttribute(k, attrs[k]);
    return el;
  }

  /* ---------------- line chart: weekly trend ---------------- */
  function trendChart() {
    const host = document.getElementById("chart-trend");
    if (!host) return;

    const W = 520, H = 230, mL = 40, mR = 46, mT = 14, mB = 26;
    const pw = W - mL - mR, ph = H - mT - mB;
    const maxV = niceMax(Math.max.apply(null, TREND.map(function (d) { return d.v; }))); // 120
    const x = function (i) { return mL + (i / (TREND.length - 1)) * pw; };
    const y = function (v) { return mT + ph - (v / maxV) * ph; };

    const svg = svgEl("svg", { viewBox: "0 0 " + W + " " + H, width: "100%", role: "img", "aria-label": "Assessments completed per week, last 12 weeks" });

    // gridlines + y ticks (clean numbers)
    for (let t = 0; t <= 4; t++) {
      const v = (maxV / 4) * t, yy = y(v);
      svg.appendChild(svgEl("line", { x1: mL, x2: W - mR, y1: yy, y2: yy, stroke: t === 0 ? "var(--axis)" : "var(--grid)", "stroke-width": 1 }));
      const lbl = svgEl("text", { x: mL - 8, y: yy + 4, "text-anchor": "end", "font-size": 10.5, fill: "var(--muted)" });
      lbl.textContent = v;
      svg.appendChild(lbl);
    }
    // x labels (every 3rd)
    TREND.forEach(function (d, i) {
      if (i % 3 !== 0 && i !== TREND.length - 1) return;
      const lbl = svgEl("text", { x: x(i), y: H - 8, "text-anchor": "middle", "font-size": 10.5, fill: "var(--muted)" });
      lbl.textContent = d.week;
      svg.appendChild(lbl);
    });

    // area wash (~10% opacity) + 2px line
    let dLine = "";
    TREND.forEach(function (d, i) { dLine += (i ? " L" : "M") + x(i) + " " + y(d.v); });
    const dArea = dLine + " L" + x(TREND.length - 1) + " " + (mT + ph) + " L" + x(0) + " " + (mT + ph) + " Z";
    svg.appendChild(svgEl("path", { d: dArea, fill: "#1e7a4e", opacity: 0.1 }));
    svg.appendChild(svgEl("path", { d: dLine, fill: "none", stroke: "#1e7a4e", "stroke-width": 2, "stroke-linejoin": "round", "stroke-linecap": "round" }));

    // end marker: ≥8px dot with 2px surface ring + direct end label
    const last = TREND[TREND.length - 1];
    svg.appendChild(svgEl("circle", { cx: x(TREND.length - 1), cy: y(last.v), r: 5, fill: "#1e7a4e", stroke: "var(--surface)", "stroke-width": 2 }));
    const endLbl = svgEl("text", { x: x(TREND.length - 1) + 9, y: y(last.v) + 4, "font-size": 11.5, "font-weight": 700, fill: "var(--ink)" });
    endLbl.textContent = last.v;
    svg.appendChild(endLbl);

    // hover layer: crosshair + tooltip
    const cross = svgEl("line", { y1: mT, y2: mT + ph, stroke: "var(--axis)", "stroke-width": 1, opacity: 0 });
    const hoverDot = svgEl("circle", { r: 5, fill: "#1e7a4e", stroke: "var(--surface)", "stroke-width": 2, opacity: 0 });
    svg.appendChild(cross); svg.appendChild(hoverDot);

    const hit = svgEl("rect", { x: mL, y: mT, width: pw, height: ph, fill: "transparent" });
    svg.appendChild(hit);
    hit.addEventListener("mousemove", function (e) {
      const r = svg.getBoundingClientRect();
      const px = ((e.clientX - r.left) / r.width) * W;
      let i = Math.round(((px - mL) / pw) * (TREND.length - 1));
      i = Math.max(0, Math.min(TREND.length - 1, i));
      const d = TREND[i];
      cross.setAttribute("x1", x(i)); cross.setAttribute("x2", x(i)); cross.setAttribute("opacity", 1);
      hoverDot.setAttribute("cx", x(i)); hoverDot.setAttribute("cy", y(d.v)); hoverDot.setAttribute("opacity", 1);
      PC.tooltip.show(host, "Week of " + d.week + "<br><strong>" + d.v + "</strong> assessments completed",
        (x(i) / W) * r.width, (y(d.v) / H) * r.height);
    });
    hit.addEventListener("mouseleave", function () {
      cross.setAttribute("opacity", 0); hoverDot.setAttribute("opacity", 0); PC.tooltip.hide();
    });

    host.appendChild(svg);

    // table view
    document.getElementById("table-trend").innerHTML =
      '<table class="data-table"><thead><tr><th>Week of</th><th class="num">Assessments completed</th></tr></thead><tbody>' +
      TREND.map(function (d) { return "<tr><td>" + d.week + ' 2026</td><td class="num">' + d.v + "</td></tr>"; }).join("") +
      "</tbody></table>";
  }

  /* ---------------- column chart: score distribution ---------------- */
  function distChart() {
    const host = document.getElementById("chart-dist");
    if (!host) return;

    const W = 520, H = 230, mL = 44, mR = 14, mT = 20, mB = 26;
    const pw = W - mL - mR, ph = H - mT - mB;
    const maxV = 800;
    const band = pw / DIST.length;
    const barW = 24; // mark spec: ≤24px thick
    const y = function (v) { return mT + ph - (v / maxV) * ph; };

    const svg = svgEl("svg", { viewBox: "0 0 " + W + " " + H, width: "100%", role: "img", "aria-label": "Score distribution across five bands" });

    for (let t = 0; t <= 4; t++) {
      const v = (maxV / 4) * t, yy = y(v);
      svg.appendChild(svgEl("line", { x1: mL, x2: W - mR, y1: yy, y2: yy, stroke: t === 0 ? "var(--axis)" : "var(--grid)", "stroke-width": 1 }));
      const lbl = svgEl("text", { x: mL - 8, y: yy + 4, "text-anchor": "end", "font-size": 10.5, fill: "var(--muted)" });
      lbl.textContent = v;
      svg.appendChild(lbl);
    }

    // 80% certification boundary between band 3 and 4
    const bx = mL + band * 3;
    svg.appendChild(svgEl("line", { x1: bx, x2: bx, y1: mT - 6, y2: mT + ph, stroke: "var(--ink)", "stroke-width": 1 }));
    const bl = svgEl("text", { x: bx + 5, y: mT + 2, "font-size": 9.5, "font-weight": 700, fill: "var(--ink)" });
    bl.textContent = "80%+ certifies →";
    svg.appendChild(bl);

    DIST.forEach(function (d, i) {
      const cx = mL + band * i + band / 2;
      const barH = Math.max(2, (d.v / maxV) * ph);
      const yy = y(d.v);
      // 4px rounded data-end, square baseline
      const path =
        "M" + (cx - barW / 2) + " " + (mT + ph) +
        " L" + (cx - barW / 2) + " " + (yy + 4) +
        " Q" + (cx - barW / 2) + " " + yy + " " + (cx - barW / 2 + 4) + " " + yy +
        " L" + (cx + barW / 2 - 4) + " " + yy +
        " Q" + (cx + barW / 2) + " " + yy + " " + (cx + barW / 2) + " " + (yy + 4) +
        " L" + (cx + barW / 2) + " " + (mT + ph) + " Z";
      const bar = svgEl("path", { d: path, fill: d.color });
      svg.appendChild(bar);

      // value on the cap (visible labels = relief for light ramp steps)
      const val = svgEl("text", { x: cx, y: yy - 6, "text-anchor": "middle", "font-size": 11, "font-weight": 700, fill: "var(--ink)" });
      val.textContent = d.v;
      svg.appendChild(val);

      const xl = svgEl("text", { x: cx, y: H - 8, "text-anchor": "middle", "font-size": 10, fill: "var(--muted)" });
      xl.textContent = d.band;
      svg.appendChild(xl);

      // hover target wider than the mark
      const hit = svgEl("rect", { x: mL + band * i, y: mT, width: band, height: ph, fill: "transparent" });
      svg.appendChild(hit);
      hit.addEventListener("mousemove", function (e) {
        const r = svg.getBoundingClientRect();
        bar.setAttribute("opacity", 0.85);
        PC.tooltip.show(host,
          d.band + "<br><strong>" + d.v.toLocaleString("en-IN") + "</strong> employees · " + ((d.v / DIST_TOTAL) * 100).toFixed(1) + "%",
          ((cx) / W) * r.width, ((yy) / H) * r.height);
      });
      hit.addEventListener("mouseleave", function () { bar.setAttribute("opacity", 1); PC.tooltip.hide(); });
    });

    host.appendChild(svg);

    document.getElementById("table-dist").innerHTML =
      '<table class="data-table"><thead><tr><th>Score band</th><th class="num">Employees</th><th class="num">Share</th></tr></thead><tbody>' +
      DIST.map(function (d) {
        return "<tr><td>" + d.band + '</td><td class="num">' + d.v.toLocaleString("en-IN") +
          '</td><td class="num">' + ((d.v / DIST_TOTAL) * 100).toFixed(1) + "%</td></tr>";
      }).join("") +
      "</tbody></table>";
  }

  document.addEventListener("DOMContentLoaded", function () {
    trendChart();
    distChart();
  });
})();
