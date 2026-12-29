---
title: Next.js and fetch
description: Wrap Next.js route handlers and other fetch handlers so errors become responses.
---

`withErrors` wraps a handler that takes a `Request` and always resolves to a `Response`.

## Install

```console
npm install http-response-client
```

The `/fetch` entry point uses only `Request` and `Response`. It imports nothing from Next.js.

<a id="application"></a>
## A complete application

In Next.js this file is `app/users/[id]/route.ts`:

```ts title="route.ts"
import { NotFound } from "http-response-client";
import { withErrors } from "http-response-client/fetch";

interface Context {
    params: Promise<{ id: string }>;
}

export const GET = withErrors(
    async (_request: Request, { params }: Context) => {
        const { id } = await params;
        throw new NotFound(`User ${id} does not exist`, { code: "USER_NOT_FOUND" });
    },
    { onError: (original) => console.error(original) },
);
```

To see the response without a server, call the handler from another file:

<!-- run -->

```ts title="try.ts"
import { GET } from "./route.js";

const response = await GET(new Request("http://localhost/users/42"), {
    params: Promise.resolve({ id: "42" }),
});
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

There is nothing to register. Wrap each handler that you export.

## Not found

Next.js decides which routes exist. Throw `NotFound` for a resource that does not exist, as
above.

## Async errors

The wrapper awaits the handler, so errors thrown before or after an `await` are answered. What
fails in a callback that you do not await, or while a stream body is sent, is not.

<a id="converted"></a>
## What the adapter converts

| Thrown value | Result |
| --- | --- |
| A `Response` | Returned as it is |
| Errors of the control flow of Next.js, such as `redirect()` and `notFound()` | Thrown again, so Next.js handles them |
| Anything else | Converted as any other error |

The second row covers errors with a `digest` that starts with `NEXT_`, and those of dynamic
rendering.

<a id="error-response"></a>
## Without a handler to wrap

`errorResponse(error, options, request)` builds the `Response` of one error, for example inside
a `catch`, in a middleware or in another server that speaks `fetch`.

## Options

The [common options](../reference/options.md). The `request` they receive is the first argument
of the handler, so a `NextRequest` keeps its type.

## Limits

- The first argument of the handler must be a `Request`.
- Each response is new: headers that you prepared for the successful one are not in it.
- It wraps functions that you call, not pages or layouts.

<a id="versions"></a>
## Tested versions

Next.js 16 route handlers, in a built project, and the `Request` and `Response` of Node.js. The
tests that run on every change of the package do not start Next.js: they check that the errors
with its digests are thrown again.

See also [frameworks](index.md) and [forwarding](../guides/forwarding.md).
