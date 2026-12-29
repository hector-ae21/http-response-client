---
title: Validation
description: Report the fields of a request that are not valid.
---

Answer an invalid request with the list of fields that are wrong. `validate`
works with any [Standard Schema](https://standardschema.dev), such as zod,
valibot or arktype.

<a id="validate"></a>
## Validate the body

```ts title="server.ts"
import express from 'express';
import { errorHandler } from 'http-response-client/express';
import { validate } from 'http-response-client/validation';
import { z } from 'zod';

const NewUser = z.object({ name: z.string(), age: z.number().min(18) });

export const app = express();
app.use(express.json());

app.post('/users', async (request, response) => {
  const user = await validate(NewUser, request.body, { in: 'body' });
  response.status(201).json(user);
});

app.use(errorHandler());
```

`validate` resolves to the typed output of the schema, or rejects with a 422.

<a id="client"></a>
## Read it on the client

<!-- run -->

```ts title="main.ts"
import assert from 'node:assert/strict';
import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import { parseError } from 'http-response-client/client';
import { validationIssues } from 'http-response-client/validation';
import { app } from './server.js';

const server = app.listen(0);
await once(server, 'listening');
const { port } = server.address() as AddressInfo;

const response = await fetch(`http://localhost:${port}/users`, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ name: 'Ada', age: 12 }),
});
const error = await parseError(response);
console.log(JSON.stringify(error));
assert.equal(validationIssues(error)[0]?.pointer, '#/age');

server.close();
```

The response is `422` with this body:

```json
{"type":"about:blank","title":"Unprocessable Content","status":422,"detail":"Validation failed","code":"VALIDATION_FAILED","errors":[{"detail":"Too small: expected number to be >=18","pointer":"#/age","in":"body"}]}
```

`pointer` is a JSON Pointer to the field, written as in RFC 9457. `parseError`
gives the error, or `undefined` below 400. `validationIssues` returns the typed
list, and leaves out items that are not well formed.

## Options

| Option | Effect |
| --- | --- |
| `status` | `422` (default) or `400`. |
| `code` | Application code. `VALIDATION_FAILED` by default. The [Elysia adapter](../frameworks/elysia.md) sends `VALIDATION`. |
| `in` | Part of the request, added to each item, such as `body` or `query`. |
| `maxIssues` | Largest number of items listed. 100 by default. |

## Other ways

- `validateSync(schema, value, options)` for synchronous schemas. It throws a
  `TypeError` when the schema is asynchronous.
- `validationError([{ message, path }], options)` builds the error for rules you
  check yourself.
- `map: schemaErrors(options)` converts errors that zod, valibot or arktype throw
  on their own.

<!-- run -->

```ts title="by-hand.ts"
import assert from 'node:assert/strict';
import { validationError } from 'http-response-client/validation';

const error = validationError([{ message: 'Already taken', path: ['email'] }], { in: 'body' });

assert.equal(error.status, 422);
console.log(JSON.stringify(error));
```

## Watch out

- The message of the schema is sent. The library never adds the received value,
  but some messages quote it. Set your own messages for private fields.
- `schemaErrors` cannot tell where a value came from. A schema that fails on data
  of the server also becomes a 4xx. Prefer `validate` for request data.
- A long `detail` or `pointer` is cut at 500 characters.

Related: [error catalog](error-catalog.md), [OpenAPI](openapi.md). Fastify, hapi
and Elysia also convert the failures of their own validation: see the
[frameworks](../frameworks/index.md).
