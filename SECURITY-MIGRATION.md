# Afaq Firestore security migration

## Important: do not deploy this file as a drop-in replacement yet

This ruleset is a **lockdown baseline** based on the supplied rules and the current frontend archive. It intentionally denies direct client writes to wallet settlement, user balances, verification, staff audit records, certificates, and course administration. Several existing frontend flows still write those fields directly from browser JavaScript. Deploying before migrating those flows will cause some features to fail (which is safer than allowing client-controlled money or privilege changes).

## Findings confirmed in the current archive

- `js/modules/courses-system.js`, `js/modules/step3.js`, `js/modules/account-admin.js`, and `js/modules/pro-studios.js` contain direct browser writes to `users.balanceEGP` / `pendingBalanceEGP` and wallet request status/settlement fields.
- `js/app.js` creates user documents from the browser and includes role and balance defaults.
- `js/modules/account-admin.js` contains browser-side admin workflows that update verification, suspension, wallet approvals, refunds, and shipping states.
- `js/modules/live-classroom.js` writes session state, RTC peer documents, hands, and messages directly from the browser.
- `js/modules/step3-extra.js` uses `applications`, `chats`, and messages.
- The frontend references `entity_posts`, `entity_reviews`, and `courses`; those collections were not covered by the rules supplied in chat.
- The ZIP does not include `firestore.rules`, `storage.rules`, Firebase Functions source, Paymob webhook source, or Firebase project deployment configuration.

## Required backend work before production

1. Add trusted Cloud Functions / server endpoints for: creating payment intents, validating Paymob webhooks, crediting wallet balances, debiting balances, booking/cancel/refund settlement, trainer payouts, subscription purchases, certificate/shipping payment, verification, suspensions, staff management, and audit logging.
2. Use Firestore transactions in the backend. Enforce idempotency keys for payment webhooks and settlement requests. Never trust an amount, userId, status, or payment-success flag sent by the browser.
3. Change frontend code to call those functions. Remove direct writes to `balanceEGP`, `pendingBalanceEGP`, approval/status fields, verification flags, staff roles, and certificates.
4. Add explicit participant/owner fields to chat and live-session documents. Current data must be audited/migrated before relying on participant checks.
5. Review `storage.rules` separately; Firestore rules do not protect Cloud Storage objects.
6. Add emulator tests for unauthenticated access, cross-user reads/writes, self-role escalation, balance tampering, forged top-up confirmation, duplicate webhooks, unauthorized chat reads, and staff-role escalation.

## Compatibility notes

- User onboarding currently writes `role` from the browser. The rules allow a one-time role confirmation only while `roleConfirmed` is false. Do not treat that profile role as proof of trainer verification or payout entitlement.
- The rules intentionally make wallet request updates client-denied. Existing admin pages that approve/reject/settle requests must be migrated to backend functions.
- Course publishing/offline media management is staff-only in this baseline until a verified-trainer publishing workflow is implemented.
- Live room rules assume fields such as `trainerId`, `hostId`, `participants`, `userId`, and sender identifiers are present and correct. Verify actual document shapes and backfill before relying on them.
- `staff_roles` must store `active: true` explicitly. Missing `active` is not treated as active.
- Super-admin email check requires a verified Firebase Auth email. Prefer custom claims for production administrator identity after migrating staff provisioning.

## Deployment checklist

- [ ] Back up Firestore and export current rules.
- [ ] Build and deploy backend functions first.
- [ ] Update frontend to call backend functions for all privileged and financial operations.
- [ ] Test in Firebase Emulator Suite with a non-production dataset.
- [ ] Verify all existing user journeys (registration, job posting/applying, courses, booking, refunds, top-ups, withdrawals, live classes, chat, support, certificates, staff panel).
- [ ] Deploy rules to staging, then production only after tests pass.
