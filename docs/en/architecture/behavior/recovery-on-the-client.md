---
title: Recovery on the client
description: How a response becomes a typed error again, which bodies are understood and which limits apply.
---

The client side starts with a response that you already have. It never sends a request.

## From response to error

![Sequence diagram: ensureOk returns a response below 400 unread and, from 400, reads the body up to a limit and throws the error](../../../_assets/diagrams/client-recovery.svg)

[Open the PlantUML source](../../../_assets/diagrams/sources/client-recovery.puml)

1. Below 400, `ensureOk` returns the same response with its body unread.
2. From 400, it reads the body up to the size limit.
3. It parses the text as JSON, if the body was complete.
4. It takes the members that it knows, each one only if it has the right type.
5. It creates the error of the status **of the response**. A different status in the body
   changes nothing.
6. It adds the response as `remote` and throws the error.
7. Your code asks a catalog entry whether the error is its own.

`parseError` does the same and returns the error. `errorFromResponse` takes a response that
another client, such as axios, has already read.

<!-- run -->

```ts
import assert from 'node:assert/strict';
import { defineErrors, NotFound } from 'http-response-client';
import { parseError } from 'http-response-client/client';

const errors = defineErrors({
  USER_NOT_FOUND: {
    status: 404,
    message: ({ id }: { id: string }) => `User ${id} does not exist`,
  },
});

const body = { status: 404, detail: 'User 42 does not exist', code: 'USER_NOT_FOUND', params: { id: '42' } };
const response = new Response(JSON.stringify(body), {
  status: 404,
  headers: { 'content-type': 'application/problem+json' },
});

const error = await parseError(response);

assert.ok(error instanceof NotFound);
assert.ok(errors.USER_NOT_FOUND.is(error));
assert.equal(error.params.id, '42');
assert.equal(error.remote?.status, 404);
```

## Bodies understood

| Body | Recognized by | What is read |
| --- | --- | --- |
| Problem document | The content type `application/problem+json`, or a numeric `status` with a text `title` or `detail` | Message, `type`, `title`, `instance`, `code`, `details`, `params` and the other members as `extensions` |
| Nest and Fastify | A numeric `statusCode` with a `message` | Message and `code`. A list of messages is joined, and kept in `details` |
| Classic format | A text `name` and a text `message` | Both |
| Anything else, such as HTML | | Nothing. The message is the default one of the status, and the body stays in `remote.body` |

## Limits

| Limit | Value |
| --- | --- |
| Size of the body | 1 MiB, or `maxBodySize`. It counts the bytes of a stream and the characters of a text |
| A larger body | The rest of a stream is canceled, and the part that was read is kept as text, not parsed |
| Depth of nested values | 64 levels. Deeper values are left out |
| Dangerous names | `__proto__`, `constructor` and `prototype` are left out of the error |
| Status above 599 | Not valid. The error is a hidden `HttpError` with status 500, and `remote.status` keeps the received value |
| Request identifier | Kept only if it has 1 to 200 visible ASCII characters |
| `retry-after` | Kept in seconds, from a number or an HTTP date. Any other value is ignored |

These limits protect the members of the error. `remote.body` holds the parsed body as it
came.

## What is not trusted

The type of `params` comes from your catalog, but its value comes from another server. A
definition with a guard checks it, and without one `is` only checks that `params` is an
object. See [Error catalog](../../guides/error-catalog.md).

If your service throws a recovered error again, its caller gets a hidden 502. To pass it on,
use [`forward`](../../guides/forwarding.md).

## Evidence

- Code: [`src/client/index.ts`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/client/index.ts),
  [`src/client/body.ts`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/client/body.ts),
  [`src/client/parse.ts`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/client/parse.ts)
- [`test/client.test.mjs`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/client.test.mjs): "reads a stream only up to the limit and
  cancels it", "does not let a hostile body pollute prototypes or throw"
- [`test/end-to-end.test.mjs`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/end-to-end.test.mjs): "recovers in the client what the
  server threw", "works with an axios interceptor"
