# POSH Compass — Proof, Not Attendance.

A digital platform that assesses real understanding of the POSH Act, 2013 —
and generates the audit-ready evidence the NCW expects. Built for
[Jijiwisha Society](https://www.jijiwishasociety.org/).

**Static site — no build step, no dependencies.** Open `index.html` in a
browser, or serve the folder with any static file server.

## Pages

| Page | What it does |
|---|---|
| `index.html` | Landing: hero, key metrics, 5-step flow, assessment formats, certification logic, audit CTA |
| `how-it-works.html` | The 5-step system — each step shows input, system action, output and the proof it generates |
| `assessment.html` | **Working assessment engine**: 8 scenarios (MCQ / FIB / case study / simulation), 12-min timer, strict 80% threshold, evidence record with JSON download |
| `pricing.html` | Tiered per-employee pricing (₹159 / ₹129 / ₹89 / ₹59) with a live cost calculator |
| `dashboard.html` | Organisation admin view: readiness vs the 95% rule, trend & score-distribution charts, risk indicators, audit tracker |
| `employee.html` | Employee view: personal score, improvement trend, scenario history, certificate download |
| `audit.html` | Audit module: booking with Jijiwisha Society, document fingerprinting, IC verification, sealed evidence pack, compliance certificate |

## Certification logic

- **Individual**: overall score ≥ 80% → Certified Individual.
- **Organisation**: 95% of all employees certified with 80%+ → POSH Ready.
- Every submission generates: timestamp, scenario IDs, response trace,
  score breakdown, audit log reference.

## Structure

```
index.html … audit.html   # pages
css/styles.css            # single design-system stylesheet
js/                       # vanilla JS (no frameworks)
drupal-integration/       # nav-bar changes for the main Drupal website
IMAGES/                   # design reference mockups
```

## Hosting

Any static host works (GitHub Pages, Netlify, or a `posh-compass/` folder
inside the main website's docroot — see `drupal-integration/README.md`).
