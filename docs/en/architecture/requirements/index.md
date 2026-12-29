---
title: Requirements
description: What http-response-client does, for whom, and where each requirement is described.
nav: Requirements overview
---

These pages say what the package does for the people and programs that use it, apart from how it is built.

| Page | Question it answers |
| --- | --- |
| [Vision and scope](vision.md) | Which problem it solves, and what it leaves out |
| [Glossary](glossary.md) | What each term means |
| [Actors and use cases](actors-and-use-cases.md) | Who does what with it |
| [Use-case specifications](use-cases/index.md) | What happens in each use case, step by step |
| [Supplementary specification](supplementary-specification.md) | Which requirements and rules hold in several of them |

<a id="version"></a>
## Version described

They describe the released version `3.1.0`.

<a id="names"></a>
## Names and identifiers

| Form | Meaning |
| --- | --- |
| `UC-003` | A use case. Its name, such as `answerError()`, is a label and not a function of the package |
| `A1` | An alternative flow of a use case |
| `RF-001`, `RNF-001` | A functional requirement and a quality requirement |
| `RN-001` | A business rule |
| `client/ensureOk` | The export `ensureOk` of `http-response-client/client`. A name without a path is an export of the root |
