# Deployment Execution Questions

Already settled: the build, all 226 tests and all browser checks pass. There is no database to migrate and no new setting or service. The live version is from commit `0b3f8fa`, and the same workflow publishes this one. No deployment window is needed.

## Q1. [Release engineer] May the four languages be committed and pushed to `main`, which publishes them?

This updates the live app at https://fredericomachado.github.io/bingo/ if the tests pass on GitHub. It also makes the new code, the README line and this work's `aidlc/` documents public. No fluent speaker has read the translations yet.

A. Yes, publish, and include the visit analytics release notes left uncommitted by the other chat
B. Yes, publish the languages only
C. No, wait until someone has read the translations
X. Other (please specify)

[Answer]: A. Yes, publish, and include the visit analytics release notes
