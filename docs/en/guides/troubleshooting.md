---
title: Troubleshooting
description: Answers that are not what you expected, why they happen and what to do.
---

<a id="hidden-message"></a>
## The response does not show my message

The error is hidden, so the default message of its status is sent.

| Cause | What to do |
| --- | --- |
| The status is 500 or above | Declare the error in a [catalog](error-catalog.md), or set `expose: true` on that error. |
| The thrown value is not an HTTP error | It is answered as a 500. Turn it into one with the [`map` option](../reference/options.md#map). |

Do not set `expose: true` on the handler in production: it sends the original
message of every error. See the [exposing rules](../reference/exposing-rules.md).

<a id="bad-gateway"></a>
## An error of another service becomes a 502

An error read from a response is answered as a hidden 502, so that what the other
service said does not leak. Use [`forward`](forwarding.md) to pass it on.

<a id="always-500"></a>
## Everything is answered as a 500

| Cause | What to do |
| --- | --- |
| A function of `map` is `async`, or throws | Make it synchronous. The failure is the `cause` of the error that `onError` gets. |
| A custom `format` fails or is `async` | Make it synchronous. The answer is then a generic 500 in the problem format. |

The response never says why. Read the original error in
[`onError`](logging.md).

<a id="request-id"></a>
## `requestId` is missing

The value must have 1 to 200 visible ASCII characters. Any other value is left out.
The classic format does not include it.

<a id="empty-body"></a>
## The client gets an error without its body

| Cause | What to do |
| --- | --- |
| The body was already read | Give the response to `ensureOk` or `parseError` before reading it. |
| The body is larger than 1 MiB | Raise [`maxBodySize`](../reference/client.md#limits). |
| The request was aborted while the body was read | Give it more time. |

The error keeps the status of the response in every case.

<a id="timeout"></a>
## A timeout is not an `HttpError`

`fetch` rejects before there is a response, so there is no error to read. Handle
that rejection on its own. See
[timeouts and aborts](../reference/client.md#timeouts).

<a id="nest-require"></a>
## `require` fails with NestJS 12

NestJS 12 ships only ES modules. Use Node.js 20.19 or later, or `import`. See
[compatibility](../releases/compatibility.md#frameworks).
