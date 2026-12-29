---
title: UC-009 describeErrorResponses()
description: "Specification of describeErrorResponses: document the error responses of an API in its OpenAPI document."
---

## Use-case information

| Attribute | Value |
| --- | --- |
| Identifier | UC-009 |
| Primary actor | API developer |
| Goal | Document the error responses of an API in its OpenAPI document. |
| Precondition | The application has a catalog. See [`declareErrorCatalog()`](declare-error-catalog.md). |
| Successful postcondition | One response for each status, with one example for each code, for OpenAPI 3.0 or 3.1. |
| Failure postcondition | None found in the code: a message that cannot be built is replaced by the default one. |
| Entry points | `openapi/errorResponses`, `openapi/problemSchema`, `openapi/components` |
| Requirement | [RF-009](../supplementary-specification.md#functional) |

## Specification diagram

![State diagram of describeErrorResponses(): from the first turn to each result, with its 5 alternative flows](../../../../_assets/diagrams/uc-describe-error-responses.svg)

[Open the PlantUML source](../../../../_assets/diagrams/sources/uc-describe-error-responses.puml)

The thick line is the main flow. A dashed line ends in a failure or leads to one.

## Main flow

| Step | Actor | http-response-client |
| --- | --- | --- |
| 1 | Gives the catalog, or some of its entries | Groups the entries by status |
| 2 | | Writes one example for each code, with its message, title and type |
| 3 | Adds the responses, and the shared schema when it is referenced, to its document | Returns the responses |

## Alternative flows

| ID | Step | Condition | What happens | Ends |
| --- | --- | --- | --- | --- |
| A1 | 2 | The message is built from params and no example params are given | Uses the default message of the status | Continues at step 2 |
| A2 | 2 | The validation option is set | Adds the response of a failed validation, under 422 or 400 | Continues at step 3 |
| A3 | 2 | The message function fails with the example params, or gives no text | Uses the default message of the status | Continues at step 2 |
| A4 | 1 | The document is of OpenAPI 3.0 | Writes the examples of the schema in the form of that version | Continues at step 2 |
| A5 | 2 | The status has no body: 304 | Documents the response with an empty content and no example | Continues at step 2 |

## Business rules

| ID | Rule |
| --- | --- |
| [RN-010](../supplementary-specification.md#business-rules) | A 304 response has no body, and is documented without content. |
| [RN-011](../supplementary-specification.md#business-rules) | A factory fixes the code and the status of its errors, and recognizes an error by its code, its status and its params. |

## References

- [OpenAPI](../../../guides/openapi.md)
- [Realization](../../software/use-case-realizations.md#uc-009): the code that carries it out
- [Tests](../../verification/traceability-matrix.md#uc-009): what checks each flow
