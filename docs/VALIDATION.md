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
