# Direct Player Profile Link Resolution

The hub derives provider URLs from a canonical player identity instead of hard-coding one player's links.

## Identity values

- `SteamID64`: canonical 17-digit ID.
- `SteamVanity`: extracted from the Steam profile URL or Steam Community XML when available.
- `FACEITNickname`: resolved through the official FACEIT Data API.
- `SteamAccountID`: exact arithmetic conversion `SteamID64 - 76561197960265728`.

## URL patterns

| Provider | Pattern |
|---|---|
| CSStats | `https://csstats.gg/player/{SteamID64}` |
| ZeroStrike | `https://zerostrike.lol/player/{SteamID64}` |
| CSRep | `https://csrep.gg/player/{SteamID64}` |
| Leetify | `https://leetify.com/app/profile/{SteamID64}` |
| FullBuy | `https://fullbuy.gg/inventory/{SteamID64}/items` |
| SteamSets | `https://steamsets.com/profiles/{SteamID64}` (canonical); `https://steamsets.com/@{SteamVanity}` may also resolve as an alias |
| CSGrind | `https://csgrind.com/id/{SteamVanity}/` |
| TrackBans | `https://trackbans.com/cs2-ai-cheater-detection/` interactive scanner |
| Reported | `https://reported.gg/profile/{SteamID64}` |
| CSCheck | `https://cscheck.in/player/{SteamID64}` |
| CS2Tracker | `https://cs2tracker.gg/stats/{SteamVanity}` |
| Profile-Peek | `https://profile-peek.com/id/{SteamVanity}/` |
| CSWatch | `https://cswat.ch/stats/{SteamID64}` |
| CSST | `https://csst.at/profile/{SteamVanity}` |
| SmurfScanner | `https://smurfscanner.com/player/{FACEITNicknameLowercase}` |
| FPSHeaven | `https://fpsheaven.com/pages/cs2report?target={SteamVanity}` |
| Scope.gg | `https://app.scope.gg/profile/{SteamAccountID}?utm_source=url` |
| cs.ninja | `https://cs.ninja/player/{SteamID64}` |
| CCStats | `https://ccstats.net/id/{SteamVanity}/` |
| faceit.tools | interactive lookup accepts SteamID64 / Steam username |

Provider links are shown as `DIRECT PLAYER PROFILE` in the diagnostics UI whenever the player-specific route can be constructed.

A link existing does not mean that provider contributes automated telemetry. `REFERENCE` sources remain link-only until a stable public data interface is available.
