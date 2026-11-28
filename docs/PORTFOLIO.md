# Portfolio case study

## Problem

Multi-source game statistics can contain incompatible scales, missing observations, duplicate origins, conflicting values and unreliable signals. A visually attractive dashboard is insufficient if it silently treats these as independent evidence.

## Engineering approach

- Preserve raw observations and normalize compatible metrics.
- Distinguish display eligibility from analytical eligibility.
- Deduplicate origins and expose confidence, conflicts and provenance.
- Withhold heuristic results when evidence is insufficient.
- Separate simulated account restrictions from statistical anomaly indices.
- Build an isolated static sandbox for demonstration without real player data.

## Evidence

The application revision 231386d passed 71 unit/regression tests and 20 browser executions (10 Chromium, 10 WebKit). See [CI](https://github.com/jakub-iwaszkiewicz-it/cs2-integrity-hub/actions/runs/46176129862) and [validation](VALIDATION.md). A real keyboard focus failure in both browsers was fixed in the component rather than weakening test assertions. A runner compatibility failure was resolved by pinning Ubuntu 24.04.

## Suggested walkthrough (3 minutes)

1. Open ATLAS and inspect a metric's raw observations.
2. Switch to NOVA and explain why missing data is not zero.
3. Compare ATLAS and VECTOR, without interpreting strong performance as misconduct.
4. Open ECHO and explain duplicate origins and conflicting observations.
5. In Data Quality Lab, toggle analysis permission and compare the two results.
6. Show the CI record, the focus fix and the separate static deployment boundary.

## Skills demonstrated

TypeScript data contracts, React state and composition, Next.js static export and REST separation, data normalization, defensive programming, Git review workflow, Docker and automated testing. This is an AI-assisted student portfolio project; substantial AI assistance was used. The owner should explain and demonstrate the code rather than claim independent authorship of every implementation.

## Outstanding evidence

Real screenshots and a public demo URL are pending owner review and authorization. Do not substitute fabricated screenshots. No ML calibration, provider authorization, production LIVE readiness or WCAG certification is claimed.
