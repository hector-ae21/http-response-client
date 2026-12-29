# http-response-client

[![npm version](https://img.shields.io/npm/v/http-response-client.svg)](https://www.npmjs.com/package/http-response-client)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

HTTP errors for both sides of an API: thrown on the server, recovered on the client.

You throw an error class, or one of your own catalog, and the handler of your framework answers
with an [RFC 9457](https://www.rfc-editor.org/rfc/rfc9457) problem document without leaking
internal messages. The code that calls the API turns that response back into the same error, with
`fetch`, axios or another client. The package has no runtime dependencies.

**Documentation:** <https://hector-ae21.github.io/http-response-client-docs/>

## Install

```console
npm install http-response-client
```

Requires Node.js 20 or later. Works with `import` and `require`, and ships its own types.

The package is also on [JSR](https://jsr.io/@hector-ae21/http-response-client):

```console
npx jsr add @hector-ae21/http-response-client
deno add jsr:@hector-ae21/http-response-client
```

JSR has the same version and every entry point except `nest`, which is on npm only. Installed
from JSR, the package is imported as `@hector-ae21/http-response-client`.

## One catalog, both sides

Declare the errors once, in a file that the server and the client share:

```ts
// errors.ts
import { defineErrors } from "http-response-client";

export const errors = defineErrors({
    USER_NOT_FOUND: {
        status: 404,
        message: ({ id }: { id: string }) => `User ${id} does not exist`,
    },
});
```

The server throws them:

```ts
// server.ts
import express from "express";
import { errorHandler, notFoundHandler } from "http-response-client/express";
import { errors } from "./errors.js";

const app = express();

app.get("/users/:id", (request) => {
    throw errors.USER_NOT_FOUND({ id: request.params.id });
});

app.use(notFoundHandler());
app.use(errorHandler({ onError: (error) => console.error(error) }));
app.listen(3000);
```

`GET /users/42` answers `404` with `content-type: application/problem+json`:

```json
{
    "type": "about:blank",
    "title": "Not Found",
    "status": 404,
    "detail": "User 42 does not exist",
    "code": "USER_NOT_FOUND",
    "params": { "id": "42" }
}
```

The client gets the same error back, typed:

```ts
// client.ts
import { ensureOk } from "http-response-client/client";
import { errors } from "./errors.js";

try {
    await ensureOk(await fetch("http://localhost:3000/users/42"));
} catch (error) {
    if (!errors.USER_NOT_FOUND.is(error)) throw error;
    console.log(`There is no user ${error.params.id}`);
}
```

Without a catalog, throw the class of the status: `throw new NotFound("User 42 does not exist")`.

## Frameworks

Every handler takes the same options and answers the same problem document. Each one is imported
from `http-response-client/<name>`.

| Framework | Import from | Setup |
| --- | --- | --- |
| Express | `express` | `app.use(notFoundHandler()); app.use(errorHandler());`, after the routes |
| Fastify | `fastify` | `app.setErrorHandler(errorHandler()); app.setNotFoundHandler(notFoundHandler());` |
| NestJS | `nest` | `@Module({ imports: [HttpErrorsModule.forRoot()] })` |
| Hono | `hono` | `app.onError(errorHandler()); app.notFound(notFoundHandler());` |
| Next.js, fetch handlers | `fetch` | `export const GET = withErrors(handler);` |
| `node:http` | `node` | `createServer(withErrors(listener));` |
| Koa | `koa` | `app.use(errorHandler()); app.use(notFoundHandler());`, before any other middleware |
| hapi | `hapi` | `await server.register(httpErrors);` |
| h3, Nitro | `h3` | `new H3({ onError: errorHandler() })` |
| Elysia | `elysia` | `new Elysia().onError(errorHandler())`, before the routes |
| SvelteKit | `sveltekit` | `export const GET = withErrors(handler);` in `+server.ts` |
| AWS Lambda | `lambda` | `export const handler = withErrors(async (event) => ...);` |

Details and limits of each one are in
[Frameworks](https://hector-ae21.github.io/http-response-client-docs/latest/frameworks/), and there are
runnable examples in [`examples/`](https://github.com/hector-ae21/http-response-client/tree/main/examples).

## Safety rules

- Statuses below 500 send their message, `details`, `params` and `extensions`.
- Statuses from 500 send the default message of the status only, unless the error is exposed on
  purpose: the errors of a catalog are exposed unless created with `expose: false`, and the
  `expose` option of an error or of the handler overrides the rule. Anything that is not an HTTP
  error is a hidden 500.
- **The `params` of a catalog are public**, and `code`, `type`, `title`, `instance` and `headers`
  are sent even when an error is hidden. Put no private data in them.
- Stacks and causes are never sent. An `Error` given where the options go becomes the `cause`.
- The error of another service is answered as a hidden 502, unless you `forward` it.
- What a server sends is not trusted by the client: check `params` with a guard.
- `onError` receives the thrown value as it is. It and its `remote` property can hold personal data
  or credentials, and removing them before logging is up to your application: see the
  [example](https://github.com/hector-ae21/http-response-client/blob/main/examples/logging/redact.mjs).

## Features

- [Getting started](https://hector-ae21.github.io/http-response-client-docs/latest/getting-started/):
  one class for each status, `createError`, `HttpError` and their options.
- [Error catalog](https://hector-ae21.github.io/http-response-client-docs/latest/guides/error-catalog/):
  `defineErrors` with typed params.
- [Validation](https://hector-ae21.github.io/http-response-client-docs/latest/guides/validation/): any
  Standard Schema, such as zod, valibot or arktype.
- [Databases](https://hector-ae21.github.io/http-response-client-docs/latest/guides/databases/): errors
  of Prisma Client as 400, 404, 409 and 503.
- [Translations](https://hector-ae21.github.io/http-response-client-docs/latest/guides/translations/):
  detail and title by `Accept-Language`.
- [Forwarding](https://hector-ae21.github.io/http-response-client-docs/latest/guides/forwarding/):
  errors of one service through another.
- [Logging](https://hector-ae21.github.io/http-response-client-docs/latest/guides/logging/): `onError`
  and request identifiers.
- [Formats](https://hector-ae21.github.io/http-response-client-docs/latest/guides/formats/): problem
  documents, the classic `{ name, message }` body or your own.
- [OpenAPI](https://hector-ae21.github.io/http-response-client-docs/latest/guides/openapi/): responses
  of a catalog.
- [Testing](https://hector-ae21.github.io/http-response-client-docs/latest/guides/testing/):
  `assertProblem`.
- [Reference](https://hector-ae21.github.io/http-response-client-docs/latest/reference/): every entry
  point and option.

## Supported versions

| Entry point | Tested with |
| --- | --- |
| `/express` | Express 4 and 5 |
| `/fastify` | Fastify 4 and 5 |
| `/nest` | NestJS 10, 11 and 12 on Express; 12 on Fastify |
| `/hono` | Hono 4, and Hono 5 on Node.js 22.12 or later |
| `/fetch` | Node.js `Request` and `Response`; Next.js 16 route handlers |
| `/node` | `node:http` |
| `/koa` | Koa 2 and 3 |
| `/hapi` | hapi 21 |
| `/h3` | h3 1 and 2; h3 2 needs Node.js 20.19 or later; Nitro 2.14 |
| `/elysia` | Elysia 1 on Node.js; Bun is not tested |
| `/sveltekit` | SvelteKit 2 and 3 |
| `/lambda` | API Gateway 1.0 and 2.0 and load balancer events, not on AWS itself |
| `/prisma` | Prisma Client 6 and 7 |

The root entry point and `/client` use only web APIs, so they also run in browsers. NestJS 12
ships only ES modules: to `require` `/nest` with it, Node.js 20.19 or later is needed.

## Migration

Version 3 removes what 2.x had deprecated and has no runtime dependencies. See
[MIGRATION.md](https://github.com/hector-ae21/http-response-client/blob/main/MIGRATION.md).

## Project

- [Changelog](CHANGELOG.md)
- [Contributing](CONTRIBUTING.md)
- [Security policy](SECURITY.md)

If this project is useful to you, you can support its maintenance on
[Ko-fi](https://ko-fi.com/hectorae21).

## License

[MIT](LICENSE)
