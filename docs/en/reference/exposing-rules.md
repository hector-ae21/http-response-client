---
title: Exposing rules
description: What an error response shows to a client and what it keeps back.
---

An error is either exposed or hidden. An exposed error sends its message, `details`, `params`
and `extensions`. A hidden one sends the default message of its status instead.

<!-- run -->

```ts
import assert from 'node:assert/strict';
import { BadRequest, ServiceUnavailable, toProblem } from 'http-response-client';

const bad = new BadRequest('The name is missing', { details: ['name'] });
const down = new ServiceUnavailable('Pool exhausted', { details: ['db-1'] });

assert.equal(toProblem(bad).detail, 'The name is missing');
assert.ok(!('details' in toProblem(down)));
assert.ok(!toProblem(down).detail.includes('Pool'));
```

<a id="decision"></a>
## Which errors are exposed

Without the `expose` option of the handler:

| Thrown value | Status of the response | Exposed |
| --- | --- | --- |
| `HttpError` below 500 | Its status | Yes |
| `HttpError` with status 500 or above | Its status | No |
| `HttpError` with `expose` set | Its status | As set |
| Error of a catalog | Its status | Yes, also from 500, unless `{ expose: false }` |
| Error read from another service | 502 | No |
| Result of `forward` for a passed 4xx | Its status | Yes |
| Error of `http-errors` | Its status | Its own `expose` |
| Boom error | Its status | Below 500 |
| Boom error that reports another response | 502 | No |
| `URIError` with `status` 400 | 400 | Yes, with the default message |
| Anything else | 500 | No |

Adapters also convert the errors of their framework, which then follow these rules by status. See
the [framework pages](../frameworks/index.md).

The handler option `expose`, a boolean or a function, overrides the column "Exposed" for every
row. Keep it off in production: with `expose: true`, the original message of an unknown error is
sent.

<a id="parts"></a>
## What each part of the response does

| Part | Exposed | Hidden |
| --- | --- | --- |
| `status` | Sent | Sent |
| `detail` | Message of the error | Default message of the status |
| `type`, `title`, `instance`, `code` | Sent | Sent |
| `details`, `params`, `extensions` | Sent | Left out |
| `requestId` | Sent | Sent |
| Response headers of the error | Sent | Sent |
| `name` | Not in the problem document | Not in the problem document |
| `cause`, `stack`, `remote` | Never sent | Never sent |

**`code`, `type`, `title`, `instance`, `requestId` and headers are sent even when an error is
hidden. Do not put private data in them.**

In the `classic` format, a hidden error sends the name and message of its status. A custom format
receives the whole error and `expose`, and must check it. A translation of a hidden error sees
only the status and default message. `onError` receives everything, so decide there what you log.
