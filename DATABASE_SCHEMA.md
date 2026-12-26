# Database schema

Last updated: 26 December 2026. This describes the live Firestore database (`mokha-b4646`, Mumbai). The access rules are in [firestore.rules](firestore.rules) and the indexes in [firestore.indexes.json](firestore.indexes.json). Update all three together.

There is no trusted server yet, because the project has no billing plan. Every write comes from a browser, so the rules are the only thing that protects the data. Anything not listed here is denied.

## Principles

- **Identity comes from Firebase sign-in.** People use Google, or an email and password. The email must be confirmed before the account can read or write private data. Firebase stores the passwords, never this database.
- **Sign-ins expire.** Private access ends 30 days after signing in, and staff access after 7 days. The rules check this, not only the website.
- **Staff access needs a Google session.** The owner and admins have no staff access when signed in with a password. A suspended account loses all private access immediately.
- **Times come from the server.** The rules reject a creation, update or decision time chosen by the browser.
- **IDs prevent duplicates.** One profile and one business per account, one application and one saved record per person per job.
- **Private and public data are separate.** Only `publishedJobs` with `open: true` can be read without signing in. It contains no contact details.
- **Protected fields cannot be changed by their owner.** This covers account role and status, employer verification, job approval and audit references.
- **Every staff decision is logged.** The decision and its audit entry must be in the same commit. The rules reject either one alone.

## Collections

"Owner" means the primary Mokha owner named in `private/admin`. "Admin" means the owner or an account in `reviewers`.

| Path | Holds | Who can read | Who can write |
|---|---|---|---|
| `users/{uid}` | Account identity, role, status, creation time | That person, owner | Created once by that person. Never changed |
| `members/{uid}` | Name, email, last activity | Owner | That person |
| `private/admin` | Owner's email | Owner | Nobody. Firebase console only |
| `reviewers/{uid}` | Added admins | That person, owner | Owner, with a Google sign-in in the last five minutes |
| `suspensions/{uid}` | Suspended accounts | That person, owner | Owner, with a recent sign-in |
| `deletionRequests/{uid}` | Account deletion requests | That person, owner | That person, once, with a recent sign-in |
| `auditLogs/{id}` | Staff decisions | Owner. Admins can read employer review decisions only | Admin, only together with the change. Never edited or deleted |
| `employers/{uid}` | Business details and verification | That business, admins | The business registers, or resubmits after "More information needed" or "Rejected". Admins change only the review fields |
| `employers/{uid}/files/proof` | One PDF for the review, up to 640 KB | That business, admins | That business, only together with a new submission |
| `employers/{uid}/branches/{id}` | Extra locations | That business, admins | That business, once approved |
| `employers/{uid}/recruiters/{email}` | Recruiter access | That business, that recruiter | That business, with a recent sign-in |
| `employers/{uid}/inbox/{uid_job}` | Pointer to each application | Approved business and its recruiters | The applicant, in the same commit as the application |
| `publishedJobs/{id}` | Listings | Everyone if open. Otherwise the employer and admins | The employer posts and closes. Admins approve or hide |
| `jobReports/{job_uid}` | Reports about jobs | The reporter, admins | A signed-in person, once per open job. Admins only mark it handled |
| `candidates/{uid}` | Job seeker profile | That person, owner | That person |
| `candidates/{uid}/savedJobs/{job}` | Saved jobs | That person | That person. The job must exist |
| `candidates/{uid}/alerts/search` | One job alert | That person | That person |
| `candidates/{uid}/files/resume` | PDF, up to 640 KB | That person | That person |
| `candidates/{uid}/submissions/{job}` | Applications | That person, the approved employer and recruiters, owner | The applicant applies or withdraws. The employer changes only stage and interview |
| `candidates/{uid}/submissions/{job}/files/resume` | PDF attached to that application | That person, the approved employer and recruiters | The applicant, when applying |

## Fields

"Time" means a server timestamp.

