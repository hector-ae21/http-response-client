---
title: OpenAPI
description: Describe las respuestas de error en un documento OpenAPI.
---

Documenta los errores de tu [catálogo](error-catalog.md) sin escribir cada
respuesta a mano.

<a id="build"></a>
## Construye las respuestas

`errorResponses` devuelve una respuesta por cada estado, con un ejemplo por cada
código.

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

La respuesta 404:

```json
{"description":"Not Found","content":{"application/problem+json":{"schema":{"$ref":"#/components/schemas/Problem"},"examples":{"USER_NOT_FOUND":{"summary":"User 42 does not exist","value":{"type":"about:blank","title":"Not Found","status":404,"detail":"User 42 does not exist","code":"USER_NOT_FOUND","params":{"id":"42"}}}}}}}}
```

Une estas respuestas con las correctas de tu operación.

<a id="options"></a>
## Opciones

| Opción | Efecto |
| --- | --- |
| `ref` | Apunta al esquema `Problem` de `components()`. Sin él, cada respuesta repite el esquema, que devuelve `problemSchema()`. |
| `params` | Params del ejemplo de cada código cuyo mensaje se construye con ellos. |
| `validation` | Añade la respuesta de una [validación](validation.md) fallida, con su miembro `errors`. |
| `version` | `'3.1'` (por defecto) o `'3.0'`. Pásala también a `components()`. |

Pasa `validation: true`, o las opciones de tus llamadas a `validate`, como
`{ status: 400, in: 'body' }`, cuando cambian el estado, el código o `in`.

Una lista de entradas, como `[errors.USER_NOT_FOUND]`, documenta solo esas. Usa
una lista por operación.

<a id="watch-out"></a>
## Ten cuidado

- Sin `params`, un ejemplo muestra el mensaje por defecto del estado. También si la función
  del mensaje falla o no da un texto, igual que al enviar el error.
- Un 304 no tiene cuerpo, así que su respuesta tiene un `content` vacío y ningún ejemplo.
- Los ejemplos son públicos, como los propios params. Usa valores inventados.
- Los ejemplos usan el formato `problem`. No describen
  [otros formatos](formats.md).

Relacionado: [referencia del documento de problema](../reference/problem-document.md),
[pruebas](testing.md).
