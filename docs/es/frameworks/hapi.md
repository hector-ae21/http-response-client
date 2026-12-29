---
title: hapi
description: Responde cada respuesta Boom de un servidor hapi con un documento de problema.
---

Registra un plugin y cada respuesta de error de hapi se convertirá en un documento de problema,
incluidas las rutas desconocidas, la validación y la autenticación.

<a id="install"></a>
## Instalación

```console
npm install http-response-client @hapi/hapi
```

<a id="application"></a>
## Una aplicación completa

`server.inject` envía una petición sin escuchar. Llama a `await server.start()` para servir.

<!-- run -->

```ts title="server.ts"
import Hapi from "@hapi/hapi";
import { NotFound } from "http-response-client";
import { httpErrors } from "http-response-client/hapi";

const server = Hapi.server({ port: 3000 });

await server.register({
    plugin: httpErrors,
    options: { onError: (original: unknown) => console.error(original) },
});

server.route({
    method: "GET",
    path: "/users/{id}",
    handler: (request) => {
        throw new NotFound(`User ${request.params.id} does not exist`, { code: "USER_NOT_FOUND" });
    },
});

server.route({
    method: "GET",
    path: "/search",
    options: {
        validate: {
            query: async () => {
                throw Object.assign(new Error("term is required"), {
                    details: [{ message: "term is required", path: ["term"] }],
                });
            },
            failAction: (_request, _toolkit, error) => {
                throw error ?? new Error("Validation failed");
            },
        },
    },
    handler: () => "ok",
});

const response = await server.inject("/users/42");
console.log(response.statusCode, response.headers["content-type"]);
console.log(response.payload);

console.log((await server.inject("/search")).payload);
console.log((await server.inject("/nothing")).payload);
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

`server.register(httpErrors)` añade una extensión `onPreResponse`, que se aplica a todas las
rutas. Si tienes otras extensiones `onPreResponse`, el orden entre ellas decide cuál ve la
respuesta primero. Sin el plugin, usa `server.ext("onPreResponse", errorHandler(options))`.

<a id="not-found"></a>
## Rutas no encontradas

No hay que configurar nada: el 404 de hapi ante una ruta desconocida se convierte.

```json
{
    "type": "about:blank",
    "title": "Not Found",
    "status": 404,
    "detail": "Not Found"
}
```

<a id="async-errors"></a>
## Errores asíncronos

hapi convierte el rechazo de un manejador `async` en una respuesta de error, que responde el
plugin.

<a id="converted"></a>
## Qué convierte el adaptador

| Respuesta de hapi | Resultado |
| --- | --- |
| Error Boom | Mismo estado y cabeceras; mensaje enviado por debajo de 500 |
| Error de validación que un `failAction` vuelve a lanzar | 400 con un miembro `errors` |
| Error Boom que informa de la respuesta de otro servicio, como los de Wreck | 502 oculto |

Una respuesta correcta se deja como está. Por defecto hapi responde una validación fallida sin
detalles. El miembro `errors` aparece cuando tu `failAction` vuelve a lanzar el error de
validación, como hace `GET /search` arriba:

```json
{
    "type": "about:blank",
    "title": "Bad Request",
    "status": 400,
    "detail": "term is required",
    "errors": [{ "detail": "term is required", "pointer": "#/term", "in": "query" }]
}
```

<a id="options"></a>
## Opciones

Las [opciones comunes](../reference/options.md), entregadas como opciones del plugin.
`context.request` es la petición de hapi.

<a id="limits"></a>
## Límites

- Se conservan las cabeceras del error Boom y las de CORS, salvo las que estropearían el
  problema o describen otro cuerpo, como `etag` o un `cache-control` que permita la caché
  compartida. De la respuesta de otro servicio solo se conservan las de CORS y `vary`.

<a id="versions"></a>
## Versiones probadas

hapi 21.

Consulta también [validación](../guides/validation.md) y el
[registro de errores](../guides/logging.md).
