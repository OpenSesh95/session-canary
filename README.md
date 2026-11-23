# session-canary

Session-health canary for the primed job-portal seats on gcp-worker. Repo: OpenSesh95/session-canary (private).

## What it checks
- **LinkedIn** — worker profile `/opt/worker/profiles/p38ac37896ca9` (the Hammerhead/Hail Mary seat).
- **Dice** — worker profile `/opt/worker/profiles/dice`.
- Each check is a FRESH persistent-context load of the signed-in surface (LinkedIn feed / Dice dashboard). In-window reads overstate state — a session can read signed-in in its own window and still bounce to login on a fresh load (measured 2026-11-16: re-prime read signed-in at 13:57 CT, fresh load bounced at 14:03 CT). The fresh load is the persistence test.
- States: ALIVE (signed-in surface loaded) · DEAD (login wall / password field / authwall) · UNKNOWN (neither signal) · ERROR (navigation failed) · NOT_PRIMED (no profile on the box).

## Cadence
- On-box cron on gcp-worker: every 4 hours (`17 */4 * * *`), one pass per portal, no retry loops — LinkedIn showed a 429 on 2026-11-16; the canary never hammers a portal.
- A Geneva-side reader (Automation Reliability desk) fetches the latest result over the tailnet (Tailscale Serve, broker pattern) on the same 4h rhythm and folds it into watchdog reporting.

## Failure behavior
- ALIVE = silent. No report, no message.
- DEAD / ERROR / NOT_PRIMED = exception the same reader run: to CoS + the Job Pipeline desk (the owning desk), naming the portal and the re-prime act. Detection only — the canary never re-primes, never logs in, never types a credential.
- Results: `/opt/worker/session-canary.log` (append-only) + `/opt/worker/session-canary-latest.json`, served read-only via Tailscale Serve :8792 from a loopback static server.

## Discipline
- Read-only against the seat, always. The production submission batches are never touched.
- Promotion: dev → test → cert → production per the enterprise protocol. Cert is the owner's tap on the TEST evidence; nothing arms before the tap.
- TEST evidence must include a forced stale-profile read proving the DEAD detection fires, not only ALIVE reads on healthy sessions.

## Records

The 2026-11-16 drift record was relocated out of this repo on 2026-11-23 (footprint audit correction): ops records live in the Ledger/desk record home, not in GitHub. The byte-identical file is held at the gate desk's record home for this repo.
