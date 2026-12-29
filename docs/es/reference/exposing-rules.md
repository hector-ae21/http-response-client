---
title: Reglas de exposición
description: Qué muestra al cliente una respuesta de error y qué se reserva.
---

Un error está expuesto u oculto. Un error expuesto envía su mensaje, `details`, `params` y
`extensions`. Uno oculto envía en su lugar el mensaje por defecto de su estado.

<!-- run -->

```ts
import assert from 'node:assert/strict';
import { BadRequest, ServiceUnavailable, toProblem } from 'http-response-client';

const bad = new BadRequest('The name is missing', { details: ['name'] });
const down = new ServiceUnavailable('Pool exhausted', { details: ['db-1'] });

assert.equal(toProblem(bad).detail, 'The name is missing');
assert.ok(!('details' in toProblem(down)));
assert.ok(!toProblem(down).detail.includes('Pool'));
```

<a id="decision"></a>
## Qué errores se exponen

Sin la opción `expose` del manejador:

| Valor lanzado | Estado de la respuesta | Expuesto |
| --- | --- | --- |
| `HttpError` por debajo de 500 | El suyo | Sí |
| `HttpError` con estado 500 o superior | El suyo | No |
| `HttpError` con `expose` definido | El suyo | Según se indique |
| Error de un catálogo | El suyo | Sí, también a partir de 500, salvo `{ expose: false }` |
| Error leído de otro servicio | 502 | No |
| Resultado de `forward` para un 4xx que se reenvía | El suyo | Sí |
| Error de `http-errors` | El suyo | Su propio `expose` |
| Error de Boom | El suyo | Por debajo de 500 |
| Error de Boom que informa de otra respuesta | 502 | No |
| `URIError` con `status` 400 | 400 | Sí, con el mensaje por defecto |
| Cualquier otra cosa | 500 | No |

Los adaptadores convierten además los errores de su framework, que siguen estas reglas según el
estado. Consulta las [páginas de frameworks](../frameworks/index.md).

La opción `expose` del manejador, un booleano o una función, sustituye la columna «Expuesto» en
todas las filas. Déjala desactivada en producción: con `expose: true` se envía el mensaje
original de un error desconocido.

<a id="parts"></a>
## Qué ocurre con cada parte de la respuesta

| Parte | Expuesto | Oculto |
| --- | --- | --- |
| `status` | Se envía | Se envía |
| `detail` | Mensaje del error | Mensaje por defecto del estado |
| `type`, `title`, `instance`, `code` | Se envían | Se envían |
| `details`, `params`, `extensions` | Se envían | Se omiten |
| `requestId` | Se envía | Se envía |
| Cabeceras del error | Se envían | Se envían |
| `name` | No está en el documento de problema | No está en el documento de problema |
| `cause`, `stack`, `remote` | Nunca se envían | Nunca se envían |

**`code`, `type`, `title`, `instance`, `requestId` y las cabeceras se envían incluso cuando un
error está oculto. No pongas en ellos datos privados.**

En el formato `classic`, un error oculto envía el nombre y el mensaje de su estado. Un formato
propio recibe el error completo y `expose`, y debe comprobarlo. Una traducción de un error oculto
solo ve el estado y el mensaje por defecto. `onError` lo recibe todo, así que decide ahí qué
registras.
