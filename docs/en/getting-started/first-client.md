---
title: First client
description: Turn an error response back into an error on the calling side.
---

Catch on the calling side the same error that the server threw, with its type.
`http-response-client/client` uses only web APIs, so it works in browsers and in
Node.js.

## Share the errors

Declare the errors once, in a file that the server and the client both import.

```ts title="errors.ts"
import { defineErrors } from 'http-response-client';

export const errors = defineErrors({
  USER_NOT_FOUND: {
    status: 404,
    message: ({ id }: { id: string }) => `User ${id} does not exist`,
  },
});
```

```ts title="server.ts"
import express from 'express';
import { errorHandler } from 'http-response-client/express';
import { errors } from './errors.js';

export const app = express();

app.get('/users/:id', (request) => {
  throw errors.USER_NOT_FOUND({ id: request.params.id });
});

app.use(errorHandler());
```

## Catch it

`ensureOk` returns the response when its status is below 400. Otherwise it throws
the error read from the body.

```ts title="client.ts"
import { ensureOk } from 'http-response-client/client';
import { errors } from './errors.js';

export async function findUser(baseUrl: string, id: string): Promise<string> {
  try {
    const response = await ensureOk(await fetch(`${baseUrl}/users/${id}`));
    return await response.text();
  } catch (error) {
    if (!errors.USER_NOT_FOUND.is(error)) throw error;
    return `There is no user ${error.params.id} (HTTP ${error.remote?.status})`;
  }
}
```

`is` matches by code and status, and narrows the type: `error.params.id` is a
`string`. Anything else is thrown again. That includes a network failure or a
timeout, which `fetch` rejects with before there is a response.

<!-- run -->

```ts title="main.ts"
import assert from 'node:assert/strict';
import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import { findUser } from './client.js';
import { app } from './server.js';

const server = app.listen(0);
await once(server, 'listening');
const { port } = server.address() as AddressInfo;

const result = await findUser(`http://localhost:${port}`, '42');
console.log(result);
assert.equal(result, 'There is no user 42 (HTTP 404)');

server.close();
```

```text
There is no user 42 (HTTP 404)
```

## Without a catalog

The error is also an instance of the class of the response status, so
`error instanceof NotFound` works for any API that answers 404, whatever its
body says.

## With axios

axios already read the response, so give it to `errorFromResponse` in an
interceptor.

```ts title="axios-client.ts"
import axios from 'axios';
import { errorFromResponse } from 'http-response-client/client';

export const api = axios.create();

api.interceptors.response.use(undefined, (error) => {
  const { response } = error;
  const httpError =
    response &&
    errorFromResponse({
      status: response.status,
      headers: response.headers,
      body: response.data,
      url: response.config.url,
    });
  throw httpError ?? error;
});
```

<!-- run -->

```ts title="axios-main.ts"
import assert from 'node:assert/strict';
import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import { api } from './axios-client.js';
import { errors } from './errors.js';
import { app } from './server.js';

const server = app.listen(0);
await once(server, 'listening');
const { port } = server.address() as AddressInfo;

await assert.rejects(api.get(`http://localhost:${port}/users/42`), (error) =>
  errors.USER_NOT_FOUND.is(error),
);

server.close();
```

## Watch out

- Reading an error consumes the body. It remains in `error.remote.body`.
- Set a time limit on the request yourself, for example with
  `AbortSignal.timeout(5000)`.
- What a server sends is not trusted. [Check the params](../guides/error-catalog.md)
  with a guard when you need their members.
- With axios, limit the size of a response with its `maxContentLength` option.

Next, [build your error catalog](../guides/error-catalog.md), or read the
[client reference](../reference/client.md).
