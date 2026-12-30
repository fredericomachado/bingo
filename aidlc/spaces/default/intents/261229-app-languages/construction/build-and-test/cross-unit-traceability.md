# Requirement Coverage: App in Four Languages

**Verdict: pass.** All 16 requirements are built, and none is uncovered. This work has no separate Units; everything was built in Code Generation.

| ID | Built in |
|---|---|
| FR1.1 | `src/i18n/messages.ts` |
| FR1.2, FR1.5, NFR4 | `src/i18n/language.ts` |
| FR1.3, NFR5 | `src/components/LanguageMenu.tsx` |
| FR1.4, FR2.2, FR2.3 | `src/i18n/LanguageProvider.tsx` |
| FR2.1, NFR3 | `src/i18n/en.ts`, which the other three languages must match |
| FR2.4, FR2.5 | The four language files, checked by `src/i18n/messages.test.ts` |
| FR3.1 | `README.md` |
| NFR1 | `src/storage/storage.ts` |
| NFR2 | `src/styles.css` |

What was checked, and where, is in `build-and-test-summary.md`.
