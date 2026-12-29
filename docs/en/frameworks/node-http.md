---
title: Node.js http
description: Answer errors in a plain node:http server, with no framework.
---

Wrap your request listener and it answers what it throws and what its promise rejects with.

## Install

```console
npm install http-response-client
```

<a id="application"></a>
## A complete application

<!-- run -->

```ts title="server.ts"
import { createServer } from "node:http";
import { MethodNotAllowed, NotFound } from "http-response-client";
import { withErrors } from "http-response-client/node";

const server = createServer(
    withErrors(
        async (request, response) => {
            const user = /^\/users\/([^/]+)$/.exec(request.url ?? "");
            if (!user) throw new NotFound();
            if (request.method !== "GET") throw new MethodNotAllowed({ allow: ["GET"] });
            if (user[1] !== "1") {
                throw new NotFound(`User ${user[1]} does not exist`, { code: "USER_NOT_FOUND" });
            }
            response.end("Ada");
        },
        { onError: (original) => console.error(original) },
    ),
);

server.listen(0, async () => {
    const address = server.address();
    if (address === null || typeof address === "string") throw new Error("No port");
    const base = `http://localhost:${address.port}`;

    const response = await fetch(`${base}/users/42`);
    console.log(response.status, response.headers.get("content-type"));
    console.log(await response.text());

    const wrongMethod = await fetch(`${base}/users/1`, { method: "DELETE" });
    console.log(wrongMethod.status, wrongMethod.headers.get("allow"));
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

There is nothing to register: give `createServer` the wrapped listener. To answer one error
yourself, call `sendError(response, error, options, request)`.

## Not found

Routing is yours. Throw `NotFound` for what you do not serve, and `MethodNotAllowed` with
`allow` for a method you do not accept. The `allow` header of the second request is `GET`.

## Async errors

The rejection of the promise that the listener returns is answered. An error thrown inside a
callback, such as `request.on("data", ...)`, is outside that promise: call `sendError` there,
or wrap the work in a promise that the listener returns.

<a id="converted"></a>
## What the adapter converts

There is no framework, so only the [common conversion](../reference/create-and-convert.md)
applies.

## Options

The [common options](../reference/options.md). `request` is the `IncomingMessage` of the
listener.

## Limits

- Headers already set on the response are kept, except those that would corrupt the error.
- `sendError` and `withErrors` do not throw: if the response cannot be written, an empty 500 is
  sent or the connection is destroyed.
- If the response has already started, the error is reported to `onError` and an unfinished
  response has its connection destroyed.

<a id="versions"></a>
## Tested versions

`node:http`. The package requires Node.js 20 or later.

See also [frameworks](index.md) and [logging](../guides/logging.md).
