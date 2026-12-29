---
title: Upgrade from 2.x to 3.0
description: Move an application from 2.x to 3.0.
---

Version 3.0 removes the API of the first versions, has no runtime dependencies and renames a few
things. The error classes, handlers, client and problem documents work as in 2.5.

<a id="steps"></a>
## Step by step

Version 2.5 already has most of what 3.0 keeps, so you can change your code first and upgrade
afterwards.

1. Upgrade to 2.5: `npm install http-response-client@^2.5`.
2. Add `express` to your own dependencies if you use it.
3. Replace the default export and the deep paths with named imports from `http-response-client`
   and its subpaths.
4. Replace `errorCatcher` with `errorHandler`.
5. Replace `msg`, `DefaultError`, `response`, `toObject()`, `new Unused()` and `Error` options,
   as shown below.
6. Replace comparisons with the names of 418, 426 and 429, and with `"DefaultError"`, with
   comparisons of `status` or `instanceof`.
7. Upgrade to 3.0: `npm install http-response-client@^3`.

## Imports

Before:

```text
import client from 'http-response-client';
new client.errors.NotFound();

import NotFound from 'http-response-client/lib/errors/client/not-found';
import type { ... } from 'http-response-client/types/default-error-types';
```

After:

```js
import { NotFound } from 'http-response-client';

new NotFound();
```

Types come from the package root, such as
`import type { HttpErrorOptions, ProblemDocument } from 'http-response-client'`.

<a id="error-catcher"></a>
## The error handler

`errorCatcher` sent the name and message of every error, internal ones included.

Before:

```text
import client from 'http-response-client';

app.use((error, request, response, next) => {
    client.middlewares.errorCatcher(error, response);
});
```

After:

```js
import express from 'express';
import { errorHandler } from 'http-response-client/express';

const app = express();

app.use(errorHandler({ format: 'classic', onError: (error) => console.error(error) }));
```

With `format: 'classic'` the body keeps the `{ name, message }` shape, with these differences:

- Unknown and server errors send the name and message of their status only. To see their own
  during development, set `expose: true`.
- Errors of `http-errors`, such as those of `express.json()`, and of Boom keep their status
  instead of becoming a 500.

Remove `format` to answer with [problem documents](../reference/problem-document.md).

<a id="errors"></a>
## Errors and options

Before:

```text
error instanceof DefaultError;
error.response;
error.toObject();
new NotFound({ msg: 'Missing' });
new Unused();
new NotFound(cause);
```

After:

```js
import { HttpError, NotFound, createError } from 'http-response-client';

const error = new NotFound({ message: 'Missing' });
const cause = new Error('row not found');

console.log(error instanceof HttpError);
console.log({ name: error.name, message: error.message });
console.log({ status: error.status, res: { name: error.name, message: error.message } });
createError(306);
new NotFound({ cause });
```

- TypeScript rejects `msg`. JavaScript does not: an object with `msg` gives the default message of
  the status, so search your code for it.
- An `Error` given where the options go is now the `cause`. Before, its `message` became the
  message of the new error.

## Other changes

| Change | Before | After |
| --- | --- | --- |
| `express` dependency | Installed by this package | Add it to your application |
| Name of 418 | `"IAmATeapot"` | `"ImATeapot"` |
| Name of 426 | `"Upgrade Required"` | `"UpgradeRequired"` |
| Name of 429 | `"Too Many Requests"` | `"TooManyRequests"` |
| Name of an `HttpError` without a class | `"DefaultError"` | `"HttpError"` |
| `prismaErrors` and plain objects | A plain object with `code` and `clientVersion` was mapped | Only errors are mapped. A plain object is a hidden 500 |
| Output folders | `lib/`, `cjs/` | `dist/esm/`, `dist/cjs/`, reached through the package name and its subpaths |

<a id="both-sides"></a>
## Both sides at different times

A 3.0 client reads the responses of a 2.x server by status and `code`, so you can upgrade each
side on its own. It keeps the `name` that the server sends in the classic format.

`toHttpError` still converts the errors thrown by 1.x and 2.0 copies of the package, and
recognizes those of 2.1 and later as its own.
