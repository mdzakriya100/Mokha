# Phase 1 | Environment and design foundation

Baseline audit [85d0def](https://github.com/mdzakriya100/Mokha/commit/85d0def46ca295186ff9352179adb3dbe50f4445). Scope is isolation and repeatable checks. Production release remains on hold.

## Run from a clean checkout

- Use Node 24. Run `node build.mjs`, `node test.mjs` and `node foundation-test.mjs` in order. These build both runtimes and check simulated entry routes, mail isolation and target selection. They never send messages.
- Local Firebase needs the Firebase CLI and a compatible Java runtime for Firestore. Run `npm start` or `node firebase-preview.mjs development` followed by `firebase emulators:start --config firebase.local.json --project demo-mokha`. Open http://127.0.0.1:5000. Authentication and Firestore use ports 9099 and 8080. Use fictional accounts. The legacy SQLite worker is separately available through `npm run start:legacy`.
- Staging uses mokha-staging-b4646 with its own web app and Standard database in Mumbai. Run `node firebase-preview.mjs staging`. Confirm the exact branch SHA, clean status, passing CI and review before running `firebase deploy --config firebase.staging.json --project mokha-staging-b4646 --only firestore,hosting`. Never copy production accounts, records or credentials. The staging URL is public and marked noindex, which is not access control.
- Check `node staging-smoke.mjs` after deployment. Require exact HTML on both routes, the staging project ID, public query success and private read denials. Revert a failed staging release by rebuilding and redeploying a known good staging commit. Review rules compatibility separately. Do not delete databases or indexes to roll back.
- Production remains in dist/firebase. The project check rejects a mismatched GCLOUD_PROJECT during predeploy. Google One Tap and Gmail delivery are production-only. No automatic production push or new owner grant is part of this phase.

## Design contract

Use brand #275be1 on white, dark ink #16233b, muted text #52637f and the existing pale blue surfaces. Foundation CSS adds an 8px spacing unit, 14px panel radius, high-visibility keyboard outlines, reduced motion and a persistent test-environment notice. Keep visible labels and errors near controls. Before sign-off test keyboard traversal, modal focus return, 200% zoom, small-screen navigation and contrast with real browsers.

## Test evidence and exit criteria

Node tests passed locally on 24.22.3 for all three builds, twelve simulated route cases and disabled test mail. The existing suites still pass. VM output checks do not validate pixels, real popup behavior, server rules or identity persistence. See the PR for hosted checks. Require emulator and authenticated staging tests before marking Phase 1 complete. Phase 2 needs separate staging Google sign-in, consenting test identities, isolated owner provisioning and a decision on eligibility and dual-role accounts. No production data is needed.
