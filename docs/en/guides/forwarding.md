---
title: Forwarding between services
description: Pass an error from one service to the next without leaking details.
---

When your service calls another one, the error of that service is not
automatically the answer for your caller. You decide.

<a id="default"></a>
## Default: a hidden 502

An error read from a response has a `remote` property. When it reaches a handler,
the answer is a `502 Bad Gateway` with nothing of the other service. Its `cause`
is the original error, and `onError` receives it.

<a id="forward"></a>
## Pass one on: forward

`forward` turns a chosen error into yours. List what may pass in `only`: catalog
entries, codes or status codes.

```ts title="errors.ts"
import { defineErrors } from 'http-response-client';

export const errors = defineErrors({
  USER_NOT_FOUND: {
    status: 404,
    message: ({ id }: { id: string }) => `User ${id} does not exist`,
  },
});
```

`fetchUser` stands in for a call to the other service.

```ts title="gateway.ts"
import { ensureOk, forward } from 'http-response-client/client';
import { errorResponse, withErrors } from 'http-response-client/fetch';
import { errors } from './errors.js';

const fetchUser = async () => errorResponse(errors.USER_NOT_FOUND({ id: '42' }));

export const hidden = withErrors(async (_request: Request) => {
  return await ensureOk(await fetchUser());
});

export const forwarded = withErrors(async (_request: Request) => {
  try {
    return await ensureOk(await fetchUser());
  } catch (error) {
    throw forward(error, { only: [errors.USER_NOT_FOUND] });
  }
});
```

<!-- run -->

```ts title="main.ts"
import assert from 'node:assert/strict';
import { forwarded, hidden } from './gateway.js';

const request = new Request('http://localhost/accounts/42');

for (const handler of [hidden, forwarded]) {
  const response = await handler(request);
  console.log(response.status, await response.text());
}

assert.equal((await forwarded(request)).status, 404);
```

```text
502 {"type":"about:blank","title":"Bad Gateway","status":502,"detail":"The server received an invalid response from the upstream server"}
404 {"type":"about:blank","title":"Not Found","status":404,"detail":"User 42 does not exist","code":"USER_NOT_FOUND","params":{"id":"42"}}
```

<a id="rules"></a>
## What forward passes

- Only 4xx errors. Everything else, 5xx included, stays the 502.
- A copy without `remote`. Of the other service's headers, only `retry-after` is
  kept.
- 401 and 407 only when listed in `only`: the credentials that failed are those
  of your service, not of your caller.
- A value that is not an error of another service is converted as `toHttpError`
  does, so a timeout becomes a hidden 500.

## Watch out

- Always set `only`. Without it, every 4xx of the other service except 401 and
  407, message and details included, becomes your answer.
- `JSON.stringify(error)` and `toProblem(error)` describe an error as it is. Do
  not send them for an error with `remote`.

Related: [first client](../getting-started/first-client.md),
[logging](logging.md), [client reference](../reference/client.md).
