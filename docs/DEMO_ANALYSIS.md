# Demo Analysis

Status: `REQUIRES_LOCAL_WORKER`.

The original generated project contained synthetic/random demo telemetry. That implementation was removed.

A production worker should:

1. Validate upload size/header and store outside the public directory.
2. Compute SHA-256 and deduplicate.
3. Parse with a maintained CS2/Source 2 demo parser such as `demoparser2` or a compatible `awpy` pipeline.
4. Extract tick/event/player telemetry.
5. Produce traceable per-event features, never random scores.
6. Return job progress and final evidence to Next.js.

Until that worker exists, demo endpoints return 501 rather than pretending the demo was analyzed.
