# Known issues

Last updated: 26 December 2026. Evidence is in [PROJECT_AUDIT.md](PROJECT_AUDIT.md).

## Production blockers

| ID | Severity | Issue | Fix |
|---|---|---|---|
| KI-01 | Critical, not live | `firestore.rules` on `main` allows self-assigned admin roles and blocks candidate registration | Merge PR #7, then PR #8. Do not deploy rules from `main` before that |
| KI-02 | High | Real Google sign-in has not been tested on staging | Owner tests with consenting accounts |
| KI-03 | High | No trusted backend. OTP, payments, posting quota, audit logs and platform email all need one | Decide on a billing plan, then build in later phases |
| KI-04 | High | No privacy, terms or safety pages | Draft them and get a legal review |
| KI-05 | High | No tested backup or restore. Point-in-time recovery and delete protection are off | Set up and test before launch |

## Other issues

| ID | Severity | Issue |
|---|---|---|
| KI-06 | Medium | Administrator is matched by email instead of Firebase UID |
| KI-07 | Medium | Added administrators cannot be given individual permissions |
| KI-08 | Medium | `IMPLEMENTATION_COMPLETE.md` and some test output claim "production ready" without evidence |
| KI-09 | Medium | Age: on 26 December 2026 the owner chose not to ask for age or a confirmation. `feature/remove-upper-age-limit` (`401da28`) removes the birth date and states that Mokha is for people aged 18 and over. Age is no longer checked by the app, so get legal advice on under-18 users before launch. Not merged or deployed. The live site still asks for a birth date and accepts 18 to 23 only |
| KI-10 | Medium | Two backends exist: Firebase and the Cloudflare Worker |
| KI-11 | Medium | Standalone interview, job and premium modules use a different data model from the app |
| KI-12 | Medium | No Content-Security-Policy header on Firebase Hosting |
| KI-13 | Medium | Saved jobs do not sync between devices |
| KI-14 | Medium | `mokha.in` does not resolve |
| KI-15 | Low | `phase-2-tests.mjs` contains a web API key for a project named `mokha-test` |
| KI-16 | Low | Page addresses such as `/jobs`, plus `robots.txt` and the sitemap, return 404 |
| KI-17 | Low | Footer "Administration" button was not found in the staging check. `/admin` loads |
