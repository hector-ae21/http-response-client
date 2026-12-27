# http-response-client

[![npm version](https://img.shields.io/npm/v/http-response-client.svg)](https://www.npmjs.com/package/http-response-client)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

HTTP errors for both sides of an API: thrown on the server, recovered on the client.

An API needs every failure to have the right status and a predictable body, and must not send
the message of an internal error to the client. With this library you throw an error class, and
the handler of your framework answers with an [RFC 9457](https://www.rfc-editor.org/rfc/rfc9457) problem
document. Messages of server errors and of unknown errors stay on the server. The code that calls
the API turns that response back into the same error, with `fetch`, axios or another client.

## Install

```console
npm install http-response-client
```

Requires Node.js 20 or later. Works with `import` and `require`, and ships its own types.

## Framework setups

Every adapter takes the same [options](#map-and-onerror) and answers the same problem document.

### Express

```js
import express from "express";
import { NotFound } from "http-response-client";
import { errorHandler, notFoundHandler } from "http-response-client/express";

const app = express();

app.get("/users/:id", (request) => {
    throw new NotFound(`User ${request.params.id} does not exist`, { code: "USER_NOT_FOUND" });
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
    "code": "USER_NOT_FOUND"
}
```

Express 5 also sends rejected promises to the handler; in Express 4, pass the errors of
asynchronous code to `next` yourself.

### Fastify

```js
import fastify from "fastify";
import { errorHandler, notFoundHandler } from "http-response-client/fastify";

const app = fastify();

app.setErrorHandler(errorHandler({ onError: (error) => console.error(error) }));
app.setNotFoundHandler(notFoundHandler());
```

The response is written with the methods of `reply`, so hooks such as `onSend` run. Fastify adds
`charset=utf-8` to the content type.

### NestJS

```ts
import { Module } from "@nestjs/common";
import { HttpErrorsModule } from "http-response-client/nest";

@Module({ imports: [HttpErrorsModule.forRoot()] })
export class AppModule {}
```

Or, without the module, `app.useGlobalFilters(new HttpErrorFilter(options))`. Both work on the
Express and Fastify platforms. `@nestjs/common` and `@nestjs/core` are optional peer
dependencies. In GraphQL and RPC contexts the filter does nothing, so Nest behaves as without it.
On a WebSocket gateway it sends what a `WsException` carries, as Nest does. Anything else,
an `Error` given to `WsException` included, is logged and sent as `Internal server error`.

### Hono

```js
import { Hono } from "hono";
import { errorHandler, notFoundHandler } from "http-response-client/hono";

const app = new Hono();

app.onError(errorHandler({ onError: (error) => console.error(error) }));
app.notFound(notFoundHandler());
```

Headers already set on the context, such as those of `hono/cors`, are kept. `context.request` is
`c.req`.

### Next.js and other fetch handlers

```ts
// app/users/[id]/route.ts
import { NotFound } from "http-response-client";
import { withErrors } from "http-response-client/fetch";

export const GET = withErrors(
    async (_request: Request, { params }: { params: Promise<{ id: string }> }) => {
        const { id } = await params;
        throw new NotFound(`User ${id} does not exist`);
    },
);
```

The handler keeps its arguments and always resolves to a `Response`. A thrown `Response` is
returned as it is, and the errors that Next.js throws for `redirect()`, `notFound()` and dynamic
rendering are thrown again. `errorResponse(error, options, request)` builds the response of an
error where there is no handler to wrap.

### node:http

```js
import { createServer } from "node:http";
import { NotFound } from "http-response-client";
import { withErrors } from "http-response-client/node";

createServer(
    withErrors(() => {
        throw new NotFound();
    }),
).listen(3000);
```

`withErrors` answers what the listener throws and what its promise rejects with.
`sendError(response, error, options, request)` answers one error. Neither throws: if the
response cannot be written, an empty 500 is sent or the connection is destroyed.

### Other frameworks

Each one takes the same options and answers the same problem document.

| Framework | Setup | Import from `http-response-client/...` |
| --- | --- | --- |
| Koa | `app.use(errorHandler()); app.use(notFoundHandler());`, before any other middleware | `koa` |
| hapi | `await server.register(httpErrors);`, or `server.ext("onPreResponse", errorHandler());` | `hapi` |
| h3 | `new H3({ onError: errorHandler() })`; in h3 1, `createApp({ onError: errorHandler() })` | `h3` |
| Elysia | `new Elysia().onError(errorHandler())`, before the routes | `elysia` |
| SvelteKit | `export const GET = withErrors(async ({ params }) => ...);` in `+server.ts` | `sveltekit` |
| AWS Lambda | `export const handler = withErrors(async (event) => ...);` | `lambda` |

- **Koa**: every caught value is also emitted with
  `app.emit("error", ...)`, as Koa does, so your listeners and the default logger, which skips
  exposed errors and 404s, keep working. `notFoundHandler()` turns a 404 without a body into a
  `NotFound`; it can also be registered after the routes. Errors raised after the middleware,
  such as a failing body stream, are handled by Koa.
- **hapi**: the plugin takes the handler options as its plugin options. Unknown routes, failed
  validations and authentication errors are answered too, and the headers of a Boom error and
  the CORS headers are kept, except those that describe another body, such as `ETag` or a
  `Cache-Control` that allows shared caching. hapi still writes its own debug log of server
  errors.
- **h3** logs unhandled errors itself unless the application is `silent`. h3 1 keeps only the
  `cause` of a thrown error that has one, so `new NotFound("...", { cause })` answers 500 there:
  wrap those handlers with `withErrors(handler, options)`, which also works in h3 2. The same
  applies to Nitro 2, whose `errorHandler` file can `export default errorHandler();`.
- **SvelteKit**: `redirect()` and a thrown `Response` work as before. `error(status, body)`
  gives a problem document with the message as `detail`, hidden from 500 like any other error.
  `context.request` is the request event. SvelteKit adds the headers of `setHeaders` after the
  handler returns, so a `cache-control` set there stays on the error response and cannot be
  removed: set caching headers on the `Response` you return instead.
- **Lambda**: for API Gateway REST and HTTP APIs, function URLs and Application Load Balancers,
  with asynchronous handlers. `context.request` is the event, and the response has the shape of
  its kind. A load balancer without multi-value headers carries only the last `set-cookie`.

There is a runnable example of each framework in [`examples/`](https://github.com/hector-ae21/http-response-client/tree/main/examples).

### Responses being prepared

Headers that would corrupt the error response, such as `Content-Encoding`, `Content-Length`,
`Trailer`, `ETag`, `Expires` or `Cache-Control`, are removed first. A `Cache-Control` with
`no-store`, `no-cache` or `private` is kept. A 304 keeps the `ETag`, `Cache-Control`, `Expires`
and `Last-Modified` of the route. If the response has already started, the error is reported to
`onError`. In Express it is then passed to `next`; the Fastify, NestJS, Koa, `node:http` and h3 1 adapters
destroy the connection of an unfinished response.

### What each adapter converts

These conversions run after `map` and before the ones of [other libraries](#errors-of-other-libraries).

| Adapter | Thrown value | Result |
| --- | --- | --- |
| `/fastify` | Failed schema validation | 400 with an `errors` member: `[{ detail, pointer, in }]` |
| `/fastify` | Error with an `FST_` code | Same status, message sent below 500 |
| `/fastify` | Syntax error of a JSON body | 400 |
| `/nest` | `HttpException` | Same status and message; a message list is joined and kept in `details`; other members of a custom response go to `details` |
| `/nest` on Fastify | Errors of Fastify | As `/fastify` |
| `/hono` | `HTTPException` | Same status, message and cause; one built with its own `res` returns it |
| `/hapi` | Boom responses | Same status and headers, message sent below 500; a [response error](#errors-of-other-libraries) of another service is a hidden 502 |
| `/hapi` | Validation error thrown again by `failAction` | 400 with an `errors` member: `[{ detail, pointer, in }]` |
| `/h3` | `H3Error`, `HTTPError` | Same status, message and headers; `data` goes to `details` |
| `/h3` | Unknown route of h3 2 | 404 with the default message, without the URL |
| `/elysia` | Failed validation | 422 with an `errors` member: `[{ detail, pointer, in }]`, also when `NODE_ENV` is `production`; the messages come from your schema or its validator |
| `/elysia` | Response that does not match its schema | Hidden 500 |
| `/elysia` | `PARSE`, `INVALID_COOKIE_SIGNATURE`, `NOT_FOUND` | 400, 400 and 404 |
| `/elysia` | Thrown `status(code, response)` | Same status; a text is the message, an object goes to `details` |
| `/sveltekit` | `error(status, body)` | Same status, message and `code`; other members of the body as extensions |

As everywhere, the message and details of a status of 500 or above are not sent. A validation
failure of Fastify looks like this, with `pointer` written as in RFC 9457 and `in` naming the part
of the request (`body`, `querystring`, `params` or `headers`):

```json
{ "errors": [{ "detail": "must be integer", "pointer": "#/age", "in": "body" }] }
```

### Supported versions

| Adapter | Tested with |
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
| `/elysia` | Elysia 1 on Node.js, with `app.handle` and `@elysiajs/node`; Bun is not tested |
| `/sveltekit` | SvelteKit 2 and 3 |
| `/lambda` | API Gateway 1.0 and 2.0 and load balancer events, not on AWS itself |

NestJS 12 ships only ES modules: to `require` `/nest` with it, Node.js 20.19 or later is needed.

## Your own error catalog

`defineErrors` declares the errors of your application once, in a file that the server and the
client can share:

```ts
// errors.ts
import { defineErrors } from "http-response-client";

export const errors = defineErrors(
    {
        USER_NOT_FOUND: {
            status: 404,
            message: ({ id }: { id: string }) => `User ${id} does not exist`,
        },
        OUT_OF_CREDIT: { status: 402, message: "Not enough credit" },
    },
    { type: (code) => `https://example.com/problems/${code}` },
);
```

```ts
// server.ts
import express from "express";
import { errorHandler } from "http-response-client/express";
import { errors } from "./errors.js";

const app = express();

app.get("/users/:id", (request) => {
    throw errors.USER_NOT_FOUND({ id: request.params.id });
});

app.use(errorHandler());
app.listen(3000);
```

`GET /users/42` answers `404`:

```json
{
    "type": "https://example.com/problems/USER_NOT_FOUND",
    "title": "Not Found",
    "status": 404,
    "detail": "User 42 does not exist",
    "code": "USER_NOT_FOUND",
    "params": { "id": "42" }
}
```

TypeScript requires exactly the params of the message function: `errors.USER_NOT_FOUND()`, an
unknown code or a param of another type do not compile. An error without params is created with
`errors.OUT_OF_CREDIT()`. Both forms take the options of any error as last argument, such as
`cause`, `details`, `headers` or `retryAfter`; code and status cannot be replaced.

| Member of a definition | Effect |
| --- | --- |
| `status` | Required. From 300 to 599. |
| `message` | Required. A string, or a function of one object of params. |
| `title`, `type` | Members of the problem document. |
| `headers` | Response headers. |
| `params` | Type guard of the params, applied by `is`. |

- The error is an instance of the class of its status: `instanceof NotFound` holds.
- **The params are public.** They are sent in the `params` member so that the client can read
  them: do not put private data in them.
- Catalog errors are exposed whatever their status, 500 and above included. Pass
  `{ expose: false }` to hide one.
- A definition that is not valid makes `defineErrors` throw. A message function that throws gives
  the default message of the status. Its parameter cannot have a default value.
- The catalog is enumerable: each entry has `code`, `status` and `definition`.

The types `ErrorCatalog` and `CatalogError` name a catalog and its errors:
`CatalogError<typeof errors>`, or `CatalogError<typeof errors, "USER_NOT_FOUND">` for one code.

## On the client

`http-response-client/client` uses only web APIs, so it runs in browsers and in Node.js.
`ensureOk` returns the response, or throws its error when the status is 400 or above:

```ts
// client.ts
import { ensureOk } from "http-response-client/client";
import { errors } from "./errors.js";

try {
    const response = await ensureOk(await fetch("http://localhost:3000/users/42"));
    console.log(await response.json());
} catch (error) {
    if (!errors.USER_NOT_FOUND.is(error)) throw error;
    console.log(`There is no user ${error.params.id}`);
}
```

`is` matches by code and status, so it recognises the errors read from a response and those of
another copy of the package. **Params received from a server are not trusted**: `is` only
guarantees that `params` is an object when the definition has a message function with params or a
guard. To check their members, give the definition a guard:

```ts
import { defineErrors } from "http-response-client";

const hasId = (value: unknown): value is { id: string } =>
    typeof (value as { id?: unknown }).id === "string";

defineErrors({
    USER_NOT_FOUND: {
        status: 404,
        message: ({ id }: { id: string }) => `User ${id} does not exist`,
        params: hasId,
    },
});
```

| Function | Result |
| --- | --- |
| `ensureOk(response, options?)` | A promise of the same response, rejected with the error from 400 up. |
| `parseError(response, options?)` | A promise of the error, or `undefined` below 400. |
| `errorFromResponse({ status, headers, body, url }, options?)` | The error, or `undefined` below 400. |

The error is an instance of the class of the status of the response, and has a `remote` property
with `status`, `url`, `headers`, `body` and `retryAfter` in seconds. `remote` is not enumerable,
and `headers` of the error stay empty. Reading an error consumes the body of the response, which
remains in `remote.body`. A body is read up to 1 MiB, which the `maxBodySize` option changes; the
rest of a stream is cancelled. A body already consumed or a stream that fails still gives an error
of the right status.

- `maxBodySize` does not limit a body that your client already read: with axios, set
  `maxContentLength` too.
- `remote.body` is what the other server sent, unchecked. Do not deep-merge it into your own
  objects.
- The functions set no time limit. Give one to the request with its signal, such as
  `fetch(url, { signal: AbortSignal.timeout(5000) })`, which also covers reading the body.

### axios

`errorFromResponse` takes a response that was already received:

```ts
import axios from "axios";
import { errorFromResponse } from "http-response-client/client";

const api = axios.create({ baseURL: "http://localhost:3000" });

api.interceptors.response.use(undefined, (error) => {
    const { response } = error;
    const httpError =
        response &&
        errorFromResponse({
            status: response.status,
            headers: response.headers,
            body: response.data,
            url: response.config.url,
        });
    throw httpError ?? error;
});
```

### Bodies understood

| Body | Read into the error |
| --- | --- |
| Problem document: `application/problem+json`, or JSON with a numeric `status` and `title` or `detail` | `detail` as message, `title`, `type`, `instance`, `code`, `details`, `params`; other members as `extensions` |
| Nest: `{ statusCode, message, error }` | `message`; a list is joined and kept in `details` |
| Fastify: `{ statusCode, code, error, message }` | `message`, `code` |
| `{ name, message }`, as the classic format | `name`, `message` |
| Anything else | Nothing: the default message of the status |

The status of the response always wins over the one in the body. Members of another type are
ignored, as are the `__proto__`, `constructor` and `prototype` keys.

## Validation

`validate(schema, value, options?)` checks a value with any
[Standard Schema](https://standardschema.dev), such as zod, valibot or arktype. It resolves to the
typed output or rejects with a 422:

```js
import express from "express";
import { z } from "zod";
import { errorHandler } from "http-response-client/express";
import { validate } from "http-response-client/validation";

const NewUser = z.object({ name: z.string(), age: z.number().min(18) });

const app = express();
app.use(express.json());

app.post("/users", async (request, response) => {
    const user = await validate(NewUser, request.body, { in: "body" });
    response.status(201).json(user);
});

app.use(errorHandler());
app.listen(3000);
```

`POST /users` with `{ "name": "Ada", "age": 12 }` answers `422`:

```json
{
    "type": "about:blank",
    "title": "Unprocessable Content",
    "status": 422,
    "detail": "Validation failed",
    "code": "VALIDATION_FAILED",
    "errors": [{ "detail": "Too small: expected number to be >=18", "pointer": "#/age", "in": "body" }]
}
```

- Options: `status` (422 or 400), `code`, `in`, and `maxIssues` (100 items by default).
- `detail` is the message of the schema and is sent. The library never adds the received value,
  but some messages quote it, such as those of valibot: set your own messages for private fields.
- Each `detail` and `pointer` is cut at 500 characters; a long pointer then names an ancestor of the value.
- `validateSync` is for synchronous schemas; `validationError([{ message, path }], options?)`
  builds the error by hand.
- On the client, `validationIssues(error)` gives the `errors` of an error read with `ensureOk` or
  `parseError`, typed as `ValidationIssue[]`.
- `map: schemaErrors(options?)` converts errors thrown by zod, valibot or arktype themselves. A
  schema that fails on your own data also becomes a 4xx then, so prefer `validate`.

## Prisma

```js
import { errorHandler } from "http-response-client/express";
import { prismaErrors } from "http-response-client/prisma";

app.use(errorHandler({ map: prismaErrors({ retryAfter: 5 }) }));
```

A unique constraint that fails (`P2002`) answers `409`, with nothing of the database:

```json
{
    "type": "about:blank",
    "title": "Conflict",
    "status": 409,
    "detail": "A record with the same value already exists",
    "code": "UNIQUE_CONSTRAINT"
}
```

| Prisma code | Status | `code` |
| --- | --- | --- |
| `P2001`, `P2015`, `P2018`, `P2025` | 404 | `RECORD_NOT_FOUND` |
| `P2002` | 409 | `UNIQUE_CONSTRAINT` |
| `P2003` | 409 | `FOREIGN_KEY_CONSTRAINT` |
| `P2014` | 409 | `RELATION_CONSTRAINT` |
| `P2034` | 409 | `WRITE_CONFLICT` |
| `P2000`, `P2006`, `P2011`, `P2012`, `P2019`, `P2020` | 400 | `INVALID_VALUE` |
| `P1001`, `P1002`, `P1008`, `P1017`, `P2024`, `P2037`, client that cannot start | 503 | `DATABASE_UNAVAILABLE` |

Anything else, validation errors of the client included, stays a hidden 500.
`codes: { P2002: (error) => new Conflict("Email taken") }` replaces one; returning `undefined`
keeps the built-in error. Tested with Prisma Client 6 and 7; Prisma ORM 8 is not covered. In
Prisma 7, an error that a driver adapter throws without a Prisma code stays a 500.

## Translations

`translator` builds the `translate` option from the texts of each language, looked up by
application code and then by status:

```js
import { errorHandler } from "http-response-client/express";
import { translator } from "http-response-client/i18n";
import { errors } from "./errors.js";

const translate = translator(
    {
        es: {
            USER_NOT_FOUND: ({ id }) => `No existe el usuario ${id}`,
            404: { title: "No encontrado" },
        },
    },
    { fallback: "en" },
);

app.use(errorHandler({ translate }));
```

With the [catalog](#your-own-error-catalog) above, `GET /users/42` with
`Accept-Language: es-MX` answers `404` with `Content-Language: es` and `Vary: Accept-Language`:

```json
{
    "type": "https://example.com/problems/USER_NOT_FOUND",
    "title": "No encontrado",
    "status": 404,
    "detail": "No existe el usuario 42",
    "code": "USER_NOT_FOUND",
    "params": { "id": "42" }
}
```

- `translator<typeof errors>(...)` checks codes and params against the catalog.
- A hidden error is only looked up by status, and neither its message nor its params reach the
  functions. `code` and `errors` are not translated.
- A text that is missing, or a function that fails, keeps the original one. `fallback` is the
  language of the requests that accept none of yours.
- In the classic format the detail replaces `message`; a format function receives
  `context.translation`. You can also write `translate(error, context)` yourself, returning
  `{ detail?, title?, language }`.
- `Vary` is added to the one already set, such as that of CORS.

## Between services

The error of another service is not the answer for your caller. When an error with `remote`
reaches the handler, `toHttpError` or `renderError`, the response is a hidden `502 Bad Gateway`
that keeps it as `cause`; `onError` receives the original. `forward` passes it on instead:

```ts
import express from "express";
import { ensureOk, forward } from "http-response-client/client";
import { errorHandler } from "http-response-client/express";
import { errors } from "./errors.js";

const app = express();

app.get("/accounts/:id", async (request, response) => {
    try {
        const user = await ensureOk(await fetch(`http://localhost:3000/users/${request.params.id}`));
        response.json(await user.json());
    } catch (error) {
        throw forward(error, { only: [errors.USER_NOT_FOUND] });
    }
});

app.use(errorHandler({ onError: (original) => console.error(original) }));
app.listen(3001);
```

- A 4xx error is copied without `remote`. Of the headers of the other service only `retry-after`
  is kept.
- `only` restricts what is passed on to catalog entries, codes and status codes. Use it:
  without it, every 4xx answer of the other service except 401 and 407, with its message and
  details, becomes yours.
- 401 and 407 are passed on only when listed in `only`: the credentials that failed are those of
  your service, not of your caller.
- Everything else, 5xx errors included, becomes the 502.
- A value that is not an error of another service is converted as `toHttpError` does.

`forward` is exported by both `http-response-client` and `http-response-client/client`.
`toProblem(error)` and `JSON.stringify(error)` describe the error as it is, so do not send them
for an error with `remote`.

## Throwing errors

Every class accepts a message and options, or a single object that carries both:

```js
import { Conflict, HttpError, createError, isHttpError } from "http-response-client";

new Conflict();
new Conflict("Email already registered", { code: "EMAIL_TAKEN" });
new Conflict({ msg: "Email already registered", code: "EMAIL_TAKEN" });

createError(409, "Email already registered");
createError(499, "Client closed request", { name: "ClientClosedRequest" });

isHttpError(new Conflict()); // true
new Conflict() instanceof HttpError; // true
```

`message` can be used instead of `msg`. `createError` returns an instance of the class of the
status, or an `HttpError` when there is none. A status outside 300 to 599 becomes 500.

An error has `status`, `statusCode`, `name`, `message`, `headers`, `expose` and the options it
was given, plus `response` (`{ name, message }`) and `toObject()` (`{ status, res }`).
`JSON.stringify(error)` gives the public problem document.

## Options

| Option | Effect |
| --- | --- |
| `name` | Replaces the default name. |
| `code` | Application code, always sent. |
| `details` | Extra information, sent only when the error is exposed. |
| `cause` | Underlying reason, never sent. |
| `headers` | Response headers. |
| `expose` | Whether message, details and extensions are sent. |
| `type`, `title`, `instance` | Members of the problem document. |
| `extensions` | Additional members of the problem document, sent only when the error is exposed. |
| `params` | `params` member of the problem document, sent only when the error is exposed. |
| `location` | `Location` header. |
| `retryAfter` | `Retry-After` header, from seconds or a `Date`. |
| `allow` | `Allow` header, from a list of methods. |
| `authenticate` | `WWW-Authenticate` header, from a string or a list. |

```js
import { TooManyRequests, Unauthorized, createError } from "http-response-client";

new TooManyRequests({ retryAfter: 60 });
new Unauthorized({ authenticate: 'Bearer realm="api"' });
createError(302, { location: "/login" });
```

## What is sent and what is hidden

| Error | Message, details, params and extensions |
| --- | --- |
| Status below 500 | Sent |
| Error of a catalog | Sent, whatever the status |
| Error read from another service | Answered as a hidden 502 |
| Status 500 or above | Hidden: `detail` is the default message of the status |
| Anything that is not an HTTP error | Answered as a hidden 500 |

`expose` on an error changes the rule for that error. The `expose` option of the handler, a
boolean or a function `(error, original) => boolean`, overrides it for all of them, for example
during development:

```js
errorHandler({ expose: process.env.NODE_ENV === "development" });
```

`code`, `type`, `title`, `instance` and `headers` are sent even when the error is hidden, so do
not put private data in them. Stacks and causes are never sent.

## Formats

`format` selects the body of the response:

| Value | Content type | Body |
| --- | --- | --- |
| `"problem"` (default) | `application/problem+json` | Problem document |
| `"classic"` | `application/json` | `{ "name": "...", "message": "..." }` |
| function | `application/json` unless `contentType` is returned | Yours |

```js
errorHandler({ format: "classic" });

errorHandler({
    format: (error, { expose }) => ({
        body: { error: error.code ?? error.status, ...(expose && { reason: error.message }) },
    }),
});
```

A format function receives the whole error, hidden message included: check `expose` before
sending it. A string body is sent as is; anything else is serialised as JSON.

## map and onError

`map` turns your own errors into HTTP errors. It takes a function or a list of them; the first
one that returns an error wins. `onError` is called once for each error with the original value,
which is the place to log it.

```js
import { Conflict } from "http-response-client";
import { errorHandler } from "http-response-client/express";

class DuplicateKey extends Error {}

errorHandler({
    map: (value) => (value instanceof DuplicateKey ? new Conflict("Already exists") : undefined),
    onError: (original, { error, request }) => {
        if (error.status >= 500) console.error(request.method, request.url, original);
    },
});
```

Both `map` and a format function are synchronous; if one of them fails, the response is a
generic 500. The response does not wait for `onError`, and its failures are ignored.

In TypeScript, give the type of the request of your framework to read all of it:
`errorHandler<Request>({ ... })`. Without it, Express types it as `unknown` and the other adapters
as the members they share with their framework, such as `url`.

### Logging and tracing

`onError` receives the original value and `{ error, request, requestId }`.

```js
import pino from "pino";

const logger = pino();

errorHandler({
    onError: (original, { error, requestId }) => {
        const level = error.status >= 500 ? "error" : "info";
        logger[level]({ err: original, status: error.status, requestId }, "request failed");
    },
});
```

```js
import * as Sentry from "@sentry/node";

errorHandler({
    onError: (original, { error, requestId }) => {
        if (error.status < 500) return;
        Sentry.captureException(original, { tags: { status: error.status, requestId } });
    },
});
```

```js
import { SpanStatusCode, trace } from "@opentelemetry/api";

errorHandler({
    onError: (original, { error }) => {
        const span = trace.getActiveSpan();
        if (!span || error.status < 500) return;
        span.recordException(original instanceof Error ? original : String(original));
        span.setStatus({ code: SpanStatusCode.ERROR });
    },
});
```

## Request identifier

`requestId` gives each problem document the identifier of its request, so that what a user
reports can be found in your logs:

```js
errorHandler({ requestId: (request) => request.headers["x-request-id"] });
```

It is sent in the `requestId` member, also for hidden errors, and given to `onError` and to a
format function; the classic format does not change. The value must be 1 to 200 visible ASCII
characters, otherwise it is left out, as when the function fails. An identifier taken from a
request header is chosen by the caller. On the client it is `error.remote.requestId`.
`requestId` is a reserved member: an extension of that name is not sent.

## OpenAPI

`http-response-client/openapi` documents the errors of a catalog:

```js
import { defineErrors } from "http-response-client";
import { components, errorResponses } from "http-response-client/openapi";

const errors = defineErrors({
    USER_NOT_FOUND: { status: 404, message: ({ id }) => `User ${id} does not exist` },
    OUT_OF_CREDIT: { status: 402, message: "Not enough credit" },
});

const document = {
    openapi: "3.1.0",
    info: { title: "Users", version: "1.0.0" },
    paths: {
        "/users/{id}": {
            get: {
                responses: errorResponses(errors, {
                    ref: true,
                    params: { USER_NOT_FOUND: { id: "42" } },
                }),
            },
        },
    },
    components: components(),
};
```

There is one response for each status, with one example for each code. A message built from
params uses the ones given in `params`, and the default message of the status without them.
`validation: true` adds the 422 response of [`validate`](#validation), with its `errors` member;
give it the options of your `validate` calls, such as `{ status: 400, in: "body" }`, when they
change the status, the code or `in`.

`ref` refers to the `Problem` schema of `components()`; without it each response carries the
schema, which `problemSchema()` returns. Pass `version: "3.0"` for an OpenAPI 3.0 document. A
list of entries, such as `[errors.USER_NOT_FOUND]`, documents only those.

## Testing your API

`assertProblem` checks a response of `fetch`, supertest, the `inject` of Fastify or hapi, or a
Lambda result, with any test framework:

```js
import assert from "node:assert/strict";
import { defineErrors } from "http-response-client";
import { errorResponse } from "http-response-client/fetch";
import { assertProblem } from "http-response-client/testing";

const errors = defineErrors({
    USER_NOT_FOUND: { status: 404, message: ({ id }) => `User ${id} does not exist` },
});

const response = errorResponse(errors.USER_NOT_FOUND({ id: "42" }));

await assertProblem(response, errors.USER_NOT_FOUND);
const error = await assertProblem(response, { status: 404, params: { id: "42" } });
assert.equal(error.message, "User 42 does not exist");
```

The expected value is a status, a catalog entry or members of the problem document. It returns
the error, and throws an `AssertionError` that lists each difference.

## Errors of other libraries

| Thrown value | Result |
| --- | --- |
| Error of [http-errors](https://www.npmjs.com/package/http-errors), including those of `express.json()` | Same status, headers and `expose` |
| [Boom](https://www.npmjs.com/package/@hapi/boom) error | Same status and headers, message sent below 500 |
| Boom error with `data.isResponseError`, as those of [Wreck](https://www.npmjs.com/package/@hapi/wreck) | Hidden `502 Bad Gateway`, without their headers |
| Error of an earlier version of this library | Same status, name and message |
| `URIError` with status 400 | `BadRequest` |
| Anything else | Hidden `InternalServerError` with the value as `cause` |

A `status` or `statusCode` property alone is not trusted: the error of an HTTP client carries
the status of another server. Errors of http-errors, Boom, Fastify and hapi are only recognized
when they are real `Error` objects, of any realm: a plain object with the same members, such as
parsed JSON, is a hidden 500. The `schemaErrors` mapper ignores plain objects too.

## Other servers

`toHttpError(value)` converts any value, `toProblem(error)` builds the problem document, and
`renderError(value, options, context)` returns the status, headers and body to write:

```js
import { renderError } from "http-response-client";

const { status, headers, body } = renderError(new Error("database down"));
// status 500, content-type application/problem+json, without the message
```

## Errors

| Status | Class | Title | `name` when it differs |
| --- | --- | --- | --- |
| 300 | `MultipleChoice` | Multiple Choices |  |
| 301 | `MovedPermanently` | Moved Permanently |  |
| 302 | `Found` | Found |  |
| 303 | `SeeOther` | See Other |  |
| 304 | `NotModified` | Not Modified |  |
| 305 | `UseProxy` | Use Proxy |  |
| 307 | `TemporaryRedirect` | Temporary Redirect |  |
| 308 | `PermanentRedirect` | Permanent Redirect |  |
| 400 | `BadRequest` | Bad Request |  |
| 401 | `Unauthorized` | Unauthorized |  |
| 402 | `PaymentRequired` | Payment Required |  |
| 403 | `Forbidden` | Forbidden |  |
| 404 | `NotFound` | Not Found |  |
| 405 | `MethodNotAllowed` | Method Not Allowed |  |
| 406 | `NotAcceptable` | Not Acceptable |  |
| 407 | `ProxyAuthenticationRequired` | Proxy Authentication Required |  |
| 408 | `RequestTimeout` | Request Timeout |  |
| 409 | `Conflict` | Conflict |  |
| 410 | `Gone` | Gone |  |
| 411 | `LengthRequired` | Length Required |  |
| 412 | `PreconditionFailed` | Precondition Failed |  |
| 413 | `PayloadTooLarge` | Content Too Large |  |
| 414 | `UriTooLong` | URI Too Long |  |
| 415 | `UnsupportedMediaType` | Unsupported Media Type |  |
| 416 | `RequestedRangeNotSatisfiable` | Range Not Satisfiable |  |
| 417 | `ExpectationFailed` | Expectation Failed |  |
| 418 | `ImATeapot` | I'm a Teapot | `IAmATeapot` |
| 421 | `MisdirectedRequest` | Misdirected Request |  |
| 422 | `UnprocessableEntity` | Unprocessable Content |  |
| 423 | `Locked` | Locked |  |
| 424 | `FailedDependency` | Failed Dependency |  |
| 425 | `TooEarly` | Too Early |  |
| 426 | `UpgradeRequired` | Upgrade Required | `Upgrade Required` |
| 428 | `PreconditionRequired` | Precondition Required |  |
| 429 | `TooManyRequests` | Too Many Requests | `Too Many Requests` |
| 431 | `RequestHeaderFieldsTooLarge` | Request Header Fields Too Large |  |
| 451 | `UnavailableForLegalReasons` | Unavailable For Legal Reasons |  |
| 500 | `InternalServerError` | Internal Server Error |  |
| 501 | `NotImplemented` | Not Implemented |  |
| 502 | `BadGateway` | Bad Gateway |  |
| 503 | `ServiceUnavailable` | Service Unavailable |  |
| 504 | `GatewayTimeout` | Gateway Timeout |  |
| 505 | `HttpVersionNotSupported` | HTTP Version Not Supported |  |
| 506 | `VariantAlsoNegotiates` | Variant Also Negotiates |  |
| 507 | `InsufficientStorage` | Insufficient Storage |  |
| 508 | `LoopDetected` | Loop Detected |  |
| 510 | `NotExtended` | Not Extended |  |
| 511 | `NetworkAuthenticationRequired` | Network Authentication Required |  |

## Migrating from errorCatcher

`middlewares.errorCatcher` still works and is deprecated. It sends the message of every error,
internal ones included.

```js
// Before
app.use((error, request, response, next) => {
    client.middlewares.errorCatcher(error, response);
});

// After
app.use(errorHandler({ format: "classic" }));
```

With `format: "classic"` the body keeps the `{ name, message }` shape, and unknown and server
errors no longer show their own name and message. Remove the option to answer with problem
documents. The default export (`client.errors`, `client.createError`, `client.isHttpError`)
keeps working.

## Project

- [Changelog](CHANGELOG.md)
- [Contributing](CONTRIBUTING.md)
- [Security policy](SECURITY.md)

If this project is useful to you, you can support its maintenance on
[Ko-fi](https://ko-fi.com/hectorae21).

## License

[MIT](LICENSE)
