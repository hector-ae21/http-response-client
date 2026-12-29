---
title: Elysia
description: Responde los errores de Elysia en Node.js, incluidas las validaciones fallidas.
---

Registra un hook de errores y los errores de tus rutas y de Elysia se convertirán en
documentos de problema.

<a id="install"></a>
## Instalación

```console
npm install http-response-client elysia @elysiajs/node
```

<a id="application"></a>
## Una aplicación completa

`app.handle` envía una petición sin servidor. Para escuchar en Node.js, llama a `app.listen`.

<!-- run -->

```ts title="app.ts"
import { node } from "@elysiajs/node";
import { Elysia, t } from "elysia";
import { NotFound } from "http-response-client";
import { errorHandler } from "http-response-client/elysia";

const app = new Elysia({ adapter: node() })
    .onError(errorHandler({ onError: (original) => console.error(original) }))
    .get("/users/:id", async ({ params }) => {
        throw new NotFound(`User ${params.id} does not exist`, { code: "USER_NOT_FOUND" });
    })
    .post("/users", ({ body }) => body, {
        body: t.Object({ name: t.String(), age: t.Number() }),
    });

const response = await app.handle(new Request("http://localhost/users/42"));
console.log(response.status, response.headers.get("content-type"));
console.log(await response.text());

const invalid = await app.handle(
    new Request("http://localhost/users", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: "Ada", age: "old" }),
    }),
);
console.log(await invalid.text());

console.log(await (await app.handle(new Request("http://localhost/nothing"))).text());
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

Llama a `onError(errorHandler())` antes de las rutas. Un hook de Elysia no se aplica a las
rutas registradas antes que él: sus errores reciben la respuesta de Elysia.

<a id="not-found"></a>
## Rutas no encontradas

No hay que configurar nada: el error `NOT_FOUND` de Elysia responde 404.

<a id="async-errors"></a>
## Errores asíncronos

Los errores lanzados en manejadores `async` llegan al hook.

<a id="converted"></a>
## Qué convierte el adaptador

| Lanzado por Elysia | Resultado |
| --- | --- |
| Validación fallida | 422 con `code` `VALIDATION` y un miembro `errors` |
| Respuesta que no cumple su esquema | 500 oculto |
| `PARSE`, `INVALID_COOKIE_SIGNATURE`, `NOT_FOUND` | 400, 400 y 404 |
| `throw status(code, response)`, desde 300 | Mismo estado; un texto es el mensaje, un objeto va a `details` |

`validate` de `/validation` usa en cambio `VALIDATION_FAILED`. Para traducir los dos, da un
texto a cada código.

Una `Response` lanzada, y un `status` lanzado por debajo de 300, quedan para Elysia. La misma
aplicación responde así a `POST /users` con un `age` incorrecto:

```json
{
    "type": "about:blank",
    "title": "Unprocessable Content",
    "status": 422,
    "detail": "The request is well-formed but contains semantic errors",
    "code": "VALIDATION",
    "errors": [{ "detail": "Expected number", "pointer": "#/age", "in": "body" }]
}
```

El miembro `errors` también se envía cuando `NODE_ENV` es `production`. Sus mensajes vienen de
tu esquema o de su validador, así que define los tuyos para los campos privados.

<a id="options"></a>
## Opciones

Las [opciones comunes](../reference/options.md). `context.request` es la `Request`.

<a id="limits"></a>
## Límites

- Un valor que devuelves con `return`, como `return status(404, "gone")`, es una respuesta
  normal y el hook no la ve.
- Con un Standard Schema, una clave con un punto se parte en dos en el `pointer`, y una clave
  llamada `root` no se distingue del valor entero.
- Las cabeceras puestas en `set.headers` se conservan, salvo las que estropearían el error.

<a id="versions"></a>
## Versiones probadas

Elysia 1 en Node.js, con `app.handle` y `@elysiajs/node`. Bun no se prueba.

Consulta también [validación](../guides/validation.md) y [pruebas](../guides/testing.md).
