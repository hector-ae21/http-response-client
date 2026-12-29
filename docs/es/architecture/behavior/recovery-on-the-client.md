---
title: Recuperación en el cliente
description: Cómo una respuesta vuelve a ser un error tipado, qué cuerpos se entienden y qué límites se aplican.
---

El lado del cliente empieza con una respuesta que ya tienes. Nunca envía una petición.

<a id="from-response-to-error"></a>
## De la respuesta al error

![Diagrama de secuencia: ensureOk devuelve sin leer una respuesta inferior a 400 y, desde 400, lee el cuerpo hasta un límite y lanza el error](../../../_assets/diagrams/client-recovery-es.svg)

[Abrir el código PlantUML](../../../_assets/diagrams/sources/client-recovery-es.puml)

1. Por debajo de 400, `ensureOk` devuelve la misma respuesta con el cuerpo sin leer.
2. Desde 400, lee el cuerpo hasta el límite de tamaño.
3. Interpreta el texto como JSON, si el cuerpo estaba completo.
4. Toma los miembros que conoce, cada uno solo si tiene el tipo correcto.
5. Crea el error del estado **de la respuesta**. Un estado distinto en el cuerpo no cambia nada.
6. Añade la respuesta como `remote` y lanza el error.
7. Tu código pregunta a una entrada del catálogo si el error es suyo.

`parseError` hace lo mismo y devuelve el error. `errorFromResponse` recibe una respuesta que otro
cliente, como axios, ya ha leído.

<!-- run -->

```ts
import assert from 'node:assert/strict';
import { defineErrors, NotFound } from 'http-response-client';
import { parseError } from 'http-response-client/client';

const errors = defineErrors({
  USER_NOT_FOUND: {
    status: 404,
    message: ({ id }: { id: string }) => `User ${id} does not exist`,
  },
});

const body = { status: 404, detail: 'User 42 does not exist', code: 'USER_NOT_FOUND', params: { id: '42' } };
const response = new Response(JSON.stringify(body), {
  status: 404,
  headers: { 'content-type': 'application/problem+json' },
});

const error = await parseError(response);

assert.ok(error instanceof NotFound);
assert.ok(errors.USER_NOT_FOUND.is(error));
assert.equal(error.params.id, '42');
assert.equal(error.remote?.status, 404);
```

<a id="bodies-understood"></a>
## Cuerpos que se entienden

| Cuerpo | Se reconoce por | Qué se lee |
| --- | --- | --- |
| Documento de problema | El tipo de contenido `application/problem+json`, o un `status` numérico con un texto en `title` o `detail` | Mensaje, `type`, `title`, `instance`, `code`, `details`, `params` y los demás miembros como `extensions` |
| Nest y Fastify | Un `statusCode` numérico con un `message` | Mensaje y `code`. Una lista de mensajes se une y se conserva en `details` |
| Formato clásico | Un texto en `name` y otro en `message` | Los dos |
| Cualquier otra cosa, como HTML | | Nada. El mensaje es el del estado por defecto, y el cuerpo queda en `remote.body` |

<a id="limits"></a>
## Límites

| Límite | Valor |
| --- | --- |
| Tamaño del cuerpo | 1 MiB, o `maxBodySize`. Cuenta los bytes de un flujo y los caracteres de un texto |
| Un cuerpo mayor | El resto de un flujo se cancela, y la parte leída se guarda como texto, sin interpretar |
| Profundidad de los valores anidados | 64 niveles. Los valores más profundos se omiten |
| Nombres peligrosos | `__proto__`, `constructor` y `prototype` quedan fuera del error |
| Estado superior a 599 | No es válido. El error es un `HttpError` oculto con estado 500, y `remote.status` conserva el valor recibido |
| Identificador de la petición | Se conserva solo si tiene de 1 a 200 caracteres ASCII visibles |
| `retry-after` | Se conserva en segundos, a partir de un número o de una fecha HTTP. Cualquier otro valor se ignora |

Estos límites protegen los miembros del error. `remote.body` contiene el cuerpo interpretado tal
como llegó.

<a id="what-is-not-trusted"></a>
## En qué no se confía

El tipo de `params` viene de tu catálogo, pero su valor viene de otro servidor. Una definición con
una función de comprobación lo verifica; sin ella, `is` solo comprueba que `params` sea un objeto.
Consulta [Catálogo de errores](../../guides/error-catalog.md).

Si tu servicio vuelve a lanzar un error recuperado, su consumidor recibe un 502 oculto. Para
pasarlo, usa [`forward`](../../guides/forwarding.md).

<a id="evidence"></a>
## Evidencia

- Código: [`src/client/index.ts`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/client/index.ts),
  [`src/client/body.ts`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/client/body.ts),
  [`src/client/parse.ts`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/client/parse.ts)
- [`test/client.test.mjs`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/client.test.mjs): "reads a stream only up to the limit and
  cancels it", "does not let a hostile body pollute prototypes or throw"
- [`test/end-to-end.test.mjs`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/end-to-end.test.mjs): "recovers in the client what the
  server threw", "works with an axios interceptor"
