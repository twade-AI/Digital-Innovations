# Removes independent learning update

The 40-lesson course now uses a connected investigation in each lesson. Pupils read the explanation and example, complete two guided decisions, save one response, tackle a changed case and review the resulting learning record. The course retains its 38 model activities and two videos as optional explorations. Longer unit projects have their own optional time estimates.

## Completion and saved work

- All 40 lessons have three tailored checks: 120 in total, with feedback and retries. Numeric questions check calculations; decision questions explain each option.
- Later stages remain locked until the preceding required work is complete. Forward navigation, keyboard/swipe handlers, slide links, direct evidence URLs and the completion function use the same requirements.
- A short written response is required alongside the checked decisions. Its length check establishes that a response exists; it does not grade the reasoning.
- Completion requires a reviewed, saved learning record. XP is awarded once. The record preserves first attempts and corrections.
- The exact stage and work resume after closing or reloading. Backup/restore includes the new records. A download is available before completion as well as afterwards.
- Earlier completion records are archived when the new route is loaded. Earlier notes and evidence are preserved; the course explains why the updated checks need completing.
- Shared Passport and AEP lessons use the same canonical practice and evidence. Course completion remains separate. The Passport still contains 20 lessons.

## Content and presentation

The revised explanations and worked examples remain. Each lesson has a tailored fictional case, two guided checks, one coherent task and a transfer question. Source cards and further reading remain available. Four new explanatory visuals cover ratios, medal measures, source chains and subgroup results.

The lesson navigator names the stages. Progress measures learning actions rather than slide position. Optional explorations and longer projects are labelled. The core estimate is 25–35 minutes and should be checked in a pupil trial.

Older chatbot, energy and fairness activities now distinguish simulations and assumptions from established results. In particular, prompt context is distinguished from training, energy comparisons use explicit scenario inputs, and proposed fairness interventions require evaluation.

## Material adapted from the shared Drive

Reviewed 8 December 2026. Six existing canonical lessons were strengthened; no lessons were added. Classroom pairing and Classroom-file dependencies were replaced with independent instructions and supplied practice sources. Live tool practice is optional, with on-screen alternatives. The current task rules remain authoritative; the older unit guide's draft-policy reference was not imported.

| Existing lesson | Adaptation | Teaching source |
| --- | --- | --- |
| 106 · AI as a study partner | Try, ask for one hint, check both ratio and total, then explain without AI. | [Study partner slides, updated 9 November](https://docs.google.com/presentation/d/12eubzGaQaVt0b1EeCEpHldHGFcNzOpb-Eq0LkZCVxIs) |
| 108 · Summarising | Select a source in Notebook, retain the limitation, open the cited passage and write a summary independently. | [Notebook introduction, updated 12 November](https://docs.google.com/presentation/d/199Tx8Azti-bd0gc9uebLTFPFmBkDD2sEbIsTrZd5KHA) |
| 109 · Quizzing | “Don't steal the struggle”: build a small quiz, inspect plausible distractors, verify two answers, improve one feature and attempt a fresh question. | [Quizzing slides, updated 25 November](https://docs.google.com/presentation/d/1czohvmNt964ewgFt8t4nqhyFvLaR07JT2tw8Jq-e2qE) |
| 110 · Better answers with feedback | Robot Headteacher replaces the lunch-queue case in the active journey. A three-question coach challenges reasoning; the pupil owns the verdict. The transfer case adds a hearing and appeal. | [Revised lesson, updated 3 December](https://docs.google.com/presentation/d/1S6rfQlUzbvhF4BiLsfIZwXnbAw8bTcLOszR0NgbjHwU) and [pupil worksheet](https://docs.google.com/document/d/1Mr-vfrRmqi4l9dTbH-OxcGp6d2qXSIDCLteX_S9gLBU) |
| 112 · Revision toolkit | Make one small resource in Studio, attempt it, check an answer and plan a realistic return. | [Notebook teacher plan](https://docs.google.com/document/d/1rUMuvI1gnIq7-gDf6MIQMpXYTiro5tTEJ78z06R-Utc) |
| 117 · Sources and citations | Sources → Chat → Studio; deliberate source selection, passage-level checking, web-source evaluation and use of the generated resource. | [Notebook introduction](https://docs.google.com/presentation/d/199Tx8Azti-bd0gc9uebLTFPFmBkDD2sEbIsTrZd5KHA) and [teacher plan](https://docs.google.com/document/d/1rUMuvI1gnIq7-gDf6MIQMpXYTiro5tTEJ78z06R-Utc) |

The older lunch-queue deck remains in the underlying legacy source for archival compatibility; the active 110 journey replaces its teaching, case, checks and source cards. Source links here document provenance, and are not required for pupil access. No claims from the unreviewed MIT PDF were imported. The separate Climate Innovation pathway is unchanged.

## Validation

Run from the repository root with a local HTTP server:

```sh
node tests/removes-journey.cjs
COURSE_URL=http://127.0.0.1:3000 CHROMIUM_PATH=/usr/bin/chromium node tests/removes-journey-browser.cjs
node tools/build-fluency-standalone.mjs
```

The dedicated browser regression covers completion bypasses, incorrect-answer feedback, the response requirement, exact resumption, first attempts, XP, Passport/AEP sharing, portfolio evidence, standalone export and offline use. It renders all 240 route screens at 1440 and 390 pixels. Additional existing browser suites cover AEP sequence, earlier notes, backup/restore, teaching guidance and project routes.

Targeted accessibility checks covered the new practice screens in light, dark and high-contrast settings, plus a 320-pixel layout. These are browser and automated checks; a pupil trial remains the test of clarity, workload and learning value.

The pull-request workflow runs the completion/content tests and checks that the generated Passport export matches its source.
