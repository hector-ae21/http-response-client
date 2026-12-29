---
title: Puntos de entrada
description: Las rutas de importación del paquete.
---

Importa cada función desde su propia ruta. Todas las rutas funcionan con `import` y con `require` e incluyen sus tipos. El paquete exporta además `http-response-client/package.json`. No hay exportación por defecto ni ninguna otra ruta.

<a id="root"></a>
## `http-response-client`

| Exportación | Para qué sirve |
| --- | --- |
| `HttpError` | Clase base de todos los errores. |
| `createError` | Crea el error de un código de estado. |
| `defineErrors` | Declara un catálogo de errores tipado. |
| `forward` | Reenvía el error de otro servicio. |
| `isHttpError` | Indica si un valor es un error de esta librería. |
| `renderError` | Construye el estado, las cabeceras y el cuerpo de un valor lanzado. |
| `toHttpError` | Convierte cualquier valor lanzado en un `HttpError`. |
| `toProblem` | Construye el documento de problema de un error. |
| `MultipleChoice` | Clase de error del estado 300. |
| `MovedPermanently` | Clase de error del estado 301. |
| `Found` | Clase de error del estado 302. |
| `SeeOther` | Clase de error del estado 303. |
| `NotModified` | Clase de error del estado 304. |
| `UseProxy` | Clase de error del estado 305. |
| `TemporaryRedirect` | Clase de error del estado 307. |
| `PermanentRedirect` | Clase de error del estado 308. |
| `BadRequest` | Clase de error del estado 400. |
| `Unauthorized` | Clase de error del estado 401. |
| `PaymentRequired` | Clase de error del estado 402. |
| `Forbidden` | Clase de error del estado 403. |
| `NotFound` | Clase de error del estado 404. |
| `MethodNotAllowed` | Clase de error del estado 405. |
| `NotAcceptable` | Clase de error del estado 406. |
| `ProxyAuthenticationRequired` | Clase de error del estado 407. |
| `RequestTimeout` | Clase de error del estado 408. |
| `Conflict` | Clase de error del estado 409. |
| `Gone` | Clase de error del estado 410. |
| `LengthRequired` | Clase de error del estado 411. |
| `PreconditionFailed` | Clase de error del estado 412. |
| `PayloadTooLarge` | Clase de error del estado 413. |
| `UriTooLong` | Clase de error del estado 414. |
| `UnsupportedMediaType` | Clase de error del estado 415. |
| `RequestedRangeNotSatisfiable` | Clase de error del estado 416. |
| `ExpectationFailed` | Clase de error del estado 417. |
| `ImATeapot` | Clase de error del estado 418. |
| `MisdirectedRequest` | Clase de error del estado 421. |
| `UnprocessableEntity` | Clase de error del estado 422. |
| `Locked` | Clase de error del estado 423. |
| `FailedDependency` | Clase de error del estado 424. |
| `TooEarly` | Clase de error del estado 425. |
| `UpgradeRequired` | Clase de error del estado 426. |
| `PreconditionRequired` | Clase de error del estado 428. |
| `TooManyRequests` | Clase de error del estado 429. |
| `RequestHeaderFieldsTooLarge` | Clase de error del estado 431. |
| `UnavailableForLegalReasons` | Clase de error del estado 451. |
| `InternalServerError` | Clase de error del estado 500. |
| `NotImplemented` | Clase de error del estado 501. |
| `BadGateway` | Clase de error del estado 502. |
| `ServiceUnavailable` | Clase de error del estado 503. |
| `GatewayTimeout` | Clase de error del estado 504. |
| `HttpVersionNotSupported` | Clase de error del estado 505. |
| `VariantAlsoNegotiates` | Clase de error del estado 506. |
| `InsufficientStorage` | Clase de error del estado 507. |
| `LoopDetected` | Clase de error del estado 508. |
| `NotExtended` | Clase de error del estado 510. |
| `NetworkAuthenticationRequired` | Clase de error del estado 511. |

