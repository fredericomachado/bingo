# Reverse Engineering Timestamp

## Run Record

- Date: 2026-12-29T20:01:26Z
- Commit: 98320a6bff0bd537653ffd7b6367dac17191dc50
- Breadth: full rescan. Every hand-written file was read in full. `package-lock.json` was only searched for versions, and the four compressed test pictures (`src/scan/fixtures/*.pgm.gz`) were not opened. No test, build or program was run.
- Merged with the notes saved by `visit-analytics` (2026-12-29T19:58:19Z, same commit). Its facts about the browser check scripts and earlier requirements were carried over without opening those records again.

## Scope of Analysis

```yaml
scope_version: 1
kind: full
intent: app-languages
fingerprint: 7c209f6a154ee73b39790a5a4559ecdd4adb49bc
analyzed:
  paths:
    - ./
  components:
    - Page Shell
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
    - package-lock.json
```
