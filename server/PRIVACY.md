# Privacy engineering notes

This document describes technical controls, not a published privacy notice or legal compliance certification.

## Data inventory

Public player registration accepts username, password and password confirmation. Django stores a password hash, not the plaintext password. The default Django user model also includes optional email/name fields and account timestamps. The game stores player profile, selected avatar and companion, activity completions, building upgrades, rewards, and legacy mission attempt/answer records. The source network address and account identifiers are used to derive keyed authentication rate counters. These counters have expiry timestamps; expiry alone does not delete rows.

The inspected client stores a guest avatar and companion under `wok-avatar-selection-guest-v1` in localStorage. The client reads a CSRF cookie and uses the existing session authentication. Guest selection can be reused as the initial registered selection. Do not store passwords, session identifiers, or personal data in localStorage. Browser speech synthesis uses built-in voices; a voice may be supplied by a remote service. Review the provider and use of educational text before deployment. Do not send personal data to speech synthesis.

## Player data export

`POST /api/player/data-export/` accepts only JSON with a `password` field. An authenticated non-staff player must confirm the current password and provide a valid CSRF token. The endpoint ignores no caller-supplied identity: extra JSON fields are rejected, and all records are scoped to the authenticated player. It returns a JSON attachment with account/profile data and game records; no passwords, password hashes, raw sessions, rate-counter keys or other players' records are included. A separate account limit of 8 requests and network limit of 60 requests per 15 minutes reuse the existing database-backed rate limiter. Requests count whether successful or not. Existing API no-store/private controls apply. The export is a read of the available account/game data, not a guaranteed point-in-time snapshot or a complete disclosure of hosting logs or backups. Downloaded files are outside the application's control; handle them privately.

There is no player-facing export button in this phase. Before public deployment, integrate a clear, accessible account/guardian workflow, without assuming an authenticated child can authorize every data-processing action. Do not advertise the API as full privacy compliance.

## Outstanding before public use

- Determine the operator, intended age range, applicable jurisdiction, processing purposes and appropriate legal bases, including any guardian consent requirements. Obtain a review by a qualified privacy professional.
- Add age-appropriate privacy information, a verified contact channel, and a guardian/account access workflow. Do not collect extra identifying details simply to establish age without an assessed need.
- Review guardian authorization, account deletion UI, backup expiry, recovery safeguards, and production concurrency/load before enabling the deletion endpoint. Do not enable destructive self-service account deletion without a reviewed authorization and confirmation flow.
- Establish actual retention periods and automated deletion of expired sessions and rate counters; review server logs, backups, access control, hosting processors and TLS. See DEPLOYMENT.md. No retention duration for personal data is asserted here.
- Review shared-device guest storage and speech voice behavior, and verify the absence of unapproved tracking on the real hosting setup.
- Verify export authorization, CSRF, throttling, and cross-account isolation in the final QA.

## Account deletion (disabled pending authorization review)

`POST /api/player/account-deletion/` implements a deletion operation for an authenticated, active, non-staff player. It is disabled unless the Django setting `PLAYER_ACCOUNT_DELETION_ENABLED` is explicitly true. No existing settings file enables it. Automated tests enable it only through `override_settings`. Do not enable it in a real child-facing environment until a verified guardian/account authorization workflow and accessible confirmation have been reviewed. There is no frontend deletion button.

The request requires CSRF, JSON containing exactly the current `password` and `confirmation` equal to `DELETE`, and passes separate network (30) and account (5) limits per 15 minutes. The player identity comes only from the session. The operation locks and rechecks the current user row, then deletes the account and dependent game records using existing Django cascade relationships, revokes stored database sessions for that user, and logs out the current browser in one database transaction. Errors roll back database changes. Shared locations, questions, answers, rewards and other accounts are not targeted.

Session revocation currently scans database session rows, including expired rows; it is intended for a small deployment. A session row is removed only if its stored data still matches the inspected record. Deleted user credentials cannot authenticate future requests; a concurrent request already authenticated before deletion may still be in flight. Concurrent login/session creation and large session volumes need additional review before enabling this operation in production. Non-database session backends are not supported.

Pseudonymized security counters are retained temporarily for abuse prevention and need scheduled expiry cleanup. Hosting logs, backups, copies exported by the user and browser-local guest preferences are outside this database deletion operation. Review these separately; do not describe this endpoint as erasure of all data everywhere. Account deletion is irreversible in the active database.


## Retention maintenance (V6C)

The management command `cleanup_expired_privacy_data` defaults to a read-only preview. With `--apply`, it deletes only database sessions and authentication counters whose stored expiration is at or before the command's cutoff. Both deletions run in a single default-database transaction. Counts may change between a preview and a subsequent run. Output contains aggregate counts only. Existing individual Django and game cleanup commands remain available. This operation does not delete player accounts, game progress, or unexpired records. It is not an account-erasure service or a general-purpose database cleanup.

Suggested starting operational policy, subject to review before launch: run the combined cleanup hourly, retain active account data only for the assessed service purpose, and define a documented retention period for inactive accounts before implementing any automated account deletion. Do not automatically delete inactive players in this version. Session lifetime is unchanged. Configure the scheduler in the actual hosting environment; installing V6C does not create a scheduler or run cleanup against the development database.

