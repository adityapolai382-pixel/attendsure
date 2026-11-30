# Security

How data is protected at rest, in transit and at the API, and what an operator must configure. The threats these address are in [threat-model.md](threat-model.md).

## Database

### Append-only evidence

`attendance_events` is the record of what happened. Migration `drizzle/0001_append_only.sql` adds:

- `BEFORE UPDATE OR DELETE … FOR EACH ROW` and `BEFORE TRUNCATE … FOR EACH STATEMENT` triggers that raise `insufficient_privilege`;
- a `BEFORE INSERT` trigger that refuses a row whose `prev_hash` isn't the `hash` of event `seq − 1` in the same session (or the genesis hash for `seq = 1`);
- a `CHECK` that hashes are 64 lowercase hex characters and `seq ≥ 1`.

The application never needs to change an event, so these cost nothing in normal use. They turn "an admin quietly fixed a number" into a hard error, and the tests prove it (`tests/sessions.test.ts`).

For production, also run the app as a role that can't alter the schema:

```sql
CREATE ROLE upasthiti_app LOGIN PASSWORD '…';
GRANT CONNECT ON DATABASE upasthiti TO upasthiti_app;
GRANT USAGE ON SCHEMA public TO upasthiti_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO upasthiti_app;
REVOKE UPDATE, DELETE, TRUNCATE ON attendance_events FROM upasthiti_app;
-- migrations run as a separate owner role (AUTO_MIGRATE=false for the app)
```

Then even dropping the trigger requires credentials the application doesn't hold.

### Constraints instead of hope

Every "only one" rule is a unique index as well as a service check: one claim per student and per phone per session, one roll-call result per student per session, one active phone per student, one pending phone change, one open session per class. A race that slips past the service check fails at the database. See [ARCHITECTURE.md §3](../ARCHITECTURE.md#3-data-model).

### Secrets at rest

| Value | Stored as |
|---|---|
| Session cookie | SHA-256 of a 256-bit random token |
| Sign-in code | HMAC-SHA256 under an HKDF subkey (`mac:otp`), with the email bound in |
| Guardian link token | SHA-256 of an 18-byte random token |
| Guardian phone number | AES-256-GCM, associated data `guardian_phone:{studentId}`; only the last 4 digits in the clear |
| Teacher root key | AES-256-GCM, associated data `teacher_key:{teacherId}` |
| Seal private key | AES-256-GCM, associated data `server_key:{keyId}` |

All keys derive from one master key (`UPASTHITI_MASTER_KEY`, 32 random bytes) through HKDF-SHA256 with a distinct `info` per purpose, so compromising one derived key doesn't expose another. Binding ciphertexts to their row with associated data means copying an encrypted phone number onto another student's row makes it fail to decrypt rather than leak.

Production refuses to start an operation that needs the master key if it isn't set; development uses a fixed, clearly labelled insecure key and logs a warning.

### Personal data minimisation

- Event bodies contain opaque ids only. Names and phone numbers live in mutable tables and can be erased without breaking a single hash.
- Location is never collected, and the browser is told so (`Permissions-Policy: geolocation=()`).
- School mode never stores images. The optional headcount photo is an in-memory object URL that is revoked when the teacher finishes counting.
- No biometric data is processed anywhere.

## Authentication

- **Email one-time code.** 6 digits from a rejection-sampled CSPRNG, 10-minute expiry, 5 attempts per code, previous codes invalidated when a new one is issued. The response doesn't reveal whether an address has an account.
- **Sessions.** `__Host-upasthiti` cookie in production (`Secure`, `HttpOnly`, `SameSite=Lax`, `Path=/`, no `Domain`), 14-day sliding expiry written at most once an hour, server-side revocation on sign-out, expired rows cleaned up opportunistically.
- **Device keys** are a second, independent factor for attendance itself: signing in on a friend's phone doesn't let the friend sign claims for you.

## Authorization

Role checks happen in every route handler (`requireUser(...roles)`), and object-level checks in `access.ts` and the services:

| Action | Allowed |
|---|---|
| Open, close, roll call, school register | The teacher who owns the class/session |
| Read a sealed session, export its log | That teacher, a head of department of the same institution, an auditor |
| Decide appeals, approve phone changes | Head of department of the same institution (never the class teacher) |
| See or resolve parent disputes, run tamper checks, draw inspections | Auditor only |
| Submit a claim | The student, for themselves (student id comes from the session, not the request) |
| Confirm or dispute a month | Whoever holds the unguessable link |

A request for an object outside the caller's scope returns 404, not 403, so ids can't be probed.

## Transport and browser

- **Content-Security-Policy** with a fresh nonce per request and `'strict-dynamic'`; no inline scripts; `frame-ancestors 'none'`, `base-uri 'none'`, `object-src 'none'`, `form-action 'self'`, `upgrade-insecure-requests`.
- **CSRF**: middleware rejects state-changing `/api` requests with a foreign `Origin` or `Sec-Fetch-Site: cross-site`.
- **Headers**: HSTS (2 years, subdomains), `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin` (and `no-referrer` on parent links), `Cross-Origin-Opener-Policy: same-origin`, `Permissions-Policy` allowing only the camera, and `X-Powered-By` removed.
- **Input**: every body is parsed with a Zod schema; bodies over 256 KB are refused; errors return a fixed `{error: {code, message}}` shape without stack traces.

## Abuse limits

Fixed-window counters in Postgres (one atomic upsert per check), so they hold across serverless instances:

| Key | Limit |
|---|---|
| Sign-in code requests per IP | 30 per hour |
| Sign-in code requests per email | 5 per 15 min (relaxed for the shared demo accounts in demo mode) |
| Code verifications per email | 10 per 15 min, plus 5 attempts per code |
| Claims per student | 30 per minute |
| Phone change requests per student | 5 per day |
| Appeals per student | 10 per day |
| Parent link responses per IP | 20 per hour |

## Operator checklist

- [ ] `UPASTHITI_MASTER_KEY` set from `npm run keygen` and stored in a secret manager. Losing it makes encrypted fields unreadable.
- [ ] `DEMO_MODE` unset or `false`.
- [ ] `DATABASE_URL` uses TLS (`?sslmode=require`) and a least-privilege role as above.
- [ ] `CRON_SECRET` set; the scheduler sends it as `Authorization: Bearer …`.
- [ ] An email provider for sign-in codes and an SMS provider for guardian summaries (see `src/lib/server/notify.ts`).
- [ ] Publish the seal public key (`/api/keys`) somewhere independent, e.g. the district's website, so auditors don't have to trust the server for it.
