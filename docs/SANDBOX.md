# Interactive sandbox

The static portfolio target demonstrates the actual analytical pipeline using fictional inputs. No external data source is contacted. Run from the repository root:

```sh
npm ci
npm run build:sandbox
node tools/e2e/serve-static.cjs
```

Open http://127.0.0.1:4173/cs2-integrity-hub/. Select a scenario, inspect metrics and raw observations, compare two scenarios, or open Data Quality Lab.

| Scenario | Purpose | Illustrative matches | Snapshots |
|---|---|---:|---:|
| ATLAS | Balanced inputs | 10 | 3 |
| VECTOR | Strong mechanics | 12 | 3 |
| NOVA | Sparse data, missing vs zero | 0 | 1 |
| ECHO | Conflicting and duplicate observations | 8 | 3 |
| ORBIT | Ranking mismatch | 6 | 3 |
| CIPHER | Outliers and simulated restrictions | 10 | 3 |

IDs are namespaced as sandbox:atlas and equivalent fictional identifiers. The fixed reference timestamp is 2026-01-01 UTC. Matches are separate illustrative fixtures, not the exact sample underlying aggregate observations. Historical snapshots rerun the same engines with deterministic historical inputs; they are not measurements collected over time.

## Data Quality Lab

Two fictional sources expose values, confidence, reliability, methodology compatibility, sample size (including unknown), inclusion, origin independence, aggregation permission and analysis permission. The real StatisticsAggregator calculates display and analysis results separately. The diagnostics report source treatment and applicable mean weights. Changing a policy switch models fictional permission; it does not grant real provider rights. A conflict can exclude a metric from analytical use even when its display value is available.

## Boundaries

The public target accepts only predefined scenarios, has no real-account lookup or file upload, and does not need API keys. Simulated bans are not real sanctions. Heuristic indices are not probabilities or verdicts. DEM parsing remains unavailable. The local LIVE target is separate and disabled by default.

See [architecture](ARCHITECTURE.md), [validation](VALIDATION.md) and [security](../SECURITY.md).
