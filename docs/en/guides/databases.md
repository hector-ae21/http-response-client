---
title: Databases
description: Translate database failures into HTTP errors.
---

Answer a duplicate email with 409 and a missing record with 404, without sending
anything about your database. `http-response-client/prisma` does this for Prisma
Client.

<a id="mapper"></a>
## Add the mapper

Give `prismaErrors` to the `map` option of any handler. For Express:

```ts
import express from 'express';
import { errorHandler } from 'http-response-client/express';
import { prismaErrors } from 'http-response-client/prisma';

const app = express();
app.use(errorHandler({ map: prismaErrors({ retryAfter: 5 }) }));
```

<a id="result"></a>
## See the result

This example builds an error with the members Prisma Client sets, so that it runs
without a database. `renderError` gives the response a handler would send.

<!-- run -->

```ts title="main.ts"
import assert from 'node:assert/strict';
import { renderError } from 'http-response-client';
import { prismaErrors } from 'http-response-client/prisma';

const failure = (code: string) =>
  Object.assign(new Error('Query failed on table users'), { code, clientVersion: '7.0.0' });

const map = prismaErrors({ retryAfter: 5 });

for (const code of ['P2002', 'P1001']) {
  const { status, headers, body } = renderError(failure(code), { map });
  console.log(status, headers['retry-after'] ?? '', body);
}

assert.equal(renderError(failure('P2010'), { map }).status, 500);
```

```text
409  {"type":"about:blank","title":"Conflict","status":409,"detail":"A record with the same value already exists","code":"UNIQUE_CONSTRAINT"}
503 5 {"type":"about:blank","title":"Service Unavailable","status":503,"detail":"The server is temporarily unable to handle the request because of overload or maintenance","code":"DATABASE_UNAVAILABLE"}
```

<a id="codes"></a>
## What is mapped

| Prisma code | Status | `code` |
| --- | --- | --- |
| `P2001`, `P2015`, `P2018`, `P2025` | 404 | `RECORD_NOT_FOUND` |
| `P2002` | 409 | `UNIQUE_CONSTRAINT` |
| `P2003` | 409 | `FOREIGN_KEY_CONSTRAINT` |
| `P2014` | 409 | `RELATION_CONSTRAINT` |
| `P2034` | 409 | `WRITE_CONFLICT` |
| `P2000`, `P2006`, `P2011`, `P2012`, `P2019`, `P2020` | 400 | `INVALID_VALUE` |
| `P1001`, `P1002`, `P1008`, `P1017`, `P2024`, `P2037`, client that cannot start | 503 | `DATABASE_UNAVAILABLE` |

`retryAfter` adds a `Retry-After` header to the 503 errors only.

<a id="custom"></a>
## Use your own codes

`codes` replaces the error of a Prisma code. Return `undefined` to keep the
built-in one.

<!-- run -->

```ts title="custom.ts"
import assert from 'node:assert/strict';
import { Conflict, renderError } from 'http-response-client';
import { prismaErrors } from 'http-response-client/prisma';

const map = prismaErrors({
  codes: {
    P2002: (cause) => new Conflict('Email already registered', { code: 'EMAIL_TAKEN', cause }),
  },
});

const thrown = Object.assign(new Error('Unique constraint failed'), {
  code: 'P2002',
  clientVersion: '7.0.0',
});

assert.equal(renderError(thrown, { map }).error.code, 'EMAIL_TAKEN');
```

<a id="not-mapped"></a>
## What is not mapped

- Any other code, and the validation errors of the client, stay a hidden 500.
  They usually mean a bug in your code, not a bad request.
- A plain object with the same members is not mapped. It has to be an `Error`.
- In Prisma 7, an error that a driver adapter throws without a Prisma code stays
  a 500.

Tested with Prisma Client 6 and 7. Prisma ORM 8 is not covered.

For another database or library, write your own `map` function: it receives the
thrown value and returns an HTTP error or `undefined`. See the
[options reference](../reference/options.md) and [logging](logging.md), which
records the original failure.
