# Session Canary

A read-only health check for signed-in browser sessions: every few hours it fresh-loads each portal in its saved browser profile and records whether the session is still alive — detection only, never a login attempt.

## 🎯 TL;DR

- **Fresh load is the test.** A session can look signed-in inside its own window and still bounce to a login wall on a fresh load. The canary always fresh-loads, so it measures persistence, not appearance.
- **Five honest states.** `ALIVE`, `DEAD` (login wall), `UNKNOWN` (neither signal), `ERROR` (navigation failed), `NOT_PRIMED` (no saved profile on the host).
- **One careful pass.** No retry loops; a rate-limit response from a portal is respected by simply checking less often.
- **Silent when healthy.** Results append to a log and a latest-result file; only a non-alive state needs a human.

Status: public repo. The checker landed in November 2026 and runs on a schedule on the worker host.

## 🧭 What it does and why

Saved browser sessions expire quietly, and the failure is usually discovered at the worst moment — when something tries to use the session. A canary that checks on a rhythm turns that surprise into a routine re-sign-in, and its read-only discipline means the check itself can never disturb the session it measures.

## 🏗️ Architecture

A scheduled run of `session-canary.js` fresh-loads each entry in its `PORTALS` list from that portal's saved browser profile, classifies the page into one of five states, and writes a log line plus a latest-result JSON; a separate systemd unit serves the published results on localhost.

```mermaid
flowchart TD
    CRON["scheduler<br/>every 4 hours"] --> JS["session-canary.js<br/>loop over PORTALS"]
    JS --> P{"profile dir<br/>exists?"}
    P -->|no| NP["NOT_PRIMED"]
    P -->|yes| L["chromium.launchPersistentContext<br/>headless, saved profile"]
    L --> G["page.goto portal URL<br/>https only, no retries"]
    G -->|exception| ER["ERROR"]
    G --> C{"classify page"}
    C -->|"password field or login URL"| DEAD["DEAD"]
    C -->|"alive text or expected URL"| AL["ALIVE"]
    C -->|neither| UN["UNKNOWN"]
    NP & ER & DEAD & AL & UN --> LOG[("session-canary.log<br/>CANARY lines, append-only")]
    NP & ER & DEAD & AL & UN --> LAT[("session-canary-latest.json")]
    SRV["canary-pub.service<br/>python http.server :8793 on localhost"] -->|serves| PUB[("canary-pub directory")]
```

- `session-canary.js` — `PORTALS` list, `check()` classifier, log and latest-result writes
- `canary-pub.service` — static server for the published result directory (how results are copied into it lives outside this repo)

## ▶️ Where it runs

On the worker host that holds the saved browser profiles, under cron, using a headless browser. A small static server publishes the latest result on the local network for a reader to pick up. The checker never types a credential, never logs in, and never touches any submission workflow.

## 🧪 Worked example (synthetic)

One pass over two portals, with made-up results, writes lines like:

```text
CANARY portal-a ALIVE url=https://example.com/feed/ title=Feed
CANARY portal-b DEAD url=https://example.com/login title=Sign in
```

and a latest-result file naming each portal's state with a timestamp. `portal-b` reading `DEAD` is the signal for a human to re-sign-in that profile; the canary itself does nothing further.

## 🗂️ Folder map

```text
session-canary.js   the checker
canary-pub.service  systemd unit publishing the latest result
docs/               architecture, deployment, security notes
```

## 🚀 Run and test

```bash
node session-canary.js
```

Running it requires the saved profiles and the browser automation library on the host; there is no test suite — verification is a forced stale-profile read proving `DEAD` detection fires, not only `ALIVE` reads on healthy sessions.

## 📜 Version history

- **2026-11-16** — Checker and README land; fresh-load persistence behavior measured the same day.
- **2026-11-17** — Result-publishing service added.
- **2026-11-20** — Repo structure aligned to the standard skeleton.
- **2026-11-23** — Operations records moved out of the repo; code and docs remain.
- **2026-12-16** — Documentation standardized: this README, the `docs/` guides, and core repo files.

## 📄 License

Apache-2.0 — see `LICENSE`. Copyright (c) 2026 Saurabh Seshabhattar.
