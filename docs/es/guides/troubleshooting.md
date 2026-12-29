---
title: Solución de problemas
description: Respuestas que no son las esperadas, por qué ocurren y qué hacer.
---

<a id="hidden-message"></a>
## La respuesta no muestra mi mensaje

El error está oculto y se envía el mensaje por defecto de su estado.

| Causa | Qué hacer |
| --- | --- |
| El estado es 500 o superior | Declara el error en un [catálogo](error-catalog.md) o define `expose: true` en ese error. |
| El valor lanzado no es un error HTTP | Se responde como un 500. Conviértelo con la [opción `map`](../reference/options.md#map). |

No definas `expose: true` en el manejador en producción: envía el mensaje
original de todos los errores. Consulta las
[reglas de exposición](../reference/exposing-rules.md).

<a id="bad-gateway"></a>
## Un error de otro servicio pasa a ser un 502

Un error leído de una respuesta se responde como un 502 oculto, para no filtrar lo
que dijo el otro servicio. Usa [`forward`](forwarding.md) para reenviarlo.

<a id="always-500"></a>
## Todo se responde como un 500

| Causa | Qué hacer |
| --- | --- |
| Una función de `map` es `async` o falla | Hazla síncrona. El fallo es la `cause` del error que recibe `onError`. |
| Un `format` propio falla o es `async` | Hazlo síncrono. Mientras tanto se responde un 500 genérico en el formato de problema. |

La respuesta nunca dice el motivo. Lee el error original en
[`onError`](logging.md).

<a id="request-id"></a>
## Falta `requestId`

El valor debe tener entre 1 y 200 caracteres ASCII visibles. Cualquier otro se
omite. El formato clásico no lo incluye.

<a id="empty-body"></a>
## El cliente recibe un error sin su cuerpo

| Causa | Qué hacer |
| --- | --- |
| El cuerpo ya se había leído | Da la respuesta a `ensureOk` o `parseError` antes de leerla. |
| El cuerpo ocupa más de 1 MiB | Aumenta [`maxBodySize`](../reference/client.md#limits). |
| La petición se canceló mientras se leía el cuerpo | Dale más tiempo. |

El error conserva el estado de la respuesta en todos los casos.

<a id="timeout"></a>
## Un tiempo de espera agotado no es un `HttpError`

`fetch` rechaza la petición antes de que haya respuesta, así que no hay error que
leer. Trata ese rechazo aparte. Consulta
[tiempos de espera y cancelaciones](../reference/client.md#timeouts).

<a id="nest-require"></a>
## `require` falla con NestJS 12

NestJS 12 solo incluye ES modules. Usa Node.js 20.19 o posterior, o `import`.
Consulta la [compatibilidad](../releases/compatibility.md#frameworks).
