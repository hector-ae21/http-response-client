---
title: hapi
description: Answer every Boom response of a hapi server with a problem document.
---

Register one plugin and every error response of hapi becomes a problem document, unknown
routes, validation and authentication included.

## Install

```console
npm install http-response-client @hapi/hapi
```

<a id="application"></a>
## A complete application

`server.inject` sends a request without listening. Call `await server.start()` to serve.

<!-- run -->

```ts title="server.ts"
import Hapi from "@hapi/hapi";
import { NotFound } from "http-response-client";
import { httpErrors } from "http-response-client/hapi";

const server = Hapi.server({ port: 3000 });

await server.register({
    plugin: httpErrors,
    options: { onError: (original: unknown) => console.error(original) },
});

server.route({
    method: "GET",
    path: "/users/{id}",
    handler: (request) => {
        throw new NotFound(`User ${request.params.id} does not exist`, { code: "USER_NOT_FOUND" });
    },
});

server.route({
    method: "GET",
    path: "/search",
    options: {
        validate: {
            query: async () => {
                throw Object.assign(new Error("term is required"), {
                    details: [{ message: "term is required", path: ["term"] }],
                });
            },
            failAction: (_request, _toolkit, error) => {
                throw error ?? new Error("Validation failed");
            },
        },
    },
    handler: () => "ok",
});

const response = await server.inject("/users/42");
console.log(response.statusCode, response.headers["content-type"]);
console.log(response.payload);

console.log((await server.inject("/search")).payload);
console.log((await server.inject("/nothing")).payload);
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

`server.register(httpErrors)` adds an `onPreResponse` extension, which applies to all routes.
If you have other `onPreResponse` extensions, the order between them decides which one sees the
response first. Without the plugin, use `server.ext("onPreResponse", errorHandler(options))`.

## Not found

Nothing to set up: the 404 of hapi for an unknown route is converted.

```json
{
    "type": "about:blank",
    "title": "Not Found",
    "status": 404,
    "detail": "Not Found"
}
```

## Async errors

hapi turns the rejection of an `async` handler into an error response, which the plugin answers.

<a id="converted"></a>
## What the adapter converts

| Response of hapi | Result |
| --- | --- |
| Boom error | Same status and headers; message sent below 500 |
| Validation error that a `failAction` throws again | 400 with an `errors` member |
| Boom error that reports the response of another service, as those of Wreck | Hidden 502 |

A successful response is left as it is. By default hapi answers a failed validation without
details. The `errors` member appears when your `failAction` throws the validation error again,
as `GET /search` does above:

```json
{
    "type": "about:blank",
    "title": "Bad Request",
    "status": 400,
    "detail": "term is required",
    "errors": [{ "detail": "term is required", "pointer": "#/term", "in": "query" }]
}
```

## Options

The [common options](../reference/options.md), given as plugin options. `context.request` is
the hapi request.

## Limits

- The headers of the Boom error and the CORS headers are kept, except those that would corrupt
  the problem or describe another body, such as `etag` or a `cache-control` that allows shared
  caching. For the response of another service, only the CORS and `vary` headers are kept.

<a id="versions"></a>
## Tested versions

hapi 21.

See also [validation](../guides/validation.md) and [logging](../guides/logging.md).
