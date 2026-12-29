---
title: Primer error
description: Crea un error HTTP tipado y lee lo que contiene.
---

Lanza una clase de error en una ruta y obtén una respuesta predecible, sin enviar
mensajes internos a quien llama. Esta página usa Express. Cualquier otro
[framework](../frameworks/index.md) se configura igual con su propio adaptador.

```console
npm install http-response-client express
```

<a id="write-the-application"></a>
## Escribe la aplicación

Una ruta lanza un error a propósito. La otra falla por accidente.

```ts title="app.ts"
import express from 'express';
import { NotFound } from 'http-response-client';
import { errorHandler, notFoundHandler } from 'http-response-client/express';

export const app = express();

app.get('/users/:id', (request) => {
  throw new NotFound(`User ${request.params.id} does not exist`, { code: 'USER_NOT_FOUND' });
});

app.get('/reports', () => {
  throw new Error('password authentication failed for user "admin"');
});

app.use(notFoundHandler());
app.use(errorHandler({ onError: (original) => console.error(original) }));
```

- `NotFound` es una clase para un código de estado. Hay una para cada estado que
  enumera la [referencia de errores](../reference/errors.md).
- `notFoundHandler()` convierte en `NotFound` una petición que ninguna ruta ha
  respondido.
- `errorHandler()` responde a todos los errores. Registra los dos después de las
  rutas.
- `onError` recibe lo que se lanzó. Aquí es donde lo registras.

<a id="call-it"></a>
## Llámala

<!-- run -->

```ts title="main.ts"
import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import { app } from './app.js';

const server = app.listen(0);
await once(server, 'listening');
const { port } = server.address() as AddressInfo;

for (const path of ['/users/42', '/reports']) {
  const response = await fetch(`http://localhost:${port}${path}`);
  console.log(response.status, response.headers.get('content-type'));
  console.log(await response.text());
}

server.close();
```

Compila los dos ficheros con TypeScript y ejecuta `node main.js`.

<a id="read-the-responses"></a>
## Lee las respuestas

`GET /users/42` envía tu mensaje, porque un estado inferior a 500 está pensado
para quien llama. El cuerpo es un documento de problema de la
[RFC 9457](https://www.rfc-editor.org/rfc/rfc9457).

```http
HTTP/1.1 404 Not Found
content-type: application/problem+json

{"type":"about:blank","title":"Not Found","status":404,"detail":"User 42 does not exist","code":"USER_NOT_FOUND"}
```

`GET /reports` lanzó un `Error` normal. La librería no lo conoce, así que quien
llama recibe un 500 con el texto por defecto y nada de tu mensaje. `onError` sigue
recibiendo el error original, con su traza.

```http
HTTP/1.1 500 Internal Server Error
content-type: application/problem+json

{"type":"about:blank","title":"Internal Server Error","status":500,"detail":"The server encountered an unexpected condition that prevented it from fulfilling the request"}
```

<a id="watch-out"></a>
## Ten cuidado

- `code`, `type`, `title`, `instance` y `headers` se envían incluso cuando un
  error está oculto. No pongas datos privados en ellos.
- Express 5 pasa al manejador las promesas rechazadas. En Express 4, pasa tú a
  `next` los errores del código asíncrono.

Sigue con [leer el error en el cliente](first-client.md). Para ver todas las
opciones de un error, lee la [referencia de errores](../reference/errors.md).
