---
title: Frameworks
description: Choose the adapter of your Node.js framework and see what all of them share.
nav: Frameworks overview
---

Pick your framework, register its handler and every thrown error becomes a safe
[problem document](../reference/problem-document.md). Each adapter is a subpath of the
package, and the package installs no framework for you.

<a id="choose"></a>
## Choose your page

Import each setup from `http-response-client/<name>`.

| Framework | Import | Setup | Tested with |
| --- | --- | --- | --- |
| [Express](express.md) | `/express` | `app.use(errorHandler())`, after the routes | Express 4 and 5 |
| [Fastify](fastify.md) | `/fastify` | `app.setErrorHandler(errorHandler())` | Fastify 4 and 5 |
| [NestJS](nestjs.md) | `/nest` | `imports: [HttpErrorsModule.forRoot()]` | NestJS 10, 11 and 12 |
| [Hono](hono.md) | `/hono` | `app.onError(errorHandler())` | Hono 4 and 5 |
| [Next.js and fetch](nextjs-and-fetch.md) | `/fetch` | `withErrors(handler)` | Next.js 16 and fetch handlers |
| [Node.js http](node-http.md) | `/node` | `createServer(withErrors(listener))` | `node:http` |
| [Koa](koa.md) | `/koa` | `app.use(errorHandler())`, first | Koa 2 and 3 |
| [hapi](hapi.md) | `/hapi` | `server.register(httpErrors)` | hapi 21 |
| [h3](h3.md) | `/h3` | `new H3({ onError: errorHandler() })` | h3 1 and 2, Nitro 2.14 |
| [Elysia](elysia.md) | `/elysia` | `.onError(errorHandler())`, before the routes | Elysia 1 on Node.js |
| [SvelteKit](sveltekit.md) | `/sveltekit` | `withErrors(handler)` | SvelteKit 2 and 3 |
| [AWS Lambda](aws-lambda.md) | `/lambda` | `withErrors(handler)` | Simulated events |

<a id="common"></a>
## What they all share

<a id="same-options"></a>
### The same options

Every adapter takes `format`, `expose`, `map`, `translate`, `onError` and `requestId`. hapi
takes them as plugin options. See [options](../reference/options.md). The type of the request
that the options receive depends on the framework.

<a id="same-response"></a>
### The same response

The default answer is `application/problem+json`. Messages of server errors and of unknown
errors stay on the server: see [exposing rules](../reference/exposing-rules.md). Each adapter
also converts the errors of its own framework, after your `map` option. Errors of
`http-errors` and Boom keep their status everywhere.

<a id="headers"></a>
### Headers already set

An adapter that writes on a response that is being prepared keeps the headers already there,
such as those of CORS. It removes first the ones that would corrupt the error:
`content-encoding`, `content-language`, `content-length`, `content-range`,
`content-disposition`, `trailer`, `transfer-encoding`, `etag`, `expires`, `last-modified` and
`cache-control`. A `cache-control` with `no-store`, `no-cache` or `private` is kept. A 304
keeps `etag`, `cache-control`, `expires` and `last-modified`. Handlers that only return a new
`Response`, such as those of `/fetch`, start from the headers of the error.

The `headers` of an error are sent, except those that describe the body, such as
`content-type` and `content-length`.

<a id="started"></a>
### When the response has started

The status and headers are already on the wire, so no problem document can be sent. The error
still reaches `onError`.

| Adapter | Then |
| --- | --- |
| Express | Passes the error to `next` |
| Fastify, NestJS, Koa, `node:http`, h3 1 | Destroys the connection of an unfinished response |

The adapters that return a `Response` or a result (Hono, fetch, h3 2, Elysia, SvelteKit,
Lambda) run before anything is sent. They do not see what fails while a stream body is being
sent. The hapi handler runs before the response is sent.

<a id="head-and-redirects"></a>
### HEAD, 304 and redirects

- A `HEAD` request gets the status and headers of the error, and no body is sent.
- A 304 has no body.
- An error with a 3xx status, such as `createError(302, { location: "/login" })`, sends the
  `location` header. The value is percent-encoded where needed.

<a id="other"></a>
## A framework that is not listed

Choose the closest entry point:

- A Node.js server response: `sendError` and `withErrors` of
  [`/node`](node-http.md).
- A handler that takes a `Request` and returns a `Response`: `withErrors` and `errorResponse`
  of [`/fetch`](nextjs-and-fetch.md).
- Anything else: `renderError` from the package root. It returns the status, the headers, the
  body and the error, and you write them. It does not throw.

<!-- run -->

```ts title="custom.ts"
import { renderError, NotFound } from "http-response-client";

const rendered = renderError(new NotFound("User 42 does not exist"), {
    onError: (original) => console.error(original),
});

console.log(rendered.status);
console.log(rendered.headers);
console.log(rendered.body);
```

`rendered.body` is `null` when the response has no body. Headers have lowercase names, and a
value can be a list, as with `set-cookie`. Handling a response that has already started is up
to you. See [entry points](../reference/entry-points.md).
