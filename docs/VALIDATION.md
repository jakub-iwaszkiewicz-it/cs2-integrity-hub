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
