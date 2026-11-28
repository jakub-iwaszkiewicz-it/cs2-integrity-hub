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
