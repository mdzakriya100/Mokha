# Project status

Read this file first when resuming work. Last updated: 26 December 2026.

| Item | State |
|---|---|
| Current phase | Phases 8 to 11 (job seeker registration, job seeker dashboard, employer registration, employer verification) complete, with the limits in the phase log. Phase 7 (Google authentication) complete, except the checks that need real accounts. Phase 6 (job search and job details) complete. Phase 5 (homepage) complete. Phase 4 (design) complete. Phase 3 (database) complete, with backups still manual. Phase 1 complete |
| Next phase | Phase 12 (employer dashboard). **Not started. Needs the owner's go-ahead**. Phase 2 (architecture) was skipped by the owner |
| Production | `mokha.web.app`, deployed 26 December 2026 from `7046cd0` |
| Live Firestore rules and indexes | Same as `main` at `7046cd0`. The rules now check the new profile and business details, accepted terms, private business documents and review decisions. They also end private access 30 days after sign-in and staff access after 7 days. Indexes are unchanged |
| Staging | `mokha-staging-b4646.web.app`, last deployed 21 December 2026. Unchanged by Phase 1 |
| `main` | Includes PR #7, PR #8, the date of birth removal and the audit documents |

## Rules for anyone resuming

1. Commit to `main`, as the owner asked on 26 December 2026. Run the tests before every push.
2. Check open pull requests and issue #3 before editing. Another automated tool, Codex, has active branches.
3. The owner asked on 26 December 2026 for tested work to go straight to production. Deploy only a clean commit that is on `main` and has passed CI, then smoke-test the live site. Paid services, real payments, deleting data and emailing real users still need approval.

## Owner decisions needed

1. Staging was skipped for this release at the owner's request. It still runs the 21 December build.
2. Age: decided. No birth date and no confirmation, with an 18-and-over notice. Merged into `main`.
3. Decide whether to attach a billing plan to Firebase. Nothing will be enabled without approval.
4. Confirm whether `mokha.in` has been registered.
5. Test Google sign-in and email registration on the live site with real accounts.
6. Sign-in: decided on 26 December 2026. Job seekers and employers can use Google or an email and password. This replaces the brief's Google-only rule. Staff access stays Google-only.

## Release log

| Date | Commit | Contents | Live checks |
|---|---|---|---|
| 26 December 2026 | `d1223f9` | Website and Firestore rules | Page and rules match `main`. Signed-out reads of private data are refused. Google sign-in window opens. Completing a real sign-in: NOT RUN |
| 26 December 2026 | `043498c` | The primary owner can review their own business and jobs | Page and rules match `main`. Signed-out reads of private data are refused |
| 26 December 2026 | `e0a3810` | Phase 3 database work: website, rules and three indexes | Page and rules match `main`. Indexes ready and live queries work. Signed-out reads refused. Signed-in use on live: NOT RUN |
| 26 December 2026 | `323f8b5` | Phase 4 design system. Website only, no rule or index changes | Page and rules match `main`. Signed-out reads refused. Home, sign-in and `/admin` load. Signed-in use on live: NOT RUN |
| 26 December 2026 | `25bc59d` | Phase 5 homepage, job types and Vijayawada. Website and rules | Page and rules match `main`. Signed-out reads refused. Homepage sections, location, city browsing, employer login and `/admin` work. Signed-in use on live: NOT RUN |
| 26 December 2026 | `715c678` | Email and password accounts beside Google. Website, rules, and the email provider turned on in Firebase | Page and rules match `main`. Signed-out reads refused. Unknown accounts are rejected. Creating a real account and receiving its email on live: NOT RUN |
| 26 December 2026 | `5dab4a4` | Phase 6 job search, full job page, expiry and job reports. Website and rules | Page and rules match `main`. Signed-out reads refused, including `jobReports`. Filters, empty state, unknown job link, employer login and `/admin` work. There are no live jobs, so results and the job page with a real job on live: NOT RUN |
| 26 December 2026 | `4c520ac` | Phase 7 sign-in: session limits, clearer Google messages, recovery help, deletion status, safer account creation. Website and rules | Page and rules match `main`. Signed-out reads refused. The Google window opens without an error and asks for no Gmail access. Cancelling it, sign-in help and `/admin` work. Completing a real sign-in on live: NOT RUN |
| 26 December 2026 | `7046cd0` | Phases 8 to 11: step-by-step registration for job seekers and employers, job seeker dashboard pages, employer review checks and history. Website and rules | Page and rules match `main`. Signed-out reads refused, including private business documents. Registration start page, Google window, email form, rules and privacy text, employer login and `/admin` work on desktop and phone sizes. Signed-in registration, dashboards and review on live: NOT RUN |

