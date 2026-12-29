---
title: Elysia
description: Answer the errors of Elysia on Node.js, failed validations included.
---

Register one error hook and the errors of your routes and of Elysia become problem documents.

## Install

```console
npm install http-response-client elysia @elysiajs/node
```

<a id="application"></a>
## A complete application

`app.handle` sends a request without a server. To listen on Node.js, call `app.listen`.

<!-- run -->

```ts title="app.ts"
import { node } from "@elysiajs/node";
import { Elysia, t } from "elysia";
import { NotFound } from "http-response-client";
import { errorHandler } from "http-response-client/elysia";

const app = new Elysia({ adapter: node() })
    .onError(errorHandler({ onError: (original) => console.error(original) }))
    .get("/users/:id", async ({ params }) => {
        throw new NotFound(`User ${params.id} does not exist`, { code: "USER_NOT_FOUND" });
    })
    .post("/users", ({ body }) => body, {
        body: t.Object({ name: t.String(), age: t.Number() }),
    });

const response = await app.handle(new Request("http://localhost/users/42"));
console.log(response.status, response.headers.get("content-type"));
console.log(await response.text());

const invalid = await app.handle(
    new Request("http://localhost/users", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: "Ada", age: "old" }),
    }),
);
console.log(await invalid.text());

console.log(await (await app.handle(new Request("http://localhost/nothing"))).text());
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

Call `onError(errorHandler())` before the routes. A hook of Elysia does not apply to the routes
registered before it: their errors get the answer of Elysia.

## Not found

No setup is needed: the `NOT_FOUND` error of Elysia answers 404.

## Async errors

Errors thrown in `async` handlers reach the hook.

<a id="converted"></a>
## What the adapter converts

| Thrown by Elysia | Result |
| --- | --- |
| Failed validation | 422 with `code` `VALIDATION` and an `errors` member |
| Response that does not match its schema | Hidden 500 |
| `PARSE`, `INVALID_COOKIE_SIGNATURE`, `NOT_FOUND` | 400, 400 and 404 |
| `throw status(code, response)`, from 300 up | Same status; a text is the message, an object goes to `details` |

`validate` of `/validation` uses `VALIDATION_FAILED` instead. To translate both, give a text
to each code.

A thrown `Response`, and a thrown `status` below 300, are left to Elysia. The same application
answers `POST /users` with a wrong `age`:

```json
{
    "type": "about:blank",
    "title": "Unprocessable Content",
    "status": 422,
    "detail": "The request is well-formed but contains semantic errors",
    "code": "VALIDATION",
    "errors": [{ "detail": "Expected number", "pointer": "#/age", "in": "body" }]
}
```

The `errors` member is also sent when `NODE_ENV` is `production`. Its messages come from your
schema or its validator, so set your own for private fields.

## Options

The [common options](../reference/options.md). `context.request` is the `Request`.

## Limits

- A value that you `return`, such as `return status(404, "gone")`, is a normal response and the
  hook does not see it.
- With a Standard Schema, a key that contains a dot is split in two in the `pointer`, and a key
  named `root` cannot be told apart from the whole value.
- Headers set on `set.headers` are kept, except those that would corrupt the error.

<a id="versions"></a>
## Tested versions

Elysia 1 on Node.js, with `app.handle` and `@elysiajs/node`. Bun is not tested.

See also [validation](../guides/validation.md) and [testing](../guides/testing.md).
