# Deployment Execution Questions

Already settled: the build and all 139 tests pass, there is no database to migrate, and the app depends on no other service. The live version is from commit `cb8732f`, and the same workflow publishes this one. With one user, no deployment window is needed.

## Q1. [Operations engineer] May the card number change and the README be committed and pushed to `main`, which publishes them?

This updates the live app at https://fredericomachado.github.io/bingo/ if the tests pass on GitHub. It also makes the README, the new code and this work's `aidlc/` documents public.

A. Yes, commit, push and publish
B. No, not yet
X. Other (please specify)

[Answer]: A. Yes, commit, push and publish
