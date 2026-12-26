# Mokha: Phase 1 audit

Audit date: 26 December 2026. Audited commits: `main` at `54bb0c2`, PR #8 at `7a5dc9b`.
No application code, database record or deployment was changed by this audit.

> **Update, 26 December 2026:** PR #7, PR #8 and the date of birth removal were merged into `main` after this audit. The findings below describe `main` at `54bb0c2`.

## Summary

- The live site is a small, working Firebase app. It is the version from before the "Phase 2" to "Phase 6" commits on `main`.
- **Do not deploy `firestore.rules` from `main`.** Those rules let a user give themselves an admin role and they block candidate registration. The live rules do not have this problem.
- PR #8 fixes those rules and adds employer verification, recruiter access and account suspension. It passed every check run in this audit and is the recommended base for further work.
- The OTP, interview, analytics and premium modules on `main` are not part of the live app. `IMPLEMENTATION_COMPLETE.md` says "production ready"; the evidence does not support that.

## What serves the live site

| Item | Finding | Evidence |
|---|---|---|
| Production, `mokha.web.app` | Built by `firebase-preview.mjs` | Local build from `main` is identical to the live page (line endings ignored) |
| Live Firestore rules | Same as commit `9243978` | Rules downloaded from Firebase and compared |
| Staging, `mokha-staging-b4646.web.app` | Separate Firebase project, last deployed 21 December | Hosting release record; `environment.mjs` in PR #8 |
| `mokha-b4646.web.app` | Nothing deployed | HTTP 404 |
| Cloudflare Worker (`worker.mjs`, `drizzle/`) | Second backend with its own database design. Does not serve `mokha.web.app` | Build scripts |
| `mokha.in` | Does not resolve | DNS reports that the name does not exist |

Files in the Firebase build: `index.html`, `one-tap.js`, `firebase-login.js`, `employer.js`, `home.js`, `register.js`, `explore.js`, `hiring.js`, `administration.js`, `candidate.js`, part of `google-ui.js`, and the related styles.

## Firebase configuration

| Item | State |
|---|---|
| Sign-in providers | Google only |
| Authorized domains | `localhost`, `mokha.web.app` and the two default project domains. `mokha.in` is not listed |
| Multi-factor sign-in | Off |
| Billing plan | None attached. Cloud Functions and Cloud Storage need one |
| Cloud Functions, Cloud Run, Secret Manager | APIs not enabled |
| Database | Firestore Standard, Mumbai. Point-in-time recovery and delete protection are off |
| Primary administrator | `private/admin` exists and matches the owner's Google account. It is matched by email, not by Firebase UID |
| Public job catalogue | Empty. No sample jobs or companies are shown |

## Branches and pull requests

All seven pull requests are open drafts.

| PR | Branch | Content | Recommendation |
|---|---|---|---|
| #8 | `codex/integrate-employer-organizations` | Includes #7 plus employer organizations, recruiters, suspension and session handling | **Use as the base** |
| #7 | `codex/release-integration-hardening` | Staging separation, account security, CI checks | Merge first, then #8 |
| #6 | `codex/fix-failing-tests-dec21` | Test and interview fixes | Fully contained in #7. Close after #7 merges |
| #5 | `codex/guard-account-roles` | Account rules | Has 1 commit not in #7. Compare, then close |
| #4 | `codex/phase-4-organizations` | Earlier version of #8 | Has 8 commits not in #8 by history. Compare, then close |
| #2 | `codex/phase-2-identity` | Earlier sign-in work | Has 5 commits not in #8 by history. Compare, then close |
| #1 | `foundation/phase-0-1` | Staging setup and shared handoff notes | Has 16 commits not in #8 by history, including the handoff notes. Compare and keep the notes, then close |

Issue #3 is the coordination log between the automated tools. The handoff file on `foundation/phase-0-1` names Codex as the current owner of this work.

## Feature inventory

**WORKING**: tested in this audit. **PARTIALLY WORKING**: some of the requirement exists. **BROKEN**: fails when tested. **MISSING**: no usable implementation in the app. **UNVERIFIED**: code exists, but it could not be proven here.

"Emulator" means the Firebase emulator with made-up accounts. It is not proof of real Google sign-in.

