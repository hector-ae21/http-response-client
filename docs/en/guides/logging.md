---
title: Logging
description: Record errors on the server without sending private details to the client.
---

The response hides what failed. Record it with `onError`, and use `requestId` to
find the request that a user reports.

<a id="on-error"></a>
## Log what failed

`onError(original, report)` is called once for each error a handler answers.
`original` is the thrown value, stack and `cause` included. `report` has `error`
(the HTTP error being answered), `request` and `requestId`.

This module logs server errors as errors and the rest as information. A
[pino](https://getpino.io) logger has the same `info` and `error` methods, so you
can pass one in. The default here writes with `console`.

```ts title="logging.ts"
import { randomUUID } from 'node:crypto';
import type { ErrorHandlerOptions } from 'http-response-client';

export interface Logger {
  info(data: object, message: string): void;
  error(data: object, message: string): void;
}

const consoleLogger: Logger = {
  info: (data, message) => console.log(message, data),
  error: (data, message) => console.error(message, data),
};

export const logging = (logger: Logger = consoleLogger): ErrorHandlerOptions<Request> => ({
  requestId: (request) => request.headers.get('x-request-id') ?? randomUUID(),
  onError: (original, { error, requestId }) => {
    const level = error.status >= 500 ? 'error' : 'info';
    logger[level]({ err: original, status: error.status, requestId }, 'request failed');
  },
});
```

It logs the original value as it is. Read the next section before you use it in
production.

<a id="private-data"></a>
## Keep private data out of the logs

`original` can hold personal data or credentials. An error read from another
service keeps its address, headers and body in `remote`, and takes its message
and details from that body. The library removes none of this: cleaning what you
log is up to your application.

This `onError` leaves out headers and body. It writes only the fields that it
lists, so a new one is never logged by accident.

```ts title="redact.ts"
import { isHttpError, type ErrorHandlerOptions } from 'http-response-client';

export const redacted: ErrorHandlerOptions = {
  onError: (original, { error, requestId }) => {
    const remote = isHttpError(original) ? original.remote : undefined;
    const record = {
      requestId,
      status: error.status,
      thrown: original instanceof Error ? original.constructor.name : typeof original,
      upstream: remote && { status: remote.status, requestId: remote.requestId },
    };
    console.log(JSON.stringify(record));
  },
};
```

<!-- run -->

```ts title="upstream.ts"
import assert from 'node:assert/strict';
import { ensureOk } from 'http-response-client/client';
import { withErrors } from 'http-response-client/fetch';
import { redacted } from './redact.js';

const otherService = async () =>
  new Response(JSON.stringify({ detail: 'The token of ada@example.com expired' }), {
    status: 401,
    headers: { 'content-type': 'application/problem+json', 'set-cookie': 'session=abc123' },
  });

const handler = withErrors(async (_request: Request) => ensureOk(await otherService()), redacted);
const response = await handler(new Request('http://localhost/accounts/42'));

assert.equal(response.status, 502);
```

```json
{"status":502,"thrown":"Unauthorized","upstream":{"status":401}}
```

Add a field only after you check what it can hold. The same applies to what you
send to an error tracker.

<a id="request-id"></a>
## Find the request

The value of `requestId` is sent in the problem document, also for hidden errors.

<!-- run -->

```ts title="main.ts"
import assert from 'node:assert/strict';
import { errorResponse } from 'http-response-client/fetch';
import { logging } from './logging.js';

const request = new Request('http://localhost/reports', {
  headers: { 'x-request-id': 'req-7f3a' },
});
const response = errorResponse(new Error('database down'), logging(), request);
const body = await response.text();

console.log(body);
assert.equal(JSON.parse(body).requestId, 'req-7f3a');
```

```json
{"type":"about:blank","title":"Internal Server Error","status":500,"detail":"The server encountered an unexpected condition that prevented it from fulfilling the request","requestId":"req-7f3a"}
```

The log line has the original `database down` error. On the client, the same
identifier is `error.remote.requestId`.

The type of `request` is that of your framework. Above it is a fetch `Request`,
for `http-response-client/fetch`. For Express, give the handler the `Request`
type of Express and read the header with `request.get('x-request-id')`.

<a id="tracing"></a>
## Report to Sentry or OpenTelemetry

`onError` is also the place to report server errors to other tools. Leave out
statuses below 500, which are answers to the caller and not failures of yours.

With Sentry:

```text
import * as Sentry from '@sentry/node';

errorHandler({
  onError: (original, { error, requestId }) => {
    if (error.status < 500) return;
    Sentry.captureException(original, { tags: { status: error.status, requestId } });
  },
});
```

With OpenTelemetry, on the active span:

```ts title="tracing.ts"
import { SpanStatusCode, trace } from '@opentelemetry/api';
import type { ErrorHandlerOptions } from 'http-response-client';

export const tracing: ErrorHandlerOptions = {
  onError: (original, { error }) => {
    const span = trace.getActiveSpan();
    if (!span || error.status < 500) return;
    span.recordException(original instanceof Error ? original : String(original));
    span.setStatus({ code: SpanStatusCode.ERROR });
  },
};
```

## Watch out

- The response does not wait for `onError`, and its failures are ignored. Flush
  your logger on shutdown.
- `requestId` must be 1 to 200 visible ASCII characters. Any other value is left
  out.
- A header is chosen by the caller. Do not use it for access control.
- The [classic format](formats.md) does not send `requestId`.
- An error that you catch and handle yourself never reaches `onError`.

Related: [forwarding](forwarding.md), [options reference](../reference/options.md).
