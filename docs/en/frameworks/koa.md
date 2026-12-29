---
title: Koa
description: Answer the errors of a Koa application with one middleware.
---

Put the middleware first and it answers everything that the rest of the chain throws.

## Install

```console
npm install http-response-client koa
```

<a id="application"></a>
## A complete application

<!-- run -->

```ts title="server.ts"
import Koa from "koa";
import { NotFound } from "http-response-client";
import { errorHandler, notFoundHandler } from "http-response-client/koa";

const app = new Koa();

app.use(errorHandler({ onError: (original) => console.error(original) }));
app.use(notFoundHandler());

app.use(async (context, next) => {
    const user = /^\/users\/([^/]+)$/.exec(context.path);
    if (user) {
        throw new NotFound(`User ${user[1]} does not exist`, { code: "USER_NOT_FOUND" });
    }
    if (context.path === "/search") context.throw(400, "term is required");
    await next();
});

const server = app.listen(0, async () => {
    const address = server.address();
    if (address === null || typeof address === "string") throw new Error("No port");
    const base = `http://localhost:${address.port}`;

    const response = await fetch(`${base}/users/42`);
    console.log(response.status, response.headers.get("content-type"));
    console.log(await response.text());

    console.log(await (await fetch(`${base}/search`)).text());
    console.log(await (await fetch(`${base}/nothing`)).text());
    server.close();
});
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

`errorHandler()` goes before every other middleware. `notFoundHandler()` goes after it, before
or after your routes.

## Not found

`notFoundHandler()` turns a 404 without a body, the answer of an unhandled request, into a
`NotFound` error.

## Async errors

Errors thrown in `async` middleware are answered. Always `await next()` or return it: an error
of a promise that the chain does not wait for is lost to the middleware.

<a id="converted"></a>
## What the adapter converts

The errors of `ctx.throw` and `ctx.assert` come from `http-errors` and keep their status.
`GET /search` above answers:

```json
{
    "type": "about:blank",
    "title": "Bad Request",
    "status": 400,
    "detail": "term is required"
}
```

<a id="error-event"></a>
## The error event

Every caught value is also emitted with `app.emit("error", ...)`, as Koa does. Your listeners
and the default logger of Koa keep working; the default logger skips exposed errors and 404s.
Log in one place only, either `onError` or your listener.

## Options

The [common options](../reference/options.md). `context.request` is `ctx.request`.
`notFoundHandler` takes none.

## Limits

- If the response has already started, the error is reported to `onError` and an unfinished
  response has its connection destroyed.
- Errors raised after the middleware, such as a failing body stream, are handled by Koa.

<a id="versions"></a>
## Tested versions

Koa 2 and 3.

See also [logging](../guides/logging.md) and [testing](../guides/testing.md).