| Record | Fields |
|---|---|
| Account | `uid`, `email`, `role` (`candidate` or `employer`), `status`, `emailVerified`, `displayName`, `photoUrl` (Google photos only), `createdAt`, `lastLoginAt`, `loginCount`. The last two are set at registration and are not updated. Use `members.seen` for activity |
| Member | `email`, `name`, `signedIn`, `seen` (time) |
| Admin | `email`, `added` (time), `audit` |
| Suspension | `at` (time), `audit` |
| Deletion request | `requested` (time) |
| Audit entry | `actor`, `actorEmail`, `action`, `target`, `label`, `from`, `to`, `reason`, `at` (time) |
| Employer | `company`, `kind`, `contact`, `mobile`, `email`, `city`, `area`, `address`, `registration`, `site`, `submitted` (time), `review`, `reason`, `checkedBy`, `checkedAt` (time), `audit`, `designation`, `relation`, `terms`, `accepted` (time), and optional `industry`, `size`, `about`, `headquarters`, `gstin`, `cin`, `proof`, `document`, `places`, `categories`, `openings`, `frequency`, `workforce` |
| Branch | `label`, `city`, `area`, `updated` (time) |
| Recruiter | `company`, `added` (time) |
| Inbox pointer | `uid`, `job`, `created` (time) |
| Job | `employer`, `company`, `title`, `area`, `city`, `category` (1 to 5), `desc`, `start`, `end`, `min`, `pay`, `open`, `review`, `created` (time), `updated` (time), `audit`, `tags` (optional), `deadline` (time), `vacancies`, `days`, `experience`, `education`, and optional `about`, `eligibility`, `skills`, `benefits` |
| Job report | `job`, `uid`, `employer`, `title`, `reason`, `details`, `status`, `created` (time), `audit` |
| Candidate | `contact`, `city`, `college`, `skills`, `bio`, `experience`, `mobile`, `week`, `resumeName`, `created` (time), `updated` (time), `terms`, `accepted` (time), and optional `level`, `student`, `course`, `specialization`, `gradYear`, `categories`, `places`, `payMin`, `minDays`, `maxHours`, `shifts`, `joining`, `languages`, `certifications`, `history`. No birth date is stored |
| Saved job | `job`, `saved` (time) |
| Alert | `term`, `city`, `category`, `shift`, `pay`, `maxdays`, `tag` (optional), `updated` (time) |
| Application | `job`, `employer`, `title`, `company`, `name`, `email`, `letter`, `days`, `attached`, `practice`, `status`, `meeting`, `created` (time), `updated` (time) |

Job `tags` holds up to four different values from `weekend`, `student`, `flexible` and `remote`. The employer chooses them when posting, admins see them during review, and they cannot be changed afterwards. An alert `tag` holds one of the same values. Jobs posted before Phase 5 have no `tags`. The labels are in `kinds` in [landing.js](landing.js) and must match the rules.

New jobs must have a `deadline` within 92 days, 1 to 500 `vacancies`, and working `days` that cover the minimum. `experience` is `None` or `Needed`. `education` is `None`, `Class 10`, `Class 12`, `Diploma` or `Degree`. These cannot be changed after posting. Jobs posted before Phase 6 do not have them and stay valid. `desc` holds the responsibilities.

New profiles and businesses must carry `terms`, the version of the rules the person accepted, and `accepted`, the server time. They cannot be changed later. Older records do not have them and stay valid. A new business must also give at least one way to check it: GSTIN, CIN, another registration, a description or a PDF. The choices for each optional field are in [profile.js](profile.js) and [employer.js](employer.js) and must match the rules.

Unfinished registration forms are saved in the browser for 7 days, not in the database. They are removed after sending or signing out. PDF files are never saved in a draft.

One request may use at most 1,000 rule expressions. The largest profile and business were measured with at least 160 to spare. Measure again before adding fields.

### Roles

There are exactly three roles. None can be chosen as ADMIN by the person signing up.

| Role | What decides it |
|---|---|
| ADMIN | `private/admin` or a record in `reviewers`, plus a Google sign-in from the last 7 days. Set by the owner only |
| EMPLOYER | A record in `employers`. Posting also needs an approved review |
| JOB_SEEKER | A record in `candidates` |

`users.role` only records how the account was first opened (`candidate` or `employer`). It grants nothing. One Firebase UID can be both a job seeker and an employer. A job seeker who opens the employer page registers a business under the same UID, so no second identity is made. Nobody can apply to their own job. Two sign-ins at the same moment produce one account, because the record ID is the UID.

### Status values

| Record | Values |
|---|---|
| Employer `review` | Pending, Under review, More information needed, Approved, Rejected, Suspended. A draft exists only in the browser |
| Job `review` | Pending, Approved, Closed, Hidden. `open` is true only when Approved |
| Application `status` | Applied, Shortlisted, Interview, Offered, Rejected, Withdrawn |
| Report `status` | Open, Handled |
| Audit `action` | `employer.review`, `job.review`, `report.close`, `admin.grant`, `admin.revoke`, `account.suspend`, `account.restore` |

## Links between records

- A job copies the company name from its approved employer. The rules check both when it is posted.
- An application must match an open job before its deadline, its employer, the job's working days, and the applicant's own name, email and available days.
- An expired job keeps `open: true`. The rules refuse to show it by link, publish it or accept applications. A list rule cannot compare each record with the time, so the app removes expired jobs from lists. They contain no private data.
- An application and its inbox pointer are created in one commit. Withdrawing removes the pointer and the attached PDF.
- Employer, job, admin and suspension records keep the ID of their latest audit entry in `audit`.
- Suspending an employer hides all its open jobs in the same transaction, under one audit entry.
- Removing an admin or a suspension is logged under the original entry's ID followed by `_end`.