## Child privacy and release gates

- Prefer pseudonymous player names and avoid asking children for real names, contact details, dates of birth, school names or location unless a reviewed purpose requires them. Existing Django optional account fields are not proof that such data is collected through the public registration form.
- Keep player access scoped to the authenticated account. The export endpoint does not establish guardian identity or authority. Before releasing self-service export to children, assess and review the authorization flow. Account deletion remains disabled by default. Never grant access to a child account merely because a requester knows its username; the future Parent Dashboard must establish and verify a specific guardian-child relationship, revoke access when that relationship ends, and test unrelated-account denial.
- Do not enable advertising, behavioral tracking, analytics integrations or third-party scripts without a documented privacy review. Verify actual frontend requests and hosting behavior before launch.
- The existing English speech helper selects a browser-provided English voice and sends educational text to speech synthesis. It does not select only `SpeechSynthesisVoice.localService` voices. Some devices may use a remote service. Do not send profile names, free-form personal text, passwords or account data to speech. Review the real device/provider behavior and decide on local-only speech or explicit opt-in before public release. No speech changes are made in V6C, to preserve existing educational audio.
- Shared devices: guest avatar choices can persist in localStorage. Review a guest-reset control and ensure account logout never exposes another player's saved progress. No new local storage keys are introduced by V6C.
- Logs: configure reverse proxy, application server, database, error reporting and hosting dashboards to omit request bodies, query values, cookies, authorization headers, password hashes, session keys and export contents. Avoid usernames and raw addresses in routine application logs where feasible. Restrict access to operational logs and set a justified retention period and deletion schedule. This patch does not change server logging or sanitize external infrastructure; those controls require deployment verification.
- Backups: restrict and encrypt access, document expiry and restoration procedures, and prevent restored deleted accounts from becoming active without reconciliation. Define backup expiry with the actual operator. No backup is deleted by the maintenance command.
- Publish a clear child-appropriate privacy notice and a verified guardian/contact route only after operator, purposes, retention, hosting providers and jurisdiction are established. Have qualified privacy counsel review the applicable requirements. This document is technical guidance, not a legal compliance certification.

## In-flight player requests (V8)

Activity completion, building upgrades, reward summaries, avatar updates and data export recheck the active player row under a database lock before accessing or modifying the relevant records. A stale authenticated request for a deleted or deactivated player receives HTTP 401. This narrows the deletion race; it does not establish guardian authorization or guarantee that concurrent authentication, session creation, all read-only requests or infrastructure logs are covered. Deletion remains disabled by default.


## Daily challenges

Daily challenge records store the local calendar day, three subject completion flags, awarded bonus coins and claim timestamp. Records are tied to the player account, included in the authenticated data export and cascade-deleted with that account. No additional personal attributes, activity timestamps or tracking services are collected. Historical completed challenges remain available for bonus claims. These records are subject to the same account retention and backup policy as other progress.


## Parent dashboard (development opt-in)

The parent API is disabled by default. `PARENT_DASHBOARD_ENABLED=true` enables read-only reporting to authenticated active non-staff accounts with an explicit guardian-child link. Links can only be provisioned or revoked by a trusted operator using `manage_guardian_link`; knowing an account name or ID is not authorization. `--verified` is an operator assertion, not identity verification performed by the software. Use synthetic accounts for the capstone demo. Do not enable this in a public child-facing environment until the actual verification, consent or other lawful basis, revocation and retention processes have been reviewed. No public linking endpoint is provided. Parent accounts use existing authentication and may still use normal game features with their own progress. A parent cannot change a child's progress through the reporting API.

When enabled, and only for players linked to at least one active non-staff guardian, accepted server-validated answer submissions increment daily per-area correct/incorrect aggregate counters. Invalid or locked requests do not count. Replays do count as practice. No raw answers, clickstream or time-spent tracking are added. Some workshop errors are handled entirely in the browser; the report therefore describes only server-validated submissions, not overall learning accuracy. Historical correct/incorrect counts are not reconstructed. Existing activity completions and daily challenges supply historical progress, including days without answer counters. The report returns only linked child username, identifier, dates and educational aggregates. No passwords, contact information or other users' data are returned. Account export includes the player's own counters and link metadata (counterparty ID, not the counterparty's educational data). Account deletion cascades linked relationships and the deleted account's own counters, preserving other accounts. Revoking a relationship immediately prevents new report requests; it cannot retract previously viewed data. Counters already collected remain subject to the reviewed retention policy and account deletion. No automatic guardian approval or legal compliance is claimed.

### Family linking

A signed-in player can issue a password-confirmed, random 144-bit pairing code valid for 15 minutes. Only its digest is stored; a redeemed code is erased and becomes a pending request valid for seven days. Pairing alone does not establish guardian authority and does not grant report access. An authorized superuser must independently verify authority before approving one request in Django Admin. Either participant can cancel a request or revoke an active relationship with their own password, including while reporting is disabled. Existing learning and reward data is unaffected by unlinking. Account deletion cascades to invitations and links. Export includes relationship metadata but never pairing code digests. The existing privacy cleanup command previews and removes expired invitations alongside expired sessions and authentication counters. No actual children should be enrolled until the operator has a verified consent, privacy, retention and access review process.
