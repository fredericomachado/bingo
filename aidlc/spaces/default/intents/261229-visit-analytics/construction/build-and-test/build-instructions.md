# Build Instructions: Visit Analytics

Run everything from the workspace root.

## Install

- Node 22.12 or later. This work adds no package.
- `npm install --cache node_modules/.npm-cache`

## Setting

- `VITE_GA_MEASUREMENT_ID` in `.env.production` is Google Analytics' measurement ID, which starts with "G-". It is public. While it is empty, the app asks visitors nothing and counts nothing.
- A variable with the same name in the terminal wins over the file.

## Build

- `npm run build` runs the type check, then writes static files to `dist/`.

## Check the build

With Google Chrome installed on macOS, this checks the banner, the privacy page and the counting. It takes a few seconds and exits 0 when every check passes:

```bash
node aidlc/spaces/default/intents/261229-visit-analytics/construction/build-and-test/visit-check.mjs
```

It makes its own build with a made-up ID, and Chrome cannot reach the internet during the check. Its last check needs a `dist/` built **without** an ID, so it fails once a real ID is in `.env.production`. For that check only, build with `VITE_GA_MEASUREMENT_ID= npm run build`, and run `npm run build` again afterwards.

## Common problems

- **`EACCES` from npm:** `~/.npm` has files owned by root. Use the `--cache` option above.
- **No banner on your computer:** this is intended. Only the published address asks and counts.
