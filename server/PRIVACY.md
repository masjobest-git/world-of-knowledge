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
- Design verified account deletion, related-record removal, session revocation, backup expiry, and recovery safeguards. Do not enable destructive self-service account deletion without a reviewed authorization and confirmation flow.
- Establish actual retention periods and automated deletion of expired sessions and rate counters; review server logs, backups, access control, hosting processors and TLS. See DEPLOYMENT.md. No retention duration for personal data is asserted here.
- Review shared-device guest storage and speech voice behavior, and verify the absence of unapproved tracking on the real hosting setup.
- Verify export authorization, CSRF, throttling, and cross-account isolation in the final QA.
