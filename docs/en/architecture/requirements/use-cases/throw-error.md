---
title: UC-002 throwError()
description: "Specification of throwError: describe a failed request with a status, a message and optional members."
---

## Use-case information

| Attribute | Value |
| --- | --- |
| Identifier | UC-002 |
| Primary actor | API developer |
| Goal | Describe a failed request with a status, a message and optional members. |
| Precondition | A request cannot be fulfilled. |
| Successful postcondition | An `HttpError` travels to the handler of the framework. See [`answerError()`](answer-error.md). |
| Failure postcondition | None: the construction always gives an error, corrected when its values are not valid. |
| Entry points | `createError`, `HttpError`, and one class for each status, such as `NotFound` |
| Requirement | [RF-002](../supplementary-specification.md#functional) |

## Specification diagram

![State diagram of throwError(): from the first turn to each result, with its 4 alternative flows](../../../../_assets/diagrams/uc-throw-error.svg)

[Open the PlantUML source](../../../../_assets/diagrams/sources/uc-throw-error.puml)

The thick line is the main flow. A dashed line ends in a failure or leads to one.

## Main flow

| Step | Actor | http-response-client |
| --- | --- | --- |
| 1 | Creates the error with a factory of the catalog, the class of a status or a status code | Reads the message and the options |
| 2 | | Sets the status, the name, the message, the headers and whether the error is exposed |
| 3 | Throws the error | Leaves it to the application |

## Alternative flows

| ID | Step | Condition | What happens | Ends |
| --- | --- | --- | --- | --- |
| A1 | 2 | The status is not an integer from 300 to 599 | Uses 500 | Continues at step 2 |
| A2 | 1 | An Error is given where the options or the params go | Keeps it as the cause and reads nothing else of it | Continues at step 2 |
| A3 | 2 | The message function of a definition fails or gives no text | Uses the default message of the status | Continues at step 3 |
| A4 | 2 | The status has no class, such as 306 | Creates a plain `HttpError` | Continues at step 3 |

## Business rules

| ID | Rule |
| --- | --- |
| [RN-001](../supplementary-specification.md#business-rules) | The status of an error is an integer from 300 to 599. Any other value becomes 500, and is rejected in a catalog. |
| [RN-002](../supplementary-specification.md#business-rules) | An error is exposed by default when its status is below 500. |
| [RN-003](../supplementary-specification.md#business-rules) | The errors of a catalog are exposed whatever their status, unless one is created with `expose: false`. |

## References

- [First error](../../../getting-started/first-error.md)
- [Errors](../../../reference/errors.md)
- [Realization](../../software/use-case-realizations.md#uc-002): the code that carries it out
- [Tests](../../verification/traceability-matrix.md#uc-002): what checks each flow
