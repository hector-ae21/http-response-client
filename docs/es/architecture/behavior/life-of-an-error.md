---
title: Vida de un error
description: Cómo un valor lanzado en el servidor se convierte en una respuesta y cómo decide el paquete qué ocultar.
---

Esta página sigue un valor desde el `throw` de una ruta hasta la respuesta. El camino de vuelta
está en [Recuperación en el cliente](recovery-on-the-client.md).

<a id="from-throw-to-response"></a>
## Del throw a la respuesta

![Diagrama de secuencia: una ruta lanza un valor, el adaptador lo da a core y escribe el error preparado que recibe](../../../_assets/diagrams/server-response-es.svg)

[Abrir el código PlantUML](../../../_assets/diagrams/sources/server-response-es.puml)

| Paso | Qué ocurre |
| --- | --- |
| 1 | La ruta lanza un valor, o su promesa se rechaza con él. El adaptador lo recibe |
| 2 | Las funciones `map` se ejecutan en orden. Gana la primera que da un `HttpError` |
| 3 | Si ninguna lo da, el valor se convierte en un `HttpError`, como explica el siguiente apartado |
| 4 | `requestId` lee el identificador de la petición |
| 5 | `expose`, o el propio error, decide qué se puede enviar |
| 6 | `translate` da otros textos y `format` construye el cuerpo |
| 7 | `onError` recibe el valor original y el error con el que se responde |
| 8 | El adaptador quita las cabeceras que describían la respuesta que no se envió, como `etag`, y escribe el error |

Un 304 no tiene cuerpo, así que se salta el paso 6.

<a id="hidden-or-exposed"></a>
## Oculto o expuesto

![Diagrama de actividad: encuentra el error de un valor, lo sustituye por un 502 si viene de otro servicio y decide si se envía su mensaje](../../../_assets/diagrams/exposure-decision-es.svg)

[Abrir el código PlantUML](../../../_assets/diagrams/sources/exposure-decision-es.puml)

Primero, el paquete encuentra el error. Decide la primera fila que se cumple:

| El valor lanzado | El error |
| --- | --- |
| Una función `map` da un `HttpError` para él | Ese error |
| Es un `HttpError` | El mismo |
| El adaptador lo conoce, como una `HttpException` en Nest | Uno con su estado |
| Es un error de http-errors, de Boom o de la versión 1.x o 2.0 de este paquete | Uno con su estado |
| Es un `URIError` con estado 400, como el que da Express con una ruta que no puede descodificar | Un 400 |
| Cualquier otra cosa | Un 500 oculto con el valor como causa |

Si el resultado se leyó de la respuesta de otro servicio, un 502 oculto ocupa su lugar.

Después decide qué mostrar:

1. La opción `expose` del manejador, si está definida, decide para todos los errores. Una función
   expone un error solo cuando devuelve `true`.
2. Sin esa opción, decide la propiedad `expose` del error. Es `true` por debajo de 500 y `false`
   desde 500, salvo que el error se creara con otro valor. Los errores de un catálogo se exponen
   sea cual sea su estado.

Un error oculto envía el mensaje por defecto de su estado. Aun así, envía su `code`, `type`,
`title`, `instance` y sus cabeceras:

<!-- run -->

```ts
import assert from 'node:assert/strict';
import { createError, renderError } from 'http-response-client';

const hidden = renderError(createError(503, 'The pool of db-2 is empty', { code: 'BUSY' }));
const exposed = renderError(createError(409, 'The email is taken', { code: 'EMAIL_TAKEN' }));

assert.ok(!hidden.body?.includes('db-2'));
console.log(hidden.body);
console.log(exposed.body);
```

Los dos cuerpos, uno tras otro:

```json
{
  "type": "about:blank",
  "title": "Service Unavailable",
  "status": 503,
  "detail": "The server is temporarily unable to handle the request because of overload or maintenance",
  "code": "BUSY"
}
```

```json
{
  "type": "about:blank",
  "title": "Conflict",
  "status": 409,
  "detail": "The email is taken",
  "code": "EMAIL_TAKEN"
}
```

<a id="when-an-option-fails"></a>
## Cuando falla una opción

| Opción | Si lanza un error o da algo que no es válido |
| --- | --- |
| `map` | 500 oculto, con el fallo como causa. Una promesa cuenta como fallo |
| `format` | 500 oculto como documento de problema. Una promesa cuenta como fallo |
| `expose` | El error se oculta |
| `requestId` | El identificador se omite |
| `translate` | Se conservan los textos originales |
| `onError` | Nada. La respuesta no lo espera |

`onError` sigue recibiendo el valor que se lanzó primero.

<a id="when-the-response-has-already-started"></a>
## Cuando la respuesta ya ha empezado

El estado y las cabeceras no se pueden cambiar una vez enviados.

| Adaptador | Qué hace |
| --- | --- |
| Express | Llama a `onError` y da el error al siguiente manejador |
| `node:http`, Fastify, NestJS, Koa y h3 1 | Llaman a `onError` y cortan la conexión si la respuesta está sin terminar, para que el consumidor no la dé por completa |
| fetch, Hono, Elysia, SvelteKit, hapi, h3 2 y Lambda | Devuelven una respuesta completa en vez de escribir en una, así que el adaptador no tiene ese caso |

<a id="evidence"></a>
## Evidencia

- Código: [`src/core/render.ts`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/render.ts),
  [`src/core/to-http-error.ts`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/to-http-error.ts),
  [`src/core/headers.ts`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/headers.ts),
  [`src/node/write.ts`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/node/write.ts)
- [`test/core.test.mjs`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/core.test.mjs): "never leaks the internals of unknown and
  server errors", "never throws while rendering"
- [`test/catalog.test.mjs`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/catalog.test.mjs): "exposes the errors whatever their
  status"
- [`test/node.test.mjs`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/node.test.mjs): "destroys the connection when the response
  has started"
