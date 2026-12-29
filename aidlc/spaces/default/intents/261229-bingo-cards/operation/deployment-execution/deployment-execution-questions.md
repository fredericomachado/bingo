# Deployment Execution Questions

Already settled: the tests and build pass, there is no database to migrate, and the app depends on no other service. As a first release for one user, it needs no deployment window.

## Q1. [Operations engineer] What is the address of the GitHub repository to publish from?

It must be public and empty, with **Settings > Pages > Source** set to **GitHub Actions**.

A. It is ready, and this is its address (write the address)
B. It is not ready yet
X. Other (please specify)

[Answer]: X. Use the existing `fredericomachado/bingo` repository and overwrite everything in it. It was private and held a 2025 starter project, so it still has to be made public.

## Q2. [Operations engineer] Which email address should appear on the commits?

Anyone can see it, because the repository is public.

A. GitHub's private `noreply` address (write the address from Settings > Emails)
B. The address already set in git on this Mac
X. Other (please specify)

[Answer]: A. `1445307+fredericomachado@users.noreply.github.com`. The person did not name an address; this one was proposed to them and they did not object.

## Q3. [Operations engineer] May the project be committed and pushed to `main` in that repository?

This makes the code and the `aidlc/` documents public, and publishes the app.

A. Yes, commit and push
B. No, not yet
X. Other (please specify)

[Answer]: A. Yes. In their words: "let's deploy it", then "let's use bingo repository you can overwirte everything we have there".
