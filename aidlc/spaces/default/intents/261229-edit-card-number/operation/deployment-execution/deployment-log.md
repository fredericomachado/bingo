# Deployment Log

Editing a card's number is live at https://fredericomachado.github.io/bingo/, and the README is on GitHub.

| | |
|---|---|
| Commit | `f30bae4` "Let the card number be edited and add a README", on `main` |
| Replaced | `cb8732f`, the card scanning version |
| Workflow | "Test and publish", [run 52593015835](https://github.com/fredericomachado/bingo/actions/runs/52593015835) |
| Started | 2026-12-29 19:08:07 UTC |
| Finished | 2026-12-29 19:08:58 UTC (51 seconds) |
| Result | Install, tests, build, publish and the page check all succeeded |

The existing workflow, `.github/workflows/deploy.yml`, was used unchanged. There was no database to migrate. Saved cards keep the same format, so cards from the earlier version still open.

## Going back

1. Run `git revert f30bae4`, then `git push origin main`.
2. Wait for "Test and publish" to finish, then reload the app.

This removes the card number field, the README and the documents committed with them. Saved cards stay on the phone with the numbers they have. These steps have not been tried.
