---
title: Create and convert
description: Functions that create errors and convert other values into them.
---

All these functions are exported by `http-response-client`.

<a id="create-error"></a>
## `createError`

```text
createError(status: number, message?: string, options?: HttpErrorOptions): HttpError
createError(status: number, options?: HttpErrorInit): HttpError
```

It returns an instance of the class of the status. Without a class, it returns an `HttpError`. A
status outside 300 to 599 becomes 500.

<!-- run -->

```ts
import assert from 'node:assert/strict';
import { Conflict, createError } from 'http-response-client';

assert.ok(createError(409, 'Email already registered') instanceof Conflict);
assert.equal(createError(499, { name: 'ClientClosedRequest' }).status, 499);
assert.equal(createError(42).status, 500);
```

<a id="is-http-error"></a>
## `isHttpError`

`isHttpError(value)` returns `true` for an error of this library, including one made by another
copy of the package. It never throws.

<a id="to-http-error"></a>
## `toHttpError`

`toHttpError(value)` turns any thrown value into an `HttpError`. It never throws.

| Thrown value | Result |
| --- | --- |
| Error of this library | The same object. |
| Error read from another service, with `remote` | Hidden `BadGateway` with it as `cause`. |
| Error of an earlier version of this library, with `toObject()` | Error of the same status, name and message. |
| Error of `http-errors`: a real `Error` with a boolean `expose` and a status from 400 to 599 | Same status, message, `expose` and headers. `code` is kept when exposed. |
| Boom error: a real `Error` with `isBoom` and a status from 400 to 599 | Same status and headers. The message is that of the payload below 500, and that of the error from 500. |
| Boom error with `data.isResponseError`, such as those of Wreck | Hidden `BadGateway`, without their headers. |
| `URIError` with `status` 400 | `BadRequest`. |
| Any other `Error` | Hidden `InternalServerError` with the same message and the error as `cause`. |
| Anything else | Hidden `InternalServerError` with the value as `cause`. |

A `status` or `statusCode` property alone is not trusted. A plain object with the members of an
`http-errors` or Boom error, such as parsed JSON, is a hidden 500. Adapters also convert the
errors of their framework. See the [framework pages](../frameworks/index.md).

<!-- run -->

```ts
import assert from 'node:assert/strict';
import { toHttpError } from 'http-response-client';

const unknown = toHttpError(new Error('connection refused'));

assert.equal(unknown.status, 500);
assert.equal(unknown.expose, false);
assert.equal(toHttpError({ status: 404 }).status, 500);
```

<a id="to-problem"></a>
## `toProblem`

```text
toProblem(error: HttpError, options?: { expose?: boolean }): ProblemDocument
```

It returns the [problem document](problem-document.md) of an error. `options.expose` overrides
the rule of the error.

<a id="render-error"></a>
## `renderError`

```text
renderError(value: unknown, options?: ErrorHandlerOptions, context?: { request? }): RenderedError
```

It builds the response of a thrown value, the same way every adapter does. It returns `status`,
`headers`, `body` (a string, or `null`) and `error`. It never throws: a `map` or `format` that
fails gives a generic 500. Use it to answer from a server without an adapter. See the
[handler options](options.md).

<!-- run -->

```ts
import assert from 'node:assert/strict';
import { renderError } from 'http-response-client';

const { status, headers, body } = renderError(new Error('database down'));

assert.equal(status, 500);
assert.equal(headers['content-type'], 'application/problem+json');
assert.ok(!body?.includes('database down'));
```

<a id="define-errors"></a>
## `defineErrors`

```text
defineErrors(definitions, options?: { type?: string | ((code: string) => string) })
```

It declares the errors of your application once, for the server and the client. Each code
becomes a function that creates an error of the class of its status. See the
[error catalog guide](../guides/error-catalog.md).

| Member of a definition | Required | Effect |
| --- | --- | --- |
| `status` | Yes | Integer from 300 to 599. |
| `message` | Yes | A string, or a function of one object of params. |
| `title` | No | Problem title. |
| `type` | No | Problem type URI. It overrides the `type` option. |
| `headers` | No | Response headers. |
| `params` | No | Type guard of the params, applied by `is`. |

- Call `errors.CODE(params, options)`, or `errors.CODE(options)` when the definition has no
  params. The options are those of any error, except `code` and `params`.
- Catalog errors are exposed whatever their status. Pass `{ expose: false }` to hide one.
- A definition that is not valid throws a `TypeError`. A message function that throws, or does
  not return a string, gives the default message of the status. Its parameter cannot have a
  default value.
- Each entry has `code`, `status`, `definition` and `is(value)`. `is` matches by code and status,
  and checks that `params` is an object, and passes the guard, when the definition takes params.

<!-- run -->

```ts
import assert from 'node:assert/strict';
import { NotFound, defineErrors } from 'http-response-client';

const errors = defineErrors({
  USER_NOT_FOUND: {
    status: 404,
    message: ({ id }: { id: string }) => `User ${id} does not exist`,
  },
});
const error = errors.USER_NOT_FOUND({ id: '42' });

assert.ok(error instanceof NotFound);
assert.equal(error.message, 'User 42 does not exist');
assert.ok(errors.USER_NOT_FOUND.is(error));
```

## `forward`

```text
forward(error: unknown, options?: { only?: (CatalogEntry | string | number)[] }): HttpError
```

It decides that the error of another service is the answer for your own caller. It is exported by
`http-response-client` and by `http-response-client/client`. See
[forwarding](../guides/forwarding.md).

- A 4xx error with `remote` is copied without `remote`. Of the other headers, only `Retry-After`
  is kept.
- `only` restricts what passes to the listed catalog entries, codes and status codes. Without it,
  every 4xx passes except 401 and 407, with its message and details.
- 401 and 407 pass only when listed, because the credentials that failed are yours.
- Anything else, 5xx included, becomes a hidden 502.
- A value without `remote` is converted as `toHttpError` does.
