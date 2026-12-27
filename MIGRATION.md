# Migrating to 3.0

Version 3.0 removes the API of the first versions, has no runtime dependencies and renames a few
things. The error classes, the handlers, the client and the problem documents work as in 2.5.

## From 2.x

| Change | Before | After |
| --- | --- | --- |
| No default export | `import client from "http-response-client"; new client.errors.NotFound()` | `import { NotFound } from "http-response-client"; new NotFound()` |
| No `errorCatcher` | `client.middlewares.errorCatcher(error, response)` | `app.use(errorHandler({ format: "classic" }))` |
| No `DefaultError` | `error instanceof DefaultError` | `error instanceof HttpError` |
| No `response` | `error.response` | `{ name: error.name, message: error.message }` |
| No `toObject()` | `error.toObject()` | `{ status: error.status, res: { name: error.name, message: error.message } }` |
| No `msg` option | `new NotFound({ msg: "Missing" })` | `new NotFound({ message: "Missing" })` or `new NotFound("Missing")` |
| No deep paths | `import NotFound from "http-response-client/lib/errors/client/not-found"` | `import { NotFound } from "http-response-client"` |
| No `types/*` paths | `import type ... from "http-response-client/types/default-error-types"` | `import type { HttpErrorOptions, ProblemDocument } from "http-response-client"` |
| No `Unused` class (306) | `new Unused()` | `createError(306)`, which gives a plain `HttpError` |
| No `express` dependency | `express` installed by this package | Add `express` to the dependencies of your application |
| Name of 418 | `"IAmATeapot"` | `"ImATeapot"` |
| Name of 426 | `"Upgrade Required"` | `"UpgradeRequired"` |
| Name of 429 | `"Too Many Requests"` | `"TooManyRequests"` |
| Name of an `HttpError` without a class | `"DefaultError"` | `"HttpError"` |
| An `Error` given as options | Its `message` was the message of the new error | It is the `cause`, and the message is the default one of the status. TypeScript rejects it: write `{ cause: error }` |
| `prismaErrors` and plain objects | A plain object with `code` and `clientVersion` was mapped | Only errors are mapped; a plain object is a hidden 500 |
| Output folders | `lib/`, `cjs/` | `dist/esm/`, `dist/cjs/`, reached through the package name and its subpaths |

Notes:

- TypeScript rejects `msg`. Plain JavaScript does not: an object with `msg` gives the default
  message of the status, so search your code for it.
- Code that compares names should compare `error.status` or use `instanceof`. A client of 3.0
  reads the responses of a 2.x server by status and `code`, so both sides can be upgraded at
  different times. It keeps the `name` that the server sends in the classic format.
- `toHttpError` still converts the errors thrown by 1.x and 2.0 copies of the package, and
  recognizes those of 2.1 and later as its own.
- The `classic` format sends the same `{ name, message }` body, with the new names.

## Step by step

Version 2.5 already has most of what 3.0 keeps, so you can change your code first and upgrade
afterwards.

1. Upgrade to 2.5: `npm install http-response-client@^2.5`.
2. Add `express` to your own dependencies if you use it.
3. Replace the default export and the deep paths with named imports from
   `http-response-client` and its subpaths.
4. Replace `errorCatcher` with `errorHandler`, as below.
5. Replace `msg` with `message`, `DefaultError` with `HttpError`, `response` and `toObject()`
   with the properties of the error, `new Unused()` with `createError(306)`, and an `Error`
   given as options with `{ cause: error }`.
6. Replace comparisons with the names of 418, 426 and 429, and with `"DefaultError"`, with
   comparisons of `status` or `instanceof`.
7. Upgrade to 3.0.

## From errorCatcher, as in 2.0

`errorCatcher` sent the name and message of every error, internal ones included.

```js
// Before
import client from "http-response-client";

app.use((error, request, response, next) => {
    client.middlewares.errorCatcher(error, response);
});
```

```js
// After
import { errorHandler } from "http-response-client/express";

app.use(errorHandler({ format: "classic", onError: (error) => console.error(error) }));
```

With `format: "classic"` the body keeps the `{ name, message }` shape. These differ:

- Unknown errors and server errors no longer send their own name and message, only those of
  their status. To see them during development, set `expose: true`.
- Errors of `http-errors`, such as those of `express.json()`, and of Boom keep their status
  instead of becoming a 500.

Remove the `format` option to answer with
[RFC 9457](https://www.rfc-editor.org/rfc/rfc9457) problem documents.
