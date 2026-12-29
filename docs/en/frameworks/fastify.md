---
title: Fastify
description: Answer the errors of a Fastify application, schema validation included.
---

Give the handler to Fastify and every error, its own validation errors included, becomes a
problem document.

## Install

```console
npm install http-response-client fastify
```

<a id="application"></a>
## A complete application

<!-- run -->

```ts title="server.ts"
import fastify, { type FastifyRequest } from "fastify";
import { NotFound } from "http-response-client";
import { errorHandler, notFoundHandler } from "http-response-client/fastify";

const app = fastify();

app.setErrorHandler(
    errorHandler<FastifyRequest>({
        onError: (original, { request }) => console.error(request?.routeOptions.url, original),
    }),
);
app.setNotFoundHandler(notFoundHandler());

app.get<{ Params: { id: string } }>("/users/:id", async (request) => {
    throw new NotFound(`User ${request.params.id} does not exist`, { code: "USER_NOT_FOUND" });
});

app.post(
    "/users",
    {
        schema: {
            body: {
                type: "object",
                required: ["name"],
                properties: { name: { type: "string" }, age: { type: "integer" } },
            },
        },
    },
    async (request) => request.body,
);

const response = await app.inject("/users/42");
console.log(response.statusCode, response.headers["content-type"]);
console.log(response.body);

const invalid = await app.inject({ method: "POST", url: "/users", payload: { age: "old" } });
console.log(invalid.body);

const badJson = await app.inject({
    method: "POST",
    url: "/users",
    headers: { "content-type": "application/json" },
    payload: "{",
});
console.log(badJson.body);

const media = await app.inject({
    method: "POST",
    url: "/users",
    headers: { "content-type": "text/csv" },
    payload: "a,b",
});
console.log(media.body);

console.log((await app.inject("/nothing")).body);
await app.close();
```

`GET /users/42` answers:

```http
HTTP/1.1 404 Not Found
content-type: application/problem+json; charset=utf-8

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

Call `setErrorHandler` and `setNotFoundHandler` on the instance before your plugins and
routes. A plugin that sets its own error handler uses that one.

## Not found

`notFoundHandler()` goes to `setNotFoundHandler`. It throws a `NotFound` that the error handler
answers, so register both.

## Async errors

Fastify handles the rejection of an `async` handler or hook. Nothing else is needed.

<a id="converted"></a>
## What the adapter converts

| Thrown by Fastify | Response |
| --- | --- |
| Failed schema validation | 400 with an `errors` member |
| Error with an `FST_` code | Same status; message and code sent below 500 |
| Syntax error of a JSON body | 400 |

With the application above, `POST /users` with `{ "age": "old" }` answers:

```json
{
    "type": "about:blank",
    "title": "Bad Request",
    "status": 400,
    "detail": "body must have required property 'name'",
    "code": "FST_ERR_VALIDATION",
    "errors": [
        {
            "detail": "must have required property 'name'",
            "pointer": "#/name",
            "in": "body"
        }
    ]
}
```

Each item has a `pointer` as in RFC 9457 and `in` with the part of the request: `body`,
`querystring`, `params` or `headers`. At most 100 items are listed. A request with a content
type that no parser accepts answers 415 with `FST_ERR_CTP_INVALID_MEDIA_TYPE` as `code`.

## Options

`errorHandler` takes the [common options](../reference/options.md). Use
`errorHandler<FastifyRequest>` to read the whole request in them. `notFoundHandler` takes none.

## Limits

- The response is written with the methods of `reply`, so hooks such as `onSend` run.
- Fastify adds `charset=utf-8` to the content type.
- If the response has already started, the error is reported to `onError` and an unfinished
  response has its connection destroyed.

<a id="versions"></a>
## Tested versions

Fastify 4 and 5.

See also [validation](../guides/validation.md) and [testing](../guides/testing.md).
