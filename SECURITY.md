# Security and privacy

Local research prototype only. The default configuration disables provider queries. Do not expose the API publicly: live use still requires a full dependency, authorization, rate-limit, provider-terms and privacy review. Keep secrets server-side in ignored local environment files. Rotate any exposed credentials at their originating providers. Do not commit player records, real identifiers, personal logs or archived data. Avoid claiming calibrated probability or misconduct on the basis of heuristics. Report security concerns privately to the owner; do not include credentials or private records in issues.

## v0.5.3 safeguards

Outbound requests use fixed HTTPS hostnames, reject redirects and nonstandard ports or URL user credentials, cap responses at 2 MiB, and enforce a 10-second request deadline plus adapter-level deadlines. Credential-like diagnostic fields and strings are redacted on a best-effort basis. Analytical inputs and display observations are separated; official ban records do not determine telemetry scores.

The hostname allowlist is not DNS/IP pinning or complete SSRF protection. Public API authentication, rate limits, network egress controls, provider authorization, privacy review and runtime testing are still required. Legitimate redirects may fail closed. A dependency audit is a point-in-time check, not a security certification.
