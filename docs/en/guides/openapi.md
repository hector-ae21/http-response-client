---
title: OpenAPI
description: Describe error responses in an OpenAPI document.
---

Document the errors of your [catalog](error-catalog.md) without writing each
response by hand.

<a id="build"></a>
## Build the responses

`errorResponses` returns one response for each status, with one example for each
code.

<!-- run -->

```ts title="main.ts"
import assert from 'node:assert/strict';
import { defineErrors } from 'http-response-client';
import { components, errorResponses } from 'http-response-client/openapi';

const errors = defineErrors({
  USER_NOT_FOUND: {
    status: 404,
    message: ({ id }: { id: string }) => `User ${id} does not exist`,
  },
  OUT_OF_CREDIT: { status: 402, message: 'Not enough credit' },
});

const document = {
  openapi: '3.1.0',
  info: { title: 'Users', version: '1.0.0' },
  paths: {
    '/users/{id}': {
      get: {
        responses: errorResponses(errors, { ref: true, params: { USER_NOT_FOUND: { id: '42' } } }),
      },
    },
  },
  components: components(),
};

console.log(JSON.stringify(document.paths['/users/{id}'].get.responses['404']));
assert.deepEqual(Object.keys(document.paths['/users/{id}'].get.responses), ['402', '404']);
```

The 404 response:

```json
{"description":"Not Found","content":{"application/problem+json":{"schema":{"$ref":"#/components/schemas/Problem"},"examples":{"USER_NOT_FOUND":{"summary":"User 42 does not exist","value":{"type":"about:blank","title":"Not Found","status":404,"detail":"User 42 does not exist","code":"USER_NOT_FOUND","params":{"id":"42"}}}}}}}}
```

Merge the responses with the successful ones of your operation.

## Options

| Option | Effect |
| --- | --- |
| `ref` | Refer to the `Problem` schema of `components()`. Without it, each response repeats the schema, which `problemSchema()` returns. |
| `params` | Params of the example of each code whose message is built from them. |
| `validation` | Add the response of a failed [validation](validation.md), with its `errors` member. |
| `version` | `'3.1'` (default) or `'3.0'`. Pass it to `components()` too. |

Pass `validation: true`, or the options of your `validate` calls, such as
`{ status: 400, in: 'body' }`, when they change the status, the code or `in`.

A list of entries, such as `[errors.USER_NOT_FOUND]`, documents only those. Use
one list for each operation.

## Watch out

- Without `params`, an example shows the default message of the status. So does one whose
  message function fails or gives no text, as when the error is sent.
- A 304 has no body, so its response has an empty `content` and no examples.
- Examples are public, like the params themselves. Use invented values.
- The examples use the `problem` format. They do not describe
  [other formats](formats.md).

Related: [problem document reference](../reference/problem-document.md),
[testing](testing.md).
