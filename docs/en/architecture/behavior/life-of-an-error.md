---
title: Life of an error
description: How a value thrown on the server becomes a response, and how the package decides what to hide.
---

This page follows a value from the `throw` of a route to the response. The way back is in
[Recovery on the client](recovery-on-the-client.md).

## From throw to response

![Sequence diagram: a route throws a value, the adapter gives it to core and writes the rendered error it gets back](../../../_assets/diagrams/server-response.svg)

[Open the PlantUML source](../../../_assets/diagrams/sources/server-response.puml)

| Step | What happens |
| --- | --- |
| 1 | The route throws a value, or its promise rejects with it. The adapter receives it |
| 2 | The `map` functions run in order. The first one that gives an `HttpError` wins |
| 3 | Without one, the value is converted to an `HttpError`, as in the next section |
| 4 | `requestId` reads the identifier of the request |
| 5 | `expose`, or the error itself, decides what may be sent |
| 6 | `translate` gives other texts, and `format` builds the body |
| 7 | `onError` receives the original value and the error that is being answered |
| 8 | The adapter removes the headers that described the response that was not sent, such as `etag`, and writes the error |

A 304 has no body, so step 6 is skipped for it.

## Hidden or exposed

![Activity diagram: find the error of a thrown value, replace it with a 502 if it comes from another service, and decide if its message is sent](../../../_assets/diagrams/exposure-decision.svg)

[Open the PlantUML source](../../../_assets/diagrams/sources/exposure-decision.puml)

First the package finds the error. The first row that applies decides:

| The thrown value | The error |
| --- | --- |
| A `map` function gives an `HttpError` for it | That error |
| It is an `HttpError` | The same one |
| The adapter knows it, as an `HttpException` in Nest | One with its status |
| It is an error of http-errors, of Boom or of version 1.x or 2.0 of this package | One with its status |
| It is a `URIError` with status 400, as Express gives for a path it cannot decode | A 400 |
| Anything else | A hidden 500 with the value as its cause |

If the result was read from the response of another service, a hidden 502 takes its place.

Then it decides what to show:

1. The `expose` option of the handler, if it is set, decides for every error. A function
   exposes an error only when it returns `true`.
2. Without that option, the `expose` property of the error decides. It is `true` below 500
   and `false` from 500, unless the error was created with another value. The errors of a
   catalog are exposed whatever their status is.

A hidden error sends the default message of its status. It still sends its `code`, `type`,
`title`, `instance` and headers:

<!-- run -->

```ts
import assert from 'node:assert/strict';
import { createError, renderError } from 'http-response-client';

const hidden = renderError(createError(503, 'The pool of db-2 is empty', { code: 'BUSY' }));
const exposed = renderError(createError(409, 'The email is taken', { code: 'EMAIL_TAKEN' }));

assert.ok(!hidden.body?.includes('db-2'));
console.log(hidden.body);
console.log(exposed.body);
```

The two bodies, one after the other:

```json
{
  "type": "about:blank",
  "title": "Service Unavailable",
  "status": 503,
  "detail": "The server is temporarily unable to handle the request because of overload or maintenance",
  "code": "BUSY"
}
```

```json
{
  "type": "about:blank",
  "title": "Conflict",
  "status": 409,
  "detail": "The email is taken",
  "code": "EMAIL_TAKEN"
}
```

## When an option fails

| Option | If it throws or gives something that is not valid |
| --- | --- |
| `map` | Hidden 500, with the failure as its cause. A promise counts as a failure |
| `format` | Hidden 500 as a problem document. A promise counts as a failure |
| `expose` | The error is hidden |
| `requestId` | The identifier is left out |
| `translate` | The original texts are kept |
| `onError` | Nothing. The response does not wait for it |

`onError` still receives the value that was thrown first.

## When the response has already started

The status and the headers cannot change once they are sent.

| Adapter | What it does |
| --- | --- |
| Express | Calls `onError` and gives the error to the next handler |
| `node:http`, Fastify, NestJS, Koa and h3 1 | Call `onError` and destroy the connection if the response is unfinished, so that the caller does not take it as complete |
| fetch, Hono, Elysia, SvelteKit, hapi, h3 2 and Lambda | Return a complete response instead of writing on one, so the adapter has no such case |

## Evidence

- Code: [`src/core/render.ts`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/render.ts),
  [`src/core/to-http-error.ts`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/to-http-error.ts),
  [`src/core/headers.ts`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/headers.ts),
  [`src/node/write.ts`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/node/write.ts)
- [`test/core.test.mjs`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/core.test.mjs): "never leaks the internals of unknown and
  server errors", "never throws while rendering"
- [`test/catalog.test.mjs`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/catalog.test.mjs): "exposes the errors whatever their
  status"
- [`test/node.test.mjs`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/node.test.mjs): "destroys the connection when the response
  has started"
