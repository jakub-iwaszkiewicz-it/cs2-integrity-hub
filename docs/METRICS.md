# Canonical Metrics

The canonical registry lives in `lib/engine/normalizer.ts`.

Important semantic boundaries:

- `aim_score`: provider-defined aim score. Merge only when methodology and scale are genuinely compatible.
- `reaction_time_ms`: true reaction-time duration in milliseconds. Do not populate it with a provider's TTD merely because both are times.
- `time_to_damage_ms`: Time to Damage / TTD in milliseconds.
- `crosshair_placement`: Preaim / crosshair angular offset in degrees. Lower is better. A 0-100 crosshair score is a different metric.
- `counter_strafing`: percentage/rate of qualifying good counter-strafe shots when that is what the provider measures.
- `adr`, `kd_ratio`, `kast_percentage`, `headshot_percentage`: standard competitive statistics, but sample and time-window compatibility still matter.
- `leetify_rating`, `opening_rating`, `clutch_rating`: provider-specific rating families kept distinct from generic `rating`.

## Source observation

Every `RawMetricValue` preserves:

- provider,
- provider-native field name,
- raw value,
- raw scale,
- normalized display value,
- display unit,
- sample size,
- match window,
- fetched-at timestamp,
- provider reliability,
- methodology compatibility,
- source confidence,
- source origin / independence key,
- aggregation policy and note.

Raw and normalized values are displayed separately in the inspector. A raw API value of `0.74` on a 0-1 scale can therefore remain auditable while the display layer represents it as `74%`.

## Aggregation

For aggregation-eligible independent observations:

```text
weight = reliability * methodology_compatibility * source_confidence * sample_factor
unified = sum(value * weight) / sum(weight)
```

The engine separately tracks:

- source records,
- independent source origins,
- observations actually used in aggregation.

A mirrored source can therefore be visible without being double-counted.

The engine calculates dispersion and lowers confidence for material disagreement or mixed lifetime/recent windows.

Single-source metrics report agreement as `NOT_APPLICABLE` instead of pretending a cross-source agreement level exists.

Missing metrics remain `N/A`.
