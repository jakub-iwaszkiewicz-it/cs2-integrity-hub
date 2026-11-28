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
