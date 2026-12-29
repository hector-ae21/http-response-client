---
title: Entry points
description: The import paths of the package.
---

Import each feature from its own path. Every path works with `import` and `require` and ships its types. The package also exports `http-response-client/package.json`. There is no default export and no other path.

<a id="root"></a>
## `http-response-client`

| Export | Purpose |
| --- | --- |
| `HttpError` | Base class of every error. |
| `createError` | Creates the error of a status code. |
| `defineErrors` | Declares a typed error catalog. |
| `forward` | Passes on the error of another service. |
| `isHttpError` | Tells whether a value is an error of this library. |
| `renderError` | Builds status, headers and body of a thrown value. |
| `toHttpError` | Turns any thrown value into an `HttpError`. |
| `toProblem` | Builds the problem document of an error. |
| `MultipleChoice` | Error class of status 300. |
| `MovedPermanently` | Error class of status 301. |
| `Found` | Error class of status 302. |
| `SeeOther` | Error class of status 303. |
| `NotModified` | Error class of status 304. |
| `UseProxy` | Error class of status 305. |
| `TemporaryRedirect` | Error class of status 307. |
| `PermanentRedirect` | Error class of status 308. |
| `BadRequest` | Error class of status 400. |
| `Unauthorized` | Error class of status 401. |
| `PaymentRequired` | Error class of status 402. |
| `Forbidden` | Error class of status 403. |
| `NotFound` | Error class of status 404. |
| `MethodNotAllowed` | Error class of status 405. |
| `NotAcceptable` | Error class of status 406. |
| `ProxyAuthenticationRequired` | Error class of status 407. |
| `RequestTimeout` | Error class of status 408. |
| `Conflict` | Error class of status 409. |
| `Gone` | Error class of status 410. |
| `LengthRequired` | Error class of status 411. |
| `PreconditionFailed` | Error class of status 412. |
| `PayloadTooLarge` | Error class of status 413. |
| `UriTooLong` | Error class of status 414. |
| `UnsupportedMediaType` | Error class of status 415. |
| `RequestedRangeNotSatisfiable` | Error class of status 416. |
| `ExpectationFailed` | Error class of status 417. |
| `ImATeapot` | Error class of status 418. |
| `MisdirectedRequest` | Error class of status 421. |
| `UnprocessableEntity` | Error class of status 422. |
| `Locked` | Error class of status 423. |
| `FailedDependency` | Error class of status 424. |
| `TooEarly` | Error class of status 425. |
| `UpgradeRequired` | Error class of status 426. |
| `PreconditionRequired` | Error class of status 428. |
| `TooManyRequests` | Error class of status 429. |
| `RequestHeaderFieldsTooLarge` | Error class of status 431. |
| `UnavailableForLegalReasons` | Error class of status 451. |
| `InternalServerError` | Error class of status 500. |
| `NotImplemented` | Error class of status 501. |
| `BadGateway` | Error class of status 502. |
| `ServiceUnavailable` | Error class of status 503. |
| `GatewayTimeout` | Error class of status 504. |
| `HttpVersionNotSupported` | Error class of status 505. |
| `VariantAlsoNegotiates` | Error class of status 506. |
| `InsufficientStorage` | Error class of status 507. |
| `LoopDetected` | Error class of status 508. |
| `NotExtended` | Error class of status 510. |
| `NetworkAuthenticationRequired` | Error class of status 511. |

| Exported type | Purpose |
| --- | --- |
| `CatalogArguments` | Arguments that create the errors of a definition. |
| `CatalogEntry` | What every catalog entry has. |
| `CatalogError` | Error of one or of any code of a catalog. |
| `CatalogErrorOptions` | Options accepted when a catalog error is created. |
| `CatalogOptions` | Options of a whole catalog. |
| `CatalogParams` | Params of the errors of a definition. |
| `CodedError` | An `HttpError` with a known code, status and params. |
| `ErrorCatalog` | A catalog declared with `defineErrors`. |
| `ErrorDefinition` | Declaration of one catalog error. |
| `ErrorFactory` | A catalog entry: creates and recognizes errors. |
| `HttpErrorClass` | Constructor of a status class. |
| `HttpErrorInit` | Error options that also carry the message. |
| `HttpErrorOptions` | Options accepted by every error. |
| `HttpHeaders` | Response headers of an error. |
| `ProblemDocument` | An RFC 9457 problem document. |
| `ClientOptions` | Options of the functions that read a response. |
| `ForwardOptions` | Options of `forward`. |
| `RemoteResponse` | What another service answered. |
| `ResponseData` | A response already received. |
| `ResponseLike` | The part of a `fetch` response that the client uses. |

