---
title: Testing
description: Assert the errors that an application returns.
---

Check that a route answers the right error with one line. `assertProblem` works
with any test framework.

<a id="assert"></a>
## Assert a response

It takes a response of `fetch`, supertest, the `inject` of Fastify or hapi, or a
Lambda result, and what you expect: a catalog entry, a status, or members of the
problem document.

<!-- run -->

```ts title="main.ts"
import assert from 'node:assert/strict';
import { defineErrors } from 'http-response-client';
import { errorResponse } from 'http-response-client/fetch';
import { assertProblem } from 'http-response-client/testing';

const errors = defineErrors({
  USER_NOT_FOUND: {
    status: 404,
    message: ({ id }: { id: string }) => `User ${id} does not exist`,
  },
});

const response = errorResponse(errors.USER_NOT_FOUND({ id: '42' }));

await assertProblem(response, errors.USER_NOT_FOUND);
const error = await assertProblem(response, { status: 404, params: { id: '42' } });
assert.equal(error.message, 'User 42 does not exist');

await assert.rejects(assertProblem(response, 409), (failure: Error) => {
  console.log(failure.message);
  return failure.name === 'AssertionError';
});
```

Here `errorResponse` produces the response. In your tests, use the response of
your application, such as `await fetch(url)`.

A failed assertion says what differs:

```text
The problem does not match
  status: expected 409, received 404
Received 404 application/problem+json {"type":"about:blank","title":"Not Found","status":404,"detail":"User 42 does not exist","code":"USER_NOT_FOUND","params":{"id":"42"}}
```

It returns the error it read, so you can check more of it.

## Watch out

- The response must have the `application/problem+json` content type. It does not
  accept the [classic format](formats.md) or a custom one.
- A catalog entry checks status, code and the params guard, not the message.
- A `fetch` response is cloned, so you can still read its body. A body that was
  already consumed cannot be checked.
- Test that hidden errors stay hidden: assert `detail` for a failure that you
  force.

Related: [error catalog](error-catalog.md), [logging](logging.md), the
[examples](../examples/index.md).
