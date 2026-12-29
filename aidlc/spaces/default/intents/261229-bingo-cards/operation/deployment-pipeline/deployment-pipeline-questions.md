# Deployment Pipeline Questions

The app is static files with no server, so staged rollouts, feature flags and separate test environments are not needed. One decision is left, and it settles the rest.

## Q1. [Operations engineer] How should the app get online so your phone can open it?

This was left open in the requirements. It decides which account you need, how updates are published and how a bad update is undone.

A. Netlify, by hand: build the app and drag the `dist` folder onto their website. Needs a free Netlify account, and no git
B. GitHub Pages, automatic: every push to GitHub runs the tests and publishes the app. Needs a GitHub account and git. On a free account the repository, including the `aidlc/` documents, must be public
C. AWS (S3 and CloudFront): needs an AWS account with credentials, and may have running costs
D. Not online yet: use it on your own Wi-Fi from this Mac, and skip deployment for now
X. Other (please specify)

[Answer]: B
