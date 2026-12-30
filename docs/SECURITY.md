# Security — session-canary

## 🎯 TL;DR

The canary observes sessions; it must never become a way into them.

## 🛡️ Rules

- **Read-only, always.** No login attempts, no credential typing, no interaction with submission workflows.
- **Detection only.** A dead session is reported for a human to fix; the canary never re-primes a profile.
- **Gentle cadence.** One pass per portal per run, hours apart; rate-limit signals are respected by checking less, never by retrying harder.
- **Local results.** Logs and latest-result files stay on the host and its private network.
