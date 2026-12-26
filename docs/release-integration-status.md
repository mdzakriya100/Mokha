# Mokha release integration gate — 22 December 2026

This document distinguishes implemented code, simulated unit tests, Firebase emulator evidence and unverified real-provider workflows. It is **not** a production release approval.

## Current branches and release strategy

- `main` at `54bb0c2` contains Claude's phase-labelled interview, analytics and premium modules; the actual Firebase Hosting bundle does **not** currently import the standalone interview UI or interview service. Do not consider those features launched.
- [PR #7](https://github.com/mdzakriya100/Mokha/pull/7) adds fixes to false-success tests, validates transactional interview inputs and runs a Firebase account security emulator gate.
- [PR #4](https://github.com/mdzakriya100/Mokha/pull/4) has an independently tested, divergent employer-organization implementation. Its `firestore.rules` must be reconciled with PR #7 before acceptance. Do **not** overwrite either branch's rules blindly.
- [PR #1](https://github.com/mdzakriya100/Mokha/pull/1) carries separate staging build and environment configuration. Staging files `firebase.staging.json`, `environment.mjs`, `foundation.css`, `foundation-test.mjs`, plus target-safe changes to `firebase-preview.mjs` and `firebase-login.js`, were subsequently imported into PR #7 and are now checked by CI. The rest of PR #1 is not merged.
- Only deploy a reviewed GitHub SHA. Commit first, test the exact SHA, deploy to staging using the explicitly configured staging project, and perform smoke tests before any production release. Never use production data to test.

## Verified on PR #7 (CI workflow)

- `node build.mjs` and `node test.mjs` — legacy worker and simulation.
- `node phase-2-tests.mjs`, `node phase-4-tests.mjs`, `node comprehensive-test-suite.mjs` — fixtures and validation, **not** live integration.
- `node interview-service-regression.mjs` — simulated transaction rollback, unauthorized application, invalid dates, rounds, duration and meeting URLs.
- `node interview-ui-regression.mjs` — unavailable adapter fails closed and successful/failing adapter contract.
- `node firebase-test.mjs` — actual Firebase page generated and exercised with simulated users and data.
- `node foundation-test.mjs` — production/staging/development runtime separation, nonproduction email disabled, and 12 simulated entry routes.
- `firebase emulators:exec --only firestore --project demo-mokha --config firebase.local.json "node account-rules-test.mjs"` — rejects self-promotion, suspension bypass, client-side mobile verification and protected account reads. Additional candidate-profile verification forgery cases are included.
- No real Google OAuth, live employer verification, email delivery, payment processing or live interview booking has been verified by these tests.

## Critical work still pending

1. **Single release branch:** integrate PR #7, PR #4 and staging foundation PR #1 by explicitly reconciling shared `firestore.rules`, `firebase-login.js`, `hiring.js`, `employer.js` and `firebase-preview.mjs`. Resolve the two incompatible Phase 4 definitions (employer verification versus interviewing) to match the original roadmap.
2. **Google and roles:** initialize staging Firebase Authentication, authorize the staging domain, verify login/logout/account switch/revocation with consenting test identities, ensure reviewers and the owner cannot self-grant privileges.
3. **Real application workflow:** reconcile `jobApplications` and `interviews` collections used by the standalone service with the deployed `candidates/{uid}/submissions/{id}` model and existing Firestore rules. Put interviews behind trusted, authenticated server authorization. Wire UI actions to this service and test the full candidate/employer/admin flow. Current adapter alone is intentionally not connected.
4. **Quota and payments:** server-side organization-level quota, three free monthly postings in IST, payment provider selection/configuration, hosted sandbox, signed webhook verification, idempotent entitlements, negative payment tests. Never imply a frontend success grants credits.
5. **Notifications and premium:** transactional email/notification provider, retries, privacy and consent; candidate optional résumé export must use actual information, and job applications must remain free.
6. **Security and reliability:** object isolation across organizations, admin permission matrix, data deletion/export, file storage rules, dependency audit, backups, restore and rollback, performance/accessibility/load tests, real usage monitoring, legal-policy reviews.
7. **Staging promotion:** only after the merged GitHub commit is green, deploy using the reviewed `firebase.staging.json` and `mokha-staging-b4646` credentials, smoke-test routes, account access, job posting/application/interviews. Production `mokha.web.app` stays unchanged until a separate explicit release approval and rollback check.

## Hard release blockers

- The organization branch and account/interview branch diverged at an older baseline. Staging target separation is present on PR #7, but credentials to actually publish are not available here.
- The standalone interview service and UI are not connected to the Firebase Hosting app.
- Staging Google OAuth has not been demonstrated working.
- Paid/employer quota and verified webhook flows are not yet proven.
- This conversation has GitHub access but no authenticated Firebase deploy tool. GitHub CI passing does not mean a Firebase release occurred.

## Required acceptance evidence

For each gate, link: exact GitHub SHA, CI run, Firebase emulator result, staging URL, test identity type (never credentials), outcome, environment, and rollback revision. Do not mark unverified functionality complete.
