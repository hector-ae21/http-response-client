---
title: Traducciones
description: Responde a cada petición en el idioma de su cliente.
---

Envía el `detail` y el `title` de cada respuesta en el idioma que pide la petición
con `Accept-Language`.

<a id="translate"></a>
## Traduce un catálogo

```ts title="errors.ts"
import { defineErrors } from 'http-response-client';

export const errors = defineErrors({
  USER_NOT_FOUND: {
    status: 404,
    message: ({ id }: { id: string }) => `User ${id} does not exist`,
  },
});
```

`translator` recibe los textos de cada idioma. Los busca por código de aplicación
y después por estado. Con `translator<typeof errors>`, TypeScript comprueba los
códigos y los params.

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

Pásalo como opción `translate` de cualquier manejador, por ejemplo
`app.use(errorHandler({ translate }))` en Express.

<a id="response"></a>
## Mira la respuesta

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
## Cómo se elige un texto

- `es-MX` coincide con `es`. Una petición que no acepta ninguno de tus idiomas
  recibe `fallback`, o el texto original si no lo hay.
- Un texto que falta, o una función que falla, conserva el texto original.
- Un error oculto se busca solo por estado. Su mensaje y sus params nunca llegan a
  tus funciones.
- `code` y los elementos de `errors` no se traducen.
- Una validación fallida tiene el código `VALIDATION_FAILED`, y `VALIDATION` en
  [Elysia](../frameworks/elysia.md). Un catálogo puede tipar un texto para los
  dos. `VALIDATION` está **disponible desde** la 3.1.0.
- `Vary` se añade al valor que ya hubiera, como el de CORS.

<a id="custom"></a>
## Tu propio traductor

`translate` es una función, así que puedes usar tu librería de traducción. Tiene
que ser síncrona y devolver `{ detail?, title?, language }`, o `undefined` para
conservar los textos originales.

```ts
import type { ErrorTranslator } from 'http-response-client';

const translate: ErrorTranslator = (error) =>
  error.status === 429 ? { detail: 'Demasiadas peticiones', language: 'es' } : undefined;
```

En el [formato clásico](formats.md), el detalle traducido sustituye a `message`.

Relacionado: [catálogo de errores](error-catalog.md),
[referencia de opciones](../reference/options.md).
