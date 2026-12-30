# Deployment Log

Visit counting is live at https://fredericomachado.github.io/bingo/, with measurement ID `G-7XB77JK91R`.

| | |
|---|---|
| Commit | `0b3f8fa` "Count visits and feature use with Google Analytics, after asking", on `main` |
| Replaced | `98320a6` |
| Workflow | "Test and publish", [run 52763964234](https://github.com/fredericomachado/bingo/actions/runs/52763964234) |
| Started | 2026-12-30 13:52:53 UTC |
| Finished | 2026-12-30 13:53:48 UTC (55 seconds) |
| Result | Tests, build, publish and the page check all succeeded |

The existing workflow, `.github/workflows/deploy.yml`, was used unchanged. There was no database to migrate. Saved cards keep the same format.

## Security

- The app now loads a script from Google, but only for visitors who accept. That script runs with full access to the page.
- The measurement ID is public by design. It gives no access to the Analytics data.

## Going back

- **Stop counting only:** empty `VITE_GA_MEASUREMENT_ID` in `.env.production`, commit and push to `main`. The banner and the privacy page go away, and nothing is sent. Cookies already set stay in visitors' browsers until they expire.
- **Remove it all:** run `git revert 0b3f8fa`, then `git push origin main`.

Wait for "Test and publish" to finish, then reload the app. These steps have not been tried on the live app.
