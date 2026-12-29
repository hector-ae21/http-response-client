---
title: Matriz de trazabilidad
description: Cada caso de uso de http-response-client con su requisito, su código y las pruebas que comprueban sus flujos.
---

Esta página relaciona cada caso de uso con su código y sus pruebas, en la versión `3.1.0`. Cada función y cada clase que exporta el paquete pertenece a un caso de uso.

<a id="code"></a>
## Código de cada caso de uso

| Caso de uso | Requisito | Ficheros |
| --- | --- | --- |
| [UC-001](../requirements/use-cases/declare-error-catalog.md) | [RF-001](../requirements/supplementary-specification.md#functional) | [`src/core/catalog.ts`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/catalog.ts), [`src/types/catalog.ts`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/types/catalog.ts), [`src/types/object-params.ts`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/types/object-params.ts) |
| [UC-002](../requirements/use-cases/throw-error.md) | [RF-002](../requirements/supplementary-specification.md#functional) | [`src/core/http-error.ts`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/http-error.ts), [`src/core/create-error.ts`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/create-error.ts), [`src/core/client-errors.ts`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/client-errors.ts), [`src/core/server-errors.ts`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/server-errors.ts), [`src/core/redirect-errors.ts`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/redirect-errors.ts), [`src/core/definitions.ts`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/definitions.ts), [`src/core/catalog.ts`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/catalog.ts), [`src/core/message.ts`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/message.ts) |
| [UC-003](../requirements/use-cases/answer-error.md) | [RF-003](../requirements/supplementary-specification.md#functional) | [`src/core/render.ts`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/render.ts), [`src/core/to-http-error.ts`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/to-http-error.ts), [`src/core/problem.ts`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/problem.ts), [`src/core/headers.ts`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/headers.ts), [`src/core/request-id.ts`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/request-id.ts), [`src/node/write.ts`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/node/write.ts), [`src/fastify/reply.ts`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/fastify/reply.ts), [`src/fetch/response.ts`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/fetch/response.ts) |
| [UC-004](../requirements/use-cases/map-library-error.md) | [RF-004](../requirements/supplementary-specification.md#functional) | [`src/prisma/index.ts`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/prisma/index.ts), [`src/validation/schema-errors.ts`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/validation/schema-errors.ts), [`src/core/render.ts`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/render.ts) |
| [UC-005](../requirements/use-cases/translate-error.md) | [RF-005](../requirements/supplementary-specification.md#functional) | [`src/i18n/index.ts`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/i18n/index.ts), [`src/i18n/language.ts`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/i18n/language.ts), [`src/core/render.ts`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/render.ts) |
| [UC-006](../requirements/use-cases/validate-request.md) | [RF-006](../requirements/supplementary-specification.md#functional) | [`src/validation/index.ts`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/validation/index.ts), [`src/validation/error.ts`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/validation/error.ts), [`src/core/validation-issue.ts`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/validation-issue.ts), [`src/core/pointer.ts`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/pointer.ts) |
| [UC-007](../requirements/use-cases/forward-error.md) | [RF-007](../requirements/supplementary-specification.md#functional) | [`src/core/forward.ts`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/forward.ts), [`src/core/to-http-error.ts`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/to-http-error.ts) |
| [UC-008](../requirements/use-cases/recover-error.md) | [RF-008](../requirements/supplementary-specification.md#functional) | [`src/client/index.ts`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/client/index.ts), [`src/client/body.ts`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/client/body.ts), [`src/client/headers.ts`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/client/headers.ts), [`src/client/parse.ts`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/client/parse.ts), [`src/core/catalog.ts`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/catalog.ts), [`src/core/http-error.ts`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/http-error.ts), [`src/validation/read.ts`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/validation/read.ts) |
| [UC-009](../requirements/use-cases/describe-error-responses.md) | [RF-009](../requirements/supplementary-specification.md#functional) | [`src/openapi/index.ts`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/openapi/index.ts), [`src/core/message.ts`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/message.ts), [`src/core/definitions.ts`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/definitions.ts) |
| [UC-010](../requirements/use-cases/test-error-response.md) | [RF-010](../requirements/supplementary-specification.md#functional) | [`src/testing/index.ts`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/testing/index.ts) |

<a id="tests"></a>
## Pruebas de cada caso de uso

Los nombres son los de las pruebas. Los casos del contrato se ejecutan contra todos los adaptadores. Las comprobaciones de la pull request de la versión `3.1.0` pasaron en Node.js 20, 22 y 24.

<a id="uc-001"></a>
### UC-001 `declareErrorCatalog()`

| Flujo o regla | Prueba | Dónde |
| --- | --- | --- |
| A1, A2, A3 | "rejects invalid definitions when they are declared" | [`test/catalog.test.mjs:127`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/catalog.test.mjs#L127) |
| principal | "can be enumerated" | [`test/catalog.test.mjs:186`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/catalog.test.mjs#L186) |
| RN-011 | "recognises an error by code, status and params" | [`test/catalog.test.mjs:141`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/catalog.test.mjs#L141) |
| RN-003 | "exposes the errors whatever their status" | [`test/catalog.test.mjs:74`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/catalog.test.mjs#L74) |

<a id="uc-002"></a>
### UC-002 `throwError()`

| Flujo o regla | Prueba | Dónde |
| --- | --- | --- |
| principal | "builds errors from the base class and createError" | [`test/core.test.mjs:80`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/core.test.mjs#L80) |
| A1 | "turns an invalid status into 500" | [`test/core.test.mjs:132`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/core.test.mjs#L132) |
| A2 | "takes an Error given as options for the cause, without its message" | [`test/core.test.mjs:102`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/core.test.mjs#L102) |
| A2 | "takes an Error given as params as the cause" | [`test/catalog.test.mjs:110`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/catalog.test.mjs#L110) |
| A3 | "falls back to the default message when the message function fails" | [`test/catalog.test.mjs:104`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/catalog.test.mjs#L104) |
| A4 | "creates an HttpError for a status without a class" | [`test/client.test.mjs:274`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/client.test.mjs#L274) |
| RN-002 | "exposes errors below 500 only by default" | [`test/core.test.mjs:209`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/core.test.mjs#L209) |

<a id="uc-003"></a>
### UC-003 `answerError()`

| Flujo o regla | Prueba | Dónde |
| --- | --- | --- |
| principal | "renders the problem format by default" | [`test/core.test.mjs:473`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/core.test.mjs#L473) |
| A1 | "does not trust the status of other values" | [`test/core.test.mjs:416`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/core.test.mjs#L416) |
| A2 | "answers 502 for the error of another service" | [`test/contract/cases.mjs:355`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/contract/cases.mjs#L355) |
| A3 | "hides a server error" | [`test/contract/cases.mjs:303`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/contract/cases.mjs#L303) |
| A4, RN-009 | "never throws while rendering" | [`test/core.test.mjs:578`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/core.test.mjs#L578) |
| A5, RN-010 | "answers 304 without a body" | [`test/contract/cases.mjs:337`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/contract/cases.mjs#L337) |
| A5, RN-010 | "sends no body for a 304 in any format" | [`test/core.test.mjs:667`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/core.test.mjs#L667) |
| A6 | "destroys the connection when the response has started" | [`test/node.test.mjs:57`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/node.test.mjs#L57) |
| A6 | "passes on an error when the response has started" | [`test/express.test.mjs:126`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/express.test.mjs#L126) |
| A7 | "returns a thrown response" | [`test/fetch.test.mjs:41`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/fetch.test.mjs#L41) |
| A7 | "throws a redirect again" | [`test/sveltekit.test.mjs:40`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/sveltekit.test.mjs#L40) |
| A8 | "answers a request that matches no route" | [`test/contract/cases.mjs:383`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/contract/cases.mjs#L383) |
| RN-008 | "drops unsafe headers and encodes the location" | [`test/core.test.mjs:635`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/core.test.mjs#L635) |
| RN-015 | "is ignored when it is not a short visible text or the function fails" | [`test/request-id.test.mjs:48`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/request-id.test.mjs#L48) |

<a id="uc-004"></a>
### UC-004 `mapLibraryError()`

| Flujo o regla | Prueba | Dónde |
| --- | --- | --- |
| principal | "answers each status and application code" | [`test/prisma.test.mjs:27`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/prisma.test.mjs#L27) |
| principal | "maps the error that each schema library throws" | [`test/validation.test.mjs:147`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/validation.test.mjs#L147) |
| A1 | "ignores plain objects" | [`test/prisma.test.mjs:71`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/prisma.test.mjs#L71) |
| A2 | "leaves other errors to the hidden 500" | [`test/prisma.test.mjs:53`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/prisma.test.mjs#L53) |
| A3 | "takes the error of a code from the options" | [`test/prisma.test.mjs:87`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/prisma.test.mjs#L87) |
| A4 | "answers 503 when the client cannot start" | [`test/prisma.test.mjs:41`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/prisma.test.mjs#L41) |

<a id="uc-005"></a>
### UC-005 `translateError()`

| Flujo o regla | Prueba | Dónde |
| --- | --- | --- |
| principal | "follows the quality values" | [`test/i18n.test.mjs:62`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/i18n.test.mjs#L62) |
| principal, A1 | "looks up the code before the status, then the fallback language" | [`test/i18n.test.mjs:103`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/i18n.test.mjs#L103) |
| A2 | "keeps the text without a translation" | [`test/i18n.test.mjs:112`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/i18n.test.mjs#L112) |
| A3 | "falls back when a function fails" | [`test/i18n.test.mjs:154`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/i18n.test.mjs#L154) |
| A4 | "gives nothing of a hidden error to the functions" | [`test/i18n.test.mjs:120`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/i18n.test.mjs#L120) |

<a id="uc-006"></a>
### UC-006 `validateRequest()`

| Flujo o regla | Prueba | Dónde |
| --- | --- | --- |
| principal, A1 | "gives the value of each library, or the issues" | [`test/validation.test.mjs:42`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/validation.test.mjs#L42) |
| A2 | "fails on an asynchronous schema when synchronous" | [`test/validation.test.mjs:83`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/validation.test.mjs#L83) |
| A3, RN-014 | "lists 100 issues, or the maximum given" | [`test/validation.test.mjs:122`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/validation.test.mjs#L122) |
| A4 | "rejects what a schema throws" | [`test/validation.test.mjs:75`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/validation.test.mjs#L75) |
| A5 | "writes pointers as URI fragments" | [`test/validation.test.mjs:96`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/validation.test.mjs#L96) |

<a id="uc-007"></a>
### UC-007 `forwardError()`

| Flujo o regla | Prueba | Dónde |
| --- | --- | --- |
| principal, RN-007 | "forwards a clean copy of a 4xx error" | [`test/catalog.test.mjs:213`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/catalog.test.mjs#L213) |
| A2, A3, A4 | "forwards only what is listed" | [`test/catalog.test.mjs:238`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/catalog.test.mjs#L238) |
| A1 | "converts anything that is not a remote error" | [`test/catalog.test.mjs:255`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/catalog.test.mjs#L255) |
| principal | "passes a forwarded error to the client of the chain" | [`test/end-to-end.test.mjs:121`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/end-to-end.test.mjs#L121) |

<a id="uc-008"></a>
### UC-008 `recoverError()`

| Flujo o regla | Prueba | Dónde |
| --- | --- | --- |
| principal | "throws the error of a fetch response" | [`test/client.test.mjs:176`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/client.test.mjs#L176) |
| A1 | "gives no error below 400" | [`test/client.test.mjs:165`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/client.test.mjs#L165) |
| A2, RN-013 | "reads a stream only up to the limit and cancels it" | [`test/client.test.mjs:205`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/client.test.mjs#L205) |
| A3 | "gives the status of a body that cannot be read" | [`test/client.test.mjs:186`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/client.test.mjs#L186) |
| RN-016 | "does not let a hostile body pollute prototypes or throw" | [`test/client.test.mjs:107`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/client.test.mjs#L107) |
| A4 | "leaves out what is malformed" | [`test/validation.test.mjs:224`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/validation.test.mjs#L224) |
| A5 | "treats a status above 599 as a server error" | [`test/client.test.mjs:248`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/client.test.mjs#L248) |
| principal | "recovers in the client what the server threw" | [`test/end-to-end.test.mjs:97`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/end-to-end.test.mjs#L97) |

<a id="uc-009"></a>
### UC-009 `describeErrorResponses()`

| Flujo o regla | Prueba | Dónde |
| --- | --- | --- |
| principal | "groups the codes by status" | [`test/openapi.test.mjs:46`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/openapi.test.mjs#L46) |
| A1 | "uses the default message of the status without params" | [`test/openapi.test.mjs:67`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/openapi.test.mjs#L67) |
| A2 | "documents a failed validation as it is sent" | [`test/openapi.test.mjs:103`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/openapi.test.mjs#L103) |
| A3 | "uses the default message of the status when the message function fails" | [`test/openapi.test.mjs:78`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/openapi.test.mjs#L78) |
| A4 | "is valid in an OpenAPI document of each version" | [`test/openapi.test.mjs:34`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/openapi.test.mjs#L34) |
| A5, RN-010 | "gives no content to the response of a status without a body" | [`test/openapi.test.mjs:93`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/openapi.test.mjs#L93) |

<a id="uc-010"></a>
### UC-010 `testErrorResponse()`

| Flujo o regla | Prueba | Dónde |
| --- | --- | --- |
| principal | "accepts a status, a catalog entry and members" | [`test/testing.test.mjs:26`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/testing.test.mjs#L26) |
| A1, A2 | "rejects a response that is not a problem document" | [`test/testing.test.mjs:90`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/testing.test.mjs#L90) |
| A3 | "describes every difference" | [`test/testing.test.mjs:56`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/testing.test.mjs#L56) |
| A3 | "rejects another entry" | [`test/testing.test.mjs:67`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/testing.test.mjs#L67) |
| A4 | "rejects params that the entry does not recognize, naming its code" | [`test/testing.test.mjs:74`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/testing.test.mjs#L74) |
| A5 | "rejects a response whose body was already consumed" | [`test/testing.test.mjs:98`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/testing.test.mjs#L98) |
