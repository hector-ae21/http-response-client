---
title: AWS Lambda
description: Answer the errors of Lambda handlers behind API Gateway or a load balancer.
---

Wrap an asynchronous handler and what it throws is returned in the shape of its event.

## Install

```console
npm install http-response-client
```

The adapter needs no AWS package. Add `@types/aws-lambda` yourself if you want its types.

<a id="application"></a>
## A complete application

This is your handler file, such as `handler.ts`:

```ts title="handler.ts"
import { NotFound } from "http-response-client";
import { withErrors } from "http-response-client/lambda";

interface Event {
    version?: string;
    rawPath?: string;
    pathParameters?: { id?: string };
}

export const handler = withErrors(
    async (event: Event) => {
        const id = event.pathParameters?.id;
        throw new NotFound(`User ${id} does not exist`, { code: "USER_NOT_FOUND" });
    },
    { onError: (original) => console.error(original) },
);
```

To see the result on your machine, call it with an event:

<!-- run -->

```ts title="try.ts"
import { handler } from "./handler.js";

const result = await handler({
    version: "2.0",
    rawPath: "/users/42",
    pathParameters: { id: "42" },
});
console.log(JSON.stringify(result, null, 2));
```

The result of an HTTP API event is:

```json
{
    "statusCode": 404,
    "body": "{\"type\":\"about:blank\",\"title\":\"Not Found\",\"status\":404,\"detail\":\"User 42 does not exist\",\"code\":\"USER_NOT_FOUND\"}",
    "isBase64Encoded": false,
    "headers": {
        "content-type": "application/problem+json"
    }
}
```

<a id="order"></a>
## Order of registration

There is nothing to register. Export the wrapped function as the handler.

## Not found

The gateway decides which requests reach your function. For a resource that does not exist,
throw `NotFound`; if one function routes several paths, throw it for the paths you do not
serve.

## Async errors

The wrapper awaits the handler. A rejection or a throw before an `await` is answered. Work that
you do not await is not.

<a id="converted"></a>
## What the adapter converts

There is no framework, so only the [common conversion](../reference/create-and-convert.md)
applies. The adapter shapes the result for the event:

| Event | Headers |
| --- | --- |
| API Gateway REST (1.0) | `headers`, plus `multiValueHeaders` for repeated ones |
| HTTP API and function URL (2.0) | `headers` and `cookies` |
| Application Load Balancer | `headers` |
| Load balancer with multi-value headers | `multiValueHeaders` only |

## Options

The [common options](../reference/options.md). `context.request` is the event.

## Limits

- Asynchronous handlers only; the callback style is not supported.
- A load balancer without multi-value headers carries only the last `set-cookie` of an error.
- Only what the handler throws is converted; successful results are not touched.

<a id="versions"></a>
## Tested versions

API Gateway 1.0 and 2.0 and load balancer events, simulated. Nothing is tested on AWS itself.

See also [testing](../guides/testing.md) and [logging](../guides/logging.md).
