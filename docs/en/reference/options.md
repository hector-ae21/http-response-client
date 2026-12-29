---
title: Options
description: The options that an error accepts.
---

There are two sets of options: those of one error, and those of the handler that answers it.

## Error options

Every [error class](errors.md), `new HttpError()` and [`createError`](create-and-convert.md)
accept these options. `HttpErrorInit` is the same set plus `message`, for the form that takes a
single object.

<!-- run -->

```ts
import assert from 'node:assert/strict';
import { TooManyRequests, Unauthorized, createError } from 'http-response-client';

const limited = new TooManyRequests({ retryAfter: 1.5 });
const anonymous = new Unauthorized({ authenticate: 'Bearer realm="api"' });
const moved = createError(302, { location: '/login' });

assert.equal(limited.headers['retry-after'], '2');
assert.equal(anonymous.headers['www-authenticate'], 'Bearer realm="api"');
assert.equal(moved.headers['location'], '/login');
```

| Option | Type | Default | Effect |
| --- | --- | --- | --- |
| `message` | `string` | Message of the status | Message of the error. It is the `detail` of an exposed problem. |
| `name` | `string` | Name of the class | Replaces the name of the error. |
| `code` | `string` | None | Application code. Always sent. |
| `details` | `unknown` | None | Extra information, sent only when the error is exposed. |
| `params` | `unknown` | None | Values that describe this occurrence, sent only when the error is exposed. |
| `cause` | `unknown` | None | Underlying reason. Never sent. |
| `expose` | `boolean` | `true` below 500 | Whether the message, `details`, `params` and `extensions` are sent. |
| `type` | `string` | `about:blank` in the document | Problem type URI. Always sent. |
| `title` | `string` | Reason phrase of the status | Problem title. Always sent. |
| `instance` | `string` | None | Problem instance URI. Always sent. |
| `extensions` | `Record<string, unknown>` | None | Additional problem members, sent only when the error is exposed. |
| `headers` | `Record<string, string \| number \| readonly string[]>` | None | Response headers. Names are stored in lower case. |
| `location` | `string` | None | `Location` header. |
| `retryAfter` | `number \| Date` | None | `Retry-After` header. Seconds are rounded up, and a negative or invalid value is ignored. |
| `allow` | `readonly string[]` | None | `Allow` header, joined with commas. |
| `authenticate` | `string \| readonly string[]` | None | `WWW-Authenticate` header. |

- `location`, `retryAfter`, `allow` and `authenticate` win over a header of the same name in
  `headers`.
- A header value that is not a string, a number or a list of strings is ignored.
- `headers` are sent even when the error is hidden. See [exposing rules](exposing-rules.md).
- The shorthand `new NotFound(error)` with an `Error` uses it as `cause`.

## Handler options

Every adapter and [`renderError`](create-and-convert.md) take an `ErrorHandlerOptions<Request>`.
All of them are optional.

<!-- run -->

```ts
import assert from 'node:assert/strict';
import { NotFound, renderError } from 'http-response-client';

const reported: number[] = [];
const rendered = renderError(new Error('database down'), {
  map: (value) => (value instanceof RangeError ? new NotFound() : undefined),
  onError: (_original, { error }) => reported.push(error.status),
  requestId: () => 'req-1',
});

assert.equal(rendered.status, 500);
assert.equal(JSON.parse(rendered.body ?? '').requestId, 'req-1');
assert.deepEqual(reported, [500]);
```

| Option | Type | Default | Effect |
| --- | --- | --- | --- |
| `format` | `"problem" \| "classic" \| ErrorFormatter` | `"problem"` | Body of the response. |
| `expose` | `boolean \| (error, original) => boolean` | Rule of each error | Overrides whether errors are exposed. |
| `map` | `ErrorMapper` or a list | None | Turns your own errors into HTTP errors before the built-in conversion. |
| `translate` | `ErrorTranslator` | None | Translates `detail` and `title`. |
| `onError` | `(original, report) => unknown` | None | Called once for each error, for logging. |
| `requestId` | `(request) => string \| undefined` | None | Identifier sent as the `requestId` member. |

### `format`

| Value | Content type | Body |
| --- | --- | --- |
| `"problem"` | `application/problem+json` | [Problem document](problem-document.md). |
| `"classic"` | `application/json` | `{ "name": "...", "message": "..." }`. A hidden error sends the name and message of its status. |
| Function | `application/json`, or the `contentType` it returns | The `body` it returns. |

A format function receives the error and `{ request, expose, requestId, translation }`. It
returns `{ body, contentType }`. A string is sent as it is, `null` sends no body, and anything
else is serialized as JSON. The function receives the whole error, hidden message included, so
check `expose` first. It must be synchronous. If it fails, the response is a generic 500 in the
problem format.

### `expose`

A boolean applies to every error. A function exposes an error only when it returns `true`. If it
throws, the error is hidden.

### `map`

The mappers run in order, and the first one that returns an `HttpError` wins. They receive the
thrown value and `{ request }`. Return `undefined` to leave the value to the next one. They must
be synchronous. A mapper that throws or returns a promise gives a hidden 500 whose cause is that
failure.

### `translate`

The function receives the error and `{ request, expose }`, and returns
`{ detail, title, language }` or `undefined`. `language` must be a language tag, and it is sent
as `Content-Language`. When `translate` is set, `Vary` includes `Accept-Language`. A hidden
error arrives with only its status and default message. A failure keeps the original texts. In
the classic format, `detail` replaces `message`. See
[translations](../guides/translations.md).

<a id="on-error"></a>
### `onError`

It receives the original value and `{ error, request, requestId }`. The response does not wait
for it, and its failures are ignored. The values are not cleaned: see
[private data](../guides/logging.md#private-data).

<a id="request-id"></a>
### `requestId`

The value must be 1 to 200 visible ASCII characters. Any other value, or a function that fails,
leaves the member out. It is sent for hidden errors too, and it is given to `onError` and to a
format function. The classic body does not include it.

In TypeScript, give the request type of your framework to read all of it, as in
`errorHandler<Request>({ ... })`.
