# Validation record

## 2026-11-28 - Portfolio source preview 0.5.2

Environment: Linux, Node.js 22.16.0, TypeScript 5.8.3 (preinstalled).
- `NODE_PATH=$(npm root -g) npm test`: 15 tests passed, 0 failed; synthetic observations only.
- `tsc -p tsconfig.engine.json --typeRoots /usr/local/slides_js/node_modules/@types --types node`: passed; engine and model types only, using preinstalled Node typings.
- Static TypeScript parser: 59 JS/TS/TSX/MJS/CJS files, zero syntax diagnostics.
- Compared retained files against three nonempty credential-like values in archived environment configuration: zero matches. Checked literal SteamID64 player identifiers (excluding the public arithmetic base constant): zero matches. Limited secret-pattern scan: zero matches. This is not a comprehensive security audit.
- `npm ci --offline --ignore-scripts --no-audit --no-fund`: failed with ENOTCACHED (dependency not in the local cache).
- Full project type checking, Next.js build, browser testing, Docker build and live provider calls remain unverified.

Test coverage: missing metrics, observed zero, nonfinite and incompatible inputs, scale normalization, source deduplication, independent sources, aggregation exclusions, source conflicts, insufficient evidence, unavailable demo parser, input validation and explicit live-provider opt-in.

No historical archive claims are treated as fresh verification. Scores are uncalibrated heuristics, not proof of player misconduct.

## 2026-11-28 | Local macOS validation (supersedes earlier blocked checks)

Environment: Apple Silicon macOS workstation, Node.js 24.21.0, npm 11.19.0, Git 2.54.0, OpenJDK 27. Results supplied by the project owner from local terminal logs. The tested source baseline was `14ffa92c1c6562767b326ce849191e242e5b68ba` plus the exact dependency manifests included in this update.

- `npm ci --no-fund`: PASS.
- `npm test`: 15 passed, 0 failed, 0 skipped.
- `npm run typecheck`: PASS (TypeScript no-emit check).
- `npm run build`: PASS.
- Next.js and eslint-config-next updated to 15.5.29; PostCSS 8.5.34 override and compatible audit fixes. Full and production npm audits reported zero known vulnerabilities.

Installation-script coverage warnings remain; no blanket approval was applied. A zero-finding npm audit is a point-in-time dependency check, not a comprehensive security assessment. Browser interaction, runtime HTTP integration, external services and production deployment remain unverified. Linux/Windows clean-install reproducibility has not been demonstrated by this macOS run.

## 2026-11-28 | v0.5.3 branch CI

