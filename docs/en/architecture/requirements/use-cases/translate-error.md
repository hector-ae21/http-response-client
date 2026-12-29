---
title: UC-005 translateError()
description: "Specification of translateError: answer each error in a language that the caller accepts."
---

## Use-case information

| Attribute | Value |
| --- | --- |
| Identifier | UC-005 |
| Primary actor | API developer |
| Goal | Answer each error in a language that the caller accepts. |
| Precondition | The application has the texts of its errors in more than one language. |
| Successful postcondition | The detail or the title is in one of the available languages, and the response names that language. |
| Failure postcondition | The response keeps the original texts. |
| Entry points | `i18n/translator` |
| Requirement | [RF-005](../supplementary-specification.md#functional) |
| Extends | [`answerError()`](answer-error.md) |

## Specification diagram

![State diagram of translateError(): from the first turn to each result, with its 4 alternative flows](../../../../_assets/diagrams/uc-translate-error.svg)

[Open the PlantUML source](../../../../_assets/diagrams/sources/uc-translate-error.puml)

The thick line is the main flow. A dashed line ends in a failure or leads to one.

## Main flow

| Step | Actor | http-response-client |
| --- | --- | --- |
| 1 | Gives the texts of each language, and a fallback, to the `translate` option | Keeps them for every error answered |
| 2 | | When a request fails, chooses the available language that the caller prefers |
| 3 | | Looks up the texts by application code, then by status |
| 4 | | Puts the texts and their language in the response, and marks that it varies with the languages accepted |

## Alternative flows

| ID | Step | Condition | What happens | Ends |
| --- | --- | --- | --- | --- |
| A1 | 2 | None of the available languages is accepted | Uses the fallback language | Continues at step 3 |
| A2 | 3 | Neither the chosen language nor the fallback has a text | Keeps the original texts | Failure |
| A3 | 3 | The function of a text fails | Skips that text and tries the next one | Continues at step 3 |
| A4 | 3 | The error is hidden | Looks up the texts by status only, without params | Continues at step 4 |

## Business rules

| ID | Rule |
| --- | --- |
| [RN-004](../supplementary-specification.md#business-rules) | A hidden error sends the default message of its status, without details, params or extensions. Its code, type, title, instance and headers are always sent. |
| [RN-009](../supplementary-specification.md#business-rules) | An option that fails never stops the answer. |

## References

- [Translations](../../../guides/translations.md)
- [Realization](../../software/use-case-realizations.md#uc-005): the code that carries it out
- [Tests](../../verification/traceability-matrix.md#uc-005): what checks each flow
