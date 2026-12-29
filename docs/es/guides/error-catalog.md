---
title: Catálogo de errores
description: Define en un solo sitio los errores de una aplicación.
---

Declara cada error de tu aplicación una sola vez. TypeScript comprueba entonces
los valores que pasas al lanzarlo y los que lees al atraparlo.

<a id="declare"></a>
## Decláralo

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

| Miembro | Efecto |
| --- | --- |
| `status` | Obligatorio. De 300 a 599. |
| `message` | Obligatorio. Un texto, o una función de un objeto de params. |
| `params` | Guarda de tipo de los params, que usa `is`. |
| `title`, `type` | Miembros del documento de problema. |
| `headers` | Cabeceras de la respuesta. |

El segundo argumento es opcional. Su `type` fija el tipo de problema de las
entradas que no tienen uno.

<a id="throw"></a>
## Lanzar y reconocer

Cada entrada es una función que crea el error. El resultado es una instancia de la
clase de su estado. Su último argumento acepta las
[opciones](../reference/options.md) de cualquier error, como `cause`, `details` o
`retryAfter`; `code` y `status` no se pueden sustituir.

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

Estas líneas no compilan:

```text
errors.USER_NOT_FOUND();              // the id is missing
errors.USER_NOT_FOUND({ id: 42 });    // the id is not a string
errors.USER_NOT_FOUNT({ id: '42' });  // unknown code
```

<a id="public-params"></a>
## Los params son públicos

Los params viajan en el miembro `params` de la respuesta, para que el cliente
pueda leerlos. No pongas nunca secretos ni datos privados en ellos. Además, los
errores del catálogo se exponen sea cual sea su estado, 500 o superior incluido:
su mensaje se envía. Pasa `{ expose: false }` para ocultar uno.

<a id="share"></a>
## Compártelo con el cliente

Pon el catálogo en un módulo o paquete que importen los dos lados. Solo necesita
`http-response-client`, que se empaqueta para navegadores sin ningún otro
paquete. No metas en ese módulo código del servidor, como consultas a la base de
datos.

<a id="guards"></a>
## Comprobar los params en el cliente

`is` compara el código y el estado, también en los errores leídos de una
respuesta. Un servidor puede enviar cualquier cosa, así que `is` solo garantiza
que `params` es un objeto cuando la definición recibe params. Para comprobar sus
miembros, da a la definición una guarda `params`, como hace `USER_NOT_FOUND` más
arriba.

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

<a id="watch-out"></a>
## Ten cuidado

- Una función de mensaje recibe un objeto. Su parámetro no puede tener un valor
  por defecto.
- `defineErrors` lanza un `TypeError` con una definición no válida.
- Una función de mensaje que lanza da el mensaje por defecto del estado.

Relacionado: [validación](validation.md), [traducciones](translations.md),
[OpenAPI](openapi.md) y la [referencia de errores](../reference/errors.md).
