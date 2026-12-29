# Rollback Runbook: Bingo Cards

Owner and contact: the repository owner.

## When to roll back

- The app does not open, or shows an error.
- Cards that were there before the update are missing.
- Marks or winners are wrong.

Do not clear the browser's data while investigating. That deletes the cards.

## Undo the last update

1. Find the bad commit with `git log --oneline`.
2. Run `git revert <commit>`, then `git push`.
3. Wait for the **Test and publish** run to finish in the Actions tab.
4. Reload the app on the phone and check that it opens with its cards.

This keeps the history and runs the tests again.

## If the revert cannot be published

In the Actions tab, open the last good **Test and publish** run and choose **Re-run all jobs**. This publishes that older version again. GitHub only allows this for a limited time after a run. The next push to `main` replaces it, so still revert the bad commit.

## If the publish itself failed

The previous version stays live, so there is nothing to undo. Open the failed run to see which step stopped:

| Step that failed | What to do |
|---|---|
| Tests or build | Fix the code and push again |
| Publish | Check that **Settings > Pages > Source** is **GitHub Actions**, then re-run |
| Opening the page | Open the address yourself. If it works, re-run; if not, roll back |

## Take the app offline

In **Settings > Pages**, unpublish the site. Cards stay in the phone's browser and return when the app is published at the same address.
