# Project status

Read this file first when resuming work. Last updated: 26 December 2026.

| Item | State |
|---|---|
| Current phase | Phase 1 (audit) complete and merged |
| Next phase | Phase 2 (architecture). **Not started. Needs the owner's go-ahead** |
| Production | `mokha.web.app`, last deployed 21 December 2026. Unchanged by Phase 1 |
| Live Firestore rules | Same as commit `9243978` |
| Staging | `mokha-staging-b4646.web.app`, last deployed 21 December 2026. Unchanged by Phase 1 |
| `main` | Includes PR #7, PR #8, the date of birth removal and the audit documents. Not deployed |

## Rules for anyone resuming

1. Commit to `main`, as the owner asked on 26 December 2026. Run the tests before every push.
2. Check open pull requests and issue #3 before editing. Another automated tool, Codex, has active branches.
3. Do not deploy to production without the owner's approval.

## Owner decisions needed

1. Approve a staging deployment of `main`.
2. Age: decided. No birth date and no confirmation, with an 18-and-over notice. Merged into `main`.
3. Decide whether to attach a billing plan to Firebase. Nothing will be enabled without approval.
4. Confirm whether `mokha.in` has been registered.
5. Test Google sign-in on staging with real accounts.

## Phase log

| Phase | Status | Notes |
|---|---|---|
| 1. Audit | Complete | The security and employer work in PR #7 and #8 was merged afterwards |
| 2 to 32 | Not started under this plan | Some features already exist. See the audit inventory |