## Indexes and paging

| Index | Used by |
|---|---|
| `publishedJobs`: `open`, `created` descending | Public job list, live alerts |
| `publishedJobs`: `employer`, `created` descending | Employer dashboard |
| `submissions` (all candidates): `practice`, `updated` descending | Owner's Applications tab |

Lists load the newest 100 records, and "Load more" adds 100. Pending jobs and employers load separately, so old requests are never hidden. Counts show a plus sign when more records exist. A person's applications are capped at the latest 200 and saved jobs at the latest 100.

Known limits:

- "Load more" reads the earlier records again. This is fine at the current size.
- Search, filters and sorting cover only the jobs already loaded, newest first. "Load more jobs" widens the search. Searching the whole catalogue at large scale needs a search service.
- Distance is measured between city centres, because jobs have no map position.
- The owner's Candidates tab is ordered by ID, because older profiles may have no `updated` time.
- Admins, suspensions, deletion requests, branches and recruiters load in full. These lists are expected to stay small.

## Changing the data model

1. Add new fields as optional when reading, so older records keep working.
2. Require them in the rules for new writes.
3. Test an old record against the new rules in `database-rules-test.mjs`.
4. Release indexes first, wait until they are ready, then release rules and website together.
5. If existing records must be rewritten, take a backup first and test the script on the emulator with a copy.

This release needed no server migration. No jobs, admins or suspensions existed, and the one existing employer record remains valid. Saved jobs used to be kept only in each browser. The app copies them to the account at the next sign-in, then clears the old list.

## Backup and restore

Google's scheduled backups and point-in-time recovery need a billing plan, so they are **off**. Until then:

- Run `node firestore-backup.mjs mokha-b4646` after `firebase login`. It only reads, and saves one file to `mokha-backups` in the user's home folder.
- The file contains personal data. Keep it private and never commit it. The tool refuses the repository and synced folders such as OneDrive.
- Take one backup a week and one before any data change. Delete files older than 90 days.
- Restore works on the local emulator only. Restoring production needs the owner's approval and a reviewed plan.
- `backup-test.mjs` checks a full backup, erase and restore cycle on the emulator in every CI run.

Backups are manual, so changes made since the last one would be lost.

## Retention

These are proposals. Nothing is deleted automatically, and they need legal review with the privacy policy.

| Data | Proposed retention |
|---|---|
| Profile, resume, alerts, saved jobs | Until the person asks for deletion |
| Applications | 12 months after the last change |
| Closed or hidden jobs | 12 months |
| Job reports | 12 months after they are handled |
| Audit entries | 24 months. They contain staff and account email addresses |
| Activity in `members` | Until account deletion |

The app records deletion requests, but the owner must still process them by hand.

## Collections from the brief

The brief lists 32 record types. Empty collections for features that do not exist would add risk without value, so each one is created with its feature.

| Brief name | Where it is now |
|---|---|
| users | `users`, `members` |
| jobSeekers | `candidates` |
| employers, companies | `employers`. One business per account |
| companyMembers | `employers/{uid}/recruiters` |
| administratorPermissions | `reviewers`. One permission level. Individual permissions are planned |
| administratorInvitations | Not built. The owner picks an existing member |
| jobs, jobReviews | `publishedJobs`, with its review history in `auditLogs` |
| applications, interviews | `submissions`, with the interview in `meeting` |
| savedJobs | `candidates/{uid}/savedJobs` |
| recentlyViewedJobs | Kept in the browser. Not sent to the server, for privacy |
| jobAlerts | `candidates/{uid}/alerts/search` |
| resumes | `candidates/{uid}/files/resume` |
| verificationRequests | `employers`, in `review` |
| loginActivity | `members.seen`, latest activity only |
| auditLogs | `auditLogs` |
| accountDeletionRequests | `deletionRequests` |
| reports | `jobReports`, for jobs only |
| notifications | Built in the browser from applications and the job alert. Not stored |
| consentRecords | `terms` and `accepted` in `candidates` and `employers` |
| fraudCases, supportTickets, platformSettings, featureFlags | Not built. Each comes with its feature in a later phase |
| verificationDocuments | `employers/{uid}/files/proof`, one PDF. Larger files need file storage and a billing plan |
| subscriptions, pricingPlans, payments, invoices, refunds | Not built. Needs a trusted server and a billing plan, so a browser can never mark a payment as paid |
