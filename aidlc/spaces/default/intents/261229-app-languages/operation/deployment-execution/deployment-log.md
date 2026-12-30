# Deployment Log

The app is live in English, Brazilian Portuguese, Spanish and French at https://fredericomachado.github.io/bingo/.

| | |
|---|---|
| Commit | `4d54871` "Offer the app in English, Portuguese, Spanish and French", on `main` |
| Replaced | `0b3f8fa` |
| Workflow | "Test and publish", [run 52796900162](https://github.com/fredericomachado/bingo/actions/runs/52796900162) |
| Started | 2026-12-30 16:56:48 UTC |
| Finished | 2026-12-30 16:57:33 UTC (45 seconds) |
| Result | Tests, build, publish and the page check all succeeded |

The existing workflow, `.github/workflows/deploy.yml`, was used unchanged. There was no database to migrate. Saved cards keep the same format.

## Going back

Run `git revert 4d54871`, then `git push origin main`. Wait for "Test and publish" to finish, then reload the app. Cards stay; the saved language is ignored. The revert also removes the visit analytics release notes, which are in the same commit. These steps have not been tried on the live app.
