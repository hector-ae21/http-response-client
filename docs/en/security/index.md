---
title: Security
description: What to consider before an error leaves the server.
nav: Security overview
---

The library controls what an error response says. It does not replace the security of your
application.

<a id="protects"></a>
## What the library protects

- The message of a server error, or of an unknown error, is not sent. Neither are stacks and
  causes.
- A thrown plain object, such as parsed JSON, cannot choose a status, message or header.
- A `status` or `statusCode` property alone is not trusted.
- Headers of an error are checked before they are written: invalid names and values are
  dropped, and `Location` is percent-encoded.
- An error read from another service is answered as a hidden 502, unless you `forward` it.
- The client reads a limited body and removes `__proto__`, `constructor` and `prototype` keys.

<a id="limits"></a>
## What it does not do

- It does not authenticate, authorize or limit requests.
- It does not filter the values that you put in an error.
- It does not redact your logs. `onError` receives the original error.
- The client sets no time limit. Give each request a signal.

<a id="trust"></a>
## Trust on both sides

**Server.** Treat every value that reaches an error as public unless the error is hidden.
`schemaErrors` cannot tell where a validation error came from: a schema that fails on your own
data also becomes a 4xx. Use `validate` for request data. An identifier taken from a request
header for `requestId` is chosen by the caller.

**Client.** What a server sends is not trusted. Check `params` with a guard, do not deep-merge
`remote.body` into your objects, and do not follow `Location` or `instance` without checking
them. `maxBodySize` does not limit a body that your HTTP client already read.

<a id="private-data"></a>
## Keep private data out

- `code`, `type`, `title`, `instance`, `requestId` and `headers` are sent even when an error is
  hidden.
- The `params` of a catalog are public, and catalog errors are exposed whatever their status.
- Validation messages are sent. Some libraries quote the received value: set your own messages
  for private fields.
- A custom format receives hidden messages. Check `expose` before you write them.
- Do not use `expose: true` in production.
- Do not send `toProblem(error)` or `JSON.stringify(error)` for an error read from another
  service.

See [exposing rules](../reference/exposing-rules.md) for the full table.

## Headers

Headers of an error are sent even when it is hidden. That includes the headers of an error of
`http-errors` or Boom, `Set-Cookie` too. The [problem document](../reference/problem-document.md)
page lists the headers that are ignored or removed.

## Affected versions

Versions 2.1.0 to 2.4.0 have these problems. Upgrade to 2.5.0 or to 3.x if any of them applies
to you.

| Versions | Problem |
| --- | --- |
| 2.1.0 to 2.4.0 | A thrown plain object, such as the parsed body of another service, could be taken for an error of `http-errors` or Boom. It chose the status, the message sent and the response headers, `Set-Cookie` included. |
| 2.3.0 to 2.4.0 | A plain object could also be taken for an error of Fastify, choosing the status and the message. |
| 2.4.0 | `schemaErrors` took a plain object for a validation error. |
| 2.3.0 to 2.4.0 | The Nest filter sent an `Error` wrapped in a `WsException` to the WebSocket client with all its enumerable properties, such as the request configuration and `Authorization` header of an HTTP client error. |
| 2.1.0 to 2.4.0 | An error of another service thrown by Wreck passed on its status and reason phrase. |
| 2.1.0 to 2.4.0 | A response with a `Trailer` header or an invalid status message made the handler throw, which could end the process of a `node:http` server. |
| 2.3.0 to 2.4.0 | A thrown value with a getter that throws, or a revoked Proxy, could make a handler reject instead of answering. |
| 2.3.0 to 2.4.0 | The Fastify handler listed every failure of a validation, without a limit. |

```console
npm install http-response-client@^3
```

Upgrading to 3.x needs code changes. See [upgrading](../releases/upgrading.md).

## Supported versions

| Version | Supported |
| --- | --- |
| 3.x | Yes |
| 2.5.x | Security fixes only |
| Older | No |

<a id="report"></a>
## Report a vulnerability

Do not open a public issue. Report it through
[GitHub private vulnerability reporting](https://github.com/hector-ae21/http-response-client/security/advisories/new),
with the affected version, a way to reproduce it and the impact you see.
