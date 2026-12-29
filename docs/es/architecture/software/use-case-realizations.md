---
title: Realizaciones de casos de uso
description: Qué funciones de http-response-client llevan a cabo cada caso de uso, y en qué orden.
---

Una especificación dice qué hace un caso de uso. Una realización muestra qué código lo hace. Los enlaces abren las líneas de la versión `3.1.0`, y la última columna nombra los flujos de la [especificación](../requirements/use-cases/index.md). Los cuatro casos de uso en los que colaboran varias partes tienen un diagrama de secuencia.

<a id="uc-001"></a>
## UC-001 `declareErrorCatalog()`

| Elemento | Código | Flujos |
| --- | --- | --- |
| `defineErrors` | [`src/core/catalog.ts:97`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/catalog.ts#L97) | principal |
| `check` | [`src/core/catalog.ts:17`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/catalog.ts#L17) | A1, A2, A3 |
| `createEntry` | [`src/core/catalog.ts:37`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/catalog.ts#L37) | principal |

[Especificación](../requirements/use-cases/declare-error-catalog.md)

<a id="uc-002"></a>
## UC-002 `throwError()`

| Elemento | Código | Flujos |
| --- | --- | --- |
| `HttpError` | [`src/core/http-error.ts:48`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/http-error.ts#L48) | principal, A1 |
| `toInit` | [`src/core/http-error.ts:27`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/http-error.ts#L27) | A2 |
| `createError` | [`src/core/create-error.ts:34`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/create-error.ts#L34) | principal, A4 |
| `errorClass` | [`src/core/error-class.ts:12`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/error-class.ts#L12) | principal |
| `describeMessage` | [`src/core/message.ts:10`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/message.ts#L10) | A3 |

[Especificación](../requirements/use-cases/throw-error.md)

<a id="uc-003"></a>
## UC-003 `answerError()`

![Diagrama de secuencia: renderWith convierte el valor, construye el documento de problema, informa al operador y devuelve la respuesta](../../../_assets/diagrams/realization-answer-error-es.svg)

[Abrir el código PlantUML](../../../_assets/diagrams/sources/realization-answer-error-es.puml)

El diagrama usa el adaptador de Node.js. Los demás solo difieren en el primer mensaje y en el último.

| Elemento | Código | Flujos |
| --- | --- | --- |
| `renderWith` | [`src/core/render.ts:210`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/render.ts#L210) | principal, A4 |
| `resolveError` | [`src/core/render.ts:45`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/render.ts#L45) | principal, A4 |
| `toHttpError` | [`src/core/to-http-error.ts:78`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/to-http-error.ts#L78) | A1, A2 |
| `toProblem` | [`src/core/problem.ts:31`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/problem.ts#L31) | A3 |
| `write` | [`src/core/render.ts:143`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/render.ts#L143) | A5 |
| `respond` | [`src/node/respond.ts:18`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/node/respond.ts#L18) | A6 |
| `withErrors` | [`src/fetch/index.ts:50`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/fetch/index.ts#L50) | A7 |
| `notFoundHandler` | [`src/express/index.ts:39`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/express/index.ts#L39) | A8 |

[Especificación](../requirements/use-cases/answer-error.md)

<a id="uc-004"></a>
## UC-004 `mapLibraryError()`

| Elemento | Código | Flujos |
| --- | --- | --- |
| `prismaErrors` | [`src/prisma/index.ts:50`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/prisma/index.ts#L50) | principal, A1, A2, A3, A4 |
| `schemaErrors` | [`src/validation/schema-errors.ts:29`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/validation/schema-errors.ts#L29) | principal, A1 |
| `isPlainObject` | [`src/core/inspect.ts:51`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/inspect.ts#L51) | A1 |

[Especificación](../requirements/use-cases/map-library-error.md)

<a id="uc-005"></a>
## UC-005 `translateError()`

| Elemento | Código | Flujos |
| --- | --- | --- |
| `translator` | [`src/i18n/index.ts:48`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/i18n/index.ts#L48) | principal, A1, A2, A4 |
| `textOf` | [`src/i18n/index.ts:15`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/i18n/index.ts#L15) | A3 |
| `chooseLanguage` | [`src/i18n/language.ts:37`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/i18n/language.ts#L37) | principal, A1 |
| `translationOf` | [`src/core/render.ts:120`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/render.ts#L120) | A2, A4 |

[Especificación](../requirements/use-cases/translate-error.md)

<a id="uc-006"></a>
## UC-006 `validateRequest()`

![Diagrama de secuencia en el que validate ejecuta un esquema y devuelve el valor tipado o lanza el error que enumera los problemas](../../../_assets/diagrams/realization-validate-request-es.svg)

[Abrir el código PlantUML](../../../_assets/diagrams/sources/realization-validate-request-es.puml)

| Elemento | Código | Flujos |
| --- | --- | --- |
| `validate` | [`src/validation/index.ts:32`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/validation/index.ts#L32) | principal, A4 |
| `validateSync` | [`src/validation/index.ts:49`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/validation/index.ts#L49) | principal, A2 |
| `buildValidationError` | [`src/validation/error.ts:31`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/validation/error.ts#L31) | A1, A3 |
| `validationError` | [`src/validation/error.ts:57`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/validation/error.ts#L57) | A5 |
| `validationIssue` | [`src/core/validation-issue.ts:30`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/validation-issue.ts#L30) | A1 |

[Especificación](../requirements/use-cases/validate-request.md)

<a id="uc-007"></a>
## UC-007 `forwardError()`

![Diagrama de secuencia en el que forward convierte un error que no puede pasar y devuelve una copia limpia de uno que sí puede](../../../_assets/diagrams/realization-forward-error-es.svg)

[Abrir el código PlantUML](../../../_assets/diagrams/sources/realization-forward-error-es.puml)

| Elemento | Código | Flujos |
| --- | --- | --- |
| `forward` | [`src/core/forward.ts:26`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/forward.ts#L26) | principal, A1, A2, A3 |
| `isListed` | [`src/core/forward.ts:8`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/forward.ts#L8) | A4 |
| `toHttpError` | [`src/core/to-http-error.ts:78`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/to-http-error.ts#L78) | A1, A2, A3, A4 |

[Especificación](../requirements/use-cases/forward-error.md)

<a id="uc-008"></a>
## UC-008 `recoverError()`

![Diagrama de secuencia en el que ensureOk devuelve una respuesta inferior a 400, o lee su cuerpo, crea el error de su estado y lo lanza](../../../_assets/diagrams/realization-recover-error-es.svg)

[Abrir el código PlantUML](../../../_assets/diagrams/sources/realization-recover-error-es.puml)

| Elemento | Código | Flujos |
| --- | --- | --- |
| `ensureOk` | [`src/client/index.ts:92`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/client/index.ts#L92) | principal |
| `parseError` | [`src/client/index.ts:75`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/client/index.ts#L75) | principal, A1 |
| `errorFromResponse` | [`src/client/index.ts:54`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/client/index.ts#L54) | principal, A1 |
| `readBody` | [`src/client/body.ts:77`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/client/body.ts#L77) | A2, A3 |
| `readErrorBody` | [`src/client/parse.ts:87`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/client/parse.ts#L87) | principal, A3 |
| `buildError` | [`src/client/index.ts:20`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/client/index.ts#L20) | principal, A5 |
| `validationIssues` | [`src/validation/read.ts:12`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/validation/read.ts#L12) | A4 |

[Especificación](../requirements/use-cases/recover-error.md)

<a id="uc-009"></a>
## UC-009 `describeErrorResponses()`

| Elemento | Código | Flujos |
| --- | --- | --- |
| `errorResponses` | [`src/openapi/index.ts:72`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/openapi/index.ts#L72) | principal, A1, A2, A5 |
| `describeMessage` | [`src/core/message.ts:10`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/message.ts#L10) | A3 |
| `isBodiless` | [`src/core/definitions.ts:15`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/definitions.ts#L15) | A5 |
| `problemSchema` | [`src/openapi/index.ts:20`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/openapi/index.ts#L20) | A4 |
| `components` | [`src/openapi/index.ts:57`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/openapi/index.ts#L57) | principal |

[Especificación](../requirements/use-cases/describe-error-responses.md)

<a id="uc-010"></a>
## UC-010 `testErrorResponse()`

| Elemento | Código | Flujos |
| --- | --- | --- |
| `assertProblem` | [`src/testing/index.ts:107`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/testing/index.ts#L107) | principal, A2, A3, A4 |
| `receive` | [`src/testing/index.ts:65`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/testing/index.ts#L65) | A1 |
| `readText` | [`src/testing/index.ts:52`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/testing/index.ts#L52) | A5 |
| `errorFromResponse` | [`src/client/index.ts:54`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/client/index.ts#L54) | principal |

[Especificación](../requirements/use-cases/test-error-response.md)
