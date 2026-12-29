---
title: Throw it on the server. Catch it on the client
description: Typed, safe HTTP errors for any Node.js framework.
nav: Home
hero:
  eyebrow: Typed HTTP errors · http-response-client 3.x
  title: Throw it on the server.
  highlight: Catch it on the client.
  lead: Typed, safe HTTP errors for any Node.js framework. Your server answers with a standard problem document, and the caller gets the error back.
actions:
  - label: Get started
    page: getting-started/index
    primary: true
  - label: Browse examples
    page: examples/index
    primary: false
facts:
  - value: MIT
    label: Open source license
  - value: TypeScript
    label: Type definitions included
  - value: Node.js 20+
    label: No runtime dependencies
  - value: 3.x
    label: Documented line, see compatibility
---

```console
npm install http-response-client
```

1 · The server throws

```ts title="server.ts"
import express from 'express';
import { NotFound } from 'http-response-client';
import { errorHandler } from 'http-response-client/express';

const app = express();

app.get('/users/:id', () => {
  throw new NotFound('No such user');
});
app.use(errorHandler());
app.listen(3000);
```

2 · The response travels

```json title="404 application/problem+json"
{
  "type": "about:blank",
  "title": "Not Found",
  "status": 404,
  "detail": "No such user"
}
```

3 · The client catches

```ts title="client.ts"
import { NotFound } from 'http-response-client';
import { ensureOk } from 'http-response-client/client';

try {
  const url = 'http://localhost:3000/users/42';
  await ensureOk(await fetch(url));
} catch (error) {
  if (!(error instanceof NotFound)) throw error;
  console.log(error.message);
}
```

The [compatibility page](releases/compatibility.md) says what the 3.x line supports.

<a id="problem"></a>
## The problem it solves

An API needs every failure to have the right status and a predictable body. It
must not send the message of an internal error to the caller. And the code that
calls it should not have to guess what went wrong from a status and a string.

## What it does

<!-- cards steps -->

1. **[Throw it](guides/error-catalog.md)**

   <a id="throw"></a>
   *Server*

   One class for each status, or your own [catalog](guides/error-catalog.md) with
   typed values.

2. **[Send it](reference/problem-document.md)**

   <a id="send"></a>
   *Response*

   A handler for your framework answers with an RFC 9457
   [problem document](reference/problem-document.md).

3. **[Catch it](getting-started/first-client.md)**

   <a id="catch"></a>
   *Client*

   `fetch`, axios and other clients turn the response back into
   [the same error](getting-started/first-client.md).

<!-- /cards -->

It also covers [validation](guides/validation.md),
[database errors](guides/databases.md), [translations](guides/translations.md),
[OpenAPI](guides/openapi.md) and [tests](guides/testing.md).

## Frameworks

Every adapter takes the same options and answers the same problem document.

[Express](frameworks/express.md) · [Fastify](frameworks/fastify.md) ·
[NestJS](frameworks/nestjs.md) · [Hono](frameworks/hono.md) ·
[Next.js and fetch](frameworks/nextjs-and-fetch.md) ·
[node:http](frameworks/node-http.md) · [Koa](frameworks/koa.md) ·
[hapi](frameworks/hapi.md) · [h3](frameworks/h3.md) ·
[Elysia](frameworks/elysia.md) · [SvelteKit](frameworks/sveltekit.md) ·
[AWS Lambda](frameworks/aws-lambda.md)

<a id="safety"></a>
## Safe by default

<a id="private"></a>
### Server errors stay private

At status 500 or above, the message and details of an error are not sent. A
catalog error is the exception: you declare it to be read.

<a id="unknown"></a>
### Unknown errors are hidden

Anything that is not an HTTP error, or a known error of another library, answers a
generic 500.

<a id="upstream"></a>
### Other services do not leak

An error read from another service answers a hidden 502, unless you
[forward](guides/forwarding.md) it.

Stacks and causes are never sent. `code`, `type`, `title`, `instance` and headers
are, so keep private data out of them. See the
[exposing rules](reference/exposing-rules.md) and the
[security overview](security/index.md).

<a id="next"></a>
## Where to go next

<!-- cards two -->

- **[Get started](getting-started/index.md)**

  <a id="get-started"></a>
  Install the package, throw a first error and catch it.

  [Open the first steps](getting-started/index.md)

- **[Guides](guides/index.md)**

  <a id="guides"></a>
  Catalogs, validation, forwarding, logging and more.

  [Open the guides](guides/index.md)

- **[Reference](reference/index.md)**

  <a id="reference"></a>
  Errors, options, client and entry points.

  [Open the reference](reference/index.md)

- **[Upgrading](releases/upgrading.md)**

  <a id="upgrading"></a>
  Moving from 2.x to 3.0, step by step.

  [Open the upgrade guide](releases/upgrading.md)

<!-- /cards -->
