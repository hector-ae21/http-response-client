---
title: Validación
description: Informa de los campos no válidos de una petición.
---

Responde a una petición no válida con la lista de campos erróneos. `validate`
funciona con cualquier [Standard Schema](https://standardschema.dev), como zod,
valibot o arktype.

<a id="validate"></a>
## Valida el cuerpo

```ts title="server.ts"
import express from 'express';
import { errorHandler } from 'http-response-client/express';
import { validate } from 'http-response-client/validation';
import { z } from 'zod';

const NewUser = z.object({ name: z.string(), age: z.number().min(18) });

export const app = express();
app.use(express.json());

app.post('/users', async (request, response) => {
  const user = await validate(NewUser, request.body, { in: 'body' });
  response.status(201).json(user);
});

app.use(errorHandler());
```

`validate` se resuelve con la salida tipada del esquema, o se rechaza con un 422.

<a id="client"></a>
## Léelo en el cliente

<!-- run -->

```ts title="main.ts"
import assert from 'node:assert/strict';
import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import { parseError } from 'http-response-client/client';
import { validationIssues } from 'http-response-client/validation';
import { app } from './server.js';

const server = app.listen(0);
await once(server, 'listening');
const { port } = server.address() as AddressInfo;

const response = await fetch(`http://localhost:${port}/users`, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ name: 'Ada', age: 12 }),
});
const error = await parseError(response);
console.log(JSON.stringify(error));
assert.equal(validationIssues(error)[0]?.pointer, '#/age');

server.close();
```

La respuesta es `422` con este cuerpo:

```json
{"type":"about:blank","title":"Unprocessable Content","status":422,"detail":"Validation failed","code":"VALIDATION_FAILED","errors":[{"detail":"Too small: expected number to be >=18","pointer":"#/age","in":"body"}]}
```

`pointer` es un JSON Pointer al campo, escrito como en la RFC 9457. `parseError`
da el error, o `undefined` por debajo de 400. `validationIssues` devuelve la lista
tipada y omite los elementos mal formados.

<a id="options"></a>
## Opciones

| Opción | Efecto |
| --- | --- |
| `status` | `422` (por defecto) o `400`. |
| `code` | Código de aplicación. `VALIDATION_FAILED` por defecto. El [adaptador de Elysia](../frameworks/elysia.md) envía `VALIDATION`. |
| `in` | Parte de la petición, que se añade a cada elemento, como `body` o `query`. |
| `maxIssues` | Número máximo de elementos en la lista. 100 por defecto. |

<a id="other-ways"></a>
## Otras formas

- `validateSync(schema, value, options)` para esquemas síncronos. Lanza un
  `TypeError` cuando el esquema es asíncrono.
- `validationError([{ message, path }], options)` construye el error para las
  reglas que compruebas tú.
- `map: schemaErrors(options)` convierte los errores que zod, valibot o arktype
  lanzan por su cuenta.

<!-- run -->

```ts title="by-hand.ts"
import assert from 'node:assert/strict';
import { validationError } from 'http-response-client/validation';

const error = validationError([{ message: 'Already taken', path: ['email'] }], { in: 'body' });

assert.equal(error.status, 422);
console.log(JSON.stringify(error));
```

<a id="watch-out"></a>
## Ten cuidado

- El mensaje del esquema se envía. La librería nunca añade el valor recibido, pero
  algunos mensajes lo citan. Pon tus propios mensajes en los campos privados.
- `schemaErrors` no puede saber de dónde viene un valor. Un esquema que falla con
  datos del servidor también se convierte en un 4xx. Para los datos de una
  petición, usa mejor `validate`.
- Un `detail` o `pointer` largo se corta a los 500 caracteres.

Relacionado: [catálogo de errores](error-catalog.md), [OpenAPI](openapi.md).
Fastify, hapi y Elysia convierten además los fallos de su propia validación: mira
los [frameworks](../frameworks/index.md).
