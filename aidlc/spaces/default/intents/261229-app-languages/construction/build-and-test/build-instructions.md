# Build Instructions: App in Four Languages

Run everything from the workspace root.

## Install

- Node 22.12 or later. This work adds no package and no setting.
- `npm install --cache node_modules/.npm-cache`

## Build

- `npm run build` runs the type check, then writes static files to `dist/`. A text missing in one language fails the type check.

## Check the build

With Google Chrome installed on macOS, this checks all four languages at 360 px wide. It takes a few seconds and exits 0 when every check passes:

```bash
node aidlc/spaces/default/intents/261229-app-languages/construction/build-and-test/language-check.mjs
```

It makes its own build with a made-up Google ID, and Chrome cannot reach the internet during the check. Add `live` at the end to check the published app instead; Google stays blocked, so the check is not counted as a visit.

## Common problems

- **`EACCES` from npm:** `~/.npm` has files owned by root. Use the `--cache` option above.
- **An older browser check fails on English words:** those checks expect English, and the app now follows the browser's language. Add `'--accept-lang=en-US'` to the Chrome options in the script.
