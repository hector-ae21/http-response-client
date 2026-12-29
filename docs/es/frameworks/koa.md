---
title: Koa
description: Responde los errores de una aplicación Koa con un solo middleware.
---

Pon el middleware el primero y responderá todo lo que lance el resto de la cadena.

<a id="install"></a>
## Instalación

```console
npm install http-response-client koa
```

<a id="application"></a>
## Una aplicación completa

<!-- run -->

```ts title="server.ts"
import Koa from "koa";
import { NotFound } from "http-response-client";
import { errorHandler, notFoundHandler } from "http-response-client/koa";

const app = new Koa();

app.use(errorHandler({ onError: (original) => console.error(original) }));
app.use(notFoundHandler());

app.use(async (context, next) => {
    const user = /^\/users\/([^/]+)$/.exec(context.path);
    if (user) {
        throw new NotFound(`User ${user[1]} does not exist`, { code: "USER_NOT_FOUND" });
    }
    if (context.path === "/search") context.throw(400, "term is required");
    await next();
});

const server = app.listen(0, async () => {
    const address = server.address();
    if (address === null || typeof address === "string") throw new Error("No port");
    const base = `http://localhost:${address.port}`;

    const response = await fetch(`${base}/users/42`);
    console.log(response.status, response.headers.get("content-type"));
    console.log(await response.text());

    console.log(await (await fetch(`${base}/search`)).text());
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

`errorHandler()` va antes que cualquier otro middleware. `notFoundHandler()` va después de él,
antes o después de tus rutas.

<a id="not-found"></a>
## Rutas no encontradas

`notFoundHandler()` convierte un 404 sin cuerpo, la respuesta de una petición que nadie ha
atendido, en un error `NotFound`.

<a id="async-errors"></a>
## Errores asíncronos

Se responden los errores lanzados en middleware `async`. Haz siempre `await next()` o
devuélvelo: un error de una promesa que la cadena no espera no llega al middleware.

<a id="converted"></a>
## Qué convierte el adaptador

Los errores de `ctx.throw` y `ctx.assert` vienen de `http-errors` y conservan su estado. El
`GET /search` anterior responde:

```json
{
    "type": "about:blank",
    "title": "Bad Request",
    "status": 400,
    "detail": "term is required"
}
```

<a id="error-event"></a>
## El evento de error

Cada valor capturado se emite además con `app.emit("error", ...)`, como hace Koa. Tus
listeners y el registro por defecto de Koa siguen funcionando; el registro por defecto omite
los errores expuestos y los 404. Registra en un solo sitio: en `onError` o en tu listener.

<a id="options"></a>
## Opciones

Las [opciones comunes](../reference/options.md). `context.request` es `ctx.request`.
`notFoundHandler` no acepta ninguna.

<a id="limits"></a>
## Límites

- Si la respuesta ya ha empezado, el error llega a `onError` y se destruye la conexión de una
  respuesta sin terminar.
- Los errores producidos después del middleware, como un stream del cuerpo que falla, los
  gestiona Koa.

<a id="versions"></a>
## Versiones probadas

Koa 2 y 3.

Consulta también el [registro de errores](../guides/logging.md) y [pruebas](../guides/testing.md).
