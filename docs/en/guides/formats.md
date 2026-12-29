---
title: Response formats
description: Choose the shape of the body of an error response.
---

Keep the default problem documents, or send the shape that your clients already
read. Set it with the `format` option of any handler.

| `format` | Content type | Body |
| --- | --- | --- |
| `'problem'` (default) | `application/problem+json` | RFC 9457 problem document |
| `'classic'` | `application/json` | `{ "name": "...", "message": "..." }` |
| a function | `application/json` unless it returns `contentType` | yours |

Use `problem` for new APIs: the [client](../getting-started/first-client.md) reads
`code`, `params` and validation errors from it. Use `classic` to keep the body of
older versions of this library. Use a function to match an existing contract.

<a id="compare"></a>
## Compare them

<!-- run -->

```ts title="main.ts"
import assert from 'node:assert/strict';
import { NotFound, renderError, type ErrorFormat } from 'http-response-client';

const error = new NotFound('User 42 does not exist', { code: 'USER_NOT_FOUND' });

const own: ErrorFormat = (error, { expose }) => ({
  body: { error: error.code ?? error.status, ...(expose && { reason: error.message }) },
});

for (const format of ['problem', 'classic', own] as const) {
  console.log(renderError(error, { format }).body);
}

assert.equal(renderError(error, { format: 'classic' }).headers['content-type'], 'application/json');
```

```text
{"type":"about:blank","title":"Not Found","status":404,"detail":"User 42 does not exist","code":"USER_NOT_FOUND"}
{"name":"NotFound","message":"User 42 does not exist"}
{"error":"USER_NOT_FOUND","reason":"User 42 does not exist"}
```

In an application, pass the same option to the handler, such as
`errorHandler({ format: 'classic' })`.

<a id="function"></a>
## Write a format function

The function receives the error and `{ request, expose, requestId, translation }`,
and returns `{ body, contentType? }`. A string body is sent as is, anything else
is serialized as JSON.

> [!WARNING]
> A format function receives the whole error, hidden message included. Check
> `expose` before you send `message`, `details` or `params`.

It must be synchronous. When it fails, the answer is a generic 500.

## Watch out

- `classic` sends no `code`, `params`, `errors` or `requestId`.
- A 304 has no body in any format.
- `expose` on the handler overrides what is hidden, for every format.

Related: [problem document reference](../reference/problem-document.md),
[exposing rules](../reference/exposing-rules.md), [translations](translations.md).
