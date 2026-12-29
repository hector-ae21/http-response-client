---
title: Express
description: Answer every error of an Express application with a safe problem document.
---

Throw an HTTP error in a route and let one middleware answer it.

## Install

```console
npm install http-response-client express
```

<a id="application"></a>
## A complete application

<!-- run -->

```ts title="server.ts"
import express from "express";
import { NotFound } from "http-response-client";
import { errorHandler, notFoundHandler } from "http-response-client/express";

const app = express();
app.use(express.json());

app.get("/users/:id", async (request) => {
    throw new NotFound(`User ${request.params.id} does not exist`, { code: "USER_NOT_FOUND" });
});

app.post("/users", (request, response) => {
    response.status(201).json(request.body);
});

app.use(notFoundHandler());
app.use(errorHandler({ onError: (original) => console.error(original) }));

const server = app.listen(0, async () => {
    const address = server.address();
    if (address === null || typeof address === "string") throw new Error("No port");
    const base = `http://localhost:${address.port}`;

    const response = await fetch(`${base}/users/42`);
    console.log(response.status, response.headers.get("content-type"));
    console.log(await response.text());

    const badJson = await fetch(`${base}/users`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: "{",
    });
    console.log(badJson.status, await badJson.text());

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

1. Body parsers and other middleware.
2. Routes and routers.
3. `notFoundHandler()`.
4. `errorHandler()`, last.

Express only passes errors to an error middleware that is registered after the code that
failed.

## Not found

`notFoundHandler()` turns a request that no route answered into a `NotFound` error, so it gets
the same format, translation and `onError` as any other error.

## Async errors

Express 5 sends a rejected promise of a handler to the error middleware. Express 4 does not:
pass the error to `next` yourself, for example with `handler().catch(next)`.

<a id="converted"></a>
## What the adapter converts

Express has no error classes of its own. Errors of its body parsers come from `http-errors`
and keep their status. With the application above, `POST /users` with the body `{` answers:

```json
{
    "type": "about:blank",
    "title": "Bad Request",
    "status": 400,
    "detail": "Expected property name or '}' in JSON at position 1 (line 1 column 2)"
}
```

A body over the `limit` of `express.json` answers 413 in the same way. To validate the data of
a request, see [validation](../guides/validation.md).

## Options

`errorHandler` takes the [common options](../reference/options.md). `notFoundHandler` takes
none. Express types the request as `unknown` for the options: give your type with
`errorHandler<Request>({ ... })`.

## Limits

- If the response has already started, the error is reported to `onError` and passed to
  `next`.
- Errors raised outside the request cycle, such as in a timer or an event callback, never
  reach Express.

<a id="versions"></a>
## Tested versions

Express 4 and 5.

See also [frameworks](index.md) and [logging](../guides/logging.md).
