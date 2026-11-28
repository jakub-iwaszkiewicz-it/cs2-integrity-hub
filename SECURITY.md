# Security and privacy

Local research prototype only. The default configuration disables provider queries. Do not expose the API publicly: live use still requires a full dependency, authorization, rate-limit, provider-terms and privacy review. Keep secrets server-side in ignored local environment files. Rotate any exposed credentials at their originating providers. Do not commit player records, real identifiers, personal logs or archived data. Avoid claiming calibrated probability or misconduct on the basis of heuristics. Report security concerns privately to the owner; do not include credentials or private records in issues.

## v0.5.3 safeguards

Outbound requests use fixed HTTPS hostnames, reject redirects and nonstandard ports or URL user credentials, cap responses at 2 MiB, and enforce a 10-second request deadline plus adapter-level deadlines. Credential-like diagnostic fields and strings are redacted on a best-effort basis. Analytical inputs and display observations are separated; official ban records do not determine telemetry scores.

The hostname allowlist is not DNS/IP pinning or complete SSRF protection. Public API authentication, rate limits, network egress controls, provider authorization, privacy review and runtime testing are still required. Legitimate redirects may fail closed. A dependency audit is a point-in-time check, not a security certification.


## v0.6.0 | Static sandbox boundary

The separate static portfolio target is designed for fictional scenarios only. Its deployment artifact must contain only apps/portfolio-demo/out, never the root Next.js server build or repository contents. No live provider credentials are required or passed into the static build. The sandbox uses namespaced fictional identities, no real player lookups, no file uploads and no application telemetry integration.

CI checks for forbidden API paths, selected provider endpoints, credential-name and token patterns, private keys, environment files, source maps and symbolic links. The scanner is heuristic, not a complete secret scanner or security certification. Playwright blocks off-origin and API requests in the tested scenarios, checks console errors and confirms an API path returns 404. These checks passed on 231386d; see docs/VALIDATION.md. Browser tests use Ubuntu 24.04 and locked Playwright dependencies. Production application dependency audit reported zero known vulnerabilities at that time; this does not establish that all dependencies, including isolated browser tooling, are free of vulnerabilities.

The proposed Pages workflow is manual-only, main-only, builds the isolated static target and requires explicit deployment approval. Repository Pages settings and environment protection must be configured by the owner separately. Never deploy the LIVE target or enable provider queries as part of this workflow. No publication is authorized by a green CI result alone.

Full accessibility conformance, independent penetration testing, provider terms and current schemas, empirical calibration, DNS/IP egress controls, public LIVE authentication and rate limiting remain out of scope or unverified.
