# Architecture — session-canary

## 🎯 TL;DR

One script, one pass, five states. The design center is the fresh load: persistence is what is being measured, so the check must not reuse a warm window.

## 🧩 Parts

- **`session-canary.js`** — for each configured portal, opens the saved browser profile in a fresh persistent context, loads the signed-in surface, and classifies the result from the URL, page title, visible password fields, and expected page text.
- **Outputs** — one line per portal to stdout and an append-only log, plus a latest-result JSON file with a timestamp.
- **`canary-pub.service`** — a loopback static server publishing the latest result for a reader on the local network.

## 🔁 Flow

Scheduler fires → fresh-load each profile → classify → append log, write latest → reader reports only non-alive states.
