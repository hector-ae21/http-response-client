---
title: Pruebas
description: Comprueba los errores que devuelve una aplicación.
---

Comprueba en una línea que una ruta responde el error correcto. `assertProblem`
funciona con cualquier framework de pruebas.

<a id="assert"></a>
## Comprueba una respuesta

Recibe una respuesta de `fetch`, de supertest, del `inject` de Fastify o hapi, o
un resultado de Lambda, y lo que esperas: una entrada del catálogo, un estado o
miembros del documento de problema.

<!-- run -->

```ts title="main.ts"
import assert from 'node:assert/strict';
import { defineErrors } from 'http-response-client';
import { errorResponse } from 'http-response-client/fetch';
import { assertProblem } from 'http-response-client/testing';

const errors = defineErrors({
  USER_NOT_FOUND: {
    status: 404,
    message: ({ id }: { id: string }) => `User ${id} does not exist`,
  },
});

const response = errorResponse(errors.USER_NOT_FOUND({ id: '42' }));

await assertProblem(response, errors.USER_NOT_FOUND);
const error = await assertProblem(response, { status: 404, params: { id: '42' } });
assert.equal(error.message, 'User 42 does not exist');

await assert.rejects(assertProblem(response, 409), (failure: Error) => {
  console.log(failure.message);
  return failure.name === 'AssertionError';
});
```

Aquí `errorResponse` produce la respuesta. En tus pruebas, usa la respuesta de tu
aplicación, como `await fetch(url)`.

Una comprobación fallida dice qué difiere:

```text
The problem does not match
  status: expected 409, received 404
Received 404 application/problem+json {"type":"about:blank","title":"Not Found","status":404,"detail":"User 42 does not exist","code":"USER_NOT_FOUND","params":{"id":"42"}}
```

Devuelve el error que ha leído, así que puedes comprobar más cosas de él.

<a id="watch-out"></a>
## Ten cuidado

- La respuesta debe tener el tipo de contenido `application/problem+json`. No
  admite el [formato clásico](formats.md) ni uno propio.
- Una entrada del catálogo comprueba el estado, el código y la guarda de params, no
  el mensaje.
- Una respuesta de `fetch` se clona, así que puedes seguir leyendo su cuerpo. No
  se puede comprobar un cuerpo ya consumido.
- Comprueba que los errores ocultos siguen ocultos: verifica `detail` con un fallo
  provocado por ti.

Relacionado: [catálogo de errores](error-catalog.md),
[registro de errores](logging.md), los [ejemplos](../examples/index.md).
