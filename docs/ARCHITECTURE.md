# Architecture

## Runtime

The current application is a Next.js modular monolith. Server route handlers own secrets and provider requests. Client components consume only normalized API responses.

Flow:

```text
User input
  -> IdentityResolver
  -> canonical SteamID64
  -> ProviderRegistry (parallel, deadline-bounded)
  -> safeProviderFetch (fixed HTTPS hosts, bounded body, no redirects)
  -> RawMetricValue[] + sanitized source diagnostics
  -> MetricNormalizer
  -> StatisticsAggregator
  -> display dataset + separately policy-filtered analysis dataset
  -> quality-gated heuristic engines
  -> UnifiedPlayerProfile
  -> UI / RAW SOURCES inspector
```

## Identity

SteamID64 is canonical. Direct Steam IDs are resolved arithmetically or parsed. Steam vanity URLs use Valve ResolveVanityURL when `STEAM_API_KEY` exists. FACEIT nickname/profile resolution uses the FACEIT Data API when `FACEIT_API_KEY` exists. No offline celebrity/fixture registry is used.

## Provider states

Transport and player-data availability are separate. `CONNECTED` means a player-specific request actually reached the provider successfully. Global provider health may be `NOT_TESTED` until a player query is executed.

## Aggregation

Raw values are preserved. Metrics are grouped by canonical semantic identity only when unit/methodology compatibility is sufficient. Cross-provider weighted aggregation is allowed only for observations whose provider policy permits derived values.

## Analytics

Skill, rank fit, smurf pattern and integrity outputs are heuristics, not trained/calibrated ML models. Each engine has minimum-data gates and returns `INSUFFICIENT_DATA` instead of inserting defaults.

## Demo analysis

The browser/Next.js process does not pretend to parse CS2 demos. Demo routes currently return 501. A future worker should parse `.dem`/`.cdem` with a maintained Source 2 parser and return traceable events to the web API.

## Portfolio configuration

Live lookup is disabled by default. The code is retained for local research after provider review. The cache is bounded to 128 profiles; this is not a production security boundary.

Official sanctions are separate from telemetry. Missing analytical outputs can be null. Network egress and DNS/IP controls remain necessary before public deployment.


## v0.6.0 | Dual target architecture

The runtime and identity sections above describe the local LIVE target. The separate static target uses apps/portfolio-demo with Next.js output export, trailing slashes and base path /cs2-integrity-hub. No server API routes are included in that target.

```text
Scenario allowlist -> synthetic observations -> StatisticsAggregator
  -> display metrics + policy-filtered analytical metrics
  -> SkillEngine / RankPredictor / SmurfDetector / IntegrityEngine
  -> UnifiedPlayerProfile -> ProfileDashboard
```

The pure input-format module is shared with the server resolver without importing network logic into search UI. PlayerDataSource defines a profile retrieval contract; LiveDataSource calls the local API and SandboxDataSource accepts only fictional identifiers. The static page uses the deterministic sandbox builder directly for initial rendering and scenario selection, and SandboxDataSource for comparison. Both use the same builder. is_demo_mode distinguishes synthetic presentation; it is not an authorization boundary. Physical separation of the static build is the deployment boundary.

lib/sandbox contains scenarios, fixtures, profile-builder, history and data-quality-lab. The builder calls existing analytical engines; the historical snapshots recompute results from fictional historical inputs. The lab calls aggregateAll and aggregateForAnalysis and uses the shared aggregation weight formula. The shared ProfileDashboard and mode-aware components avoid duplication of presentation. No real provider credentials are needed for the static build or its runtime.

Browser tests serve the static export under its intended base path using a loopback-only test server. The separate local Next.js application retains its API routes and default disabled LIVE setting. No production public LIVE architecture is approved.
