# Build Instructions: Bingo Cards

Run everything from the workspace root.

## Install

- Node 22.12 or later. No environment variables or services are needed.
- `npm install --cache node_modules/.npm-cache`

## Build

- `npm run build` runs the type check, then writes static files to `dist/`.

## Check the build

- The command ends with "built in" and exits 0, and `dist/index.html` exists.
- `npm run preview` serves the build locally.
- With Google Chrome installed on macOS, this drives the build at phone size and exits 0 when every check passes:

```bash
node aidlc/spaces/default/intents/261229-bingo-cards/construction/build-and-test/browser-check.mjs
```

## Common problems

- **`EACCES` from npm:** `~/.npm` has files owned by root. Use the `--cache` option above.
- **Port 4179 is in use:** the browser check needs it. Stop whatever is using it and run the check again.
