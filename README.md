# CS2 Player Integrity Hub

I drew on my experience playing competitive CS2 to choose what I wanted to explore. AI generated much of the implementation. I reviewed the local sandbox and use the checks below to track what has been tested.

**AI-assisted CS2 statistics prototype**

An AI-assisted, explainable Counter-Strike 2 analytics research prototype. Explore how raw observations become canonical metrics, how source independence and data quality affect aggregation, and how evidence gates constrain heuristic outputs.

**Version 0.6.0 — release candidate. Static sandbox validated in CI and reviewed locally by the owner; public deployment pending explicit owner approval.** The separate LIVE research application is disabled by default and is not approved for public exposure.

[Validation workflow](https://github.com/jakub-iwaszkiewicz-it/cs2-integrity-hub/actions) · [Sandbox guide](docs/SANDBOX.md) · [Architecture](docs/ARCHITECTURE.md) · [Portfolio case study](docs/PORTFOLIO.md)

## Explore the sandbox

Six fictional scenarios, 46 illustrative match rows, 16 deterministic historical snapshots, a shared dashboard, profile comparison and an interactive data-quality laboratory. No credentials, real player identifiers, external providers or backend are needed at runtime.

| Scenario | What it illustrates |
|---|---|
| ATLAS | Balanced observations |
| VECTOR | Strong mechanics without an automatic misconduct verdict |
| NOVA | Missing observations versus observed zero |
| ECHO | Conflicting measurements and a duplicate relay |
| ORBIT | Rank mismatch with uncertainty |
| CIPHER | Statistical anomalies and separately simulated account restrictions |

The Data Quality Lab lets you change confidence, reliability, methodology compatibility, sample size, source independence and fictional policy permissions. The actual StatisticsAggregator recalculates separate display and analytical results.

## Run the static sandbox locally

Use Node.js 22 and npm. Network access is needed for dependency installation, not for sandbox interactions.

```bash
npm ci
npm run build:sandbox
node tools/e2e/serve-static.cjs
```

Open http://127.0.0.1:4173/cs2-integrity-hub/ . The static output is in `apps/portfolio-demo/out/`. Stop the server with Ctrl+C.

## Architecture

```text
Synthetic scenarios -> RawMetricValue[] -> shared normalization / aggregation
                                            -> display metrics
                                            -> policy-filtered analysis -> heuristic engines
                                            -> UnifiedPlayerProfile -> shared React dashboard

Local LIVE UI -> LiveDataSource -> server REST API -> bounded provider adapters
                                    -> same analytical engines -> shared dashboard
```

Next.js 15.5.29, React 19, TypeScript, Tailwind CSS, Node.js 22, Docker, GitHub Actions and Playwright 1.58.2. The static build is a separate Next.js target; it does not require server routes or provider credentials.

## Verification

The Final Polish application revision [e5c1c27](https://github.com/jakub-iwaszkiewicz-it/cs2-integrity-hub/commit/e5c1c278853f2884cbc77b2157810329ce1a2c36) passed both push and pull request CI on 2026-11-28.

| Check | Push CI | PR CI |
|---|---|---|
| Unit and regression tests | 71/71 | 71/71 |
| Chromium E2E | 14/14 | 14/14 |
| WebKit E2E | 14/14 | 14/14 |
| Total executions | 99/99 | 99/99 |
| Typecheck, lint, production and static builds | PASS | PASS |
| Docker and offline HTTP smoke | PASS | PASS |
| Application production dependency audit | 0 known vulnerabilities | 0 known vulnerabilities |
| Static bundle scan | PASS, 20 text files | PASS, 20 text files |

[Push evidence](https://github.com/jakub-iwaszkiewicz-it/cs2-integrity-hub/actions/runs/46177898883) · [PR evidence](https://github.com/jakub-iwaszkiewicz-it/cs2-integrity-hub/actions/runs/46177904365). All four jobs succeeded; 198 successful executions in total, not 198 unique tests. No failed or skipped tests. The owner supplied screenshots for 13 planned visual checkpoints and confirmed the local application HEAD and clean working tree. Responsive screenshots include emulated 390 and 520 CSS px widths; this is not physical-device or full WCAG validation.

These results belong to the named application revision, not automatically to later documentation commits. See the [validation record](docs/VALIDATION.md) for previous evidence, exact job IDs, manual-review scope and limitations. Check current CI for the exact release-candidate HEAD before approval.

```bash
npm test
npm run typecheck
npm run lint
npm run build
npm run build:sandbox
node tools/check-sandbox-bundle.cjs
npm ci --prefix tools/e2e --ignore-scripts --no-audit --no-fund
cd tools/e2e
npx --no-install playwright install chromium webkit
npm test
```

On Linux CI, Playwright uses Ubuntu 24.04 and installs system dependencies with `--with-deps`.

## Local research application

```bash
npm ci
npm run dev
```

Open http://127.0.0.1:3000. Live lookups are disabled by default. Authorized local research requires a separate review of provider terms, privacy and security, and explicit configuration in an ignored local environment file. Never expose the LIVE backend publicly.

## Documentation

- [Sandbox](docs/SANDBOX.md), [architecture](docs/ARCHITECTURE.md), [deployment](docs/DEPLOYMENT.md)
- [Validation](docs/VALIDATION.md), [security](SECURITY.md), [portfolio case study](docs/PORTFOLIO.md)
- [Source lineage](docs/SOURCE_LINEAGE.md), [metrics](docs/METRICS.md), [scoring](docs/SCORING.md)
- [Local API](docs/API.md), [historical provider notes](docs/PROVIDERS.md), [profile links](docs/PROFILE_LINKS.md), [DEM status](docs/DEMO_ANALYSIS.md)

## Scope and responsible use

This is not an anti-cheat system. Scores are uncalibrated heuristics, not probabilities, verdicts or proof of cheating. Missing observations are not zero; official account restrictions and statistical anomalies are separate. All sandbox restrictions are simulated. DEM parsing is not implemented. Provider authorization, real schemas, empirical calibration, production LIVE security and full accessibility conformance remain unverified.

Substantial AI assistance was used in the original implementation and portfolio refactoring. The project documents engineering decisions, test failures and fixes rather than claiming independent authorship of every line. No blanket license for third-party materials is asserted.

Genuine local screenshots were reviewed during manual validation; no screenshot files or public demo link are published here yet. Public deployment requires separate owner approval. See [JAKEN STUDIO](https://github.com/jakub-iwaszkiewicz-it/jaken-studio) for the portfolio catalog.
