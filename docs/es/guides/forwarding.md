---
title: Reenvío entre servicios
description: Pasa un error de un servicio al siguiente sin filtrar detalles.
---

Cuando tu servicio llama a otro, el error de ese servicio no es automáticamente la
respuesta para quien te llama. Lo decides tú.

<a id="default"></a>
## Por defecto: un 502 oculto

Un error leído de una respuesta tiene la propiedad `remote`. Cuando llega a un
manejador, la respuesta es un `502 Bad Gateway` sin nada del otro servicio. Su
`cause` es el error original, y `onError` lo recibe.

<a id="forward"></a>
## Pasar uno: forward

`forward` convierte en tuyo un error elegido. Enumera en `only` lo que puede
pasar: entradas del catálogo, códigos o códigos de estado.

```ts title="errors.ts"
import { defineErrors } from 'http-response-client';

export const errors = defineErrors({
  USER_NOT_FOUND: {
    status: 404,
    message: ({ id }: { id: string }) => `User ${id} does not exist`,
  },
});
```

`fetchUser` hace de llamada al otro servicio.

```ts title="gateway.ts"
import { ensureOk, forward } from 'http-response-client/client';
import { errorResponse, withErrors } from 'http-response-client/fetch';
import { errors } from './errors.js';

const fetchUser = async () => errorResponse(errors.USER_NOT_FOUND({ id: '42' }));

export const hidden = withErrors(async (_request: Request) => {
  return await ensureOk(await fetchUser());
});

export const forwarded = withErrors(async (_request: Request) => {
  try {
    return await ensureOk(await fetchUser());
  } catch (error) {
    throw forward(error, { only: [errors.USER_NOT_FOUND] });
  }
});
```

<!-- run -->

```ts title="main.ts"
import assert from 'node:assert/strict';
import { forwarded, hidden } from './gateway.js';

const request = new Request('http://localhost/accounts/42');

for (const handler of [hidden, forwarded]) {
  const response = await handler(request);
  console.log(response.status, await response.text());
}

assert.equal((await forwarded(request)).status, 404);
```

```text
502 {"type":"about:blank","title":"Bad Gateway","status":502,"detail":"The server received an invalid response from the upstream server"}
404 {"type":"about:blank","title":"Not Found","status":404,"detail":"User 42 does not exist","code":"USER_NOT_FOUND","params":{"id":"42"}}
```

<a id="rules"></a>
## Qué pasa forward

- Solo errores 4xx. Todo lo demás, 5xx incluido, se queda en el 502.
- Una copia sin `remote`. De las cabeceras del otro servicio solo se conserva
  `retry-after`.
- 401 y 407 solo si están en `only`: las credenciales que fallaron son las de tu
  servicio, no las de quien te llama.
- Un valor que no es un error de otro servicio se convierte como hace
  `toHttpError`, así que un tiempo de espera agotado es un 500 oculto.

<a id="watch-out"></a>
## Ten cuidado

- Pon siempre `only`. Sin él, cualquier 4xx del otro servicio salvo 401 y 407,
  con su mensaje y sus detalles, pasa a ser tu respuesta.
- `JSON.stringify(error)` y `toProblem(error)` describen un error tal como es. No
  los envíes para un error con `remote`.

Relacionado: [primer cliente](../getting-started/first-client.md),
[registro de errores](logging.md), [referencia del cliente](../reference/client.md).
