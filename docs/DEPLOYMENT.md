# Static portfolio deployment

Status: prepared for review, not activated or published.

Only the separate synthetic static export may be deployed. Never publish the root Next.js server, Docker container, repository archive, local environment files or LIVE API.

## Local reproduction

Use Node.js 22, npm ci, npm run build:sandbox, then node tools/check-sandbox-bundle.cjs. Run node tools/e2e/serve-static.cjs to inspect the exact static output at http://127.0.0.1:4173/cs2-integrity-hub/. The server is for local tests only.

## Owner approval gates

1. Inspect the release candidate, verify both CI jobs, review the repository for private data and confirm public visibility/hosting eligibility.
2. Complete visual review and capture real screenshots; approve the PR and merge separately.
3. Verify CI for the exact main commit. No deployment is implied by merge.
4. Only after separate publication authorization, configure Settings > Pages > Source: GitHub Actions. Configure the github-pages environment to allow main only and require owner review where supported. Do not enter provider credentials.
5. Manually dispatch the proposed Pages workflow from main with the exact confirmation phrase and full reviewed commit SHA. The workflow rebuilds and retests the static output, scans it and uploads only apps/portfolio-demo/out. The deploy job has restricted Pages permissions and targets the github-pages environment.
6. Verify the actual public URL and repeat the smoke checks. Only then add a live link and screenshots to README.

The expected project path is /cs2-integrity-hub/. The actual public URL is not yet verified. GitHub Pages settings and environment protection are not modified by preparing the workflow. Environment required-reviewer availability depends on repository visibility and plan; if unavailable, retain explicit manual owner approval and do not dispatch until authorized.

## Rollback

Disable/unpublish the Pages site through repository settings if necessary. A reviewed earlier static revision may be restored via a separately approved main change and manual workflow. The v0.5.3 backup is a source rollback reference, not a publishable static sandbox. Never use an unreviewed branch or LIVE backend as a rollback deployment.
