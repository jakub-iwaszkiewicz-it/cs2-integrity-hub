# Source Lineage Engine

A web page is not automatically an independent data source.

Example:

```text
Leetify direct: Aim = 87
CSST: Aim = 87, upstream = Leetify
Profile-Peek: Aim = 87, upstream = Leetify
CSCheck: Aim = 87, upstream = Leetify
```

All four observations use `independence_key = leetify`. The aggregation engine therefore treats them as one upstream measurement rather than four independent votes.

An independent provider can use a different origin key, for example:

```text
FACEIT direct K/D = 1.20, independence_key = faceit
reported.gg FACEIT K/D = 1.20, independence_key = faceit
reported.gg CSStats K/D = 1.35, independence_key = csstats
```

The mirrored FACEIT observation is de-duplicated. The independent CSStats observation may participate in aggregation if its methodology and time window are compatible.

## Roles

- `DIRECT`: first-party provider integration or verified direct public player endpoint.
- `RELAY`: public page that republishes one or more upstream sources.
- `EXTERNAL_SCORE`: provider-specific trust, toxicity, reputation or heuristic score kept separate from canonical metrics.
- `REFERENCE`: useful site link without a supported automated data contract.

## Per-observation provenance

Canonical observations can preserve:

- `provider`
- `provider_name`
- `source_origin`
- `independence_key`
- `aggregation_allowed`
- `analysis_allowed`
- `source_reliability`
- `methodology_compatibility`
- `confidence`
- `match_window`

The `RAW SOURCES` tab is the audit trail for every value used by the hub.
