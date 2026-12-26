# Mokha | Phase 0 review and release gates

21 December 2026 · Baseline [9243978](https://github.com/mdzakriya100/Mokha/commit/9243978a888ea8cd9ac83f6c5efce87282118f4d) · Nellore launch

**Hold production changes.** This is a source, build and public endpoint review. Authenticated journeys, production IAM, live provider delivery, mobile interaction, accessibility, load, restore and billing tests remain open. A simulated pass means only the covered paths worked.

## Reproducible evidence

- GitHub main and the local baseline share tree 47e537604432325d5c3dc0052f81e5ba6ea22075. Node 24.22.3 ran `node build.mjs` and `node test.mjs`. Both exited successfully.
- HTTPS GET / and /admin each returned 200 and matched the freshly generated Firebase HTML (127411 bytes, SHA-256 48bccae85c02e5c5986b44ddc1b6f6b28e67ba1cf558f4c7b86041193c7bc46c). /__/firebase/init.json identified the production project. This proves frontend parity only. It does not attest deployed rules, indexes or OAuth settings.
- Last release checks returned 403 for anonymous private reads. No authenticated record changes or email sends were performed in this review.
- Most UI tests use a Node VM, simulated Google and Firestore methods, and injected catalogue fixtures. Production has an empty seed. An additional test runs without those fixtures. The worker tests use SQLite and locally generated test identities. No browser suite runs in baseline CI.

## Inventory and decisions

| Surface and sources | Status | Evidence and next check |
|---|---|---|
| Public shell, index.html, firebase-preview.mjs, firebase.json | Implemented, partly tested | /admin rewrites to the shell. String substitutions splice globals into a second runtime. Check each route after every build and incrementally extract modules. |
| Search, explore.js, home.js, candidate.js | Partial | Filters and recommendations operate on the first 100 open listings before city filtering. Page and filter at query time before expansion. Alerts work while listening. Bookmarks are local to one browser. |
| Auth, firebase-login.js, register.js, one-tap.js | Implemented, partly tested | Popup, One Tap, cancellation, role lookup and registration are simulated. Verify Google consent, reload, multi-tab sign-out, denied accounts and session expiry with controlled staging identities. |
| Candidate profiles, files and submissions | Partial | Profile fields and PDF bytes live in Firestore. Submissions use an application snapshot and employer inbox pointer. Test concurrency, withdrawal and attachment access in the emulator. Define retention, deletion and file validation before real uploads at scale. |
| Employer verification, employer.js and hiring.js | Implemented, partly tested | Pending, verification and listing review exist. Suspension leaves open jobs visible until individually hidden. Make ineligible jobs disappear consistently. Test transitions and duplicate submissions. |
| Administration, administration.js, firestore.rules, firestore.indexes.json | Risk | Owner and reviewer split exists. Owner reads whole collections. The activity indicator is client-reported, not a session ledger. Add pagination, audit records and revocation tests. Keep owner provisioning outside the client. |
| Interview mail, hiring.js and google-ui.js | Partial | Gmail send scope is requested separately. MIME formatting is tested. Delivery, refusal, retries and duplicate prevention require controlled recipient tests. |
| Design, index.html and candidate, employer, home and register CSS | Partial | Blue tokens and mobile queries exist. Focus treatment varies. Test keyboard order, zoom, 320–1440 px widths, dialogs and reduced motion. |
| Legacy runtime, build.mjs, local.mjs, worker.mjs, identity.mjs, google-jose.mjs, jose-LICENSE.md, drizzle migrations, .openai hosting and catalog.json | Separate implementation | Local start runs a seeded SQLite worker with cookie sessions. Firebase uses the browser SDK and rules. Worker results cannot certify Firebase. Keep fixtures and legacy startup explicitly separate. Verify vendored library provenance before reuse. |
| CI, package.json, .gitignore, test.mjs, firebase-test.mjs, README | Partial | Node 24 push and PR tests exist. README describes stale sample data. Missing browser, rule integration, staged release and rollback evidence. |
| Payments, monthly posting allowance, premium plans | Missing | No trusted entitlement or billing service. Keep applications free. No merchant activation. |
| Operations and analytics | Missing or partial | No demonstrated restore drill, SLO alerts, server audit trail, payment reconciliation or verified funnel. Never count last-seen as simultaneous sessions. |

## Delivery plan and acceptance

1. **P0 · Phase 1** — isolate development, staging and production builds. Fail on a wrong project. Disable outbound mail outside production. Add route checks, a shared focus style and CI. Require a separate project and test identities before staging acceptance.
2. **P0 · Phase 2** — keep Google as identity provider. Decide whether one person may hold both roles and whether the current 18–23 eligibility rule remains. Test owner, reviewer, employer, candidate and guest boundaries in the emulator and staging. Require denial after role removal, session recovery and no cross-account data.
3. **P0 · Phases 3–7** — bind organizations to memberships, enforce least privilege, protect resumes, add server-filtered pagination, close suspended listings, and exercise registration through interview and withdrawal. Require a passing role-by-operation matrix and review history.
4. **P1 · Phases 8–11** — define three free posts per organization per calendar month in India, counting event and refund policy with the owner. Use one trusted backend for atomic quotas, payment events and retries. Test duplicate webhooks and free applications. Separate premium resume benefits from job eligibility. Obtain pricing and provider decisions before integration.
5. **P1 · Phases 12–15** — assess privacy, abuse controls, backups, accessibility, latency, costs and browser coverage. Restore a staging backup, rehearse rollback, and require UAT evidence for a specific SHA.
6. **Phases 16–17** — require explicit production approval. Promote the reviewed revision, smoke-test anonymous and authorized routes, monitor errors and revert on regression. Never point a test build at production data.

## Architecture boundary

Retain Firebase Hosting, Auth and Firestore for the first release. Keep the existing rules as the authorization boundary for client operations. Model candidate → submissions → job → employer with separate attachment access. Use backend transactions for future payments and privileged events. Introduce a search service only after measuring indexed query coverage. Keep secrets in provider configuration. No account identifiers, applicant exports or credentials belong in Git.

