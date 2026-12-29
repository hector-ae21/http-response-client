---
title: UC-007 forwardError()
description: "Specification of forwardError: pass an error of another service on to the own caller, without its private parts."
---

## Use-case information

| Attribute | Value |
| --- | --- |
| Identifier | UC-007 |
| Primary actor | API developer |
| Goal | Pass an error of another service on to the own caller, without its private parts. |
| Precondition | The application called another service and has its error, normally from [`recoverError()`](recover-error.md). |
| Successful postcondition | A new error with the same status and public members. Of the other response it keeps only when to retry. |
| Failure postcondition | An error that is answered as a hidden 502, or as any other thrown value. |
| Entry points | `forward` |
| Requirement | [RF-007](../supplementary-specification.md#functional) |

## Specification diagram

![State diagram of forwardError(): from the first turn to each result, with its 4 alternative flows](../../../../_assets/diagrams/uc-forward-error.svg)

[Open the PlantUML source](../../../../_assets/diagrams/sources/uc-forward-error.puml)

The thick line is the main flow. A dashed line ends in a failure or leads to one.

## Main flow

| Step | Actor | http-response-client |
| --- | --- | --- |
| 1 | Gives the caught error, and optionally the list of what may pass | Checks that it came from the response of another service |
| 2 | | Checks that its status is 4xx and may pass |
| 3 | Throws the error returned | Returns a copy, with the received error as cause |

## Alternative flows

| ID | Step | Condition | What happens | Ends |
| --- | --- | --- | --- | --- |
| A1 | 1 | The value did not come from another service | Converts it as any thrown value | Failure |
| A2 | 2 | The status is not 4xx | Returns a hidden 502 | Failure |
| A3 | 2 | The status is 401 or 407 and no list is given | Returns a hidden 502, as the rejected credentials are those of this service | Failure |
| A4 | 2 | A list is given and the error is not in it | Returns a hidden 502 | Failure |

## Business rules

| ID | Rule |
| --- | --- |
| [RN-006](../supplementary-specification.md#business-rules) | An error read from another service is answered as a hidden 502, unless it is forwarded. |
| [RN-007](../supplementary-specification.md#business-rules) | Only 4xx errors are forwarded; 401 and 407 only when listed. Of the headers received, only the time to wait is kept. |

## References

- [Forwarding between services](../../../guides/forwarding.md)
- [Realization](../../software/use-case-realizations.md#uc-007): the code that carries it out
- [Tests](../../verification/traceability-matrix.md#uc-007): what checks each flow
