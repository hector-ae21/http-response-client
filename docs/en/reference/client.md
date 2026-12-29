---
title: Client
description: The functions that read an error response on the calling side.
---

`http-response-client/client` turns an error response back into an `HttpError`. It uses only web
APIs, so it runs in browsers and in Node.js.

<!-- run -->

```ts
import assert from 'node:assert/strict';
import { NotFound } from 'http-response-client';
import { ensureOk } from 'http-response-client/client';

const response = new Response('{"status":404,"detail":"User 42 does not exist"}', {
  status: 404,
  headers: { 'content-type': 'application/problem+json' },
});

await assert.rejects(ensureOk(response), (error) => {
  assert.ok(error instanceof NotFound);
  assert.equal(error.message, 'User 42 does not exist');
  return true;
});
```

## Functions

| Function | Result |
| --- | --- |
| `ensureOk(response, options?)` | A promise of the same response, with its body unread. From status 400 it rejects with the error. |
| `parseError(response, options?)` | A promise of the error, or `undefined` below 400. It consumes the body of an error response. |
| `errorFromResponse({ status, headers, body, url }, options?)` | The error of a response that you already received, or `undefined` below 400. |

`response` is a `fetch` response, or any object with `status`, `headers`, `url`, and a `body`
stream or a `text()` method. `errorFromResponse` takes a parsed or text `body`, which fits axios
and other clients.

The error is an instance of the class of the response status. The status of the response wins
over the one in the body. The `expose` of the error follows the default rule, and its `headers`
stay empty.

A status above 599 is not valid, and is treated as a server error: the error is a hidden
`HttpError` with status 500, without the class of a status, and `remote.status` keeps the
received value.

<a id="remote"></a>
## The `remote` property

The error keeps what the other service answered. `remote` is not enumerable.

| Member | Content |
| --- | --- |
| `status` | Status of the response. |
| `url` | Address, when known. |
| `headers` | Response headers with lower-case names. Repeated values are joined with commas. |
| `body` | Parsed JSON, or the text of the body. It is not trusted. |
| `retryAfter` | Seconds of the `Retry-After` header, from a number or a date. |
| `requestId` | The `requestId` member of the body, when valid. |

An error with `remote` that reaches a handler, `toHttpError` or `renderError` is answered as a
hidden 502. Use [`forward`](create-and-convert.md) to pass it on.

<a id="bodies"></a>
## Bodies understood

| Body | Read into the error |
| --- | --- |
| Problem document: `application/problem+json`, or JSON with a numeric `status` and a `title` or `detail` | `detail` as message, `title`, `type`, `instance`, `code`, `details`, `params`, and other members as `extensions`. |
| Nest: `{ statusCode, message, error }` | `message`. A list is joined and kept in `details`. `code` when present. |
| Fastify: `{ statusCode, code, error, message }` | `message` and `code`. |
| `{ name, message }`, such as the classic format | `name` and `message`. |
| Anything else | Nothing. The error has the default message of its status. |

Members of another type are ignored. The `__proto__`, `constructor` and `prototype` keys are
removed, and objects are copied down to 64 levels. To read the `errors` of a validation problem,
use `validationIssues` of [`http-response-client/validation`](entry-points.md).

## Limits

`maxBodySize` is the largest body that is read: bytes of a stream, or characters of a text. It
defaults to 1 MiB (1,048,576).

- The rest of a larger stream is canceled. The error then keeps the cut text in `remote.body`,
  and has the default message of its status.
- A body that was already consumed, or a stream that fails, still gives an error of the right
  status, without a body.
- A body that `errorFromResponse` receives already parsed is not limited. With axios, set
  `maxContentLength` too.

<a id="timeouts"></a>
## Timeouts and aborts

The functions set no time limit. Give the request its own signal. If it aborts before the
response, `fetch` rejects and there is no error to read. If it aborts while the body is read, you
still get the error of the response status, without a body.

```ts
import { ensureOk } from 'http-response-client/client';

export async function getUser(id: string): Promise<unknown> {
  const response = await fetch(`https://api.example.com/users/${id}`, {
    signal: AbortSignal.timeout(5000),
  });
  return (await ensureOk(response)).json();
}
```
