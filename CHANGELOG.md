# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [3.1.2] - 2026-12-29

### Changed

- The documentation moved to <https://docs.harrechea.dev/http-response-client/>, in English and
  Spanish. The links of the package point there.

## [3.1.1] - 2026-12-29

### Added

- The package is also published on [JSR](https://jsr.io/@hector-ae21/http-response-client), with
  the same version and every entry point except `nest`, which is on npm only.

## [3.1.0] - 2026-12-28

### Added

- `LibraryErrorCode` has `VALIDATION`, the code of a failed validation of Elysia, so that the
  texts typed with a catalog can translate it. The codes that are sent do not change.
- An example of an `onError` that leaves out the headers and body of another service:
  `examples/logging/redact.mjs`.

### Changed

- The documentation of `onError` and `remote` says that the application removes personal data and
  credentials before logging.

## [3.0.3] - 2026-12-28

### Fixed

- `errorResponses` of `/openapi` no longer documents a body for the response of a 304.
- A message function of a catalog that fails, or gives no text, no longer makes `errorResponses`
  fail: the example has the default message of the status.
- The README says which errors with a status from 500 send their message.

## [3.0.2] - 2026-12-27

### Fixed

- The links of the README to the pages of the documentation.

## [3.0.1] - 2026-12-27

### Fixed

- `schemaErrors` of `/validation` maps the `TraversalError` of arktype 3, which answered 500.
- An `Error` given where the params of a catalog error go is its `cause`: its properties are not
  sent in the response.

## [3.0.0] - 2026-12-27

See [MIGRATION.md](MIGRATION.md) for the code before and after each change.

### Removed

- The default export, with `errors`, `createError`, `isHttpError` and `middlewares`.
- `middlewares.errorCatcher`.
- `DefaultError`, the `response` property, `toObject()` and the `msg` option, with the
  `ErrorBody` and `ErrorObject` types. Use `HttpError` and `message`.
- The `lib/*` and `types/*` paths. The package exports its root, its documented subpaths and
  `package.json`.
- The `Unused` class (306). `createError(306)` gives an `HttpError`.
- The dependency on `express`. The package has no runtime dependencies.
- The `Uninferred` type of `/node` and the `HttpErrorDefinition` type.

### Changed

- The names of the errors 418, 426 and 429 are `ImATeapot`, `UpgradeRequired` and
  `TooManyRequests`, and the name of an `HttpError` without a class of its own is `HttpError`.
- An `Error` given where the options go is the `cause` of the new error, which keeps the default
  message of its status. The types reject it.
- `prismaErrors` ignores plain objects.
- The build is in `dist/esm` and `dist/cjs`.
- The `ErrorConversion` type is exported by `/validation` and `/prisma`.
- The documentation is at <https://docs.harrechea.dev/http-response-client/>.

## [2.5.0] - 2026-12-27

### Added

- `http-response-client/koa`: `errorHandler` and `notFoundHandler` for Koa 2 and 3. Caught
  values are still emitted as the `error` event of the application.
- `http-response-client/hapi`: `httpErrors` plugin and `errorHandler` for hapi 21, with the
  conversion of Boom responses.
- `http-response-client/h3`: `errorHandler` and `withErrors` for h3 1 and 2.
- `http-response-client/elysia`: `errorHandler` for Elysia 1, with failed validations listed in
  an `errors` member.
- `http-response-client/sveltekit`: `withErrors` for `+server` handlers of SvelteKit 2 and 3.
- `http-response-client/lambda`: `withErrors` for API Gateway and load balancer events.
- `http-response-client/openapi`: `problemSchema`, `errorResponses` and `components`.
- `http-response-client/testing`: `assertProblem`.
- The `translate`, `Vary` and validation behavior of the other adapters in the new ones, and a
  `validation` option in `errorResponses`.
- The `requestId` option, sent as the `requestId` member, given to `onError` and format
  functions, and read by the client into `remote.requestId`.

### Changed

- `requestId` is a reserved problem member: `extensions.requestId` is no longer sent.
- Errors of http-errors, Boom and Fastify are only recognized when they are real `Error` objects,
  of any realm, and `schemaErrors` ignores plain objects. Anything else is a hidden 500.
- A Boom error with `data.isResponseError`, as those of Wreck, is a hidden 502.
- A Boom error below 500 whose payload message was removed gets the default message of its
  status, not its own message.
- A `Cache-Control` with `no-store`, `no-cache` or `private` already set on a response is kept.
- `Trailer` is neither kept on an error response nor taken from the headers of an error.
- The WebSocket filter of Nest sends the content of a `WsException` only. An `Error` given to it,
  an `RpcException` and other objects with `getError` are sent as `Internal server error`.

### Security

Versions 2.1.0 to 2.4.0 are affected as follows; upgrade if any of these applies.

- A thrown plain object, such as the parsed body of another service, could be taken for an error
  of http-errors or Boom, and from 2.3.0 of Fastify: it chose the status, the message sent and,
  for the first two, the response headers, `set-cookie` included. From 2.4.0 `schemaErrors`
  also took it for a validation error.
- From 2.3.0, the Nest filter sent an `Error` wrapped in a `WsException` to the WebSocket client
  with all its enumerable properties, such as the request configuration and `Authorization`
  header of an HTTP client error.
- The error of another service thrown by Wreck passed on its status and reason phrase.
- A response with a `Trailer` header or an invalid status message made the handler throw, which
  could end the process of a `node:http` server.
- From 2.3.0, a thrown value with a getter that throws, or a revoked Proxy, could make a handler
  reject instead of answering.
- From 2.3.0, the Fastify handler listed every failure of a validation, without a limit.

## [2.4.0] - 2026-12-27

### Added

- `http-response-client/validation`: `validate` and `validateSync` for Standard Schema,
  `validationError`, the `schemaErrors` mapper and the `validationIssues` reader, with the
  `ValidationIssue` type.
- `http-response-client/prisma`: the `prismaErrors` mapper for Prisma Client 6 and 7.
- `http-response-client/i18n`: `translator`, and the `translate` option of every handler, which
  sets `Content-Language` and adds `Accept-Language` to `Vary`.

### Changed

- The `Vary` header of an error is added to the one already set on the response, not written over it.

## [2.3.0] - 2026-12-27

### Added

- `http-response-client/fastify`: `errorHandler` and `notFoundHandler` for Fastify 4 and 5.
  Failed schema validations are listed in an `errors` member with JSON Pointers.
- `http-response-client/nest`: `HttpErrorFilter` and `HttpErrorsModule.forRoot` for NestJS 10, 11
  and 12, with the conversion of `HttpException`. `@nestjs/common` and `@nestjs/core` are optional
  peer dependencies.
- `http-response-client/hono`: `errorHandler` and `notFoundHandler`, with the conversion of
  `HTTPException`.
- `http-response-client/fetch`: `withErrors` and `errorResponse` for handlers of the fetch API,
  such as Next.js route handlers.
- `http-response-client/node`: `withErrors` and `sendError` for `node:http`.

## [2.2.0] - 2026-12-27

### Added

- `defineErrors`: typed error catalogs whose params travel in the `params` member of the problem
  document, with the types `ErrorCatalog` and `CatalogError`.
- `http-response-client/client`, for browsers and Node.js: `ensureOk`, `parseError` and
  `errorFromResponse` turn problem documents, classic, Nest and Fastify bodies back into errors,
  with the response in their `remote` property.
- `forward`, to pass on the 4xx error of another service.
- The `params` error option and property.

### Changed

- `toHttpError` and `renderError` answer a hidden 502 for an error read from another service.
- `params` is a reserved problem member: `extensions.params` is no longer sent.

### Fixed

- A 304 keeps the `ETag`, `Cache-Control`, `Expires` and `Last-Modified` headers of the route.
- The Express handler removes the `Content-Length` of a half-prepared response.

## [2.1.0] - 2026-12-27

### Added

- `http-response-client/express`: `errorHandler` and `notFoundHandler` for Express 4 and 5,
  with RFC 9457 problem details, a classic and a custom format, and the `expose`, `map` and
  `onError` options. Messages of server and unknown errors are not sent, and the headers of a
  half-prepared response that would corrupt the error are removed.
- Named exports: every error class, `HttpError`, `isHttpError`, `createError`, `toHttpError`,
  `toProblem`, `renderError` and their types.
- `TooEarly` (425).
- Error options: `code`, `details`, `cause`, `headers`, `expose`, `type`, `title`, `instance`,
  `extensions`, `location`, `retryAfter`, `allow` and `authenticate`. Classes also accept the
  message as first argument.
- Conversion of errors of http-errors, Boom and earlier versions of this library.
- A CommonJS build next to the ES modules.
- Types of `/express` for `node10` module resolution.
- `SECURITY.md`.

### Changed

- `error.name` is the name of the error instead of `Error`, and the stack shows it.
- `JSON.stringify(error)` gives the public problem document.
- `createError(status)` returns the class of the status, with its name and default message:
  `createError(404)` is a `NotFound`.
- A status outside 300 to 599 becomes 500.
- `isHttpError` also recognises errors of another copy of the library from 2.1.0 on.
- `require` of the package, of `/express` and of the `lib/*` paths loads the CommonJS build.
- Node.js 20 or later is declared in `engines`.

### Deprecated

- `middlewares.errorCatcher`: use `errorHandler` from `http-response-client/express`.
- `DefaultError`: use `HttpError`.

## [2.0.4] - 2026-12-27

### Fixed

- `SeeOther` had status 599 and the name `NetworkConnectTimeoutError`: it is
  now 303 and `SeeOther`.
- `ServiceUnavailable` had status 599 and the name
  `NetworkConnectTimeoutError`: it is now 503 and `ServiceUnavailable`.
- `HttpVersionNotSupported` had status 408 and the name `RequestTimeout`: it is
  now 505 and `HttpVersionNotSupported`.
- The default messages of those three errors now describe their status.
- The configuration argument is optional in the type definitions of every
  error.

## [2.0.3] - 2026-12-27

### Fixed

- `import` and `require` of the package failed in Node with
  `ERR_UNSUPPORTED_DIR_IMPORT`: the compiled files now use full relative
  paths.
- The type definitions resolve under both `NodeNext` and `Bundler` module
  resolution.

## [2.0.2] - 2026-12-27

### Security

- Update the development dependencies with known vulnerabilities:
  `glob`, `minimatch` and `diff`.
- No change in the published code or in its dependencies.

## [2.0.0] - 2025-01-28

### Added
- Automated npm publishing workflow with GitHub Actions
  - Smart publishing: only publishes when version is new and source code changes are detected
  - Automatic git tag creation for new versions (e.g., v2.0.0)
  - Monitors changes in `src/`, `types/`, and `package.json`
  - Generates workflow summary after each run
- Comprehensive CHANGELOG.md file to track version history
- CONTRIBUTING.md guide for contributors

### Changed
- Updated project structure to use ES modules (ESNext)
- Improved TypeScript configuration for better type safety
- Enhanced package metadata in package.json
- Updated .npmignore to exclude development files from package

### Infrastructure
- Simplified GitHub Actions workflow focused on automated publishing
- Configured smart npm publishing with version and change detection
- Workflow runs only on pushes to master branch

## [1.x.x] - Previous Versions

### Features
- HTTP error handling for Express.js applications
- Predefined HTTP error classes for common status codes
  - Client errors (4xx): BadRequest, Unauthorized, Forbidden, NotFound, etc.
  - Server errors (5xx): InternalServerError, BadGateway, ServiceUnavailable, etc.
  - Redirect responses (3xx): MovedPermanently, Found, TemporaryRedirect, etc.
- Custom error creation with `createError` function
- Error validation with `isHttpError` function
- Express middleware for error handling (`errorResponseMiddleware`)
- TypeScript support with full type definitions
- Comprehensive error status codes support (300-511)

### Error Categories
- **Redirect Errors (3xx)**
  - MultipleChoice (300)
  - MovedPermanently (301)
  - Found (302)
  - SeeOther (303)
  - NotModified (304)
  - UseProxy (305)
  - TemporaryRedirect (307)
  - PermanentRedirect (308)

- **Client Errors (4xx)**
  - BadRequest (400)
  - Unauthorized (401)
  - PaymentRequired (402)
  - Forbidden (403)
  - NotFound (404)
  - MethodNotAllowed (405)
  - NotAcceptable (406)
  - ProxyAuthenticationRequired (407)
  - RequestTimeout (408)
  - Conflict (409)
  - Gone (410)
  - LengthRequired (411)
  - PreconditionFailed (412)
  - PayloadTooLarge (413)
  - UriTooLong (414)
  - UnsupportedMediaType (415)
  - RequestedRangeNotSatisfiable (416)
  - ExpectationFailed (417)
  - ImATeapot (418)
  - MisdirectedRequest (421)
  - UnprocessableEntity (422)
  - Locked (423)
  - FailedDependency (424)
  - UpgradeRequired (426)
  - PreconditionRequired (428)
  - TooManyRequests (429)
  - RequestHeaderFieldsTooLarge (431)
  - UnavailableForLegalReasons (451)

- **Server Errors (5xx)**
  - InternalServerError (500)
  - NotImplemented (501)
  - BadGateway (502)
  - ServiceUnavailable (503)
  - GatewayTimeout (504)
  - HttpVersionNotSupported (505)
  - VariantAlsoNegotiates (506)
  - InsufficientStorage (507)
  - LoopDetected (508)
  - NotExtended (510)
  - NetworkAuthenticationRequired (511)

## Version History

### Versioning Guidelines
This project follows Semantic Versioning (SemVer):
- **MAJOR** version: Incompatible API changes
- **MINOR** version: Backward-compatible functionality additions
- **PATCH** version: Backward-compatible bug fixes

### Upgrade Notes

#### Upgrading to 2.0.0
- No breaking changes in the API
- The package now includes automated CI/CD processes
- Developers contributing to the project should be aware of the new GitHub Actions workflows

---

For more information about this package, visit:
- **GitHub Repository**: https://github.com/hector-ae21/http-response-client
- **npm Package**: https://www.npmjs.com/package/http-response-client
- **Issues**: https://github.com/hector-ae21/http-response-client/issues

