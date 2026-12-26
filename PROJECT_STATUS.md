# Project status

Read this file first when resuming work. Last updated: 26 December 2026.

| Item | State |
|---|---|
| Current phase | Phase 1 (audit) complete and merged |
| Next phase | Phase 2 (architecture). **Not started. Needs the owner's go-ahead** |
| Production | `mokha.web.app`, deployed 26 December 2026 from `d1223f9` |
| Live Firestore rules | Same as `main` at `d1223f9` |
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
5. Test Google sign-in on the live site with real accounts.

## Release log

| Date | Commit | Contents | Live checks |
|---|---|---|---|
| 26 December 2026 | `d1223f9` | Website and Firestore rules | Page and rules match `main`. Signed-out reads of private data are refused. Google sign-in window opens. Completing a real sign-in: NOT RUN |

## Rollback

1. Website: Firebase console, Hosting, site `mokha`, release history, then roll back to the 21 December release.
2. Rules: `git restore --source=9243978 -- firestore.rules`, then `firebase deploy --only firestore:rules --project mokha-b4646`.
3. Roll back both together. The website and rules depend on each other.

## Phase log

| Phase | Status | Notes |
|---|---|---|
| 1. Audit | Complete | The security and employer work in PR #7 and #8 was merged afterwards |
| 2 to 32 | Not started under this plan | Some features already exist. See the audit inventory |
