# Component Inventory

File sizes and each component's visible text are in [code-structure.md](code-structure.md); contracts are in [api-documentation.md](api-documentation.md).

## Page Shell

- **Source**: `index.html`, `src/main.tsx`
- **Responsibility**: the one HTML page, with its fixed title and language; loads the script and styles and mounts the app, once per page load
- **Depends on**: App
- **Used by**: the browser; the publish check looks for its `root` element

## App

- **Source**: `src/App.tsx`
- **Responsibility**: holds the app state and current screen, calls the domain, asks for confirmation, saves, shows load and save problems, restores focus
- **Depends on**: CardEditor, CardList, MatchPanel, RulePicker, ConfirmDialog, Match Domain, Storage
- **Used by**: Page Shell

## CardEditor

- **Source**: `src/components/CardEditor.tsx`
- **Responsibility**: type or change a card's number; type, scan or change its 24 squares; show wrong and unsure entries
- **Depends on**: Card Domain, CardScanner
- **Used by**: App

## CardScanner

- **Source**: `src/components/CardScanner.tsx`
- **Responsibility**: show the camera, take the picture, hand over the numbers read, explain problems
- **Depends on**: Card Reading, Card Domain
- **Used by**: CardEditor

## CardList

- **Source**: `src/components/CardList.tsx`
- **Responsibility**: list cards with winners first, each under its number; Add, Edit and Delete, disabled during a match
- **Depends on**: CardGrid
- **Used by**: App

## CardGrid

- **Source**: `src/components/CardGrid.tsx`
- **Responsibility**: show one card read-only, with marked and winning squares
- **Depends on**: Card Domain, Win Rules Domain
- **Used by**: CardList

## MatchPanel

- **Source**: `src/components/MatchPanel.tsx`
- **Responsibility**: show the way to win, enter and remove drawn numbers, announce winners by card number, start a new match
- **Depends on**: Card Domain, Win Rules Domain
- **Used by**: App

## RulePicker

- **Source**: `src/components/RulePicker.tsx`
- **Responsibility**: choose the way to win, draw a shape, set a number of hits
- **Depends on**: Card Domain, Win Rules Domain
- **Used by**: App

## ConfirmDialog

- **Source**: `src/components/ConfirmDialog.tsx`
- **Responsibility**: ask before something is lost. App gives it the title, message and confirm label; "Cancel" is its own
- **Depends on**: nothing in the project
- **Used by**: App

## Card Domain

- **Source**: `src/domain/card.ts`, `src/domain/types.ts`
- **Responsibility**: card layout, column letters, square names, reading typed numbers, checking a card's squares
- **Depends on**: nothing
- **Used by**: Match Domain, Win Rules Domain, Card Reading, Storage, CardEditor, CardScanner, CardGrid, MatchPanel, RulePicker

## Match Domain

- **Source**: `src/domain/match.ts`
- **Responsibility**: every change to the state, checking and suggesting card numbers, the match lock, winners, refusal sentences
- **Depends on**: Card Domain, Win Rules Domain
- **Used by**: App, Storage

## Win Rules Domain

- **Source**: `src/domain/rules.ts`
- **Responsibility**: winning patterns, rule checks and names
- **Depends on**: Card Domain
- **Used by**: Match Domain, Storage, CardGrid, MatchPanel, RulePicker

## Card Reading

- **Source**: `src/scan/camera.ts`, `src/scan/picture.ts`, `src/scan/reader.ts`, `src/scan/result.ts`
- **Responsibility**: turn a camera picture of a card into 24 numbers and the squares to check
- **Depends on**: Card Domain, Tesseract.js, the camera, the published reading files
- **Used by**: CardScanner

## Storage

- **Source**: `src/storage/storage.ts`
- **Responsibility**: load, check and save the state; keep unreadable data; word the load and save problems
- **Depends on**: Card Domain, Match Domain, Win Rules Domain, `localStorage`
- **Used by**: App

## Reading Files Plugin

- **Source**: `vite.config.ts`
- **Responsibility**: serve the reading files in development and publish them under `ocr/` in the build
- **Depends on**: the installed `tesseract.js`, `tesseract.js-core` and `@tesseract.js-data/eng` packages
- **Used by**: `npm run dev`, `npm run build`

## Publish Workflow

- **Source**: `.github/workflows/deploy.yml`
- **Responsibility**: test, build, publish to GitHub Pages, check that the page opens
- **Depends on**: the npm scripts in `package.json`
