---
title: UC-004 mapLibraryError()
description: "Specification of mapLibraryError: give the errors of a database client or a schema library a fitting status."
---

## Use-case information

| Attribute | Value |
| --- | --- |
| Identifier | UC-004 |
| Primary actor | API developer |
| Goal | Give the errors of a database client or a schema library a fitting status. |
| Precondition | The mapper is given to the `map` option of an adapter. |
| Successful postcondition | The error is answered with a status and an application code, and nothing of the database is sent. |
| Failure postcondition | The mapper does not recognise the value: [`answerError()`](answer-error.md) converts it as any other. |
| Entry points | `prisma/prismaErrors`, `validation/schemaErrors` |
| Requirement | [RF-004](../supplementary-specification.md#functional) |
| Extends | [`answerError()`](answer-error.md) |

## Specification diagram

![State diagram of mapLibraryError(): from the first turn to each result, with its 4 alternative flows](../../../../_assets/diagrams/uc-map-library-error.svg)

[Open the PlantUML source](../../../../_assets/diagrams/sources/uc-map-library-error.puml)

The thick line is the main flow. A dashed line ends in a failure or leads to one.

## Main flow

| Step | Actor | http-response-client |
| --- | --- | --- |
| 1 | Adds `prismaErrors` or `schemaErrors` to the `map` option | Keeps it among the mappers of the handler |
| 2 | Runs code in which the library throws | Recognizes the error by its class, name and members |
| 3 | | Finds the status and the application code of the error |
| 4 | | Creates the error, with the original as cause, and continues with the answer |

## Alternative flows

| ID | Step | Condition | What happens | Ends |
| --- | --- | --- | --- | --- |
| A1 | 2 | The value is not an error of the library, or is a plain object | Returns nothing, so that the next conversion applies | Failure |
| A2 | 3 | The code of the database client has no mapping | Returns nothing, which ends as a hidden 500 | Failure |
| A3 | 3 | The application gave its own error for that code | Uses that error | Success |
| A4 | 3 | The database client cannot start | Uses 503 with the code `DATABASE_UNAVAILABLE`, whatever its own code, unless A3 applies | Continues at step 4 |

## Business rules

| ID | Rule |
| --- | --- |
| [RN-005](../supplementary-specification.md#business-rules) | A value that is not recognized as an HTTP error is answered as a hidden 500. A status property alone is not trusted. |
| [RN-014](../supplementary-specification.md#business-rules) | A validation error is a 422, or a 400 when asked. It lists up to 100 problems by default, with texts of up to 500 characters. |

<a id="prisma-statuses"></a>
## Statuses of Prisma Client

| Codes | Status | Application code |
| --- | --- | --- |
| P2001, P2015, P2018, P2025 | 404 | `RECORD_NOT_FOUND` |
| P2002 | 409 | `UNIQUE_CONSTRAINT` |
| P2003 | 409 | `FOREIGN_KEY_CONSTRAINT` |
| P2014 | 409 | `RELATION_CONSTRAINT` |
| P2034 | 409 | `WRITE_CONFLICT` |
| P2000, P2006, P2011, P2012, P2019, P2020 | 400 | `INVALID_VALUE` |
| P1001, P1002, P1008, P1017, P2024, P2037 | 503 | `DATABASE_UNAVAILABLE` |

Source: [`src/prisma/index.ts:12`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/prisma/index.ts#L12).

## References

- [Databases](../../../guides/databases.md)
- [Validation](../../../guides/validation.md)
- [Realization](../../software/use-case-realizations.md#uc-004): the code that carries it out
- [Tests](../../verification/traceability-matrix.md#uc-004): what checks each flow
