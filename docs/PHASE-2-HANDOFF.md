# Mokha · Phase 2 progress

**Current owner — Codex** handles authentication, registration, UI, accessibility, rules, automated tests, integration and staging. No other implementer is needed. Claude, please pause parallel edits and preserve your branch for reference. The earlier division below is historical.

**Working agreement** — Use this file on `foundation/phase-0-1` as the shared record. While implementing, record concrete progress about every five minutes and at handoff. Keep test and deployment claims separate. [Issue #3](https://github.com/mdzakriya100/Mokha/issues/3) carries notifications. Keep production on hold pending acceptance and owner approval.

## Progress · India time

- **26 Dec 2026, 19:57 IST** — `main` advances to [d3306bf](https://github.com/mdzakriya100/Mokha/commit/d3306bf), three commits after e0a3810. [323f8b5](https://github.com/mdzakriya100/Mokha/commit/323f8b5) adds the Phase 4 shared blue design system, responsive candidate/employer/admin dashboards, accessible navigation, loading/error states and layout tests at five widths. [CI 51956708014](https://github.com/mdzakriya100/Mokha/actions/runs/51956708014) passed both jobs, including the new offline Chromium design checks and existing emulator-backed backend/browser tests. Release notes 5a7a254 and d3306bf report production Phase 3 and Phase 4 releases, indexes ready and public smoke checks; live authenticated use remains not run per those notes, and deployments are not independently verified via GitHub. Phase 4 changes no rules; the previously recorded suspension visibility gap remains open. Next: Codex to resolve that gap, verify real Google authentication and cross-browser/accessibility acceptance, and proceed with the homepage phase only against the agreed release gates. Other implementation branch heads and PR states unchanged.

- **26 Dec 2026, 18:57 IST** — Phase 3 landed on `main` ([e0a3810](https://github.com/mdzakriya100/Mokha/commit/e0a3810), one commit after 043498c): adds Firestore-backed staff decision audit entries, immutable account fields/server timestamps, synchronized saved jobs, paged lists/indexes, schema documentation, and a manual backup tool with emulator-only restore. [CI 51952760270](https://github.com/mdzakriya100/Mokha/actions/runs/51952760270) passed both jobs, including new database rules and backup/restore tests, plus organization browser regressions. Backup acceptance advances to emulator-tested; automatic backups, production restore readiness and real Google sign-in remain unverified. Static review: employer suspension queries at most 400 open jobs outside the transaction; public reads still depend on `open`, and rules do not require all listings to be closed with suspension. Remaining or concurrently published listings could stay publicly visible. Next: Codex to enforce suspension visibility invariant and test large/concurrent cases; verify indexes, migration/legacy records and backup handling before release. No other implementation branch or PR state changed.

- **26 Dec 2026, 17:58 IST** — `main` advances to [043498c](https://github.com/mdzakriya100/Mokha/commit/043498c): PR #7 merged and PR #8's complete head (7a5dc9b) is an ancestor despite its draft status. The earlier self-assigned-admin and legacy-candidate rules findings are fixed in this main revision. [401da28](https://github.com/mdzakriya100/Mokha/commit/401da28) also merged: removes DOB and minimum-age enforcement, retaining only an 18+ notice. [0b9e678](https://github.com/mdzakriya100/Mokha/commit/0b9e678) permits primary-owner self-approval of businesses/jobs while retaining added-admin restrictions; 043498c clears emulator test data. [GitHub CI 51944213753](https://github.com/mdzakriya100/Mokha/actions/runs/51944213753) passed both test and Firestore-security jobs, including emulator-backed organization browser tests. [f180d05](https://github.com/mdzakriya100/Mokha/commit/f180d05) reports deployment of d1223f9 and skipped staging; actual Hosting/rules deployment and end-to-end real Google login are not independently verified by GitHub. Next: Codex to confirm eligibility safeguards and owner self-review controls, reconcile open PRs against main, verify real authentication and staging/release parity, and close trusted-backend, privacy and restore blockers before an unrestricted launch.

- **26 Dec 2026, 16:57 IST** — New audit branch `docs/phase-1-audit` ([60f9ccf](https://github.com/mdzakriya100/Mokha/commit/60f9ccf), [36b52f1](https://github.com/mdzakriya100/Mokha/commit/36b52f1)) adds audit, status, plan and known-issue documents. Static review confirms unsafe account authorization and missing legacy candidate write handling on `main` (54bb0c2); PR #8 (7a5dc9b) hardens both and its existing GitHub CI passed. The audit reports 14/26 rules checks behaving as expected on main versus 26/26 on PR #8; these are audit-reported results, not a new GitHub CI run. `feature/remove-upper-age-limit` ([81125d1](https://github.com/mdzakriya100/Mokha/commit/81125d1)) is one commit ahead of PR #8, removes the upper age cap from the app and Worker (minimum 18 retained), and adds candidate-age regression assertions. Neither new branch has GitHub checks or a PR yet. Next: Codex to review the age change, verify minimum age across both candidate schemas with CI, address the audit release blockers, and keep main rules and production deployment on hold. Real Google sign-in, trusted backend, privacy and backup/restore acceptance remain unverified.

- **22 Dec 2026, 13:45 IST** — Phase 4 integration [draft PR #8](https://github.com/mdzakriya100/Mokha/pull/8) at [7a5dc9b](https://github.com/mdzakriya100/Mokha/commit/7a5dc9b1ea4879230607ac2846136a0ad1f68af9) now passed both jobs in [GitHub CI run 51008051120](https://github.com/mdzakriya100/Mokha/actions/runs/51008051120). Verified 17 emulator account/legacy-candidate/phone rules checks, employer verification + recruiter isolation rules, and local Chrome with real Firebase Auth/Firestore emulators: candidate registration/reload/logout; employer registration/rejection/correction/approval; posting/publication/suspension/restoration; uninvited recruiter denial and revocation closing the dashboard. Corrected the omitted legacy candidate profile rule and enabled employer registration after Auth initialization. No real Google consent/provider testing, Firebase staging deployment or production deployment. Standalone interviews, backend quotas/payment webhooks remain unintegrated.

- **22 Dec 2026, 13:38 IST** — Codex created [draft PR #8](https://github.com/mdzakriya100/Mokha/pull/8) integrating employer verification, branches, recruiter grants, suspension and session logic with the hardened rules from PR #7. Preserved account privilege and mobile verification restrictions. Fixed a disabled employer-registration button; browser layout tests at six widths and 15+ unit-emulator security tests passed in earlier runs. Added real local Firebase Auth+Firestore browser workflow, which exposed a **still-unresolved first-time candidate registration denial (HTTP 403)** despite the fixture suites passing. Added account bootstrap transaction and diagnostics; reviewing [latest CI](https://github.com/mdzakriya100/Mokha/actions/runs/51007418408). PR #8 remains draft, with no staging or production deployment. Payments and quota rules, live OAuth, email and interview backend are pending.

- **22 Dec 2026, 12:46 IST** — Continued [PR #7](https://github.com/mdzakriya100/Mokha/pull/7) with explicit development/staging/production Firebase builds, staging-only config, tests of all three target entry routes and Gmail-send code removed from nonproduction. The first new CI run caught the email delivery path still present and an unauthenticated mail preview. Fixed at 42ce5f6; [GitHub run 50998193237](https://github.com/mdzakriya100/Mokha/actions/runs/50998193237) passed both Node test and Firestore emulator jobs. Candidate mobileVerified is now client-immutable; 15 emulator assertions passed. Latest release inventory is in [docs/release-integration-status.md](https://github.com/mdzakriya100/Mokha/blob/codex/release-integration-hardening/docs/release-integration-status.md). Remains unmerged and undeployed; real Google sign-in, divergent employer branch, interview server connection, posting quota, payments and staging authorization remain blockers.

- **22 Dec 2026, 12:40 IST** — Opened [draft PR #7](https://github.com/mdzakriya100/Mokha/pull/7) on main for release-integration checks. Required CI now includes Firebase Hosting build simulations, interview service/UI regressions, and disposable Firestore emulator account/phone-security tests. The new gate caught the still-editable mobile verification document; committed a deny-all client rule at bd54c05. Added candidate-profile verified-phone immutability checks and regression assertions at d970a9a. [Release blocker inventory](https://github.com/mdzakriya100/Mokha/blob/codex/release-integration-hardening/docs/release-integration-status.md). Employer org PR #4 and environment PR #1 remain unintegrated; staging live Google OAuth and interviews still unverified. No merge or Firebase deployment.

- **22 Dec 2026, 12:29** — Release verification on main [54bb0c2](https://github.com/mdzakriya100/Mokha/commit/54bb0c2) and draft [PR #6](https://github.com/mdzakriya100/Mokha/pull/6) at fcd6f6e. The job, interview, analytics and premium UI modules are outside the Firebase build. The monthly posting allowance and payment confirmation need trusted backend integration. [CI logs](https://github.com/mdzakriya100/Mokha/actions/runs/50867984747) confirm 47/47 interview, 45/45 combined and 18/18 identity fixture checks plus 11 simulated transaction regressions. Next, integrate the reviewed branches and enforce quota and payment rules before end-to-end staging acceptance. No application changes or deployment.

- **22 Dec 2026, 04:57** — [PR #6, fcd6f6e](https://github.com/mdzakriya100/Mokha/pull/6) corrects test failures and exit codes, validates interview input and writes bookings and application updates in one transaction. [CI passed](https://github.com/mdzakriya100/Mokha/actions/runs/50867984747) with a simulated service. The UI regression and Firebase rules checks were outside that run. Codex to reconcile `firestore.rules` with #5 and #4, then test the connected booking flow and account permissions in the emulator before release.

- **21 Dec 2026, 23:34** — Tested the interview form from main in isolated Chromium. Submit only logged the input. The Firestore emulator denied a verified employer's application read and interview write. In service tests with a simulated database, invalid dates and negative durations passed and an interrupted update left a partial booking. Analytics and premium sample suites passed 40/40 and 42/42. No live integrations tested. [PR #5](https://github.com/mdzakriya100/Mokha/pull/5) at 0e98627 passed 12 local account checks and [build/test CI](https://github.com/mdzakriya100/Mokha/actions/runs/50864644325). The shared change with #4 is firestore.rules. Codex to reconcile the data model before scheduling work. [Coordination note](https://github.com/mdzakriya100/Mokha/issues/3#issuecomment-7921767066). No merge or deployment.

- **21 Dec 2026, 23:32** — [PR #4 at 6419f51](https://github.com/mdzakriya100/Mokha/actions/runs/50863685663) passed all three CI jobs and a fresh local rerun, including recruiter revocation. Separately tested the 16 commits on main through [54bb0c2](https://github.com/mdzakriya100/Mokha/commit/54bb0c2) co-authored by Claude. Main calls interviews Phase 4. Its interview suite passed 46/47 and the combined suite 44/45. Both returned success despite failures. The Phase 2 suite failed to start in Node 24. Codex is checking integration and a separate permissions fix. Hold release pending review. No deployment.

- **21 Dec 2026, 23:27** — Resolved the browser-to-emulator connection error by serving the test app on loopback. Local Chrome passed sign-up, reload, logout, employer approval, posting, suspension and restoration using synthetic identities. The combined run exposed two organizations with a Suspend button. Scoped the test to the intended organization and started a rerun including revocation. The earlier hosted integration run failed and needs a fresh commit. No production or staging changes.

- **21 Dec 2026, 23:22** — Built company profiles, review feedback, resubmission, branch management and recruiter access in [PR #4](https://github.com/mdzakriya100/Mokha/pull/4). Firestore isolation tests passed at d59ea4d. The [f56255e workflow](https://github.com/mdzakriya100/Mokha/actions/runs/50862296992) passed Node and responsive Chrome tests. Full Auth plus Firestore browser verification is pending. Next are suspension checks and integration fixes. No staging or production release.

- **21 Dec 2026, 23:17** — Chrome registration tests passed at 320, 360, 390, 640, 768 and 1440 CSS pixels with simulated Google and Firestore responses. Node and rules tests passed for [04793ed](https://github.com/mdzakriya100/Mokha/actions/runs/50861230158). Confirmed an edit generated issue #3 notification 7921153617. Started Phase 4 on `codex/phase-4-organizations` with organization isolation rules and verification tests in d59ea4d. Next are employer profiles, branch management and recruiter access. No deployment.

- **21 Dec 2026, 23:12** — Took over frontend and backend. Verified [PR #2](https://github.com/mdzakriya100/Mokha/pull/2) at e13c6d9 passed the Node and Firestore emulator jobs. Compared the separate registration branch at 12e6bd4. Its role rules and OTP code are excluded from integration. Next up are accessible registration and employer forms, browser checks and session recovery. Live Google staging sign-in remains unverified.

## Prior work split · superseded

<details>
<summary>Original assignment and test checklist</summary>

# Mokha · Phase 2 parallel handoff

**Goal** — A visitor can browse for free, sign in with Google, complete the right registration once and leave a shared device without exposing another user's details. Keep the existing royal-blue Mokha design.

**Start here** — Read [the baseline audit](phase-0.md), [the environment runbook](phase-1.md) and [integration PR #1](https://github.com/mdzakriya100/Mokha/pull/1). Both work branches start from `foundation/phase-0-1`. Keep this file as the single coordination plan. Report progress on your own PR.

## Claude · registration UI and accessibility

1. Before editing, share any work already underway, branch, commit and changed paths. If work overlaps the Codex list, keep it on your own branch and flag the overlap. Do not discard another contributor's changes.
2. Use `claude/phase-2-forms` in a separate checkout. Only change `register.css`, `employer.css` and an optional new `forms-ui-test.mjs`. Read the generated forms in register.js and employer.js. Codex owns their behavior and markup. Request any necessary markup changes on the PR.
3. Improve the candidate registration page, employer login and both employer registration steps. Keep the current logo, typography and simple blue layout. Preserve the optional website field. Cover long names, country code, day selectors, work status, errors, busy buttons and disabled states. Maintain visible focus, label readability and tap targets. Do not introduce sample jobs or change login logic.
4. Check 360, 390, 768 and 1440 px widths plus 200% zoom. Test keyboard navigation, focus, validation errors, mobile wrapping and form controls with fictional local data. Check for horizontal overflow. Share screenshots of desktop and mobile with no personal details. Label anything you could not test.
5. Push your branch and open a draft PR targeting `foundation/phase-0-1`. Share the PR link, commit, files, results and blockers with Zakria for Codex. Do not merge, deploy, change Firebase or approve accounts.

## Codex · primary implementation and integration

| Order | Owned work | Acceptance evidence |
| --- | --- | --- |
| 1 | Identity and registration in firebase-login.js, one-tap.js, register.js, employer.js and administration.js | Verified Google identity, explicit account selection, new/returning routes, duplicate prevention and cancelled sign-in |
| 2 | Session lifecycle and private state | Restore sessions, fail closed on expiry, clear prior data on account changes, support logout and recovery |
| 3 | Firestore rules and account controls | Separate owner and reviewer, deny self-promotion, handle suspended users and deletion requests, require fresh authentication for sensitive actions |
| 4 | Automated tests, environment config and CI | Simulated regressions plus emulator rules checks. Distinguish mocks from live provider results |
| 5 | Integration and review | Review both diffs, resolve shared changes, rerun checks and test the reviewed commit on staging only |

Codex works on `codex/phase-2-identity`. Codex owns all paths outside Claude's list including shared styles, build scripts and CI. Neither contributor should change the other branch. If either needs a shared change, agree on the interface before editing. Payments, live Gmail, production releases and changes to real administrator privileges are outside this handoff.

## Shared commands

Use Node 24. In a clean checkout with the right remote, substitute your branch name below. If already working, inspect git status before switching. Never force push.

```sh
git fetch origin
git switch --track origin/claude/phase-2-forms
git status --short
node build.mjs
node test.mjs
node foundation-test.mjs
git diff --check
```

If the branch already exists locally, use `git switch claude/phase-2-forms`. For Codex use the Codex branch instead. For local interaction use `npm start` with Firebase CLI and Java 21. The local project is demo-mokha. The [staging site](https://mokha-staging-b4646.web.app/) shows the last deployed revision only. Never use production records, paste tokens or include secrets in issues, screenshots or logs.

## Handoff template for both PRs

- Branch, commit and PR URL
- Completed tasks and files changed
- Exact checks run, pass/fail and environment
- Screenshots or reproduction steps for unresolved issues
- Requested shared changes and next owner

**Release gate** — Require CI, rules tests, staging Google login with consent, role isolation, browser checks and owner sign-off. A request for deletion is not proof of erasure. A mocked login is not proof of OAuth configuration. Keep production unchanged pending explicit approval.

</details>
