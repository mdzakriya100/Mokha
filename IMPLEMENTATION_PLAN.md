# Implementation plan

This plan groups the 32 phases in the project brief into steps that can be reviewed one at a time. Each step needs the owner's go-ahead. Evidence is in [PROJECT_AUDIT.md](PROJECT_AUDIT.md).

## Approach

- Keep the existing Firebase app and extend it. Do not rebuild it.
- Use PR #8 as the base, because it already fixes the rules on `main` and has browser and emulator tests.
- Use Firebase as the only production backend. Keep the Cloudflare Worker code until the architecture phase records a decision.
- Reuse ideas from the unconnected modules only after adapting them to the live data model.

## Steps

| Step | Brief phases | Work | Depends on |
|---|---|---|---|
| 0 | 1 | This audit | Done, in review |
| 1 | 2, 30 | Merge PR #7 and #8, close superseded PRs, record the architecture, release PR #8 to staging | Owner approval |
| 2 | 3, 7, 24 | Data model, three roles, administrator matched by UID, real Google sign-in test | Step 1, consenting test accounts |
| 3 | 4, 5, 6 | Design system, real page addresses, homepage, search, job details, legal and safety pages | Step 1 |
| 4 | 8, 9, 14, 21 (free part) | Candidate registration, dashboard, synced saved jobs, applications | Step 2 |
| 5 | 10 to 13, 15 | Employer onboarding, verification, job wizard, expiry, interviews | Step 2 |
| 6 | 16 to 19 | Admin permissions, trusted audit logs, fraud reports | Trusted backend |
| 7 | 20, 22, 21 (paid part) | Three free posts a month, Razorpay test mode, email | Trusted backend, Razorpay account |
| 8 | 23, 25 to 28 | API documents, full test matrix, performance, monitoring | Steps 2 to 7 |
| 9 | 29, 31, 32 | Domain, SEO, final acceptance and handover | Domain ownership, legal review, owner approval |

## What needs a billing plan

Cloud Functions, Cloud Storage and Secret Manager need a billing plan. That affects mobile OTP, payments, enforced posting quotas, trusted audit logs, document uploads and platform email. Steps 1 to 3 can go ahead without one, and so can much of steps 4 and 5.

## Conditions for finishing each step

1. Work is in a reviewed pull request.
2. CI, emulator and browser tests pass on the exact commit.
3. The commit is deployed to staging and checked there.
4. `PROJECT_STATUS.md` and `KNOWN_ISSUES.md` are updated.
5. The owner approves any production release separately.
