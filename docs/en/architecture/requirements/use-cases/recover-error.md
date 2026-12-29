---
title: UC-008 recoverError()
description: "Specification of recoverError: turn a failed response back into the error that the server threw."
---

## Use-case information

| Attribute | Value |
| --- | --- |
| Identifier | UC-008 |
| Primary actor | Client developer |
| Goal | Turn a failed response back into the error that the server threw. |
| Precondition | A response arrived. For `errorFromResponse`, its body was already read. |
| Successful postcondition | An error of the class of the status, with the response in `remote`. `ensureOk` throws it; the other functions return it. |
| Failure postcondition | The body tells nothing: the error has only its status and the default message. |
| Entry points | `client/ensureOk`, `client/parseError`, `client/errorFromResponse`, `validation/validationIssues`, `isHttpError` |
| Requirement | [RF-008](../supplementary-specification.md#functional) |

## Specification diagram

![State diagram of recoverError(): from the first turn to each result, with its 5 alternative flows](../../../../_assets/diagrams/uc-recover-error.svg)

[Open the PlantUML source](../../../../_assets/diagrams/sources/uc-recover-error.puml)

The thick line is the main flow. A dashed line ends in a failure or leads to one.

## Main flow

| Step | Actor | http-response-client |
| --- | --- | --- |
| 1 | Gives the response | Checks that the status is 400 or above |
| 2 | | Reads the body up to the limit |
| 3 | | Reads the members it knows from the body, and checks the type of each one |
| 4 | | Creates the error by the status of the response, whatever the body says, and keeps the response with it |
| 5 | Recognizes the error with its catalog, its class or its status | Compares the code, the status and the params |

## Alternative flows

| ID | Step | Condition | What happens | Ends |
| --- | --- | --- | --- | --- |
| A1 | 1 | The status is below 400 | Gives no error and leaves the body unread | Success |
| A2 | 2 | The body is larger than the limit, 1 MiB by default | Cuts it, cancels the rest and does not interpret it | Continues at step 4 |
| A3 | 2 | The body was already read, fails or has an unknown shape | Uses the default message of the status | Continues at step 4 |
| A4 | 5 | The error lists validation problems | `validationIssues` gives those with a text and a pointer | Success |
| A5 | 4 | The status is above 599 | Creates a hidden `HttpError` of status 500, without the class of a status; `remote` keeps the status received | Continues at step 5 |

## Business rules

| ID | Rule |
| --- | --- |
| [RN-011](../supplementary-specification.md#business-rules) | A factory fixes the code and the status of its errors, and recognizes an error by its code, its status and its params. |
| [RN-012](../supplementary-specification.md#business-rules) | The client takes the status from the response, never from its body. |
| [RN-013](../supplementary-specification.md#business-rules) | The client reads a body up to a limit, 1 MiB by default. |
| [RN-016](../supplementary-specification.md#business-rules) | The client drops the names that could alter a prototype, and anything nested deeper than 64 levels. |

## References

- [Recovery on the client](../../behavior/recovery-on-the-client.md)
- [Client](../../../reference/client.md)
- [Realization](../../software/use-case-realizations.md#uc-008): the code that carries it out
- [Tests](../../verification/traceability-matrix.md#uc-008): what checks each flow
