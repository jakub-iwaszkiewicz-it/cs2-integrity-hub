# REST API

Base path: `/api/v1`.

- `POST /players/resolve` with `{ "input": "..." }`: resolve supported input to canonical SteamID64.
- `GET /players/{input}`: build a real unified profile. `{input}` may be a supported ID/string recognized by the resolver.
- `POST /players/{input}/refresh`: force live provider re-query.
- `POST /compare`: body `{ "playerA_id": "...", "playerB_id": "..." }`.
- `GET /providers/status`: configuration-level provider health. Player-specific transport/data status is returned inside a unified player profile.
- `POST /demos`: currently HTTP 501, `REQUIRES_LOCAL_WORKER`.
- `GET /demos/{demo_id}`: currently HTTP 501.

API failures never substitute demo/fixture data.

## Portfolio defaults

Player, compare, resolve and provider-status routes return HTTP 503 unless LIVE_PROVIDER_QUERIES is explicitly true. Demo routes return 501. Run locally only; no public deployment is approved.

## Error contract (v0.5.3 development branch)

Failures return `{ success: false, error: string, code: string, retryable: boolean }`. Demo responses also retain `status: REQUIRES_LOCAL_WORKER`. HTTP 400 covers malformed JSON or invalid input; 404 is reserved for explicit provider 404 responses; 422 denotes unresolved identity; 429 is an upstream identity rate limit; 503 covers disabled or unavailable providers; 504 covers a timed-out identity lookup; 500 is unexpected. Successful direct SteamID parsing confirms syntax, not account existence. No endpoint or method was removed.

Ban fields now use true/false/null and `ban_statuses`. Rank estimates, absent skill dimensions, telemetry anomaly scores and new heuristic aliases may be null. `skill_percentile` and `smurf_probability` are deprecated legacy fields with zero sentinels on insufficient data. Prefer the nullable aliases and always check analysis_status.
