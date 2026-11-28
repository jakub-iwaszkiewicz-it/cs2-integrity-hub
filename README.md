# CS2 Player Integrity Hub

**JAKEN STUDIO | Technology. Systems. Intelligence.**

AI-assisted Counter-Strike 2 analytics research prototype based on the archived v0.5.1 codebase. Next.js and TypeScript application with provider adapters, canonical metric normalization, source lineage, confidence-gated heuristics and a dashboard.

**Status: source preview, not production-ready.** External provider access is disabled by default. No live integration, match verdict or calibrated probability is claimed. The application is not an anti-cheat system. Do not use scores to accuse, punish, or identify players as cheaters or alternate-account users.

## Architecture

```text
Input -> IdentityResolver -> ProviderRegistry -> RawMetricValue[]
        -> MetricNormalizer -> StatisticsAggregator -> Heuristics -> Dashboard
```

Raw source records are retained for context. Observations with the same independence key do not count as separate evidence. Provider-policy exclusions and missing metrics are explicit. Some archived providers are reference-only; current availability, terms and schemas have not been verified.

## Local usage

Use Node.js 22 and npm. With network access to install dependencies:

```bash
npm ci
npm test
npm run typecheck
npm run build
npm run dev
```

Open http://127.0.0.1:3000. The UI is a source preview; live lookups will return 503 by default. The offline test suite uses synthetic observations only, not real player accounts. To try authorized live research **locally**, review provider terms and security first, copy `.env.example` to `.env.local`, configure only permitted credentials and explicitly set `LIVE_PROVIDER_QUERIES=true`. Never expose this prototype on a public interface. No real provider requests are needed to run the engine tests. Do not reuse credentials from old archives; rotate them at their providers if exposed.

## Documentation

- [Architecture](docs/ARCHITECTURE.md)
- [Source lineage](docs/SOURCE_LINEAGE.md)
- [Provider notes (historical, unverified)](docs/PROVIDERS.md)
- [Metrics](docs/METRICS.md)
- [Scoring limits](docs/SCORING.md)
- [API](docs/API.md)
- [Profile links](docs/PROFILE_LINKS.md)
- [Validation](docs/VALIDATION.md)
- [Demo analysis status](docs/DEMO_ANALYSIS.md)
- [Security](SECURITY.md)

## Limitations

The legacy `smurf_probability` API property is a historical name for an uncalibrated 0-100 heuristic score, not a probability. Rank estimates are heuristic, not predictions validated against representative data. Missing metrics use N/A in display and zero only as an internal sentinel with source_count=0. DEM parsing is not implemented and demo endpoints return 501. Clean installation, 15/15 tests, full type checking and production build passed on macOS with Node.js 24.21.0. Full and production npm audits reported zero known vulnerabilities. Docker and the full Next.js runtime must be verified independently. No private data, local env files, logs, dependency directories or generated build output are included.

Substantial AI assistance was used in the original project and portfolio refactoring. Provider code and documentation are supplied for review, subject to their respective terms and provenance. No blanket license for third-party materials is asserted. See [JAKEN STUDIO](https://github.com/jakub-iwaszkiewicz-it/jaken-studio) for the portfolio catalog.
