---
title: Use-case realizations
description: Which functions of http-response-client carry out each use case, and in what order.
---

A specification says what a use case does. A realization shows which code does it. The links open the lines of version `3.1.0`, and the last column names the flows of the [specification](../requirements/use-cases/index.md). The four use cases in which several parts work together have a sequence diagram.

<a id="uc-001"></a>
## UC-001 `declareErrorCatalog()`

| Element | Code | Flows |
| --- | --- | --- |
| `defineErrors` | [`src/core/catalog.ts:97`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/catalog.ts#L97) | main |
| `check` | [`src/core/catalog.ts:17`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/catalog.ts#L17) | A1, A2, A3 |
| `createEntry` | [`src/core/catalog.ts:37`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/catalog.ts#L37) | main |

[Specification](../requirements/use-cases/declare-error-catalog.md)

<a id="uc-002"></a>
## UC-002 `throwError()`

| Element | Code | Flows |
| --- | --- | --- |
| `HttpError` | [`src/core/http-error.ts:48`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/http-error.ts#L48) | main, A1 |
| `toInit` | [`src/core/http-error.ts:27`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/http-error.ts#L27) | A2 |
| `createError` | [`src/core/create-error.ts:34`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/create-error.ts#L34) | main, A4 |
| `errorClass` | [`src/core/error-class.ts:12`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/error-class.ts#L12) | main |
| `describeMessage` | [`src/core/message.ts:10`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/message.ts#L10) | A3 |

[Specification](../requirements/use-cases/throw-error.md)

<a id="uc-003"></a>
## UC-003 `answerError()`

![Sequence diagram: renderWith converts the value, builds the problem document, reports to the operator and returns the response](../../../_assets/diagrams/realization-answer-error.svg)

[Open the PlantUML source](../../../_assets/diagrams/sources/realization-answer-error.puml)

The diagram uses the Node.js adapter. The others differ only in the first and the last message.

| Element | Code | Flows |
| --- | --- | --- |
| `renderWith` | [`src/core/render.ts:210`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/render.ts#L210) | main, A4 |
| `resolveError` | [`src/core/render.ts:45`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/render.ts#L45) | main, A4 |
| `toHttpError` | [`src/core/to-http-error.ts:78`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/to-http-error.ts#L78) | A1, A2 |
| `toProblem` | [`src/core/problem.ts:31`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/problem.ts#L31) | A3 |
| `write` | [`src/core/render.ts:143`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/render.ts#L143) | A5 |
| `respond` | [`src/node/respond.ts:18`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/node/respond.ts#L18) | A6 |
| `withErrors` | [`src/fetch/index.ts:50`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/fetch/index.ts#L50) | A7 |
| `notFoundHandler` | [`src/express/index.ts:39`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/express/index.ts#L39) | A8 |

[Specification](../requirements/use-cases/answer-error.md)

<a id="uc-004"></a>
## UC-004 `mapLibraryError()`

| Element | Code | Flows |
| --- | --- | --- |
| `prismaErrors` | [`src/prisma/index.ts:50`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/prisma/index.ts#L50) | main, A1, A2, A3, A4 |
| `schemaErrors` | [`src/validation/schema-errors.ts:29`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/validation/schema-errors.ts#L29) | main, A1 |
| `isPlainObject` | [`src/core/inspect.ts:51`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/inspect.ts#L51) | A1 |

[Specification](../requirements/use-cases/map-library-error.md)

<a id="uc-005"></a>
## UC-005 `translateError()`

| Element | Code | Flows |
| --- | --- | --- |
| `translator` | [`src/i18n/index.ts:48`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/i18n/index.ts#L48) | main, A1, A2, A4 |
| `textOf` | [`src/i18n/index.ts:15`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/i18n/index.ts#L15) | A3 |
| `chooseLanguage` | [`src/i18n/language.ts:37`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/i18n/language.ts#L37) | main, A1 |
| `translationOf` | [`src/core/render.ts:120`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/render.ts#L120) | A2, A4 |

[Specification](../requirements/use-cases/translate-error.md)

<a id="uc-006"></a>
## UC-006 `validateRequest()`

![Sequence diagram where validate runs a schema and returns the typed value or throws the error that lists the problems](../../../_assets/diagrams/realization-validate-request.svg)

[Open the PlantUML source](../../../_assets/diagrams/sources/realization-validate-request.puml)

| Element | Code | Flows |
| --- | --- | --- |
| `validate` | [`src/validation/index.ts:32`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/validation/index.ts#L32) | main, A4 |
| `validateSync` | [`src/validation/index.ts:49`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/validation/index.ts#L49) | main, A2 |
| `buildValidationError` | [`src/validation/error.ts:31`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/validation/error.ts#L31) | A1, A3 |
| `validationError` | [`src/validation/error.ts:57`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/validation/error.ts#L57) | A5 |
| `validationIssue` | [`src/core/validation-issue.ts:30`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/validation-issue.ts#L30) | A1 |

[Specification](../requirements/use-cases/validate-request.md)

<a id="uc-007"></a>
## UC-007 `forwardError()`

![Sequence diagram where forward converts an error that may not pass, and returns a clean copy of one that may](../../../_assets/diagrams/realization-forward-error.svg)

[Open the PlantUML source](../../../_assets/diagrams/sources/realization-forward-error.puml)

| Element | Code | Flows |
| --- | --- | --- |
| `forward` | [`src/core/forward.ts:26`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/forward.ts#L26) | main, A1, A2, A3 |
| `isListed` | [`src/core/forward.ts:8`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/forward.ts#L8) | A4 |
| `toHttpError` | [`src/core/to-http-error.ts:78`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/to-http-error.ts#L78) | A1, A2, A3, A4 |

[Specification](../requirements/use-cases/forward-error.md)

<a id="uc-008"></a>
## UC-008 `recoverError()`

![Sequence diagram where ensureOk returns a response below 400, or reads its body, creates the error of its status and throws it](../../../_assets/diagrams/realization-recover-error.svg)

[Open the PlantUML source](../../../_assets/diagrams/sources/realization-recover-error.puml)

| Element | Code | Flows |
| --- | --- | --- |
| `ensureOk` | [`src/client/index.ts:92`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/client/index.ts#L92) | main |
| `parseError` | [`src/client/index.ts:75`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/client/index.ts#L75) | main, A1 |
| `errorFromResponse` | [`src/client/index.ts:54`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/client/index.ts#L54) | main, A1 |
| `readBody` | [`src/client/body.ts:77`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/client/body.ts#L77) | A2, A3 |
| `readErrorBody` | [`src/client/parse.ts:87`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/client/parse.ts#L87) | main, A3 |
| `buildError` | [`src/client/index.ts:20`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/client/index.ts#L20) | main, A5 |
| `validationIssues` | [`src/validation/read.ts:12`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/validation/read.ts#L12) | A4 |

[Specification](../requirements/use-cases/recover-error.md)

<a id="uc-009"></a>
## UC-009 `describeErrorResponses()`

| Element | Code | Flows |
| --- | --- | --- |
| `errorResponses` | [`src/openapi/index.ts:72`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/openapi/index.ts#L72) | main, A1, A2, A5 |
| `describeMessage` | [`src/core/message.ts:10`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/message.ts#L10) | A3 |
| `isBodiless` | [`src/core/definitions.ts:15`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/definitions.ts#L15) | A5 |
| `problemSchema` | [`src/openapi/index.ts:20`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/openapi/index.ts#L20) | A4 |
| `components` | [`src/openapi/index.ts:57`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/openapi/index.ts#L57) | main |

[Specification](../requirements/use-cases/describe-error-responses.md)

<a id="uc-010"></a>
## UC-010 `testErrorResponse()`

| Element | Code | Flows |
| --- | --- | --- |
| `assertProblem` | [`src/testing/index.ts:107`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/testing/index.ts#L107) | main, A2, A3, A4 |
| `receive` | [`src/testing/index.ts:65`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/testing/index.ts#L65) | A1 |
| `readText` | [`src/testing/index.ts:52`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/testing/index.ts#L52) | A5 |
| `errorFromResponse` | [`src/client/index.ts:54`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/client/index.ts#L54) | main |

[Specification](../requirements/use-cases/test-error-response.md)
