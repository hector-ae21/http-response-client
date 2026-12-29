---
title: Gateway
description: A gateway that forwards some errors of another service and hides the rest.
---

A gateway calls a users service. A user that does not exist is also the answer for the caller of
the gateway. A failure inside the users service is not.

```console
npm install http-response-client express
```

<a id="errors"></a>
## The shared errors

```ts title="errors.ts"
import { defineErrors } from "http-response-client";

export const errors = defineErrors({
    USER_NOT_FOUND: {
        status: 404,
        message: ({ id }: { id: string }) => `User ${id} does not exist`,
    },
});
```

<a id="users"></a>
## The users service

```ts title="users.ts"
import express from "express";
import { ServiceUnavailable } from "http-response-client";
import { errorHandler } from "http-response-client/express";
import { errors } from "./errors.js";

export const users = express();

users.get("/users/:id", (request, response) => {
    const { id } = request.params;
    if (id === "broken") throw new ServiceUnavailable("Database pool is empty");
    if (id !== "1") throw errors.USER_NOT_FOUND({ id });
    response.json({ id, name: "Ada" });
});

users.use(errorHandler());
```

<a id="gateway"></a>
## The gateway

`forward` passes on only the errors listed in `only`. Everything else becomes a hidden 502. The
signal limits the time of the call.

```ts title="gateway.ts"
import express, { type Express } from "express";
import { ensureOk, forward } from "http-response-client/client";
import { errorHandler } from "http-response-client/express";
import { errors } from "./errors.js";

export const createGateway = (usersUrl: string): Express => {
    const gateway = express();

    gateway.get("/accounts/:id", async (request, response) => {
        try {
            const user = await ensureOk(
                await fetch(`${usersUrl}/users/${request.params.id}`, {
                    signal: AbortSignal.timeout(2000),
                }),
            );
            response.json({ owner: await user.json() });
        } catch (error) {
            throw forward(error, { only: [errors.USER_NOT_FOUND] });
        }
    });

    gateway.use(errorHandler({ onError: (original) => console.error(original) }));
    return gateway;
};
```

<a id="run"></a>
## Run it

<!-- run -->

```ts title="main.ts"
import assert from "node:assert/strict";
import { once } from "node:events";
import type { Server } from "node:http";
import { createGateway } from "./gateway.js";
import { users } from "./users.js";

const listen = async (server: Server): Promise<string> => {
    await once(server, "listening");
    const address = server.address();
    if (address === null || typeof address === "string") throw new Error("No port");
    return `http://localhost:${address.port}`;
};

const usersServer = users.listen(0);
const gatewayServer = createGateway(await listen(usersServer)).listen(0);
const base = await listen(gatewayServer);

const missing = await fetch(`${base}/accounts/42`);
assert.equal(missing.status, 404);
console.log(await missing.text());

const broken = await fetch(`${base}/accounts/broken`);
assert.equal(broken.status, 502);
console.log(await broken.text());

gatewayServer.close();
usersServer.close();
```

`GET /accounts/42` answers `404`:

```json
{
    "type": "about:blank",
    "title": "Not Found",
    "status": 404,
    "detail": "User 42 does not exist",
    "code": "USER_NOT_FOUND",
    "params": { "id": "42" }
}
```

`GET /accounts/broken` answers `502`. The message of the users service stays inside:

```json
{
    "type": "about:blank",
    "title": "Bad Gateway",
    "status": 502,
    "detail": "The server received an invalid response from the upstream server"
}
```

`onError` of the gateway receives the original error, so your logs keep what happened.

## Next

[Forwarding between services](../guides/forwarding.md) and
[logging](../guides/logging.md).
