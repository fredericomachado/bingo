# Build Instructions: Scan a Card with the Camera

Run everything from the workspace root.

## Install

- Node 22.12 or later. No environment variables or services are needed.
- `npm install --cache node_modules/.npm-cache`

## Build

- `npm run build` runs the type check, then writes static files to `dist/`.

## Check the build

- The command exits 0, and `dist/ocr/` holds the worker, three engine files, the trained data and two licence files (about 15 MB together; one phone downloads about 7 MB).
- With Google Chrome installed on macOS, this scans cards in the build through a simulated camera. It takes about 10 seconds and exits 0 when every check passes:

```bash
node aidlc/spaces/default/intents/261229-camera-card-scan/construction/build-and-test/scan-check.mjs
```

## Common problems

- **`EACCES` from npm:** `~/.npm` has files owned by root. Use the `--cache` option above.
- **"The files that read scanned cards could not be published":** a package is missing or changed. Install again; after an update of `tesseract.js`, check the file names in `vite.config.ts`.
- **The camera does not open on a phone at a local address:** browsers need HTTPS for the camera. Use the published site.
