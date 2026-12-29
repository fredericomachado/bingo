# Build Instructions: Editable Card Number and README

Run everything from the workspace root.

## Install

- Node 22.12 or later. No environment variables or services are needed. This work adds no package.
- `npm install --cache node_modules/.npm-cache`

## Build

- `npm run build` runs the type check, then writes static files to `dist/`.

## Check the build

With Google Chrome installed on macOS, this checks card numbers in the build. It takes a few seconds and exits 0 when every check passes:

```bash
node aidlc/spaces/default/intents/261229-edit-card-number/construction/build-and-test/card-number-check.mjs
```

Add an address, such as `https://name.github.io`, to check a published app instead.

## Common problems

- **`EACCES` from npm:** `~/.npm` has files owned by root. Use the `--cache` option above.
