# Analytical Engines

These engines are explainable heuristics. They are not trained or population-calibrated ML models.

## Skill

Uses only observed canonical metrics. It requires a minimum number of core observations before producing a score. Otherwise it returns `INSUFFICIENT_DATA`.

## Expected Rank

Maps a set of observed performance signals to bounded Premier/FACEIT estimates. Confidence is intentionally capped because the project does not yet contain a representative training dataset.

## Smurf Pattern

Uses observable context such as current/expected rank mismatch, account age, visible hours, real match count and advanced mechanics when available. It reports pattern compatibility, not intent as fact.

## Integrity

Official ban signals are factual inputs when returned by integrated authoritative providers. Statistical telemetry can only raise a conservative anomaly signal. Without enough telemetry or a real demo, the engine withholds high-confidence conclusions and does not fabricate suspicious-event timelines.

The legacy smurf_probability field is an uncalibrated score out of 100, not a probability. Pattern labels and confidence values do not establish intent or wrongdoing.

## Refactor work in progress

Dashboard observations and analytical inputs are separated. Explicit analysis or aggregation exclusions and Leetify-origin observations are excluded from the analytical dataset. Origin keys are case-normalized. This conservative code policy does not establish provider authorization. Official ban status is tri-state; missing or malformed responses are unknown, and third-party claims do not establish official status. Live queries remain disabled by default.

## v0.5.3 analytical contracts (work in progress)

The legacy skill_percentile and smurf_probability fields are retained for compatibility only; use nullable heuristic_skill_index and alternate_account_pattern_score. Rank estimates and missing skill dimensions are nullable. Confidence is a heuristic data-quality index, not a calibrated probability. Official bans are separate from telemetry scores. Integrity screening requires at least three usable metrics, two independent origin groups, quality >= 0.5 and a known sample of at least ten for each used metric. These are conservative engineering gates, not validated statistical thresholds. High aim and HS/KD alone do not increase the anomaly score. Vision and longitudinal consistency are unavailable.
