# Reverse Engineering Timestamp

## Run Record

- Date: 2026-12-29T17:55:25Z
- Commit: bd599785d43cdcaf7cf2eb9dbf355d197085718b

## Scope of Analysis

```yaml
scope_version: 1
kind: partial
intent: edit-card-number
fingerprint: 5d61ff34dc601e291fd557761cc8c8ef4b0f64c3
analyzed:
  paths:
    - src/
    - package.json
    - index.html
    - vite.config.ts
    - .github/workflows/deploy.yml
  components:
    - App
    - CardEditor
    - CardScanner
    - CardList
    - CardGrid
    - MatchPanel
    - RulePicker
    - ConfirmDialog
    - Card Domain
    - Match Domain
    - Win Rules Domain
    - Card Reading
    - Storage
    - Reading Files Plugin
    - Publish Workflow
shallow:
  paths:
    - ./
    - package-lock.json
    - tsconfig.json
    - src/scan/fixtures/cards.json
```
