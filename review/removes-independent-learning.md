# Thirty investigations: independent learning and visible progress

## The change

Removes now has 30 lessons in six units of five. Each lesson begins with an ungraded first judgement, teaches through an annotated example and an alternative approach, then requires an investigation, three checked questions and a final reasoned response. A changed case and a reviewed learning record complete the lesson. First views and first attempts remain visible.

Eight interaction formats serve different purposes: sorting, claim audits, sequencing, response repair, decisions with consequences, budget allocation, assistant test benches and source tracing. The decision rooms accept several positions; their requirements concern inspected evidence and an explained judgement, not agreement with a prescribed ethical opinion. Each chosen policy meets a new situation for the pupil to address.

The existing optional explorations remain where they support the active lessons. The core estimate is 35–45 minutes; pupil observation should test that estimate and the reading load. Additional project pathways remain separate.

## The curriculum

| Unit | Five lessons, in order |
| --- | --- |
| Understand and question AI | 101 What can AI actually do?; 102 Prediction and evidence; 104 Who chooses what you see?; 135 How we talk about AI; 136 Should I use AI here? |
| Learn with AI | 106 Study partner; 107 Give AI a brief worth testing; 108 Notebook: summarise, question and verify; 109 Build revision that makes you think; 110 Better answers with feedback |
| Create, test and improve | 114 Data and charts; 115 Design to a brief; 116 Organisation and automation; 134 Agents and permissions; 139 Build and test a useful assistant |
| Investigate evidence | 119 Deepfakes; 121 Trace misinformation; 122 Investigate a claim; 127 Privacy; 138 Model documentation and testing |
| Make responsible decisions | 124 Access and who benefits; 125 Bias and subgroup results; 137 Environmental trade-offs; 128 Regulation and scope; 129 Ethics in action |
| Shape your digital future | 126 Work, skills and your next move; 130 Attention and wellbeing; 131 AI relationships; 140 Accessible redesign; 133 Your AI operating rules |

Ten earlier lesson slots are combined: 103 and 105 → 101; 123 → 104; 111 and 117 → 108; 112 → 109; 113 → 107; 118 → 139; 120 → 122; 132 → 126. The relevant concepts are taught in the receiving lesson rather than appended as another full deck. Old links redirect. Underlying earlier decks and browser work keys remain available for archival compatibility and backup.

The Passport selects 20 of these lessons. It includes Robot Headteacher in place of the retired traps lesson and uses four stages of five. Shared AEP slots reference the same canonical investigations. Three repeated AEP slots are retired with aliases (2 → 1, 12 → 9, 45 → 46), leaving 56 distinct AEP lessons, including the 40 specialist lessons. Completion remains separate by course.

## Progress and teacher review

`growth.html` provides five capability checks: evidence, learning, privacy/authority, ethical trade-offs and judgement. A starting snapshot preserves first answers and the number of lessons already completed. A fresh challenge opens after five completed lessons; a third set of cases opens seven days after that challenge. Attempts are immutable, with timestamps and a self-declaration of unaided work. The scenarios differ between phases.

The page reports supported choices separately by capability and phase. It does not claim that a short sample measures mastery, validates a grade or establishes a causal course effect. It also downloads a readable teacher review pack containing up to five completed examples, their first and final reasoning, and a rubric with separate evidence, checking and judgement criteria. A teacher can discuss a fresh example and annotate the pack for printing. Those edits are not automatically saved in the downloaded HTML file.

The whole review works locally, without server uploads or account requirements. Backup/restore includes the investigation and snapshot records through the existing explicit allowlist. Earlier completion records are archived; completing the updated activities is required for the new version. Earlier notes and evidence are retained.

## Shared Drive adaptations retained

The newer material still informs the consolidated course:

- [Study partner slides, 9 November](https://docs.google.com/presentation/d/12eubzGaQaVt0b1EeCEpHldHGFcNzOpb-Eq0LkZCVxIs): try, ask for one hint, check, explain.
- [Notebook introduction, 12 November](https://docs.google.com/presentation/d/199Tx8Azti-bd0gc9uebLTFPFmBkDD2sEbIsTrZd5KHA): Sources → Chat → Studio; inspect citations and use the resource.
- [Quizzing, 25 November](https://docs.google.com/presentation/d/1czohvmNt964ewgFt8t4nqhyFvLaR07JT2tw8Jq-e2qE): “Don’t steal the struggle”; attempt, inspect feedback, improve, apply.
- [Robot Headteacher, 3 December](https://docs.google.com/presentation/d/1S6rfQlUzbvhF4BiLsfIZwXnbAw8bTcLOszR0NgbjHwU) and [worksheet](https://docs.google.com/document/d/1Mr-vfrRmqi4l9dTbH-OxcGp6d2qXSIDCLteX_S9gLBU): challenge reasoning through questions while the pupil owns the verdict.

Pupils use supplied fictional material; access to these Drive files is not required. The older unit guide’s draft-policy reference was not imported.

## Verification

Run `node tests/removes-journey.cjs` for all 30 investigations, 90 checked questions, progression gates, immutable first views, evidence preservation, failed storage, the three review phases and the moderation pack. Run `tests/removes-journey-browser.cjs` against a local server for actual controls, all eight interaction formats, old links, shared courses, responsive rendering, downloaded records and offline use.

Existing curriculum, AEP, parent and evidence checks cover counts and shared-content compatibility. `tools/build-fluency-standalone.mjs` regenerates the 20-lesson downloadable Passport. The local standalone export includes lesson investigations and records; the separate learning-review page belongs to the hosted course.

Validation on 8 December 2026: the lesson browser sweep rendered 181 screens at desktop and phone widths; all eight investigation formats, redirects, progress gates, exports and offline routes passed. Shared AEP navigation and separate progress passed, as did work backup/restore and the existing teaching/reading checks. Thirty-three sampled accessibility checks across light, dark and high-contrast settings found no violations, with 320-pixel reflow at enlarged text. These checks establish software behaviour, not learning effectiveness; a pupil pilot should test clarity, workload and the usefulness of the evidence.
