# Health Check Report

The live app is healthy, checked on 2026-12-29 just after publishing.

| Address under `/bingo/` | Status | Size |
|---|---|---|
| `/` | 200 | 819 bytes |
| `ocr/worker.min.js` | 200 | 111,307 bytes |
| `ocr/tesseract-core-relaxedsimd-lstm.wasm.js` | 200 | 3,905,767 bytes |
| `ocr/tesseract-core-simd-lstm.wasm.js` | 200 | 3,899,472 bytes |
| `ocr/tesseract-core-lstm.wasm.js` | 200 | 3,896,484 bytes |
| `ocr/eng.traineddata.gz` | 200 | 2,952,873 bytes |
| Both licence files in `ocr/` | 200 | 11,358 and 466 bytes |

- The page loads the new version's files, and the sizes in `ocr/` match the local build.
- No errors appeared in the page during a full scan, correction and save.
- The workflow's own check only confirms that the page opens. It would not notice a missing file in `ocr/`.
