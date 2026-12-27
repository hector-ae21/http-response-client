# http-response-client

[![npm version](https://img.shields.io/npm/v/http-response-client.svg)](https://www.npmjs.com/package/http-response-client)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

HTTP error classes and one Express error handler for your API.

An API needs every failure to have the right status and a predictable body, and must not send
the message of an internal error to the client. With this library you throw an error class, and
the handler answers with an [RFC 9457](https://www.rfc-editor.org/rfc/rfc9457) problem document.
Messages of server errors and of unknown errors stay on the server.

## Install

```console
npm install http-response-client
```

Requires Node.js 20 or later. Works with `import` and `require`, and ships its own types.

## Express in 30 seconds

```js
import express from "express";
import { NotFound } from "http-response-client";
import { errorHandler, notFoundHandler } from "http-response-client/express";

const app = express();

app.get("/users/:id", (request) => {
    throw new NotFound(`User ${request.params.id} does not exist`, { code: "USER_NOT_FOUND" });
});

app.use(notFoundHandler());
app.use(errorHandler({ onError: (error) => console.error(error) }));

app.listen(3000);
```

`GET /users/42` answers `404` with `content-type: application/problem+json`:

```json
{
    "type": "about:blank",
    "title": "Not Found",
    "status": 404,
    "detail": "User 42 does not exist",
    "code": "USER_NOT_FOUND"
}
```

The handler works with Express 4 and 5. Express 5 also sends rejected promises to it; in
Express 4, pass the errors of asynchronous code to `next` yourself. If the response has already
started, the error is passed to the next handler. Otherwise, headers that would corrupt the
error response, such as `Content-Encoding`, `ETag` or `Cache-Control`, are removed first.

## Throwing errors

Every class accepts a message and options, or a single object that carries both:

```js
import { Conflict, HttpError, createError, isHttpError } from "http-response-client";

new Conflict();
new Conflict("Email already registered", { code: "EMAIL_TAKEN" });
new Conflict({ msg: "Email already registered", code: "EMAIL_TAKEN" });

createError(409, "Email already registered");
createError(499, "Client closed request", { name: "ClientClosedRequest" });

isHttpError(new Conflict()); // true
new Conflict() instanceof HttpError; // true
```

`message` can be used instead of `msg`. `createError` returns an instance of the class of the
status, or an `HttpError` when there is none. A status outside 300 to 599 becomes 500.

An error has `status`, `statusCode`, `name`, `message`, `headers`, `expose` and the options it
was given, plus `response` (`{ name, message }`) and `toObject()` (`{ status, res }`).
`JSON.stringify(error)` gives the public problem document.

## Options

| Option | Effect |
| --- | --- |
| `name` | Replaces the default name. |
| `code` | Application code, always sent. |
| `details` | Extra information, sent only when the error is exposed. |
| `cause` | Underlying reason, never sent. |
| `headers` | Response headers. |
| `expose` | Whether message, details and extensions are sent. |
| `type`, `title`, `instance` | Members of the problem document. |
| `extensions` | Additional members of the problem document, sent only when the error is exposed. |
| `location` | `Location` header. |
| `retryAfter` | `Retry-After` header, from seconds or a `Date`. |
| `allow` | `Allow` header, from a list of methods. |
| `authenticate` | `WWW-Authenticate` header, from a string or a list. |

```js
import { TooManyRequests, Unauthorized, createError } from "http-response-client";

new TooManyRequests({ retryAfter: 60 });
new Unauthorized({ authenticate: 'Bearer realm="api"' });
createError(302, { location: "/login" });
```

## What is sent and what is hidden

| Error | Message, details and extensions |
| --- | --- |
| Status below 500 | Sent |
| Status 500 or above | Hidden: `detail` is the default message of the status |
| Anything that is not an HTTP error | Answered as a hidden 500 |

`expose` on an error changes the rule for that error. The `expose` option of the handler, a
boolean or a function `(error, original) => boolean`, overrides it for all of them, for example
during development:

```js
errorHandler({ expose: process.env.NODE_ENV === "development" });
```

`code`, `type`, `title`, `instance` and `headers` are sent even when the error is hidden, so do
not put private data in them. Stacks and causes are never sent.

## Formats

`format` selects the body of the response:

| Value | Content type | Body |
| --- | --- | --- |
| `"problem"` (default) | `application/problem+json` | Problem document |
| `"classic"` | `application/json` | `{ "name": "...", "message": "..." }` |
| function | `application/json` unless `contentType` is returned | Yours |

```js
errorHandler({ format: "classic" });

errorHandler({
    format: (error, { expose }) => ({
        body: { error: error.code ?? error.status, ...(expose && { reason: error.message }) },
    }),
});
```

A format function receives the whole error, hidden message included: check `expose` before
sending it. A string body is sent as is; anything else is serialised as JSON.

## map and onError

`map` turns your own errors into HTTP errors. It takes a function or a list of them; the first
one that returns an error wins. `onError` is called once for each error with the original value,
which is the place to log it.

```js
import { Conflict } from "http-response-client";
import { errorHandler } from "http-response-client/express";

class DuplicateKey extends Error {}

errorHandler({
    map: (value) => (value instanceof DuplicateKey ? new Conflict("Already exists") : undefined),
    onError: (original, { error, request }) => {
        if (error.status >= 500) console.error(request.method, request.url, original);
    },
});
```

Both `map` and a format function are synchronous; if one of them fails, the response is a
generic 500. The response does not wait for `onError`, and its failures are ignored.

In TypeScript, give the type of the request to read it: `errorHandler<Request>({ ... })`.

## Errors of other libraries

| Thrown value | Result |
| --- | --- |
| Error of [http-errors](https://www.npmjs.com/package/http-errors), including those of `express.json()` | Same status, headers and `expose` |
| [Boom](https://www.npmjs.com/package/@hapi/boom) error | Same status and headers, message sent below 500 |
| Error of an earlier version of this library | Same status, name and message |
| `URIError` with status 400 | `BadRequest` |
| Anything else | Hidden `InternalServerError` with the value as `cause` |

A `status` or `statusCode` property alone is not trusted: the error of an HTTP client carries
the status of another server.

## Without Express

`toHttpError(value)` converts any value, `toProblem(error)` builds the problem document, and
`renderError(value, options, context)` returns the status, headers and body to write:

```js
import { renderError } from "http-response-client";

const { status, headers, body } = renderError(new Error("database down"));
// status 500, content-type application/problem+json, without the message
```

## Errors

| Status | Class | Title | `name` when it differs |
| --- | --- | --- | --- |
| 300 | `MultipleChoice` | Multiple Choices |  |
| 301 | `MovedPermanently` | Moved Permanently |  |
| 302 | `Found` | Found |  |
| 303 | `SeeOther` | See Other |  |
| 304 | `NotModified` | Not Modified |  |
| 305 | `UseProxy` | Use Proxy |  |
| 307 | `TemporaryRedirect` | Temporary Redirect |  |
| 308 | `PermanentRedirect` | Permanent Redirect |  |
| 400 | `BadRequest` | Bad Request |  |
| 401 | `Unauthorized` | Unauthorized |  |
| 402 | `PaymentRequired` | Payment Required |  |
| 403 | `Forbidden` | Forbidden |  |
| 404 | `NotFound` | Not Found |  |
| 405 | `MethodNotAllowed` | Method Not Allowed |  |
| 406 | `NotAcceptable` | Not Acceptable |  |
| 407 | `ProxyAuthenticationRequired` | Proxy Authentication Required |  |
| 408 | `RequestTimeout` | Request Timeout |  |
| 409 | `Conflict` | Conflict |  |
| 410 | `Gone` | Gone |  |
| 411 | `LengthRequired` | Length Required |  |
| 412 | `PreconditionFailed` | Precondition Failed |  |
| 413 | `PayloadTooLarge` | Content Too Large |  |
| 414 | `UriTooLong` | URI Too Long |  |
| 415 | `UnsupportedMediaType` | Unsupported Media Type |  |
| 416 | `RequestedRangeNotSatisfiable` | Range Not Satisfiable |  |
| 417 | `ExpectationFailed` | Expectation Failed |  |
| 418 | `ImATeapot` | I'm a Teapot | `IAmATeapot` |
| 421 | `MisdirectedRequest` | Misdirected Request |  |
| 422 | `UnprocessableEntity` | Unprocessable Content |  |
| 423 | `Locked` | Locked |  |
| 424 | `FailedDependency` | Failed Dependency |  |
| 425 | `TooEarly` | Too Early |  |
| 426 | `UpgradeRequired` | Upgrade Required | `Upgrade Required` |
| 428 | `PreconditionRequired` | Precondition Required |  |
| 429 | `TooManyRequests` | Too Many Requests | `Too Many Requests` |
| 431 | `RequestHeaderFieldsTooLarge` | Request Header Fields Too Large |  |
| 451 | `UnavailableForLegalReasons` | Unavailable For Legal Reasons |  |
| 500 | `InternalServerError` | Internal Server Error |  |
| 501 | `NotImplemented` | Not Implemented |  |
| 502 | `BadGateway` | Bad Gateway |  |
| 503 | `ServiceUnavailable` | Service Unavailable |  |
| 504 | `GatewayTimeout` | Gateway Timeout |  |
| 505 | `HttpVersionNotSupported` | HTTP Version Not Supported |  |
| 506 | `VariantAlsoNegotiates` | Variant Also Negotiates |  |
| 507 | `InsufficientStorage` | Insufficient Storage |  |
| 508 | `LoopDetected` | Loop Detected |  |
| 510 | `NotExtended` | Not Extended |  |
| 511 | `NetworkAuthenticationRequired` | Network Authentication Required |  |

## Migrating from errorCatcher

`middlewares.errorCatcher` still works and is deprecated. It sends the message of every error,
internal ones included.

```js
// Before
app.use((error, request, response, next) => {
    client.middlewares.errorCatcher(error, response);
});

// After
app.use(errorHandler({ format: "classic" }));
```

With `format: "classic"` the body keeps the `{ name, message }` shape, and unknown and server
errors no longer show their own name and message. Remove the option to answer with problem
documents. The default export (`client.errors`, `client.createError`, `client.isHttpError`)
keeps working.

## Project

- [Changelog](CHANGELOG.md)
- [Contributing](CONTRIBUTING.md)
- [Security policy](SECURITY.md)

If this project is useful to you, you can support its maintenance on
[Ko-fi](https://ko-fi.com/hectorae21).

## License

[MIT](LICENSE)
