---
title: http de Node.js
description: Responde errores en un servidor node:http sin framework.
---

Envuelve tu listener de peticiones y responderá lo que lance y aquello con lo que se rechace
su promesa.

<a id="install"></a>
## Instalación

```console
npm install http-response-client
```

<a id="application"></a>
## Una aplicación completa

<!-- run -->

```ts title="server.ts"
import { createServer } from "node:http";
import { MethodNotAllowed, NotFound } from "http-response-client";
import { withErrors } from "http-response-client/node";

const server = createServer(
    withErrors(
        async (request, response) => {
            const user = /^\/users\/([^/]+)$/.exec(request.url ?? "");
            if (!user) throw new NotFound();
            if (request.method !== "GET") throw new MethodNotAllowed({ allow: ["GET"] });
            if (user[1] !== "1") {
                throw new NotFound(`User ${user[1]} does not exist`, { code: "USER_NOT_FOUND" });
            }
            response.end("Ada");
        },
        { onError: (original) => console.error(original) },
    ),
);

server.listen(0, async () => {
    const address = server.address();
    if (address === null || typeof address === "string") throw new Error("No port");
    const base = `http://localhost:${address.port}`;

    const response = await fetch(`${base}/users/42`);
    console.log(response.status, response.headers.get("content-type"));
    console.log(await response.text());

    const wrongMethod = await fetch(`${base}/users/1`, { method: "DELETE" });
    console.log(wrongMethod.status, wrongMethod.headers.get("allow"));
    server.close();
});
```

`GET /users/42` responde:

```http
HTTP/1.1 404 Not Found
content-type: application/problem+json

{
    "type": "about:blank",
    "title": "Not Found",
    "status": 404,
    "detail": "User 42 does not exist",
    "code": "USER_NOT_FOUND"
}
```

<a id="order"></a>
## Orden de registro

No hay nada que registrar: entrega a `createServer` el listener envuelto. Para responder tú un
error, llama a `sendError(response, error, options, request)`.

<a id="not-found"></a>
## Rutas no encontradas

El enrutado es tuyo. Lanza `NotFound` para lo que no sirves y `MethodNotAllowed` con `allow`
para un método que no aceptas. La cabecera `allow` de la segunda petición es `GET`.

<a id="async-errors"></a>
## Errores asíncronos

Se responde el rechazo de la promesa que devuelve el listener. Un error lanzado dentro de un
callback, como `request.on("data", ...)`, queda fuera de esa promesa: llama ahí a
`sendError` o envuelve el trabajo en una promesa que devuelva el listener.

<a id="converted"></a>
## Qué convierte el adaptador

No hay framework, así que solo se aplica la
[conversión común](../reference/create-and-convert.md).

<a id="options"></a>
## Opciones

Las [opciones comunes](../reference/options.md). `request` es el `IncomingMessage` del
listener.

<a id="limits"></a>
## Límites

- Las cabeceras ya establecidas en la respuesta se conservan, salvo las que estropearían el
  error.
- `sendError` y `withErrors` no lanzan excepciones: si la respuesta no se puede escribir, se
  envía un 500 vacío o se destruye la conexión.
- Si la respuesta ya ha empezado, el error llega a `onError` y se destruye la conexión de una
  respuesta sin terminar.

<a id="versions"></a>
## Versiones probadas

`node:http`. El paquete requiere Node.js 20 o posterior.

Consulta también [frameworks](index.md) y el [registro de errores](../guides/logging.md).
