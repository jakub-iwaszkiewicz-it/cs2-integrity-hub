# Historical provider notes (not revalidated)

The following material describes the archived implementation, not current provider support or authorization. Live requests are off by default. Check each provider's terms, schemas, quotas and availability before enabling local research.

# Provider Integrations - v0.5

The hub separates three concepts:

- transport connectivity,
- player-specific data availability,
- source lineage / independence.

A website being reachable never counts as a telemetry source by itself.

## Integration matrix

| Provider | Role | Integration | Automated player data | Lineage behavior |
|---|---|---|---:|---|
| Steam | DIRECT | Official Web API + Community fallback | Yes | Authoritative Steam identity/account/ban source |
| FACEIT | DIRECT | Official Data API | Yes | `faceit` independence group |
| Leetify | DIRECT | Official Public CS API | Yes when API permits the profile | `leetify`; direct observations preserved, not re-averaged where provider policy forbids it |
| csrep.gg | DIRECT | Official API v2 | Yes with `CSREP_API_KEY` | Reputation / ban metadata, not gameplay telemetry |
| csstats.gg | DIRECT | Public page parser | Best effort | `csstats`; challenge/login pages are never bypassed |
| csst.at | RELAY | Public profile parser | Best effort | Leetify-origin telemetry uses `leetify`, preventing duplicate votes |
| cswat.ch | RELAY | Public `/stats/{SteamID64}` profile parser | Best effort | Steam/FACEIT/Leetify/Scope observations retain their upstream origin |
| profile-peek.com | RELAY | Public `/id/{SteamVanity}/` profile parser | Best effort | Leetify and FACEIT blocks are tagged by upstream origin |
| cs.ninja | RELAY + external score | Public player page | Best effort | Gameplay telemetry is tagged as upstream Leetify/FACEIT; experimental trust score remains separate |
| reported.gg | RELAY + external score | Public profile page | Yes when public page renders data | Separates Leetify, FACEIT, CSStats, CSTracker and Scope origins |
| cscheck.in | RELAY + external score | Public player page | Best effort | Leetify/FACEIT data de-duplicated; CSCheck-specific heuristic/community signals stay separate |
| zerostrike.lol | RELAY + external score | Public `/player/{SteamID64}` profile | Yes when public profile renders | Steam/account context plus strike count; strike signals are not proof of cheating |
| fullbuy.gg | REFERENCE | Exact `/inventory/{SteamID64}/items` link | Link only | Inventory/economy context is not mixed into gameplay scoring |
| cs2tracker.gg | REFERENCE | Exact `/stats/{SteamVanity}` link | Link only | No stable public API assumed |
| ccstats.net | REFERENCE | Exact `/id/{SteamVanity}/` link | Link only | No stable public data contract assumed |
| SteamSets | DIRECT metadata | Official JSON API + canonical SteamID64 profile link | Yes with `STEAMSETS_API_KEY` | Adds Steam account/badge/location metadata, not fake CS2 gameplay metrics |
| Scope.gg | REFERENCE | Exact `/profile/{SteamAccountID}` link + relay-only telemetry | No verified direct public API | Steam account ID is derived exactly from SteamID64; Scope data can still arrive via relays with origin=`scope` |
| fpsheaven.com CS2 Report | REFERENCE | Interactive authenticated scanner | No | No auth/CAPTCHA bypass |
| csgrind.com | REFERENCE | Exact `/id/{SteamVanity}/` link-out | No verified stable public contract | No invented endpoint |
| trackbans.com AI detection | REFERENCE | Link-out | No verified public API | No fabricated TrackBans score |
| faceit.tools | REFERENCE | Interactive lookup | No verified public API | Official FACEIT API is used automatically instead |
| smurfscanner.com | RELAY + external score | Public `/player/{FACEITNickname}` report | Yes when public report renders | FACEIT observations use origin=`faceit`; SmurfScanner score remains separate external context |

## Source roles

`DIRECT`

The application talks to the provider itself through an official API or verified public player endpoint.

`RELAY`

The application reads a public aggregator page that republishes data from another provider. The observation keeps the upstream origin in `independence_key`.

Example:

```text
Leetify direct AIM = 87
csst.at AIM = 87, origin Leetify
Profile-Peek AIM = 87, origin Leetify
CSCheck AIM = 87, origin Leetify
```

This remains ONE independent Leetify observation, not four votes.

`EXTERNAL_SCORE`

A provider-specific heuristic, reputation or trust-style score that does not map to a canonical gameplay metric. It is shown separately under External Signals.

`REFERENCE`

The site is useful to open manually, but no supported automated integration is available. The application exposes the link and an honest status instead of scraping private/authenticated endpoints.

## Relay adapters

Public relay adapters only request fixed provider URLs derived from validated SteamID64 values. They:

- do not follow user-supplied arbitrary URLs,
- do not bypass login, CAPTCHA or Cloudflare/human verification,
- stop on rate limits / access-control pages,
- parse only text already present in the returned public HTML,
- preserve the public profile URL in RAW SOURCES,
- fail closed to `NO_PLAYER_DATA` / `NOT_SUPPORTED` when the page is not parseable.

HTML layouts can change. Relay parsers are therefore best-effort fallbacks, not authoritative APIs.

## SteamSets

Configure:

```env
STEAMSETS_API_KEY="..."
```

The adapter calls:

```text
POST https://api.steamsets.com/v1/account.getInfo
Authorization: Bearer <server-side key>
```

No SteamSets key is ever sent to the browser.

## Status semantics

`transport_status`:

- `CONNECTED`
- `NOT_TESTED`
- `TIMEOUT`
- `RATE_LIMITED`
- `AUTH_REQUIRED`
- `ERROR`
- `OFFLINE`

`player_data_status`:

- `DATA_AVAILABLE`
- `PARTIAL_DATA`
- `NO_PLAYER_DATA`
- `PRIVATE`
- `NOT_SUPPORTED`
- `INTEGRATION_UNAVAILABLE`

`source_role`:

- `DIRECT`
- `RELAY`
- `EXTERNAL_SCORE`
- `REFERENCE`

## Provenance de-duplication

Every canonical observation may carry:

- `provider`
- `source_origin`
- `independence_key`
- `aggregation_allowed`
- `methodology_compatibility`
- `confidence`

Before weighted aggregation the engine groups observations by `independence_key` and keeps only the strongest aggregation-eligible record in each group.

This prevents multi-site mirrors from manufacturing confidence.

## v0.5.3 transport and analytical policy

Fixed HTTPS hosts, no redirects, a 2 MiB response cap and request/adapter deadlines apply to automated requests. Legitimate redirects may fail closed. Diagnostic redaction is best-effort. Leetify-origin observations are excluded from local heuristics; third-party relay claims do not establish official bans. Provider terms, current schemas and permission remain unverified.
