# Deployment Execution Questions

Already settled: the build and 112 tests pass, there is no database to migrate, and the app depends on no other service. The first version is live from commit `92b34ab`, and the same workflow publishes this one. With one user, no deployment window is needed.

## Q1. [Operations engineer] May the scanning feature be committed and pushed to `main`, which publishes it?

This updates the live app at https://fredericomachado.github.io/bingo/ if the tests pass on GitHub. It also makes the new code and this work's `aidlc/` documents public. Scanning on a phone and with a real card can only be checked after this.

A. Yes, commit, push and publish
B. No, not yet
X. Other (please specify)

[Answer]: A. Yes, commit, push and publish
