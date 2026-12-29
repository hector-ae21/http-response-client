---
title: Hono
description: Answer the errors of a Hono application with onError and notFound.
---

Register two handlers and every thrown error, `HTTPException` included, becomes a problem
document.

## Install

```console
npm install http-response-client hono
```

On Node.js you also need a server, such as `@hono/node-server`.

<a id="application"></a>
## A complete application

`app.request` sends a request without a server. To listen, pass `app.fetch` to `serve` of
`@hono/node-server`.

<!-- run -->

```ts title="app.ts"
import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";
import { NotFound } from "http-response-client";
import {
    errorHandler,
    notFoundHandler,
    type ErrorHandlerOptions,
    type HonoRequestLike,
} from "http-response-client/hono";

const app = new Hono();

const options: ErrorHandlerOptions<HonoRequestLike> = {
    onError: (original) => console.error(original),
};

app.onError(errorHandler(options));
app.notFound(notFoundHandler(options));

app.get("/users/:id", async (context) => {
    throw new NotFound(`User ${context.req.param("id")} does not exist`, {
        code: "USER_NOT_FOUND",
    });
});

app.get("/private", () => {
    throw new HTTPException(403, { message: "Members only" });
});

const response = await app.request("/users/42");
console.log(response.status, response.headers.get("content-type"));
console.log(await response.text());

console.log(await (await app.request("/private")).text());
console.log(await (await app.request("/nothing")).text());
```

`GET /users/42` answers:

```http
HTTP/1.1 404 Not Found
content-type: application/problem+json

{
    "type": "about:blank",
    "title": "Not Found",
    "status": 404,
    "detail": "User 42 does not exist",
    "code": "USER_NOT_FOUND"
}
```

<a id="order"></a>
## Order of registration

`onError` and `notFound` can be registered before or after the routes. Each one replaces the
previous handler of the same kind.

## Not found

`notFoundHandler(options)` answers a `NotFound`. It does not use the options of `onError`, so
give it the same object, as above.

## Async errors

Hono passes the rejections of `async` handlers and middleware to `onError`.

<a id="converted"></a>
## What the adapter converts

An `HTTPException` keeps its status, message and cause. `GET /private` above answers:

```json
{
    "type": "about:blank",
    "title": "Forbidden",
    "status": 403,
    "detail": "Members only"
}
```

An `HTTPException` created with its own `res` returns that response, unless it cannot be
built, for example because its body was already read. In that case it becomes a problem
document.

## Options

The [common options](../reference/options.md). `context.request` in them is `c.req`. For an
application with bindings or variables, give the type of the request as the type argument of
`errorHandler`.

## Limits

- Headers already set on the context, such as those of `hono/cors`, are kept, except those
  that would corrupt the error.
- Hono 4 only passes `Error` objects to `onError`. If you throw anything else, such as a text,
  Hono rejects the request itself. Hono 5 answers a hidden 500.
- The handler runs before the response is sent. It does not see what fails while a stream is
  being sent.

<a id="versions"></a>
## Tested versions

Hono 4, and Hono 5 on Node.js 22.12 or later.

See also [formats](../guides/formats.md) and [testing](../guides/testing.md).
