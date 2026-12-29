---
title: Translations
description: Answer each request in the language of its client.
---

Send the `detail` and `title` of each response in the language that the request
asks for with `Accept-Language`.

<a id="translate"></a>
## Translate a catalog

```ts title="errors.ts"
import { defineErrors } from 'http-response-client';

export const errors = defineErrors({
  USER_NOT_FOUND: {
    status: 404,
    message: ({ id }: { id: string }) => `User ${id} does not exist`,
  },
});
```

`translator` takes the texts of each language. It looks them up by application
code, then by status. With `translator<typeof errors>`, TypeScript checks the
codes and params.

```ts title="translate.ts"
import { translator } from 'http-response-client/i18n';
import type { errors } from './errors.js';

export const translate = translator<typeof errors>(
  {
    es: {
      USER_NOT_FOUND: ({ id }) => `No existe el usuario ${id}`,
      404: { title: 'No encontrado' },
    },
  },
  { fallback: 'en' },
);
```

Pass it as the `translate` option of any handler, for example
`app.use(errorHandler({ translate }))` in Express.

<a id="response"></a>
## See the response

<!-- run -->

```ts title="main.ts"
import assert from 'node:assert/strict';
import { errorResponse } from 'http-response-client/fetch';
import { errors } from './errors.js';
import { translate } from './translate.js';

const request = new Request('http://localhost/users/42', {
  headers: { 'accept-language': 'es-MX' },
});
const response = errorResponse(errors.USER_NOT_FOUND({ id: '42' }), { translate }, request);

console.log(response.headers.get('content-language'), response.headers.get('vary'));
console.log(await response.text());
assert.equal(response.headers.get('content-language'), 'es');
```

```text
es Accept-Language
{"type":"about:blank","title":"No encontrado","status":404,"detail":"No existe el usuario 42","code":"USER_NOT_FOUND","params":{"id":"42"}}
```

<a id="rules"></a>
## How a text is chosen

- `es-MX` matches `es`. A request that accepts none of your languages gets
  `fallback`, or the original text without it.
- A missing text, or a function that fails, keeps the original text.
- A hidden error is looked up by status only. Its message and params never reach
  your functions.
- `code` and the items of `errors` are not translated.
- A failed validation has the code `VALIDATION_FAILED`, and `VALIDATION` in
  [Elysia](../frameworks/elysia.md). A catalog can type a text for both.
  `VALIDATION` is **Available since** 3.1.0.
- `Vary` is added to the value already set, such as that of CORS.

<a id="custom"></a>
## Your own translator

`translate` is a function, so you can use your translation library. It must be
synchronous and return `{ detail?, title?, language }`, or `undefined` to keep
the original texts.

```ts
import type { ErrorTranslator } from 'http-response-client';

const translate: ErrorTranslator = (error) =>
  error.status === 429 ? { detail: 'Demasiadas peticiones', language: 'es' } : undefined;
```

In the [classic format](formats.md) the translated detail replaces `message`.

Related: [error catalog](error-catalog.md), [options reference](../reference/options.md).
