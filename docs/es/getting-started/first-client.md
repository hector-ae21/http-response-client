---
title: Primer cliente
description: Convierte una respuesta de error de nuevo en un error en quien llama.
---

Atrapa en quien llama el mismo error que lanzó el servidor, con su tipo.
`http-response-client/client` usa solo API web, así que funciona en navegadores y
en Node.js.

<a id="share-the-errors"></a>
## Comparte los errores

Declara los errores una sola vez, en un fichero que importen el servidor y el
cliente.

```ts title="errors.ts"
import { defineErrors } from 'http-response-client';

export const errors = defineErrors({
  USER_NOT_FOUND: {
    status: 404,
    message: ({ id }: { id: string }) => `User ${id} does not exist`,
  },
});
```

```ts title="server.ts"
import express from 'express';
import { errorHandler } from 'http-response-client/express';
import { errors } from './errors.js';

export const app = express();

app.get('/users/:id', (request) => {
  throw errors.USER_NOT_FOUND({ id: request.params.id });
});

app.use(errorHandler());
```

<a id="catch-it"></a>
## Atrápalo

`ensureOk` devuelve la respuesta cuando su estado es inferior a 400. Si no, lanza
el error leído del cuerpo.

```ts title="client.ts"
import { ensureOk } from 'http-response-client/client';
import { errors } from './errors.js';

export async function findUser(baseUrl: string, id: string): Promise<string> {
  try {
    const response = await ensureOk(await fetch(`${baseUrl}/users/${id}`));
    return await response.text();
  } catch (error) {
    if (!errors.USER_NOT_FOUND.is(error)) throw error;
    return `There is no user ${error.params.id} (HTTP ${error.remote?.status})`;
  }
}
```

`is` compara el código y el estado, y acota el tipo: `error.params.id` es un
`string`. Todo lo demás se vuelve a lanzar. Eso incluye un fallo de red o un
tiempo de espera agotado, con los que `fetch` rechaza antes de que haya
respuesta.

<!-- run -->

```ts title="main.ts"
import assert from 'node:assert/strict';
import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import { findUser } from './client.js';
import { app } from './server.js';

const server = app.listen(0);
await once(server, 'listening');
const { port } = server.address() as AddressInfo;

const result = await findUser(`http://localhost:${port}`, '42');
console.log(result);
assert.equal(result, 'There is no user 42 (HTTP 404)');

server.close();
```

```text
There is no user 42 (HTTP 404)
```

<a id="without-a-catalog"></a>
## Sin catálogo

El error es además una instancia de la clase del estado de la respuesta, así que
`error instanceof NotFound` funciona con cualquier API que responda 404, diga lo
que diga su cuerpo.

<a id="with-axios"></a>
## Con axios

axios ya ha leído la respuesta, así que pásasela a `errorFromResponse` en un
interceptor.

```ts title="axios-client.ts"
import axios from 'axios';
import { errorFromResponse } from 'http-response-client/client';

export const api = axios.create();

api.interceptors.response.use(undefined, (error) => {
  const { response } = error;
  const httpError =
    response &&
    errorFromResponse({
      status: response.status,
      headers: response.headers,
      body: response.data,
      url: response.config.url,
    });
  throw httpError ?? error;
});
```

<!-- run -->

```ts title="axios-main.ts"
import assert from 'node:assert/strict';
import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import { api } from './axios-client.js';
import { errors } from './errors.js';
import { app } from './server.js';

const server = app.listen(0);
await once(server, 'listening');
const { port } = server.address() as AddressInfo;

await assert.rejects(api.get(`http://localhost:${port}/users/42`), (error) =>
  errors.USER_NOT_FOUND.is(error),
);

server.close();
```

<a id="watch-out"></a>
## Ten cuidado

- Leer un error consume el cuerpo. Queda en `error.remote.body`.
- Pon tú un límite de tiempo a la petición, por ejemplo con
  `AbortSignal.timeout(5000)`.
- Lo que envía un servidor no es de fiar. [Comprueba los params](../guides/error-catalog.md)
  con una guarda cuando necesites sus miembros.
- Con axios, limita el tamaño de una respuesta con su opción `maxContentLength`.

Sigue con [tu catálogo de errores](../guides/error-catalog.md), o lee la
[referencia del cliente](../reference/client.md).
