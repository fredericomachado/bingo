# Publishing Setup: Bingo Cards

`.github/workflows/deploy.yml` publishes the app to GitHub Pages on every push to `main`. It can also be started by hand from the repository's Actions tab.

## What it does

1. Installs the exact library versions in `package-lock.json`.
2. Runs all tests, then the type check and build. If anything fails, it stops and the live app stays as it was.
3. Publishes only the `dist` folder as the website.
4. Opens the published address and checks that it serves the app's page.

## Setup, once

1. Add `node_modules/` and `dist/` to `.gitignore`.
2. Create the git repository on this Mac with a `main` branch, and commit.
3. Create an empty **public** repository on GitHub, with no README or licence.
4. In that repository, open **Settings > Pages** and set **Source** to **GitHub Actions**. Do this before the first push, or the first publish fails.
5. Connect this project to it and push `main`.

## Address

`https://<GitHub user name>.github.io/<repository name>/`

The build uses relative paths, so any repository name works.

## Security

- The app needs no passwords, keys or secrets, and the workflow stores none.
- The build job can only read the repository. Only the publish job can change the website.
- A public repository shows everyone the source code, the `aidlc/` documents (including your requests and approvals) and the `.claude/` setup.
- Every commit shows its author's name and email address. GitHub offers a private `noreply` address in **Settings > Emails**; set it in git before the first commit to keep the real one private.
- Card data is never published. It stays in each phone's browser.