| Tipo exportado | Para qué sirve |
| --- | --- |
| `CatalogArguments` | Argumentos que crean los errores de una definición. |
| `CatalogEntry` | Lo que tiene toda entrada de un catálogo. |
| `CatalogError` | Error de un código de un catálogo, o de cualquiera de ellos. |
| `CatalogErrorOptions` | Opciones que se admiten al crear un error de catálogo. |
| `CatalogOptions` | Opciones de un catálogo entero. |
| `CatalogParams` | Parámetros de los errores de una definición. |
| `CodedError` | Un `HttpError` con código, estado y parámetros conocidos. |
| `ErrorCatalog` | Un catálogo declarado con `defineErrors`. |
| `ErrorDefinition` | Declaración de un error de catálogo. |
| `ErrorFactory` | Una entrada de catálogo: crea y reconoce errores. |
| `HttpErrorClass` | Constructor de una clase de estado. |
| `HttpErrorInit` | Opciones de error que incluyen el mensaje. |
| `HttpErrorOptions` | Opciones que admite cualquier error. |
| `HttpHeaders` | Cabeceras de respuesta de un error. |
| `ProblemDocument` | Un documento de problema de la RFC 9457. |
| `ClientOptions` | Opciones de las funciones que leen una respuesta. |
| `ForwardOptions` | Opciones de `forward`. |
| `RemoteResponse` | Lo que respondió otro servicio. |
| `ResponseData` | Una respuesta ya recibida. |
| `ResponseLike` | La parte de una respuesta de `fetch` que usa el cliente. |

