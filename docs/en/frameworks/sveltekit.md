---
title: SvelteKit
description: Wrap the +server handlers of SvelteKit so their errors become problem documents.
---

`withErrors` wraps a handler of a `+server.ts` file and keeps `redirect()` working.

## Install

```console
npm install http-response-client
```

The adapter imports nothing from SvelteKit.

<a id="application"></a>
## A complete application

Put this code in `src/routes/users/[id]/+server.ts`. In your project you can type the event
with the `RequestHandler` types that SvelteKit generates; here a small interface does it.

```ts title="route.ts"
import { NotFound } from "http-response-client";
import { withErrors, type SvelteKitEventLike } from "http-response-client/sveltekit";

interface Event extends SvelteKitEventLike {
    params: { id: string };
}

export const GET = withErrors(
    async ({ params }: Event) => {
        throw new NotFound(`User ${params.id} does not exist`, { code: "USER_NOT_FOUND" });
    },
    { onError: (original) => console.error(original) },
);
```

To see the response without SvelteKit, call the handler from another file:

<!-- run -->

```ts title="try.ts"
import { GET } from "./route.js";

const url = new URL("http://localhost/users/42");
const response = await GET({ request: new Request(url), url, params: { id: "42" } });
console.log(response.status, response.headers.get("content-type"));
console.log(await response.text());
```

`GET /users/42` answers:

```http
HTTP/1.1 404 Not Found
content-type: application/problem+json

{
    "type": "about:blank",
    "title": "Not Found",
    "status": 404,
    "detail": "User 42 does not exist",
    "code": "USER_NOT_FOUND"
}
```

<a id="order"></a>
## Order of registration

There is nothing to register. Wrap each handler that you export: `GET`, `POST` and the others.

## Not found

SvelteKit answers unknown routes itself. Throw `NotFound` for a resource that does not exist.

## Async errors

The wrapper awaits the handler, so errors thrown before or after an `await` are answered.

<a id="converted"></a>
## What the adapter converts

| Thrown value | Result |
| --- | --- |
| `redirect()` | Thrown again, so SvelteKit redirects |
| A `Response` | Returned as it is |
| `error(status, body)` | Problem with the message as `detail`, the `code` and the other members of the body |
| Errors of SvelteKit with a status, such as a body too large | Same status and message |

The message of `error()` is hidden from 500 like any other error. A plain object with a
`status`, such as the result of another client, is not taken for a SvelteKit value and becomes a
hidden 500.

## Options

The [common options](../reference/options.md). `context.request` is the request event.

## Limits

- Only `+server` handlers: `load` functions, form actions and hooks are not covered.
- The error response is new. Headers set with `setHeaders` are applied by SvelteKit, so the
  handler cannot remove them. Set caching headers on the `Response` that you return.

<a id="versions"></a>
## Tested versions

SvelteKit 2 and 3, in a built project. The tests that run on every change of the package use
stand-ins for the event and for the values of `redirect()` and `error()`.

See also [frameworks](index.md) and [testing](../guides/testing.md).