- [Validation #1](https://github.com/jakub-iwaszkiewicz-it/cs2-integrity-hub/actions/runs/46169742627), commit `1d5f016`: success; install, tests, typecheck, lint, build and production audit passed.
- [Validation #2](https://github.com/jakub-iwaszkiewicz-it/cs2-integrity-hub/actions/runs/46169934172), commit `1fa4be8`: 43 tests passed, 0 failed; install, lint and production audit passed (zero known vulnerabilities). Typecheck and build failed on TS2345, a response body type incompatibility.
- Commits `92fb3d8` and `12829cd` correct the buffer return type and ESLint configuration export. Both subsequent CI runs passed install, tests, typecheck and lint at the recorded inspection. See their run pages for final conclusions.

CI uses Ubuntu and Node.js 22 with live providers disabled. Browser interaction, real provider contracts, public deployment safety and model calibration remain unverified. Check the exact release candidate commit for fresh CI evidence.

## 2026-11-28 | v0.5.3 final release-candidate validation

Validated application revision: `78b2c97bb5635a43a74086120e68e13eede0ab39`. Both [push CI](https://github.com/jakub-iwaszkiewicz-it/cs2-integrity-hub/actions/runs/46171159996) and [pull request CI](https://github.com/jakub-iwaszkiewicz-it/cs2-integrity-hub/actions/runs/46171164671) completed successfully. Full job logs were inspected.

| Check | Push CI | PR CI |
|---|---|---|
| Clean dependency installation | PASS | PASS |
| Unit and regression tests | 47 passed, 0 failed, 0 skipped | 47 passed, 0 failed, 0 skipped |
| TypeScript typecheck | PASS | PASS |
| ESLint | PASS | PASS |
| Production build | PASS | PASS |
| Production dependency audit | 0 known vulnerabilities | 0 known vulnerabilities |
| Docker Compose build and startup | PASS | PASS |
| Offline HTTP smoke: homepage, provider status 503 / LIVE_DISABLED, demo POST 501 / DEMO_UNAVAILABLE | PASS | PASS |

Both container runs initially encountered a transient connection reset during startup. The bounded retry procedure recovered and all HTTP assertions passed. Non-blocking warnings remain in CI tooling (deprecated Node.js APIs, older action runtime and missing Next.js build cache).

### Manual browser smoke test (owner-supplied screenshots)

The local application rendered its overview, accepted a sample nickname, recognized the input format and displayed the expected disabled-provider message after search. An initial React hydration warning included an extension-injected attribute; a repeat test showed no visible console errors or warnings, only the React DevTools informational message. The extension hypothesis is consistent with these screenshots, but its precise cause was not independently reproduced. The browser test was limited to the offline overview and lookup flow; no live player data, API credentials or screenshots are committed. The exact local commit was not independently confirmed from terminal output.

### Review status and limitations

Automated validation is confirmed for the application revision named above. The documentation-only update does not change application behavior; any subsequent CI must be assessed against its own revision. Ready for Review is not approval or merge. API compatibility review by the owner remains open. Populated dashboards, actual LIVE integrations, provider terms and schemas, empirical calibration, comprehensive SSRF protection and public deployment security remain unverified. This is a local research prototype, not an anti-cheat verdict system.


## 2026-11-28 | v0.6.0 Testing & Security baseline

Exact application revision: 231386d6fd77f8dac1a4f6bfb0da2c209fd91db4.
[Workflow 46176129862](https://github.com/jakub-iwaszkiewicz-it/cs2-integrity-hub/actions/runs/46176129862) completed with SUCCESS. Both complete job logs were retrieved and inspected.

| Check | Result |
|---|---|
| Application dependency installation | PASS |
| Unit and regression tests | 71 passed, 0 failed, 0 skipped, 0 cancelled, 0 todo |
| TypeScript, ESLint, production build | PASS |
| Application production dependency audit | 0 known vulnerabilities at run time |
| Docker build and runtime | PASS |
| Offline HTTP smoke | PASS: homepage, provider status 503 LIVE_DISABLED, demo POST 501 DEMO_UNAVAILABLE |
| Static sandbox build and export check | PASS |
| Bundle security scan | PASS: 20 text files scanned |
| Locked Playwright installation | PASS |
| Chromium and WebKit installation on Ubuntu 24.04 | PASS |
| Chromium browser executions | 10/10 |
| WebKit browser executions | 10/10 |

Jobs: validate 141075126063; sandbox-foundation 141075125759. Browser suite: 20 passed in 29.4 seconds with two workers. Tests cover six profiles and sparse data, metric dialog keyboard and focus restoration, fictional comparison, lab presets and policy, viewport widths 390/768/1280/1920, skip link with reduced-motion setting, and API absence. Request guards and console-error assertions passed for the exercised paths. This is not exhaustive browser or WCAG coverage.

Static route build output: 35.1 kB route size, 138 kB First Load JS, 103 kB shared JS. These are build statistics, not Lighthouse or network benchmarks.

### Failure and correction history

- 3e3fc11: 71 tests passed but JSX lint failed; corrected in 75700f3.
- b68ce49: static export and bundle scan passed, but Playwright 1.58.2 did not support the Ubuntu 26.04 runner. Pinned Ubuntu 24.04 in bb78b64, and added locked installation in preceding commits e345f38 and ca552be.
- bb78b64: 71/71 unit tests, 18/20 E2E; both engines failed focus containment after Shift+Tab in MetricDetailModal.
- 231386d: explicit cyclic boundary focus handling and initial focus fixed both failures. No test assertions were modified. The full suite passed.

Nonblocking warnings: older Actions runtime, deprecated punycode and url.parse in tooling, and missing build cache. Docker startup initially reset a connection; bounded retries recovered and all HTTP checks passed. Next.js reported ready in 338 ms.

This record applies to the exact application revision, not subsequent documentation, version or deployment-workflow changes. Final release-candidate push and PR CI, owner visual review, real screenshots, and separate deployment authorization are still required. No public deployment was performed.
