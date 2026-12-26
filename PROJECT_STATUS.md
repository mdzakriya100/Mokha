# Project status

Read this file first when resuming work. Last updated: 26 December 2026.

| Item | State |
|---|---|
| Current phase | Phase 1 (audit) written, waiting for owner review |
| Next phase | Phase 2 (architecture). **Not started. Needs the owner's go-ahead** |
| Production | `mokha.web.app`, last deployed 21 December 2026. Unchanged by Phase 1 |
| Live Firestore rules | Same as commit `9243978` |
| Staging | `mokha-staging-b4646.web.app`, last deployed 21 December 2026. Unchanged by Phase 1 |
| Recommended base | PR #8 (`7a5dc9b`), which builds on PR #7 |

## Rules for anyone resuming

1. Do not deploy `firestore.rules` from `main` until PR #7 and PR #8 are merged.
2. Check open pull requests and issue #3 before editing. Another automated tool, Codex, has active branches.
3. Do not deploy to production without the owner's approval.

## Owner decisions needed

1. Approve merging PR #7, then PR #8, into `main`.
2. Age: decided. No birth date and no confirmation, with an 18-and-over notice. Merge `feature/remove-upper-age-limit` after PR #8.
3. Decide whether to attach a billing plan to Firebase. Nothing will be enabled without approval.
4. Confirm whether `mokha.in` has been registered.
5. Test Google sign-in on staging with real accounts.

## Phase log

| Phase | Status | Notes |
|---|---|---|
| 1. Audit | Written, in review | Documents only, no application changes |
| 2 to 32 | Not started under this plan | Some features already exist. See the audit inventory |
