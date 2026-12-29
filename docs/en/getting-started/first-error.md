---
title: First error
description: Create a typed HTTP error and read what it carries.
---

Throw an error class in a route and get a predictable response, without sending
internal messages to the caller. This page uses Express. Every
[framework](../frameworks/index.md) has the same setup with its own adapter.

```console
npm install http-response-client express
```

## Write the application

One route throws an error on purpose. The other one fails by accident.

```ts title="app.ts"
import express from 'express';
import { NotFound } from 'http-response-client';
import { errorHandler, notFoundHandler } from 'http-response-client/express';

export const app = express();

app.get('/users/:id', (request) => {
  throw new NotFound(`User ${request.params.id} does not exist`, { code: 'USER_NOT_FOUND' });
});

app.get('/reports', () => {
  throw new Error('password authentication failed for user "admin"');
});

app.use(notFoundHandler());
app.use(errorHandler({ onError: (original) => console.error(original) }));
```

- `NotFound` is one class for one status code. There is one for each status the
  [errors reference](../reference/errors.md) lists.
- `notFoundHandler()` turns a request that no route answered into a `NotFound`.
- `errorHandler()` answers every error. Register both after the routes.
- `onError` receives what was thrown. This is where you log it.

## Call it

<!-- run -->

```ts title="main.ts"
import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import { app } from './app.js';

const server = app.listen(0);
await once(server, 'listening');
const { port } = server.address() as AddressInfo;

for (const path of ['/users/42', '/reports']) {
  const response = await fetch(`http://localhost:${port}${path}`);
  console.log(response.status, response.headers.get('content-type'));
  console.log(await response.text());
}

server.close();
```

Compile both files with TypeScript and run `node main.js`.

## Read the responses

`GET /users/42` sends your message, because a status below 500 is meant for the
caller. The body is a problem document of
[RFC 9457](https://www.rfc-editor.org/rfc/rfc9457).

```http
HTTP/1.1 404 Not Found
content-type: application/problem+json

{"type":"about:blank","title":"Not Found","status":404,"detail":"User 42 does not exist","code":"USER_NOT_FOUND"}
```

`GET /reports` threw a plain `Error`. The library does not know it, so the caller
gets a 500 with the default text and nothing of your message. `onError` still
receives the original error, stack included.

```http
HTTP/1.1 500 Internal Server Error
content-type: application/problem+json

{"type":"about:blank","title":"Internal Server Error","status":500,"detail":"The server encountered an unexpected condition that prevented it from fulfilling the request"}
```

## Watch out

- `code`, `type`, `title`, `instance` and `headers` are sent even when an error
  is hidden. Do not put private data in them.
- Express 5 passes rejected promises to the handler. In Express 4, pass the
  errors of asynchronous code to `next` yourself.

Next, [read the error on the client](first-client.md). To see every option of an
error, read the [errors reference](../reference/errors.md).
