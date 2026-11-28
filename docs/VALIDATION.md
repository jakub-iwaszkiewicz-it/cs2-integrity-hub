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

## 2026-11-28 | v0.6.0 Final Polish validation

Application HEAD: `e5c1c278853f2884cbc77b2157810329ce1a2c36`. The preceding release candidate `5c84e92` passed 71 unit and 20 browser executions in both push and PR CI (runs 46176655179 and 46176702305, recorded in the project handoff). The Final Polish revision adds four browser scenarios per engine without removing existing assertions.

Both Final Polish runs completed successfully on their first attempt. All four complete job logs and step conclusions were retrieved and inspected.

- [Push CI 46177898883](https://github.com/jakub-iwaszkiewicz-it/cs2-integrity-hub/actions/runs/46177898883): validate 141080654048; sandbox-foundation 141080654297.
- [PR CI 46177904365](https://github.com/jakub-iwaszkiewicz-it/cs2-integrity-hub/actions/runs/46177904365): validate 141080672528; sandbox-foundation 141080672283. PR checkout was the temporary merge commit `818f2449a071ea1f62afb06f2989cf0ae6a49f30` of the stated feature HEAD into main `49799aa`, not a merge into main.

| Check | Push | PR |
|---|---|---|
| Unit/regression executions | 71/71 | 71/71 |
| Chromium E2E | 14/14 | 14/14 |
| WebKit E2E | 14/14 | 14/14 |
| Total executions | 99/99 | 99/99 |
| Failed or skipped tests | 0 | 0 |
| Clean installs, typecheck, lint, production build | PASS | PASS |
| Production dependency audit | 0 known vulnerabilities | 0 known vulnerabilities |
| Docker build and offline HTTP smoke | PASS | PASS |
| Static build and export | PASS | PASS |
| Static bundle scan | PASS, 20 text files | PASS, 20 text files |
| Locked Playwright install and both browsers | PASS | PASS |

198 successful executions across both workflows, not 198 unique test cases. Browser timings: 41.1 s (push), 30.3 s (PR), two workers. New cases cover canonical skill-index agreement, SVG label bounds, offline diagnostics and keyboard-driven lab recomputation. Existing focus restoration, sparse-data, fictional comparison, viewport, network-guard and API-absence checks still pass.

Static route: 35.6 kB, First Load JS 139 kB, shared JS 103 kB. Docker reported ready in 314 ms (push) and 308 ms (PR); startup connection resets were recovered by bounded retries. HTTP assertions include provider status 503/LIVE_DISABLED and demo POST 501/DEMO_UNAVAILABLE. Deprecated Actions runtime and tooling APIs and missing Next.js build cache remain nonblocking warnings. These build and timing figures are not production benchmarks.

### Owner-operated manual visual review

The owner supplied desktop screenshots and a terminal transcript showing the exact Final Polish HEAD above and no output from `git status --short`. The owner also reported that the Metric Inspector keyboard interaction worked. Review of the supplied screenshots covered 13 planned checkpoints: ATLAS overview; VECTOR Skill Engine; ORBIT Smurf Analysis; CIPHER Integrity; ECHO Raw Sources; ATLAS/VECTOR comparison; default and conflict Data Quality Lab; Metric Inspector; NOVA overview; Data Sources; Demo Analyzer; and responsive overview at emulated 520 and 390 CSS px widths. No visual regression requiring a code change was identified in the displayed areas.

Observed examples include ATLAS skill 63/100, VECTOR skill 92/100, NOVA coverage 2/33 with unavailable indices, default lab results 60.0% and conflict results 55.0% with reduced confidence and ineligibility for further analysis. Screenshots are evidence of the displayed states, not exhaustive interaction tests. Contrast was assessed visually, not measured; emulation is not a physical iPhone or Safari certification. Screenshot files are not published as part of this record.

### Remaining release gates

Documentation changes create a new HEAD requiring fresh push and PR validation. Full WCAG conformance, comprehensive security/secret-history review, separate Playwright dependency audit, empirical calibration, provider authorization and production LIVE security remain unverified. DEM parsing is not implemented. No merge, release, tag or public demo publication is authorized by these results. Keep PR #2 in draft until the separate owner review and approval gates.
