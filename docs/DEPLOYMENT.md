# Deployment — session-canary

## 🎯 TL;DR

Runs on the worker host that holds the saved profiles; the profiles are the deployment. Cron every four hours, one pass per portal, no retries. Results publish through the loopback static server in `canary-pub.service`, read over the private network on the same rhythm. No environment variables are read; portal profiles and output paths are constants in the script. Verification before trusting a change: a forced stale-profile read must produce `DEAD`.
