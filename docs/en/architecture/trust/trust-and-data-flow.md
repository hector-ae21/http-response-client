---
title: Trust and data flow
description: The boundaries between the API caller, your service and the services it calls, and what crosses each one.
---

![Data-flow diagram where the API caller and another service are outside the trusted area, which holds the library, your code and options and your log](../../../_assets/diagrams/trust-and-data-flow.svg)

[Open the PlantUML source](../../../_assets/diagrams/sources/trust-and-data-flow.puml)

The trusted area is your service: your code, the options you give, the library and your
log. The API caller is outside it, and so is any other service that yours calls. The
library runs inside your process and has no boundary of its own.

## Data that crosses a boundary

| Data | From | To | Condition |
| --- | --- | --- | --- |
| Status, `code`, `type`, `title`, `instance`, headers | Your code | API caller | Always, also for a hidden error. The built-in classic format sends only the status, the headers, a name and a message |
| Message, `details`, `params`, `extensions` | Your code | API caller | When the error is exposed |
| Request identifier | The `requestId` option | API caller | When it is valid. The built-in classic format does not send it |
| Original value, with its stack and cause | Library | Your `onError` | Always, once for each error |
| Response of another service | That service | `error.remote` | Up to the size limit |
| Error of another service | Your service | API caller | Only a 4xx, and only through `forward` |

A `format` function of your own receives the whole error. What it sends is up to you: use
its `expose` value to decide.

## What is trusted

| Element | Trusted for | Not trusted for |
| --- | --- | --- |
| Your code and options | What is public, and how it is said | Working without failure: an option that throws does not stop the answer |
| A thrown value | Its status, if it is a real error of a known library | Its status, if it is only an object that looks like one |
| The API caller | Nothing | Its `Accept-Language` is read with a limit, and only chooses among your languages |
| Another service | The status of its response | Its body, its headers and the params it sends |

## Controls at each boundary

| Boundary | Control |
| --- | --- |
| Your service to the API caller | Messages hidden from 500, no stack or cause, header names and values checked, `location` encoded |
| A thrown value to the library | A parsed JSON object is not taken for an error, and a value whose getters throw is answered as a 500 |
| Another service to your code | Size and depth limits, members checked by type, dangerous names left out |
| Another service to the API caller | Hidden 502 by default. A 401 or a 407 is forwarded only when listed |
| Validation to the API caller | At most 100 problems by default, each text up to 500 characters |

## Personal data

The library stores nothing, but it carries what you put in it:

- `params` are part of the response. Do not put in them what the caller may not see.
- The message of a validation problem is sent as the schema gives it.
- `onError` receives the request and the original error, which can hold tokens or personal
  data. Choose what your log keeps. See [Logging](../../guides/logging.md).
- `remote` holds the headers and the body of the other service. It is not enumerable, but a
  logger that reads it by name will find them.

## What stays with you

- Who may do what. The library sends a 401 or a 403, and does not decide it.
- Where a redirect goes. `location` is encoded, but its destination is not checked, so do
  not build it from the request without checking it.
- What a catalog says. Its errors are exposed, also from 500.

[Security](../../security/index.md) turns this into advice, and says how to report a
vulnerability.

## Evidence

- Code: [`src/core/problem.ts`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/problem.ts),
  [`src/core/headers.ts`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/headers.ts),
  [`src/core/inspect.ts`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/inspect.ts),
  [`src/core/forward.ts`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/forward.ts)
- [`test/contract/cases.mjs`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/contract/cases.mjs): "does not trust a JSON value that
  looks like…", run in every adapter
- [`test/end-to-end.test.mjs`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/end-to-end.test.mjs): "answers 502 for the error of
  another service and leaks nothing of it"
- [`test/core.test.mjs`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/core.test.mjs): "drops unsafe headers and encodes the
  location"
