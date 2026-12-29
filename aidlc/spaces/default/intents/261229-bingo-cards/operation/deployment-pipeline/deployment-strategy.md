# Deployment Strategy: Bingo Cards

## Decision

Every push to `main` that passes the tests replaces the live app (Q1). There is one environment, the live website.

| Topic | Choice | Why |
|---|---|---|
| Rollout | Replace the whole site at once | It is a few static files with no server |
| Test environment | None; `npm run preview` on this Mac | One user, and tests run before every publish |
| Approval before publishing | None beyond pushing to `main` | You chose automatic publishing. A required approval can be added later on the `github-pages` environment |
| Feature flags | None | Nothing to switch on gradually |

## Alternatives rejected

- **Netlify by hand:** simpler to start, but tests would not run before each update.
- **AWS:** needs an account and more setup, with no benefit for a small static site.

## Protecting saved cards

- Cards belong to the web address. After a change of GitHub user name or repository owner, or a move to a custom domain, the app starts with no cards.
- Renaming only the repository keeps the cards, because browsers store data per domain, not per page. For the same reason, other GitHub Pages sites under the same user name can read this app's data.
- An update must keep reading data saved under `bingo-cards:v1`. An older version that meets data it cannot read starts empty and keeps a copy.

## Is it working?

- The workflow opens the published page after every publish.
- Then check on the phone that the app opens and the existing cards are still there.
