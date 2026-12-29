---
title: Bases de datos
description: Convierte los fallos de base de datos en errores HTTP.
---

Responde 409 a un correo duplicado y 404 a un registro que no existe, sin enviar
nada sobre tu base de datos. `http-response-client/prisma` lo hace para Prisma
Client.

<a id="mapper"></a>
## Añade el mapeador

Pasa `prismaErrors` a la opción `map` de cualquier manejador. En Express:

```ts
import express from 'express';
import { errorHandler } from 'http-response-client/express';
import { prismaErrors } from 'http-response-client/prisma';

const app = express();
app.use(errorHandler({ map: prismaErrors({ retryAfter: 5 }) }));
```

<a id="result"></a>
## Mira el resultado

Este ejemplo construye un error con los miembros que pone Prisma Client, para que
se ejecute sin base de datos. `renderError` da la respuesta que enviaría un
manejador.

<!-- run -->

```ts title="main.ts"
import assert from 'node:assert/strict';
import { renderError } from 'http-response-client';
import { prismaErrors } from 'http-response-client/prisma';

const failure = (code: string) =>
  Object.assign(new Error('Query failed on table users'), { code, clientVersion: '7.0.0' });

const map = prismaErrors({ retryAfter: 5 });

for (const code of ['P2002', 'P1001']) {
  const { status, headers, body } = renderError(failure(code), { map });
  console.log(status, headers['retry-after'] ?? '', body);
}

assert.equal(renderError(failure('P2010'), { map }).status, 500);
```

```text
409  {"type":"about:blank","title":"Conflict","status":409,"detail":"A record with the same value already exists","code":"UNIQUE_CONSTRAINT"}
503 5 {"type":"about:blank","title":"Service Unavailable","status":503,"detail":"The server is temporarily unable to handle the request because of overload or maintenance","code":"DATABASE_UNAVAILABLE"}
```

<a id="codes"></a>
## Qué se convierte

| Código de Prisma | Estado | `code` |
| --- | --- | --- |
| `P2001`, `P2015`, `P2018`, `P2025` | 404 | `RECORD_NOT_FOUND` |
| `P2002` | 409 | `UNIQUE_CONSTRAINT` |
| `P2003` | 409 | `FOREIGN_KEY_CONSTRAINT` |
| `P2014` | 409 | `RELATION_CONSTRAINT` |
| `P2034` | 409 | `WRITE_CONFLICT` |
| `P2000`, `P2006`, `P2011`, `P2012`, `P2019`, `P2020` | 400 | `INVALID_VALUE` |
| `P1001`, `P1002`, `P1008`, `P1017`, `P2024`, `P2037`, cliente que no puede arrancar | 503 | `DATABASE_UNAVAILABLE` |

`retryAfter` añade una cabecera `Retry-After` solo a los errores 503.

<a id="custom"></a>
## Usa tus propios códigos

`codes` sustituye el error de un código de Prisma. Devuelve `undefined` para
conservar el que viene de serie.

<!-- run -->

```ts title="custom.ts"
import assert from 'node:assert/strict';
import { Conflict, renderError } from 'http-response-client';
import { prismaErrors } from 'http-response-client/prisma';

const map = prismaErrors({
  codes: {
    P2002: (cause) => new Conflict('Email already registered', { code: 'EMAIL_TAKEN', cause }),
  },
});

const thrown = Object.assign(new Error('Unique constraint failed'), {
  code: 'P2002',
  clientVersion: '7.0.0',
});

assert.equal(renderError(thrown, { map }).error.code, 'EMAIL_TAKEN');
```

<a id="not-mapped"></a>
## Qué no se convierte

- Cualquier otro código, y los errores de validación del cliente, se quedan en un
  500 oculto. Suelen indicar un fallo de tu código, no una petición errónea.
- Un objeto plano con los mismos miembros no se convierte. Tiene que ser un
  `Error`.
- En Prisma 7, un error que un adaptador de controlador lanza sin código de Prisma
  se queda en un 500.

Probado con Prisma Client 6 y 7. Prisma ORM 8 no está cubierto.

Para otra base de datos o librería, escribe tu propia función `map`: recibe el
valor lanzado y devuelve un error HTTP o `undefined`. Consulta la
[referencia de opciones](../reference/options.md) y el
[registro de errores](logging.md), que guarda el fallo original.