Exporta además los [tipos de manejador](#handler-types).

<a id="client"></a>
## `http-response-client/client`

| Exportación | Para qué sirve |
| --- | --- |
| `ensureOk` | Devuelve una respuesta de `fetch`, o lanza su error. |
| `errorFromResponse` | Construye el error de una respuesta ya recibida. |
| `forward` | Reenvía el error de otro servicio. |
| `parseError` | Lee el error de una respuesta de `fetch`. |

| Tipo exportado | Para qué sirve |
| --- | --- |
| `ClientOptions` | Opciones de las funciones que leen una respuesta. |
| `ForwardOptions` | Opciones de `forward`. |
| `RemoteResponse` | Lo que respondió otro servicio. |
| `ResponseData` | Una respuesta ya recibida. |
| `ResponseLike` | La parte de una respuesta de `fetch` que usa el cliente. |

<a id="express"></a>
## `http-response-client/express`

| Exportación | Para qué sirve |
| --- | --- |
| `errorHandler` | Middleware de errores para Express. |
| `notFoundHandler` | Middleware que convierte una petición sin respuesta en un `NotFound`. |

| Tipo exportado | Para qué sirve |
| --- | --- |
| `ExpressErrorHandler` | Tipo del middleware de errores. |
| `ExpressNext` | La función `next`. |
| `ExpressNotFoundHandler` | Tipo del middleware de ruta no encontrada. |
| `ExpressResponse` | La parte de una respuesta de Express que se usa. |

Exporta además los [tipos de manejador](#handler-types).

<a id="fastify"></a>
## `http-response-client/fastify`

| Exportación | Para qué sirve |
| --- | --- |
| `errorHandler` | Manejador de errores para `setErrorHandler`. |
| `notFoundHandler` | Manejador para `setNotFoundHandler`. |

| Tipo exportado | Para qué sirve |
| --- | --- |
| `FastifyErrorHandler` | Tipo del manejador de errores. |
| `FastifyNotFoundHandler` | Tipo del manejador de ruta no encontrada. |
| `FastifyReplyLike` | La parte de una respuesta de Fastify que se usa. |
| `FastifyRequestLike` | La petición que reciben las opciones por defecto. |

Exporta además los [tipos de manejador](#handler-types).

<a id="nest"></a>
## `http-response-client/nest`

| Exportación | Para qué sirve |
| --- | --- |
| `HttpErrorFilter` | Filtro de excepciones de NestJS. |
| `HttpErrorsModule` | Módulo que registra el filtro para toda la aplicación. |

| Tipo exportado | Para qué sirve |
| --- | --- |
| `NestRequestLike` | La petición que reciben las opciones por defecto. |

Exporta además los [tipos de manejador](#handler-types).

<a id="hono"></a>
## `http-response-client/hono`

| Exportación | Para qué sirve |
| --- | --- |
| `errorHandler` | Manejador de errores para `onError`. |
| `notFoundHandler` | Manejador para `notFound`. |

| Tipo exportado | Para qué sirve |
| --- | --- |
| `HonoContextLike` | La parte de un contexto de Hono que se usa. |
| `HonoErrorHandler` | Tipo del manejador de errores. |
| `HonoNotFoundHandler` | Tipo del manejador de ruta no encontrada. |
| `HonoRequestLike` | La petición que reciben las opciones por defecto. |

Exporta además los [tipos de manejador](#handler-types).

<a id="fetch"></a>
## `http-response-client/fetch`

| Exportación | Para qué sirve |
| --- | --- |
| `errorResponse` | Construye el `Response` de un valor lanzado. |
| `withErrors` | Envuelve un manejador de `fetch` para que siempre devuelva una respuesta. |

| Tipo exportado | Para qué sirve |
| --- | --- |
| `FetchHandler` | Un manejador de ruta de la API fetch. |

Exporta además los [tipos de manejador](#handler-types).

<a id="node"></a>
## `http-response-client/node`

| Exportación | Para qué sirve |
| --- | --- |
| `sendError` | Responde a una respuesta de `node:http` con un error. |
| `withErrors` | Envuelve un listener de peticiones para responder a lo que lance. |

| Tipo exportado | Para qué sirve |
| --- | --- |
| `IncomingRequest` | La parte común de una petición entrante. |
| `NodeListener` | Un listener de peticiones. |
| `NodeResponse` | La parte de una respuesta de servidor que se usa. |

Exporta además los [tipos de manejador](#handler-types).

<a id="koa"></a>
## `http-response-client/koa`

| Exportación | Para qué sirve |
| --- | --- |
| `errorHandler` | Middleware de errores para Koa. |
| `notFoundHandler` | Middleware que convierte una petición sin respuesta en un `NotFound`. |

| Tipo exportado | Para qué sirve |
| --- | --- |
| `KoaContextLike` | La parte de un contexto de Koa que se usa. |
| `KoaMiddleware` | Un middleware de Koa. |
| `KoaRequestLike` | La petición que reciben las opciones por defecto. |

Exporta además los [tipos de manejador](#handler-types).

<a id="hapi"></a>
## `http-response-client/hapi`

| Exportación | Para qué sirve |
| --- | --- |
| `errorHandler` | Método para el punto de extensión `onPreResponse`. |
| `httpErrors` | Plugin que registra el manejador de errores. |

| Tipo exportado | Para qué sirve |
| --- | --- |
| `HapiErrorHandler` | Tipo del método de extensión. |
| `HapiPlugin` | Un plugin para `server.register`. |
| `HapiRequestLike` | La petición que reciben las opciones por defecto. |
| `HapiResponseLike` | La parte de una respuesta de hapi que se usa. |
| `HapiServerLike` | La parte de un servidor de hapi que se usa. |
| `HapiToolkitLike` | La parte del response toolkit que se usa. |

Exporta además los [tipos de manejador](#handler-types).

<a id="h3"></a>
## `http-response-client/h3`

| Exportación | Para qué sirve |
| --- | --- |
| `errorHandler` | Manejador de errores para la opción `onError` de h3. |
| `withErrors` | Envuelve un manejador de eventos para responder a lo que lance. |

| Tipo exportado | Para qué sirve |
| --- | --- |
| `H3ErrorHandler` | Tipo del manejador de errores. |
| `H3EventLike` | El evento que reciben las opciones por defecto. |

Exporta además los [tipos de manejador](#handler-types).

<a id="elysia"></a>
## `http-response-client/elysia`

| Exportación | Para qué sirve |
| --- | --- |
| `errorHandler` | Hook de errores para `onError`. |

| Tipo exportado | Para qué sirve |
| --- | --- |
| `ElysiaContextLike` | La parte de un contexto de Elysia que se usa. |
| `ElysiaErrorHandler` | Tipo del hook de errores. |

Exporta además los [tipos de manejador](#handler-types).

<a id="sveltekit"></a>
## `http-response-client/sveltekit`

| Exportación | Para qué sirve |
| --- | --- |
| `withErrors` | Envuelve un manejador de un archivo `+server`. |

| Tipo exportado | Para qué sirve |
| --- | --- |
| `SvelteKitEventLike` | El evento que reciben las opciones por defecto. |
| `SvelteKitHandler` | Un manejador de un archivo `+server`. |

Exporta además los [tipos de manejador](#handler-types).

<a id="lambda"></a>
## `http-response-client/lambda`

| Exportación | Para qué sirve |
| --- | --- |
| `withErrors` | Envuelve un manejador asíncrono de Lambda. |

| Tipo exportado | Para qué sirve |
| --- | --- |
| `LambdaErrorResult` | El resultado de un error, con la forma de su evento. |
| `LambdaEventLike` | El evento que reciben las opciones por defecto. |

Exporta además los [tipos de manejador](#handler-types).

<a id="openapi"></a>
## `http-response-client/openapi`

| Exportación | Para qué sirve |
| --- | --- |
| `components` | Componentes con el esquema `Problem`. |
| `errorResponses` | Respuestas OpenAPI de los errores de un catálogo. |
| `problemSchema` | JSON Schema del documento de problema. |

| Tipo exportado | Para qué sirve |
| --- | --- |
| `DocumentedErrors` | Un catálogo, o algunas de sus entradas. |
| `ErrorResponsesOptions` | Opciones de `errorResponses`. |
| `JsonSchema` | Un objeto JSON Schema. |
| `OpenApiComponents` | Componentes a los que remiten las respuestas. |
| `OpenApiExample` | Un objeto de ejemplo de OpenAPI. |
| `OpenApiOptions` | Opciones de las funciones de OpenAPI. |
| `OpenApiResponse` | Un objeto de respuesta de OpenAPI. |

<a id="testing"></a>
## `http-response-client/testing`

| Exportación | Para qué sirve |
| --- | --- |
| `assertProblem` | Comprueba que una respuesta es el problema esperado. |

| Tipo exportado | Para qué sirve |
| --- | --- |
| `ProblemExpectation` | Miembros que debe tener la respuesta. |

<a id="validation"></a>
## `http-response-client/validation`

| Exportación | Para qué sirve |
| --- | --- |
| `schemaErrors` | Mapeador de los errores que lanzan las librerías de validación. |
| `validate` | Valida un valor con un Standard Schema. |
| `validateSync` | Valida un valor con un Standard Schema síncrono. |
| `validationError` | Construye a mano un error de validación. |
| `validationIssues` | Lee el miembro `errors` de un error. |

| Tipo exportado | Para qué sirve |
| --- | --- |
| `ErrorConversion` | Función que convierte un valor en un `HttpError`, o devuelve `undefined`. |
| `StandardIssue` | Un problema encontrado por un esquema. |
| `StandardOutput` | Tipo del valor que da un esquema. |
| `StandardPathSegment` | Un segmento de la ruta de un problema. |
| `StandardResult` | Resultado de una validación. |
| `StandardSchemaV1` | La parte de Standard Schema v1 que se usa. |
| `ValidationErrorOptions` | Opciones de un error de validación. |
| `ValidationIssue` | Un elemento del miembro `errors`. |
| `ValidationLocation` | Parte de la petición que se validó. |

<a id="prisma"></a>
## `http-response-client/prisma`

| Exportación | Para qué sirve |
| --- | --- |
| `prismaErrors` | Mapeador de los errores de Prisma Client. |

| Tipo exportado | Para qué sirve |
| --- | --- |
| `ErrorConversion` | Función que convierte un valor en un `HttpError`, o devuelve `undefined`. |
| `PrismaErrorLike` | Los miembros de un error de Prisma que tiene código. |
| `PrismaErrorsOptions` | Opciones de `prismaErrors`. |

<a id="i18n"></a>
## `http-response-client/i18n`

| Exportación | Para qué sirve |
| --- | --- |
| `translator` | Construye la opción `translate` a partir de textos por idioma. |

| Tipo exportado | Para qué sirve |
| --- | --- |
| `ErrorTranslator` | Función de la opción `translate`. |
| `LibraryErrorCode` | Códigos de los errores que crea la librería. `VALIDATION`, el código de Elysia, está disponible desde la 3.1.0. |
| `Translation` | Textos traducidos y su idioma. |
| `TranslationContext` | Contexto que recibe una función de traducción. |
| `TranslationEntry` | Textos de un código o de un estado. |
| `TranslationMessages` | Textos de un idioma. |
| `TranslatorOptions` | Opciones de `translator`. |

<a id="handler-types"></a>
## Tipos de manejador

La entrada raíz y todos los adaptadores exportan estos tipos.

| Tipo exportado | Para qué sirve |
| --- | --- |
| `ErrorContext` | Lo que se sabe de la petición que falló. |
| `ErrorFormat` | `"problem"`, `"classic"` o una función de formato. |
| `ErrorFormatter` | Función de formato propia. |
| `ErrorHandlerOptions` | Opciones que comparten todos los manejadores. |
| `ErrorMapper` | Función de la opción `map`. |
| `ErrorReport` | Segundo argumento de `onError`. |
| `ErrorTranslator` | Función de la opción `translate`. |
| `FormatContext` | Contexto que recibe una función de formato. |
| `FormattedBody` | Cuerpo y tipo de contenido que devuelve una función de formato. |
| `RenderedError` | Estado, cabeceras, cuerpo y error de una respuesta. |
| `Translation` | Textos traducidos y su idioma. |
| `TranslationContext` | Contexto que recibe una función de traducción. |
