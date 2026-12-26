# Known issues

Last updated: 26 December 2026. Evidence is in [PROJECT_AUDIT.md](PROJECT_AUDIT.md).

## Production blockers

| ID | Severity | Issue | Fix |
|---|---|---|---|
| KI-01 | Fixed in `main` | Earlier rules on `main` allowed self-assigned admin roles and blocked candidate registration. They were never live | Fixed by merging PR #7 and PR #8 |
| KI-02 | High | A complete real Google sign-in has not been tested on the live site | Owner tests with consenting accounts |
| KI-03 | High | No trusted backend. OTP, payments, posting quota and platform email all need one. Staff decisions are now logged through Firestore rules | Decide on a billing plan, then build in later phases |
| KI-04 | High | Short rules and a privacy notice are shown and must be accepted at registration. They were not written or checked by a lawyer | Get a legal review, then update the text and `termsVersion` in [profile.js](profile.js) |
| KI-05 | High | No automatic backups. A manual backup tool exists and its restore is tested on the emulator only. Point-in-time recovery needs billing. Delete protection is off | Turn on delete protection, run weekly backups, then schedule them once billing is decided |

## Other issues

| ID | Severity | Issue |
|---|---|---|
| KI-06 | Medium | Administrator is matched by email instead of Firebase UID |
| KI-07 | Medium | Added administrators cannot be given individual permissions |
| KI-08 | Medium | `IMPLEMENTATION_COMPLETE.md` and some test output claim "production ready" without evidence |
| KI-09 | Medium | Age: on 26 December 2026 the owner chose not to ask for age or a confirmation. `feature/remove-upper-age-limit` (`401da28`) removes the birth date and states that Mokha is for people aged 18 and over. Age is no longer checked by the app, so get legal advice on under-18 users before launch. Live since 26 December 2026 |
| KI-10 | Medium | Two backends exist: Firebase and the Cloudflare Worker |
| KI-11 | Medium | Standalone interview, job and premium modules use a different data model from the app |
| KI-12 | Medium | No Content-Security-Policy header on Firebase Hosting |
| KI-13 | Fixed | Saved jobs are kept in the account and sync between devices |
| KI-14 | Medium | `mokha.in` does not resolve |
| KI-15 | Low | `phase-2-tests.mjs` contains a web API key for a project named `mokha-test` |
| KI-16 | Low | Page addresses such as `/jobs`, plus `robots.txt` and the sitemap, return 404 |
| KI-18 | Low | The 8-character password minimum is checked in the browser. Firebase itself enforces 6 | A stricter server policy needs the Identity Platform upgrade |
| KI-19 | Medium | Job search covers only the loaded jobs, 100 at a time. "Load more jobs" widens it |
| KI-20 | Low | Expired jobs are removed from lists by the app, not by the database query. Opening one by link or applying to it is refused by the rules |
| KI-21 | Low | Company logos are not possible yet. They need file storage, which needs a billing plan. Initials are shown |
| KI-22 | Low | An employer cannot extend or repost an expired job. They must post it again |
| KI-23 | Medium | Google sign-in uses a pop-up only. `https://mokha.web.app/__/auth/handler` is not a registered redirect address, so a full-page fallback would fail. To allow one, the owner adds it to the OAuth client in Google Cloud. Until then blocked pop-ups fall back to email |
| KI-24 | Medium | Sign-in has never been set up on the staging project |
| KI-25 | Medium | Account deletion is a request. The owner must still erase the data by hand |
| KI-26 | High | Mobile numbers are not confirmed. SMS codes need a billing plan. Employers' numbers are marked "Not confirmed by SMS" for the reviewer, who must call |
| KI-27 | Medium | Employer checks are done by people. GSTIN and CIN are checked for their format only, not against the government registers |
| KI-28 | Low | A registration draft stays on one device. It does not move to another phone or computer |
| KI-29 | Low | Notifications appear only when the person visits Mokha. "New" labels and recently viewed jobs are kept on each device |
| KI-17 | Fixed | The footer "Administration" button now appears for the owner and admins only |
