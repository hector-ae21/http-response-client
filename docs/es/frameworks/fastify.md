---
title: Fastify
description: Responde los errores de una aplicación Fastify, incluida la validación de esquemas.
---

Entrega el manejador a Fastify y cada error, incluidos sus errores de validación, se
convertirá en un documento de problema.

<a id="install"></a>
## Instalación

```console
npm install http-response-client fastify
```

<a id="application"></a>
## Una aplicación completa

<!-- run -->

```ts title="server.ts"
import fastify, { type FastifyRequest } from "fastify";
import { NotFound } from "http-response-client";
import { errorHandler, notFoundHandler } from "http-response-client/fastify";

const app = fastify();

app.setErrorHandler(
    errorHandler<FastifyRequest>({
        onError: (original, { request }) => console.error(request?.routeOptions.url, original),
    }),
);
app.setNotFoundHandler(notFoundHandler());

app.get<{ Params: { id: string } }>("/users/:id", async (request) => {
    throw new NotFound(`User ${request.params.id} does not exist`, { code: "USER_NOT_FOUND" });
});

app.post(
    "/users",
    {
        schema: {
            body: {
                type: "object",
                required: ["name"],
                properties: { name: { type: "string" }, age: { type: "integer" } },
            },
        },
    },
    async (request) => request.body,
);

const response = await app.inject("/users/42");
console.log(response.statusCode, response.headers["content-type"]);
console.log(response.body);

const invalid = await app.inject({ method: "POST", url: "/users", payload: { age: "old" } });
console.log(invalid.body);

const badJson = await app.inject({
    method: "POST",
    url: "/users",
    headers: { "content-type": "application/json" },
    payload: "{",
});
console.log(badJson.body);

const media = await app.inject({
    method: "POST",
    url: "/users",
    headers: { "content-type": "text/csv" },
    payload: "a,b",
});
console.log(media.body);

console.log((await app.inject("/nothing")).body);
await app.close();
```

`GET /users/42` responde:

```http
HTTP/1.1 404 Not Found
content-type: application/problem+json; charset=utf-8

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

Llama a `setErrorHandler` y `setNotFoundHandler` en la instancia antes de tus plugins y rutas.
Un plugin que define su propio manejador de errores usa el suyo.

<a id="not-found"></a>
## Rutas no encontradas

`notFoundHandler()` se pasa a `setNotFoundHandler`. Lanza un `NotFound` que responde el
manejador de errores, así que registra los dos.

<a id="async-errors"></a>
## Errores asíncronos

Fastify gestiona el rechazo de un manejador o un hook `async`. No hace falta nada más.

<a id="converted"></a>
## Qué convierte el adaptador

| Lanzado por Fastify | Respuesta |
| --- | --- |
| Validación de esquema fallida | 400 con un miembro `errors` |
| Error con un código `FST_` | Mismo estado; mensaje y código enviados por debajo de 500 |
| Error de sintaxis de un cuerpo JSON | 400 |

Con la aplicación anterior, `POST /users` con `{ "age": "old" }` responde:

```json
{
    "type": "about:blank",
    "title": "Bad Request",
    "status": 400,
    "detail": "body must have required property 'name'",
    "code": "FST_ERR_VALIDATION",
    "errors": [
        {
            "detail": "must have required property 'name'",
            "pointer": "#/name",
            "in": "body"
        }
    ]
}
```

Cada elemento tiene un `pointer` como en RFC 9457 y un `in` con la parte de la petición:
`body`, `querystring`, `params` o `headers`. Se listan como máximo 100 elementos. Una petición
con un tipo de contenido que ningún analizador admite responde 415 con
`FST_ERR_CTP_INVALID_MEDIA_TYPE` como `code`.

<a id="options"></a>
## Opciones

`errorHandler` acepta las [opciones comunes](../reference/options.md). Usa
`errorHandler<FastifyRequest>` para leer en ellas la petición completa. `notFoundHandler` no
acepta ninguna.

<a id="limits"></a>
## Límites

- La respuesta se escribe con los métodos de `reply`, así que se ejecutan hooks como `onSend`.
- Fastify añade `charset=utf-8` al tipo de contenido.
- Si la respuesta ya ha empezado, el error llega a `onError` y se destruye la conexión de una
  respuesta sin terminar.

<a id="versions"></a>
## Versiones probadas

Fastify 4 y 5.

Consulta también [validación](../guides/validation.md) y [pruebas](../guides/testing.md).
