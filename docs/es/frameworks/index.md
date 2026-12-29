---
title: Frameworks
description: Elige el adaptador de tu framework de Node.js y descubre qué comparten todos.
nav: Introducción a los frameworks
---

Elige tu framework, registra su manejador y cada error lanzado se convertirá en un
[documento de problema](../reference/problem-document.md) seguro. Cada adaptador es una
subruta del paquete, y el paquete no instala ningún framework por ti.

<a id="choose"></a>
## Elige tu página

Importa cada configuración desde `http-response-client/<name>`.

| Framework | Importación | Configuración | Probado con |
| --- | --- | --- | --- |
| [Express](express.md) | `/express` | `app.use(errorHandler())`, después de las rutas | Express 4 y 5 |
| [Fastify](fastify.md) | `/fastify` | `app.setErrorHandler(errorHandler())` | Fastify 4 y 5 |
| [NestJS](nestjs.md) | `/nest` | `imports: [HttpErrorsModule.forRoot()]` | NestJS 10, 11 y 12 |
| [Hono](hono.md) | `/hono` | `app.onError(errorHandler())` | Hono 4 y 5 |
| [Next.js y fetch](nextjs-and-fetch.md) | `/fetch` | `withErrors(handler)` | Next.js 16 y manejadores fetch |
| [http de Node.js](node-http.md) | `/node` | `createServer(withErrors(listener))` | `node:http` |
| [Koa](koa.md) | `/koa` | `app.use(errorHandler())`, el primero | Koa 2 y 3 |
| [hapi](hapi.md) | `/hapi` | `server.register(httpErrors)` | hapi 21 |
| [h3](h3.md) | `/h3` | `new H3({ onError: errorHandler() })` | h3 1 y 2, Nitro 2.14 |
| [Elysia](elysia.md) | `/elysia` | `.onError(errorHandler())`, antes de las rutas | Elysia 1 en Node.js |
| [SvelteKit](sveltekit.md) | `/sveltekit` | `withErrors(handler)` | SvelteKit 2 y 3 |
| [AWS Lambda](aws-lambda.md) | `/lambda` | `withErrors(handler)` | Eventos simulados |

<a id="common"></a>
## Lo que comparten todos

<a id="same-options"></a>
### Las mismas opciones

Todos los adaptadores aceptan `format`, `expose`, `map`, `translate`, `onError` y
`requestId`. hapi las recibe como opciones del plugin. Consulta las
[opciones](../reference/options.md). El tipo de la petición que reciben las opciones depende
del framework.

<a id="same-response"></a>
### La misma respuesta

La respuesta por defecto es `application/problem+json`. Los mensajes de los errores de
servidor y de los errores desconocidos no salen del servidor: consulta las
[reglas de exposición](../reference/exposing-rules.md). Cada adaptador convierte además los
errores de su propio framework, después de tu opción `map`. Los errores de `http-errors` y de
Boom conservan su estado en todos.

<a id="headers"></a>
### Cabeceras ya establecidas

Un adaptador que escribe en una respuesta que se está preparando conserva las cabeceras que ya
tiene, como las de CORS. Antes elimina las que estropearían el error: `content-encoding`,
`content-language`, `content-length`, `content-range`, `content-disposition`, `trailer`,
`transfer-encoding`, `etag`, `expires`, `last-modified` y `cache-control`. Un `cache-control`
con `no-store`, `no-cache` o `private` se conserva. Un 304 conserva `etag`, `cache-control`,
`expires` y `last-modified`. Los manejadores que solo devuelven una `Response` nueva, como los
de `/fetch`, parten de las cabeceras del error.

Las cabeceras de `headers` de un error se envían, salvo las que describen el cuerpo, como
`content-type` y `content-length`.

<a id="started"></a>
### Cuando la respuesta ya ha empezado

El estado y las cabeceras ya se han enviado, así que no se puede mandar un documento de
problema. El error sigue llegando a `onError`.

| Adaptador | Después |
| --- | --- |
| Express | Pasa el error a `next` |
| Fastify, NestJS, Koa, `node:http`, h3 1 | Destruye la conexión de una respuesta sin terminar |

Los adaptadores que devuelven una `Response` o un resultado (Hono, fetch, h3 2, Elysia,
SvelteKit, Lambda) se ejecutan antes de que se envíe nada. No ven lo que falla mientras se
envía un cuerpo en streaming. El manejador de hapi se ejecuta antes de enviar la respuesta.

<a id="head-and-redirects"></a>
### HEAD, 304 y redirecciones

- Una petición `HEAD` recibe el estado y las cabeceras del error, y no se envía cuerpo.
- Un 304 no tiene cuerpo.
- Un error con estado 3xx, como `createError(302, { location: "/login" })`, envía la cabecera
  `location`. El valor se codifica con porcentajes donde hace falta.

<a id="other"></a>
## Un framework que no está en la lista

Elige el punto de entrada más cercano:

- Una respuesta de un servidor de Node.js: `sendError` y `withErrors` de
  [`/node`](node-http.md).
- Un manejador que recibe una `Request` y devuelve una `Response`: `withErrors` y
  `errorResponse` de [`/fetch`](nextjs-and-fetch.md).
- Cualquier otra cosa: `renderError`, de la raíz del paquete. Devuelve el estado, las
  cabeceras, el cuerpo y el error, y tú los escribes. No lanza excepciones.

<!-- run -->

```ts title="custom.ts"
import { renderError, NotFound } from "http-response-client";

const rendered = renderError(new NotFound("User 42 does not exist"), {
    onError: (original) => console.error(original),
});

console.log(rendered.status);
console.log(rendered.headers);
console.log(rendered.body);
```

`rendered.body` es `null` cuando la respuesta no tiene cuerpo. Las cabeceras van en
minúsculas y un valor puede ser una lista, como ocurre con `set-cookie`. Qué hacer si la
respuesta ya ha empezado es cosa tuya. Consulta los
[puntos de entrada](../reference/entry-points.md).
