---
title: UC-001 declareErrorCatalog()
description: "Specification of declareErrorCatalog: declare the errors of an application once, for the server and its clients."
---

## Use-case information

| Attribute | Value |
| --- | --- |
| Identifier | UC-001 |
| Primary actor | API developer |
| Goal | Declare the errors of an application once, for the server and its clients. |
| Precondition | The application needs errors with a code of its own. |
| Successful postcondition | A frozen catalog holds one factory for each code. Each factory creates its error and recognizes it. |
| Failure postcondition | A `TypeError` names the code with the invalid definition. No catalog exists. |
| Entry points | `defineErrors` |
| Requirement | [RF-001](../supplementary-specification.md#functional) |

## Specification diagram

![State diagram of declareErrorCatalog(): from the first turn to each result, with its 3 alternative flows](../../../../_assets/diagrams/uc-declare-error-catalog.svg)

[Open the PlantUML source](../../../../_assets/diagrams/sources/uc-declare-error-catalog.puml)

The thick line is the main flow. A dashed line ends in a failure or leads to one.

## Main flow

| Step | Actor | http-response-client |
| --- | --- | --- |
| 1 | Declares each code with a status, a message and optional members | Checks the status, the message and the guard of each definition |
| 2 | | Applies the problem type of the catalog to the definitions without their own |
| 3 | | Returns the frozen catalog, with one factory for each code |

## Alternative flows

| ID | Step | Condition | What happens | Ends |
| --- | --- | --- | --- | --- |
| A1 | 1 | The status is not an integer from 300 to 599 | Rejects the definition | Failure |
| A2 | 1 | The message is neither a text nor a function, or the guard is not a function | Rejects the definition | Failure |
| A3 | 1 | The parameter of a message function has a default value | Rejects the definition | Failure |

## Business rules

| ID | Rule |
| --- | --- |
| [RN-001](../supplementary-specification.md#business-rules) | The status of an error is an integer from 300 to 599. Any other value becomes 500, and is rejected in a catalog. |
| [RN-003](../supplementary-specification.md#business-rules) | The errors of a catalog are exposed whatever their status, unless one is created with `expose: false`. |
| [RN-011](../supplementary-specification.md#business-rules) | A factory fixes the code and the status of its errors, and recognizes an error by its code, its status and its params. |

## References

- [Error catalog](../../../guides/error-catalog.md)
- [Realization](../../software/use-case-realizations.md#uc-001): the code that carries it out
- [Tests](../../verification/traceability-matrix.md#uc-001): what checks each flow