## Rollback

To undo only the Phase 8 to 11 release, roll the website back to the release named `main 4c520ac` and restore the rules from `4c520ac`. Do both together. The older rules refuse edits to profiles and businesses that carry the new details, so after real use fix forward instead.

To undo only the Phase 7 release, roll the website back to the release named `main 5dab4a4` and restore the rules from `5dab4a4`.

To undo only the Phase 6 release, roll the website back to the release named `main 715c678` and restore the rules from `715c678`. Do both together: the new rules refuse jobs posted from the older website. Once jobs with the new details exist, the older rules refuse changes to them, so fix forward instead.

To undo only email and password sign-in, roll the website back to the release named `main 25bc59d`, restore the rules from `25bc59d`, and turn off Email/Password under Firebase console, Authentication, Sign-in method. Password accounts are kept but cannot sign in.

To undo only the Phase 5 release, roll the website back in the Firebase console to the release named `main 323f8b5`. Keep the current rules. They still accept the older website, but the older rules refuse changes to jobs that have job types.

To undo only the Phase 4 release, roll the website back in the Firebase console (Hosting, site `mokha`, release history) to the release named `main e0a3810`. Leave the rules and indexes alone.

To undo the Phase 3 release, return to `043498c`:

1. Website: Firebase console, Hosting, site `mokha`, release history, then roll back to the release before `main e0a3810`.
2. Rules: `git restore --source=043498c -- firestore.rules`, then `firebase deploy --only firestore:rules --project mokha-b4646`.
3. Roll back both together. The website and rules depend on each other. Leave the indexes in place.
4. The older rules refuse edits to records that carry the new time and audit fields. After real use, fix forward instead of rolling back.

## Phase log

| Phase | Status | Notes |
|---|---|---|
| 1. Audit | Complete | The security and employer work in PR #7 and #8 was merged afterwards |
| 2. Architecture | Skipped | Skipped at the owner's request |
| 3. Database | Complete, with one gap | See [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md). Automatic backups need a billing plan |
| 4. Design | Complete | See [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md). Checked by `design-ui-test.mjs` |
| 5. Homepage | Complete | See [landing.js](landing.js). Job types are chosen by employers and checked by the rules. Checked by `design-ui-test.mjs` |
| 6. Job search and job details | Complete, with limits | See [job-search.js](job-search.js) and [job-details.js](job-details.js). Search covers loaded jobs, distance is between city centres, and company logos need file storage. See KI-19 to KI-22 |
| 7. Google authentication | Complete, with limits | Pop-up only, no full-page redirect. Staging sign-in is not set up. Real accounts are not tested on live. See KI-02 and KI-23 to KI-25 |
| 8. Job seeker registration | Complete, with limits | Seven steps with a saved draft. No mobile OTP without a billing plan. See [register.js](register.js) and [KNOWN_ISSUES.md](KNOWN_ISSUES.md) |
| 9. Job seeker dashboard | Complete, with limits | See [account.js](account.js). Notifications come from the person's own applications and alerts. "New" marks are kept per device |
| 10. Employer registration | Complete, with limits | Five steps with a saved draft. No logo upload or mobile OTP without a billing plan. See [employer.js](employer.js) |
| 11. Employer verification | Complete, with limits | A person decides every review, and decisions are recorded. GSTIN and CIN are not checked against government registers. See [verification.js](verification.js) and KI-26 to KI-29 |
| 12 to 32 | Not started under this plan | Some features already exist. See the audit inventory |
