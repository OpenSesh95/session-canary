# DRIFT RECORD — 2026-11-16

The on-box copy of session-canary.js drifted from the certified
repo copy. Detected by hash check during the RUN vs DOCUMENTED
audit (Reliability), the same day both copies were certified.

- On-box copy: 4,154 bytes, 111 lines, sha256 56ec8428…
  A variant implementation: separate check functions, indexOf
  tests. Deltas vs the repo copy: adds Messaging + Dashboard text
  signals · drops /checkpoint from the LinkedIn dead set · drops
  the /sign-in hyphen form for Dice · adds per-portal error detail
  to its output lines.
- Repo copy (certified, Wave 2026-11-16): 2,730 bytes, 80 lines,
  sha256 1ccd2b2c… — one PORTALS table, regex tests.

Resolution: the certified repo copy restores to the box, judged by
the hash; the canary TEST checks re-run on the restored copy. The
variant is preserved on the box as
`session-canary.js.drifted-20261116` (evidence, never edited). The
variant's added signals are a v0.2 proposal, not a restore blocker
— they enter through the normal flow if adopted.

The certified history (dev e24e18a · main c26bda2) is untouched;
this record is the drift's trace on the repo's face.
