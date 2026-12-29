# Smoke Test Results

22 of 22 checks passed on the live app on 2026-12-29, in Chrome 159 on a Mac at 360 px wide, with a simulated camera.

To repeat, from the project folder:

```
node aidlc/spaces/default/intents/261229-camera-card-scan/construction/build-and-test/scan-check.mjs https://fredericomachado.github.io
```

| Checked on the live app | Result |
|---|---|
| Three test cards: clean, coloured, crooked | 24 of 24 numbers right on each |
| Time from taking the picture to seeing the numbers | 363 to 387 ms |
| Unsure square is yellow, can be changed, and saves | Passed |
| Refused camera is explained, and typing still works | Passed |
| Camera turns off after the picture and on cancel | Passed |
| Only the cards are stored, and only the app's own site is contacted | Passed |
| Screens fit 360 px, controls at least 44 px high | Passed |

## Not checked yet

These need a person with a phone and a paper card:

- Scanning in Safari on an iPhone and in Chrome on Android.
- The 10-second limit on a phone. The first scan downloads about 7 MB.
- How well real cards are read. The test cards are generated pictures.

Failed downloads and the reading engines for older phones were checked before publishing, not on the live app.
