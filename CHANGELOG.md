# Changelog

## 0.5.3 - Correctness & Safety (release candidate)

- Validate numeric observations, metric quality and individual Steam account IDs.
- Distinguish verified official bans from missing data; separate sanctions from telemetry scoring.
- Normalize source independence and separate display data from policy-filtered analytical inputs.
- Deprecate misleading percentile/probability labels and represent unavailable estimates explicitly.
- Standardize REST API errors and reject unverified identity aliases.
- Bound outbound HTTPS requests by host, response size and deadline; reject redirects and redact diagnostic secrets.
- Add offline regression tests and automated CI. Live requests remain disabled by default.
- No calibrated model, provider authorization, public deployment or DEM parsing is claimed.

## 0.5.2 - Portfolio source preview

- Removed private configuration, identifiable validation examples, and generated artifacts.
- Live provider requests disabled by default; local binding, bounded profile cache, input validation, generic API errors.
- Replaced probability/intent labels with heuristic score labels.
- Added offline engine tests and reproducible installation instructions.
- Archived provider behavior and prior release claims are not revalidated.

## Earlier archive

The supplied baseline archive is labelled 0.5.1 (package metadata 0.5.0). Original archives are retained privately; their validation claims are not carried forward as new results.
