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
