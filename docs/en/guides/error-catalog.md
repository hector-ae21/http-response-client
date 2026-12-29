---
title: Error catalog
description: Define the errors of an application in one place.
---

Declare each error of your application once. TypeScript then checks the values
you pass when you throw it and the values you read when you catch it.

<a id="declare"></a>
## Declare it

```ts title="errors.ts"
import { defineErrors } from 'http-response-client';

const hasId = (value: unknown): value is { id: string } =>
  typeof (value as { id?: unknown }).id === 'string';

export const errors = defineErrors(
  {
    USER_NOT_FOUND: {
      status: 404,
      message: ({ id }: { id: string }) => `User ${id} does not exist`,
      params: hasId,
    },
    OUT_OF_CREDIT: { status: 402, message: 'Not enough credit' },
  },
  { type: (code) => `https://example.com/problems/${code}` },
);
```

| Member | Effect |
| --- | --- |
| `status` | Required. From 300 to 599. |
| `message` | Required. A string, or a function of one object of params. |
| `params` | Type guard of the params, used by `is`. |
| `title`, `type` | Members of the problem document. |
| `headers` | Response headers. |

The second argument is optional. Its `type` sets the problem type of every entry
that has none.

<a id="throw"></a>
## Throw and recognize

Each entry is a function that creates the error. The result is an instance of the
class of its status. Its last argument takes the
[options](../reference/options.md) of any error, such as `cause`, `details` or
`retryAfter`; `code` and `status` cannot be replaced.

<!-- run -->

```ts title="main.ts"
import assert from 'node:assert/strict';
import { PaymentRequired, type CatalogError } from 'http-response-client';
import { errors } from './errors.js';

const missing = errors.USER_NOT_FOUND({ id: '42' });
const broke = errors.OUT_OF_CREDIT({ details: { balance: 0 } });

const idOf = (error: CatalogError<typeof errors, 'USER_NOT_FOUND'>) => error.params.id;

assert.equal(idOf(missing), '42');
assert.equal(broke instanceof PaymentRequired, true);
assert.equal(errors.USER_NOT_FOUND.is(missing), true);
assert.equal(errors.USER_NOT_FOUND.is(broke), false);
console.log(JSON.stringify(missing));
```

```json
{"type":"https://example.com/problems/USER_NOT_FOUND","title":"Not Found","status":404,"detail":"User 42 does not exist","code":"USER_NOT_FOUND","params":{"id":"42"}}
```

These lines do not compile:

```text
errors.USER_NOT_FOUND();              // the id is missing
errors.USER_NOT_FOUND({ id: 42 });    // the id is not a string
errors.USER_NOT_FOUNT({ id: '42' });  // unknown code
```

<a id="public-params"></a>
## Params are public

The params travel in the `params` member of the response, so that the client can
read them. Never put secrets or private data in them. Catalog errors are also
exposed whatever their status, 500 and above included: their message is sent.
Pass `{ expose: false }` to hide one.

<a id="share"></a>
## Share it with the client

Put the catalog in a module or package that both sides import. It only needs
`http-response-client`, which bundles for browsers with no other package.
Keep server code, such as database queries, out of that module.

<a id="guards"></a>
## Check params on the client

`is` matches by code and status, also for errors read from a response. A server
may send anything, so `is` only guarantees that `params` is an object when the
definition takes params. To check their members, give the definition a `params`
guard, as `USER_NOT_FOUND` does above.

<!-- run -->

```ts title="guard.ts"
import assert from 'node:assert/strict';
import { errorFromResponse } from 'http-response-client/client';
import { errors } from './errors.js';

const received = errorFromResponse({
  status: 404,
  body: { status: 404, title: 'Not Found', code: 'USER_NOT_FOUND', params: { id: 42 } },
});

assert.equal(errors.USER_NOT_FOUND.is(received), false);
```

## Watch out

- A message function takes one object. Its parameter cannot have a default value.
- `defineErrors` throws a `TypeError` for a definition that is not valid.
- A message function that throws gives the default message of the status.

Related: [validation](validation.md), [translations](translations.md),
[OpenAPI](openapi.md) and the [errors reference](../reference/errors.md).