It also exports the [handler types](#handler-types).

<a id="client"></a>
## `http-response-client/client`

| Export | Purpose |
| --- | --- |
| `ensureOk` | Returns a `fetch` response, or throws its error. |
| `errorFromResponse` | Builds the error of a response already received. |
| `forward` | Passes on the error of another service. |
| `parseError` | Reads the error of a `fetch` response. |

| Exported type | Purpose |
| --- | --- |
| `ClientOptions` | Options of the functions that read a response. |
| `ForwardOptions` | Options of `forward`. |
| `RemoteResponse` | What another service answered. |
| `ResponseData` | A response already received. |
| `ResponseLike` | The part of a `fetch` response that the client uses. |

<a id="express"></a>
## `http-response-client/express`

| Export | Purpose |
| --- | --- |
| `errorHandler` | Error-handling middleware for Express. |
| `notFoundHandler` | Middleware that turns an unanswered request into a `NotFound`. |

| Exported type | Purpose |
| --- | --- |
| `ExpressErrorHandler` | Type of the error middleware. |
| `ExpressNext` | The `next` callback. |
| `ExpressNotFoundHandler` | Type of the not-found middleware. |
| `ExpressResponse` | The part of an Express response that is used. |

It also exports the [handler types](#handler-types).

<a id="fastify"></a>
## `http-response-client/fastify`

| Export | Purpose |
| --- | --- |
| `errorHandler` | Error handler for `setErrorHandler`. |
| `notFoundHandler` | Handler for `setNotFoundHandler`. |

| Exported type | Purpose |
| --- | --- |
| `FastifyErrorHandler` | Type of the error handler. |
| `FastifyNotFoundHandler` | Type of the not-found handler. |
| `FastifyReplyLike` | The part of a Fastify reply that is used. |
| `FastifyRequestLike` | The request given to the options by default. |

It also exports the [handler types](#handler-types).

<a id="nest"></a>
## `http-response-client/nest`

| Export | Purpose |
| --- | --- |
| `HttpErrorFilter` | Exception filter of NestJS. |
| `HttpErrorsModule` | Module that registers the filter for the whole application. |

| Exported type | Purpose |
| --- | --- |
| `NestRequestLike` | The request given to the options by default. |

It also exports the [handler types](#handler-types).

<a id="hono"></a>
## `http-response-client/hono`

| Export | Purpose |
| --- | --- |
| `errorHandler` | Error handler for `onError`. |
| `notFoundHandler` | Handler for `notFound`. |

| Exported type | Purpose |
| --- | --- |
| `HonoContextLike` | The part of a Hono context that is used. |
| `HonoErrorHandler` | Type of the error handler. |
| `HonoNotFoundHandler` | Type of the not-found handler. |
| `HonoRequestLike` | The request given to the options by default. |

It also exports the [handler types](#handler-types).

<a id="fetch"></a>
## `http-response-client/fetch`

| Export | Purpose |
| --- | --- |
| `errorResponse` | Builds the `Response` of a thrown value. |
| `withErrors` | Wraps a `fetch` handler so that it always resolves to a response. |

| Exported type | Purpose |
| --- | --- |
| `FetchHandler` | A route handler of the fetch API. |

It also exports the [handler types](#handler-types).

<a id="node"></a>
## `http-response-client/node`

| Export | Purpose |
| --- | --- |
| `sendError` | Answers a `node:http` response with an error. |
| `withErrors` | Wraps a request listener so that what it throws is answered. |

| Exported type | Purpose |
| --- | --- |
| `IncomingRequest` | The part of an incoming request that is shared. |
| `NodeListener` | A request listener. |
| `NodeResponse` | The part of a server response that is used. |

It also exports the [handler types](#handler-types).

<a id="koa"></a>
## `http-response-client/koa`

| Export | Purpose |
| --- | --- |
| `errorHandler` | Error-handling middleware for Koa. |
| `notFoundHandler` | Middleware that turns an unanswered request into a `NotFound`. |

| Exported type | Purpose |
| --- | --- |
| `KoaContextLike` | The part of a Koa context that is used. |
| `KoaMiddleware` | A Koa middleware. |
| `KoaRequestLike` | The request given to the options by default. |

It also exports the [handler types](#handler-types).

<a id="hapi"></a>
## `http-response-client/hapi`

| Export | Purpose |
| --- | --- |
| `errorHandler` | Method for the `onPreResponse` extension point. |
| `httpErrors` | Plugin that registers the error handler. |

| Exported type | Purpose |
| --- | --- |
| `HapiErrorHandler` | Type of the extension method. |
| `HapiPlugin` | A plugin for `server.register`. |
| `HapiRequestLike` | The request given to the options by default. |
| `HapiResponseLike` | The part of a hapi response that is used. |
| `HapiServerLike` | The part of a hapi server that is used. |
| `HapiToolkitLike` | The part of the response toolkit that is used. |

It also exports the [handler types](#handler-types).

<a id="h3"></a>
## `http-response-client/h3`

| Export | Purpose |
| --- | --- |
| `errorHandler` | Error handler for the `onError` option of h3. |
| `withErrors` | Wraps an event handler so that what it throws is answered. |

| Exported type | Purpose |
| --- | --- |
| `H3ErrorHandler` | Type of the error handler. |
| `H3EventLike` | The event given to the options by default. |

It also exports the [handler types](#handler-types).

<a id="elysia"></a>
## `http-response-client/elysia`

| Export | Purpose |
| --- | --- |
| `errorHandler` | Error hook for `onError`. |

| Exported type | Purpose |
| --- | --- |
| `ElysiaContextLike` | The part of an Elysia context that is used. |
| `ElysiaErrorHandler` | Type of the error hook. |

It also exports the [handler types](#handler-types).

<a id="sveltekit"></a>
## `http-response-client/sveltekit`

| Export | Purpose |
| --- | --- |
| `withErrors` | Wraps a handler of a `+server` file. |

| Exported type | Purpose |
| --- | --- |
| `SvelteKitEventLike` | The event given to the options by default. |
| `SvelteKitHandler` | A handler of a `+server` file. |

It also exports the [handler types](#handler-types).

<a id="lambda"></a>
## `http-response-client/lambda`

| Export | Purpose |
| --- | --- |
| `withErrors` | Wraps an asynchronous Lambda handler. |

| Exported type | Purpose |
| --- | --- |
| `LambdaErrorResult` | The result of an error, in the shape of its event. |
| `LambdaEventLike` | The event given to the options by default. |

It also exports the [handler types](#handler-types).

<a id="openapi"></a>
## `http-response-client/openapi`

| Export | Purpose |
| --- | --- |
| `components` | Components with the `Problem` schema. |
| `errorResponses` | OpenAPI responses of the errors of a catalog. |
| `problemSchema` | JSON Schema of the problem document. |

| Exported type | Purpose |
| --- | --- |
| `DocumentedErrors` | A catalog, or some of its entries. |
| `ErrorResponsesOptions` | Options of `errorResponses`. |
| `JsonSchema` | A JSON Schema object. |
| `OpenApiComponents` | Components that the responses refer to. |
| `OpenApiExample` | An OpenAPI example object. |
| `OpenApiOptions` | Options of the OpenAPI functions. |
| `OpenApiResponse` | An OpenAPI response object. |

<a id="testing"></a>
## `http-response-client/testing`

| Export | Purpose |
| --- | --- |
| `assertProblem` | Checks that a response is the expected problem. |

| Exported type | Purpose |
| --- | --- |
| `ProblemExpectation` | Members that the response must have. |

<a id="validation"></a>
## `http-response-client/validation`

| Export | Purpose |
| --- | --- |
| `schemaErrors` | Mapper for the errors thrown by validation libraries. |
| `validate` | Validates a value with a Standard Schema. |
| `validateSync` | Validates a value with a synchronous Standard Schema. |
| `validationError` | Builds a validation error by hand. |
| `validationIssues` | Reads the `errors` member of an error. |

| Exported type | Purpose |
| --- | --- |
| `ErrorConversion` | Function that turns a value into an `HttpError`, or returns `undefined`. |
| `StandardIssue` | A problem found by a schema. |
| `StandardOutput` | Type of the value that a schema gives. |
| `StandardPathSegment` | A segment of the path of an issue. |
| `StandardResult` | Outcome of a validation. |
| `StandardSchemaV1` | The part of Standard Schema v1 that is used. |
| `ValidationErrorOptions` | Options of a validation error. |
| `ValidationIssue` | One item of the `errors` member. |
| `ValidationLocation` | Part of the request that was validated. |

<a id="prisma"></a>
## `http-response-client/prisma`

| Export | Purpose |
| --- | --- |
| `prismaErrors` | Mapper for the errors of Prisma Client. |

| Exported type | Purpose |
| --- | --- |
| `ErrorConversion` | Function that turns a value into an `HttpError`, or returns `undefined`. |
| `PrismaErrorLike` | The members of a Prisma error that has a code. |
| `PrismaErrorsOptions` | Options of `prismaErrors`. |

<a id="i18n"></a>
## `http-response-client/i18n`

| Export | Purpose |
| --- | --- |
| `translator` | Builds the `translate` option from texts by language. |

| Exported type | Purpose |
| --- | --- |
| `ErrorTranslator` | Function of the `translate` option. |
| `LibraryErrorCode` | Codes of the errors that the library creates. `VALIDATION`, the code of Elysia, is available since 3.1.0. |
| `Translation` | Translated texts and their language. |
| `TranslationContext` | Context received by a translate function. |
| `TranslationEntry` | Texts of one code or status. |
| `TranslationMessages` | Texts of one language. |
| `TranslatorOptions` | Options of `translator`. |

## Handler types

The root entry point and every adapter export these types.

| Exported type | Purpose |
| --- | --- |
| `ErrorContext` | What is known about the request that failed. |
| `ErrorFormat` | `"problem"`, `"classic"` or a format function. |
| `ErrorFormatter` | Custom format function. |
| `ErrorHandlerOptions` | Options shared by every handler. |
| `ErrorMapper` | Function of the `map` option. |
| `ErrorReport` | Second argument of `onError`. |
| `ErrorTranslator` | Function of the `translate` option. |
| `FormatContext` | Context received by a format function. |
| `FormattedBody` | Body and content type returned by a format function. |
| `RenderedError` | Status, headers, body and error of a response. |
| `Translation` | Translated texts and their language. |
| `TranslationContext` | Context received by a translate function. |
