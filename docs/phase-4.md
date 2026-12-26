# Phase 4 | Organizations and verification

**Scope** — Employer onboarding, company review, saved locations and organization-wide recruiter access. This draft depends on the Phase 2 identity branch. Keep it off production until identity, role and browser acceptance are complete.

## Employer guide

1. Open Employers, sign in with your verified Google account and enter the contact's name, mobile number and business type.
2. Provide the legal name, registered address, city and primary branch. The website and business registration reference are optional. Do not include personal identity or tax numbers. Google verifies the email, not the business.
3. Submit for review. The dashboard shows the current state and any feedback. After rejection, choose **Correct and resubmit**. A resubmission returns to Pending.
4. Once verified, expand **Branches** to add, edit or remove a location. **Post here** copies the location into a draft. Previously submitted listings keep their original details.
5. Expand **Recruiters**, enter the recruiter's exact Google email and confirm with Google. Share the organization ID through your own trusted channel. No email is sent automatically. Revoke access from this same panel. A user whose access is restored after suspension regains existing memberships, so review the team first.

## Recruiter guide

Sign in through Employers with the invited email. Choose **Joining as a recruiter?** or **Recruiter access** and enter the organization ID. It identifies the business but grants no permissions by itself. A recruiter can view applications across that organization, download shared resumes and update hiring stages. Job posting, invitations sent via Gmail, team management and branch changes stay with the business owner. Use **Exit recruiter view** to leave.

## Administrator guide

Check identity and business details through independent sources. Reviewers may move Pending to Under review, approve or reject. Rejections and suspensions require a reason visible to the employer. A verified business can be suspended and restored. Added administrators cannot verify their own businesses or listings. The primary owner can. Nobody can verify a business where they hold a recruiter membership. The UI label Verified maps to the existing Approved value. No bulk data migration is required.

## Validation

Use Node 24 and the test commands in .github/workflows/ci.yml. Run only against demo-mokha. The rule tests cover membership, rejection, verification, suspension and cross-organization reads. The browser tests use synthetic identities. Never substitute production credentials or data. Confirm a real Google account flow in staging before a release.

## Boundaries

The business record remains employers/{ownerUid}. Branches and recruiter grants are subcollections. Membership is tied to the current verified Google email and should be revoked before reassigning a work address. Fresh Google authentication is required to grant or revoke membership. Existing legacy profiles can lack a registered address. Document upload, independent verification services, delegated organization administrators, per-branch permissions, paid listings and invoicing are outside this draft. Role revocation cannot retract files already downloaded.