| Feature | Live app | PR #8 | Evidence and limits |
|---|---|---|---|
| Homepage, search and filters | PARTIALLY WORKING | Same | Loads at 390 and 1440 px with no overflow or script errors. Filtering could not be judged against real listings because there are none |
| Signed-out navigation | WORKING | Same | 19 staging buttons tried. 16 changed the page as expected. "Jobs" and "Search jobs" showed no visible change, which is expected on the page already open. The footer "Administration" button was not found. No script errors |
| Google sign-in | UNVERIFIED | UNVERIFIED | Needs a real consenting account. Simulated sign-in passes |
| Candidate registration | UNVERIFIED | WORKING (emulator) | The live rules allow it. The PR #8 browser flow covers registration, reload and logout |
| Candidate profile and resume upload | UNVERIFIED | PARTIALLY WORKING | Rules checks pass. PDF only, up to 640 KB, no malware scan |
| Saved jobs | PARTIALLY WORKING | Same | Stored in one browser only, not synced |
| Job alerts | PARTIALLY WORKING | Same | One in-app alert. No email |
| Apply and withdraw | UNVERIFIED | WORKING (emulator rules) | No full browser test yet |
| Employer registration | UNVERIFIED | WORKING (emulator) | Browser flow covers reject, correct and approve. No document upload |
| Employer verification queue | PARTIALLY WORKING | WORKING (emulator) | PR #8 adds reasons, review states and suspension |
| Recruiter access | MISSING | WORKING (emulator) | Invite, deny and revoke tested |
| Job posting with approval | UNVERIFIED | WORKING (emulator) | Single form. No drafts, expiry or editing |
| Employer application stages | UNVERIFIED | WORKING (emulator rules) | Applied, Shortlisted, Interview, Offered, Rejected, Withdrawn |
| Interviews | PARTIALLY WORKING | Same | Time and place saved on the application. No accept, decline or reschedule |
| Gmail interview invitation | UNVERIFIED | UNVERIFIED | Needs real Google consent |
| Administrator pages | PARTIALLY WORKING | PARTIALLY WORKING | Review queue, users, candidates, applications, admins |
| Individual admin permissions | MISSING | MISSING | An added admin gets one fixed set of access |
| Account suspension | MISSING | WORKING (emulator) | |
| Audit logs and login activity | MISSING | MISSING | Rules exist, but nothing writes trusted records |
| Mobile OTP | MISSING | MISSING | The unused `otp-service.mjs` logs codes, and its AWS option reports success without sending |
| Payments, posting quota, subscriptions, invoices | MISSING | MISSING | The unused premium module is not connected |
| Analytics dashboards | MISSING | MISSING | The unused module is not connected |
| Platform email and notifications | MISSING | MISSING | |
| Fraud reports and complaints | MISSING | MISSING | |
| Page addresses such as `/jobs` or `/employer` | MISSING | MISSING | The app uses `#` links. `/jobs` returns 404 |
| `robots.txt`, sitemap, job structured data | MISSING | MISSING | Both files return 404 |
| Privacy, terms, safety and help pages | MISSING | MISSING | No such routes |
| `firestore.rules` on `main` | BROKEN (not deployed) | WORKING | 14 of 26 checks as expected on `main`; 26 of 26 on PR #8 |

## Tests run in this audit

| Check | Commit | Result |
|---|---|---|
| Build and `test.mjs` | `54bb0c2` | PASS |
| 26 Firestore rules checks (emulator) | `54bb0c2` | **FAIL**: 14 of 26 as expected |
| Same 26 checks | `7a5dc9b` | PASS: 26 of 26 |
| `account-rules-test.mjs`, `rules-phase2.mjs` (emulator) | `7a5dc9b` | PASS |
| `organization-browser.mjs` (Chrome with Auth and Firestore emulators) | `7a5dc9b` | PASS |
| `forms-ui-test.mjs` (six widths, 320 to 1440 px) | `7a5dc9b` | PASS |
| `test.mjs`, `firebase-test.mjs`, `foundation-test.mjs` | `7a5dc9b` | PASS |
| Phase 2, 4, 5, 6 and combined suites, two interview regressions | `7a5dc9b` | PASS, but see below |
| Signed-out button check on staging | Deployed build | 16 PASS, 2 no visible change (already on that page), 1 NOT RUN (button not found) |
| Real Google sign-in | | NOT RUN |
| Firefox, Safari, real phones, accessibility, load | | NOT RUN |

The phase suites mostly check sample values or simulated services. A pass does not show that the live app has the feature. For example, the Phase 5 and 6 suites print "PRODUCTION READY" for modules that the app does not load.

## Security review

- **High, not live:** the rules on `main` described above.
- **Medium:** the administrator is matched by email. The project brief asks for the Firebase UID.
- **Medium:** the live page sends no Content-Security-Policy header.
- **Low:** `phase-2-tests.mjs` on `main` contains a Google-style web API key for a project named `mokha-test`. It is not the live key. The owner should confirm whether it is real.
- A pattern scan of all Git history found no private keys, payment keys or access tokens. Pattern scans can miss secrets in unusual formats.

## Duplicate and unused code

These files on `main` are not in either build. They are kept for now, because parts may be reused:

- `api-endpoints.mjs`, `auth-service.mjs`, `registration-flow.mjs`, `otp-service.mjs`
- `job-service.mjs`, `job-application-service.mjs`, `interview-service.mjs`
- `analytics-service.mjs`, `premium-service.mjs`
- `phase-2-registration-ui.js`, `phase-3-job-ui.js`, `phase-4-interview-ui.js`, `phase-5-analytics-ui.js`, `phase-6-premium-ui.js` and their styles

They use a different data model from the live app, so they cannot simply be switched on.
