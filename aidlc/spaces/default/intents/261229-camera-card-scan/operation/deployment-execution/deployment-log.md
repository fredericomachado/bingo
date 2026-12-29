# Deployment Log

Card scanning is live at https://fredericomachado.github.io/bingo/.

| | |
|---|---|
| Commit | `cb8732f` "Add card scanning with the phone camera", on `main` |
| Replaced | `92b34ab`, the first version |
| Workflow | "Test and publish", [run 52578539363](https://github.com/fredericomachado/bingo/actions/runs/52578539363) |
| Started | 2026-12-29 17:47:45 UTC |
| Finished | 2026-12-29 17:48:34 UTC (49 seconds) |
| Result | Install, tests, build, publish and the page check all succeeded |

The existing workflow, `.github/workflows/deploy.yml`, was used unchanged. There was no database to migrate. Saved cards keep the same format, so cards from the first version still open.

## Going back

1. Run `git revert cb8732f`, then `git push origin main`.
2. Wait for "Test and publish" to finish, then reload the app.

This removes scanning and the documents committed with it. Saved cards stay on the phone and work in the first version. These steps have not been tried.
