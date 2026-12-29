---
title: Problem document
description: The fields of the body that describes an error.
---

By default, an error is answered with an
[RFC 9457](https://www.rfc-editor.org/rfc/rfc9457) problem document.

<!-- run -->

```ts
import assert from 'node:assert/strict';
import { NotFound, renderError } from 'http-response-client';

const error = new NotFound('User 42 does not exist', {
  code: 'USER_NOT_FOUND',
  extensions: { resource: 'user' },
});
const { status, headers, body } = renderError(error);

assert.equal(status, 404);
assert.equal(headers['content-type'], 'application/problem+json');
console.log(body);
```

The body it prints is:

```json
{
  "type": "about:blank",
  "title": "Not Found",
  "status": 404,
  "detail": "User 42 does not exist",
  "code": "USER_NOT_FOUND",
  "resource": "user"
}
```

## Members

| Member | Sent | Content |
| --- | --- | --- |
| `type` | Always | The `type` of the error, or `about:blank`. |
| `title` | When there is one | The `title` of the error, or the reason phrase of the status. A status without a class has no default title. |
| `status` | Always | Status code. |
| `detail` | Always | The message of an exposed error, or else the default message of the status. |
| `instance` | When set | The `instance` of the error. |
| `code` | When set | Application code. |
| `details` | When exposed and set | The `details` of the error. |
| `params` | When exposed and set | The `params` of the error. |
| `requestId` | When the `requestId` option gives a valid value | Identifier of the request. Added by handlers and `renderError`. |
| Extensions | When exposed | Each entry of `extensions`, at the top level. |

Validation errors add an `errors` extension, a list of `{ detail, pointer, in }`. See
[validation](../guides/validation.md).

## Extensions

- An extension cannot replace a reserved member. The reserved names are `type`, `title`,
  `status`, `detail`, `instance`, `code`, `details`, `params` and `requestId`. An extension with
  one of these names is left out.
- A member that cannot be serialized as JSON, such as a function, a `BigInt` or a value with a
  cycle, is left out.
- Extensions are sent only when the error is exposed.

<a id="headers"></a>
## Content type and headers

The content type is `application/problem+json`. A response with status 304 has no body and no
content type.

The headers of the error are added to the response. Before they are written:

- A name that is not a valid header name is dropped.
- `Content-Type`, `Content-Length`, `Content-Encoding`, `Trailer` and `Transfer-Encoding` of the
  error are ignored.
- A value with control characters, or characters outside Latin-1, is dropped.
- `Location` is percent-encoded, and dropped if it has a line break or a null character.

With `translate`, the response also has `Vary: Accept-Language`, and `Content-Language` when a
translation applies.

An adapter that answers on a response that your code was already preparing removes the headers
that would corrupt the error: `Cache-Control`, `Content-Disposition`, `Content-Encoding`,
`Content-Language`, `Content-Length`, `Content-Range`, `ETag`, `Expires`, `Last-Modified`,
`Trailer` and `Transfer-Encoding`. A `Cache-Control` with `no-store`, `no-cache` or `private` is
kept. A 304 also keeps `Cache-Control`, `ETag`, `Expires` and `Last-Modified`. The headers of
the error itself are kept. See the [framework pages](../frameworks/index.md) for what each
adapter does.

<a id="to-problem"></a>
## Get the document without a response

`toProblem(error)` returns the document, and `JSON.stringify(error)` gives the same. Neither adds
`requestId`. They describe the error as it is, so do not send them for an error that was read
from another service. See [create and convert](create-and-convert.md).

For a schema of this document, use `problemSchema` of
[`http-response-client/openapi`](entry-points.md).
