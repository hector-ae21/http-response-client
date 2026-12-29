---
title: Use-case specifications
description: The ten use cases of http-response-client, each with its flows, its rules and its diagram.
nav: Specification catalog
---

Each page specifies one use case: who starts it, what has to be true before, each step, and every way in which it can end.

## Catalog

| ID | Use case | Primary actor | Goal |
| --- | --- | --- | --- |
| UC-001 | [`declareErrorCatalog()`](declare-error-catalog.md) | API developer | Declare the errors of an application once, for the server and its clients. |
| UC-002 | [`throwError()`](throw-error.md) | API developer | Describe a failed request with a status, a message and optional members. |
| UC-003 | [`answerError()`](answer-error.md) | API caller | Receive one documented response, whatever the application threw. |
| UC-004 | [`mapLibraryError()`](map-library-error.md) | API developer | Give the errors of a database client or a schema library a fitting status. |
| UC-005 | [`translateError()`](translate-error.md) | API developer | Answer each error in a language that the caller accepts. |
| UC-006 | [`validateRequest()`](validate-request.md) | API developer | Get typed request data, or an error that lists each problem. |
| UC-007 | [`forwardError()`](forward-error.md) | API developer | Pass an error of another service on to the own caller, without its private parts. |
| UC-008 | [`recoverError()`](recover-error.md) | Client developer | Turn a failed response back into the error that the server threw. |
| UC-009 | [`describeErrorResponses()`](describe-error-responses.md) | API developer | Document the error responses of an API in its OpenAPI document. |
| UC-010 | [`testErrorResponse()`](test-error-response.md) | API developer | Check in a test that a response is the expected problem. |

Two use cases extend `answerError()`, because they change an answer that exists without them: `mapLibraryError()` and `translateError()`. `testErrorResponse()` includes `recoverError()`, because it reads the error of the response that it checks.

<a id="how-to-read"></a>
## How to read a specification

| Section | What you find there |
| --- | --- |
| Use-case information | The actor, the goal, the conditions and the functions that start it |
| Specification diagram | The same flows as states, from the first turn to each result |
| Main flow | What the actor and the library do when nothing goes another way |
| Alternative flows | Each other condition, the step where it appears and how it ends |
| Business rules | The rules that the use case has to respect |
