---
title: Cliente
description: Las funciones que leen una respuesta de error en quien llama.
---

`http-response-client/client` convierte de nuevo una respuesta de error en un `HttpError`. Usa
solo API web, así que funciona en navegadores y en Node.js.

<!-- run -->

```ts
import assert from 'node:assert/strict';
import { NotFound } from 'http-response-client';
import { ensureOk } from 'http-response-client/client';

const response = new Response('{"status":404,"detail":"User 42 does not exist"}', {
  status: 404,
  headers: { 'content-type': 'application/problem+json' },
});

await assert.rejects(ensureOk(response), (error) => {
  assert.ok(error instanceof NotFound);
  assert.equal(error.message, 'User 42 does not exist');
  return true;
});
```

<a id="functions"></a>
## Funciones

| Función | Resultado |
| --- | --- |
| `ensureOk(response, options?)` | Una promesa con la misma respuesta, con el cuerpo sin leer. A partir del estado 400 se rechaza con el error. |
| `parseError(response, options?)` | Una promesa con el error, o `undefined` por debajo de 400. Consume el cuerpo de una respuesta de error. |
| `errorFromResponse({ status, headers, body, url }, options?)` | El error de una respuesta que ya has recibido, o `undefined` por debajo de 400. |

`response` es una respuesta de `fetch`, o cualquier objeto con `status`, `headers`, `url` y un
flujo `body` o un método `text()`. `errorFromResponse` recibe un `body` ya analizado o en texto,
lo que encaja con axios y otros clientes.

El error es una instancia de la clase del estado de la respuesta. El estado de la respuesta
prevalece sobre el del cuerpo. El `expose` del error sigue la regla por defecto, y sus `headers`
quedan vacías.

Un estado superior a 599 no es válido y se trata como un error del servidor: el error es un
`HttpError` oculto con estado 500, sin la clase de un estado, y `remote.status` conserva el
valor recibido.

<a id="remote"></a>
## La propiedad `remote`

El error conserva lo que respondió el otro servicio. `remote` no es enumerable.

| Miembro | Contenido |
| --- | --- |
| `status` | Estado de la respuesta. |
| `url` | Dirección, cuando se conoce. |
| `headers` | Cabeceras de la respuesta con los nombres en minúsculas. Los valores repetidos se unen con comas. |
| `body` | JSON analizado, o el texto del cuerpo. No es de fiar. |
| `retryAfter` | Segundos de la cabecera `Retry-After`, a partir de un número o de una fecha. |
| `requestId` | El miembro `requestId` del cuerpo, cuando es válido. |

Un error con `remote` que llega a un manejador, a `toHttpError` o a `renderError` se responde
como un 502 oculto. Usa [`forward`](create-and-convert.md) para reenviarlo.

<a id="bodies"></a>
## Cuerpos que entiende

| Cuerpo | Lo que pasa al error |
| --- | --- |
| Documento de problema: `application/problem+json`, o JSON con un `status` numérico y un `title` o `detail` | `detail` como mensaje, `title`, `type`, `instance`, `code`, `details`, `params`, y los demás miembros como `extensions`. |
| Nest: `{ statusCode, message, error }` | `message`. Una lista se une y se guarda en `details`. `code` si está. |
| Fastify: `{ statusCode, code, error, message }` | `message` y `code`. |
| `{ name, message }`, como el formato clásico | `name` y `message`. |
| Cualquier otra cosa | Nada. El error tiene el mensaje por defecto de su estado. |

Los miembros de otro tipo se ignoran. Las claves `__proto__`, `constructor` y `prototype` se
eliminan, y los objetos se copian hasta 64 niveles. Para leer los `errors` de un problema de
validación, usa `validationIssues` de [`http-response-client/validation`](entry-points.md).

<a id="limits"></a>
## Límites

`maxBodySize` es el mayor cuerpo que se lee: bytes de un flujo, o caracteres de un texto. Por
defecto es 1 MiB (1.048.576).

- El resto de un flujo mayor se cancela. El error conserva entonces el texto cortado en
  `remote.body` y tiene el mensaje por defecto de su estado.
- Un cuerpo ya consumido, o un flujo que falla, sigue dando un error con el estado correcto, sin
  cuerpo.
- Un cuerpo que `errorFromResponse` recibe ya analizado no se limita. Con axios, configura
  también `maxContentLength`.

<a id="timeouts"></a>
## Tiempos de espera y cancelaciones

Las funciones no fijan ningún tiempo límite. Dale a la petición su propia señal. Si se cancela
antes de la respuesta, `fetch` se rechaza y no hay error que leer. Si se cancela mientras se lee
el cuerpo, obtienes igualmente el error del estado de la respuesta, sin cuerpo.

```ts
import { ensureOk } from 'http-response-client/client';

export async function getUser(id: string): Promise<unknown> {
  const response = await fetch(`https://api.example.com/users/${id}`, {
    signal: AbortSignal.timeout(5000),
  });
  return (await ensureOk(response)).json();
}
```
