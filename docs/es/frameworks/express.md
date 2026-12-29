---
title: Express
description: Responde cada error de una aplicación Express con un documento de problema seguro.
---

Lanza un error HTTP en una ruta y deja que un middleware lo responda.

<a id="install"></a>
## Instalación

```console
npm install http-response-client express
```

<a id="application"></a>
## Una aplicación completa

<!-- run -->

```ts title="server.ts"
import express from "express";
import { NotFound } from "http-response-client";
import { errorHandler, notFoundHandler } from "http-response-client/express";

const app = express();
app.use(express.json());

app.get("/users/:id", async (request) => {
    throw new NotFound(`User ${request.params.id} does not exist`, { code: "USER_NOT_FOUND" });
});

app.post("/users", (request, response) => {
    response.status(201).json(request.body);
});

app.use(notFoundHandler());
app.use(errorHandler({ onError: (original) => console.error(original) }));

const server = app.listen(0, async () => {
    const address = server.address();
    if (address === null || typeof address === "string") throw new Error("No port");
    const base = `http://localhost:${address.port}`;

    const response = await fetch(`${base}/users/42`);
    console.log(response.status, response.headers.get("content-type"));
    console.log(await response.text());

    const badJson = await fetch(`${base}/users`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: "{",
    });
    console.log(badJson.status, await badJson.text());

    console.log(await (await fetch(`${base}/nothing`)).text());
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

1. Analizadores del cuerpo y otros middleware.
2. Rutas y routers.
3. `notFoundHandler()`.
4. `errorHandler()`, el último.

Express solo pasa los errores a un middleware de errores registrado después del código que ha
fallado.

<a id="not-found"></a>
## Rutas no encontradas

`notFoundHandler()` convierte una petición que ninguna ruta ha respondido en un error
`NotFound`, que así recibe el mismo formato, traducción y `onError` que cualquier otro error.

<a id="async-errors"></a>
## Errores asíncronos

Express 5 envía al middleware de errores una promesa rechazada de un manejador. Express 4 no:
pasa tú el error a `next`, por ejemplo con `handler().catch(next)`.

<a id="converted"></a>
## Qué convierte el adaptador

Express no tiene clases de error propias. Los errores de sus analizadores del cuerpo vienen de
`http-errors` y conservan su estado. Con la aplicación anterior, `POST /users` con el cuerpo
`{` responde:

```json
{
    "type": "about:blank",
    "title": "Bad Request",
    "status": 400,
    "detail": "Expected property name or '}' in JSON at position 1 (line 1 column 2)"
}
```

Un cuerpo que supera el `limit` de `express.json` responde 413 del mismo modo. Para validar
los datos de una petición, consulta [validación](../guides/validation.md).

<a id="options"></a>
## Opciones

`errorHandler` acepta las [opciones comunes](../reference/options.md). `notFoundHandler` no
acepta ninguna. Express da a la petición el tipo `unknown` en las opciones: indica tu tipo con
`errorHandler<Request>({ ... })`.

<a id="limits"></a>
## Límites

- Si la respuesta ya ha empezado, el error llega a `onError` y se pasa a `next`.
- Los errores producidos fuera del ciclo de la petición, por ejemplo en un temporizador o en
  el callback de un evento, nunca llegan a Express.

<a id="versions"></a>
## Versiones probadas

Express 4 y 5.

Consulta también [frameworks](index.md) y el [registro de errores](../guides/logging.md).
