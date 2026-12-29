---
title: Componentes
description: De qué es responsable cada carpeta de http-response-client y las reglas de dependencia entre ellas.
---

Cada carpeta de [`src`](https://github.com/hector-ae21/http-response-client/tree/v3.1.0/src) es un componente. Todas, menos `core` y `types`, son también
un punto de entrada del paquete con el mismo nombre.

![Diagrama de componentes: los adaptadores y herramientas dependen de core, algunos adaptadores comparten node y fetch, y testing usa client](../../../_assets/diagrams/components-es.svg)

[Abrir el código PlantUML](../../../_assets/diagrams/sources/components-es.puml)

Todos los adaptadores, el cliente y las herramientas dependen de `core`. Los adaptadores
`express`, `fastify`, `nest` y `h3` comparten código de `node`. Los adaptadores `hono`,
`elysia`, `sveltekit` y `h3` comparten código de `fetch`. `nest` usa además `fastify`, porque
Nest puede funcionar sobre él, y `testing` usa `client`.

<a id="what-each-one-does"></a>
## Qué hace cada uno

| Componente | Responsabilidad | Usa, además de `core` |
| --- | --- | --- |
| [`core`](https://github.com/hector-ae21/http-response-client/tree/v3.1.0/src/core) | Clases de error, catálogo, conversión de los valores lanzados, documento de problema y preparación de la respuesta | |
| [`client`](https://github.com/hector-ae21/http-response-client/tree/v3.1.0/src/client) | Leer una respuesta con límites y construir su error | |
| [`node`](https://github.com/hector-ae21/http-response-client/tree/v3.1.0/src/node) | Envolver una función de `node:http` y escribir un error preparado en una respuesta de Node.js | |
| [`fetch`](https://github.com/hector-ae21/http-response-client/tree/v3.1.0/src/fetch) | Envolver un manejador de fetch y convertir un error preparado en cabeceras de la API fetch | |
| [`express`](https://github.com/hector-ae21/http-response-client/tree/v3.1.0/src/express) | Middleware de errores | `node` |
| [`fastify`](https://github.com/hector-ae21/http-response-client/tree/v3.1.0/src/fastify) | Manejador de errores y conversión de los errores de Fastify | `node` |
| [`nest`](https://github.com/hector-ae21/http-response-client/tree/v3.1.0/src/nest) | Filtro de excepciones y módulo, y conversión de `HttpException` | `node`, `fastify` |
| [`hono`](https://github.com/hector-ae21/http-response-client/tree/v3.1.0/src/hono) | Manejador de errores y conversión de `HTTPException` | `fetch` |
| [`elysia`](https://github.com/hector-ae21/http-response-client/tree/v3.1.0/src/elysia) | Hook de errores y conversión de los errores de Elysia | `fetch` |
| [`sveltekit`](https://github.com/hector-ae21/http-response-client/tree/v3.1.0/src/sveltekit) | Función envolvente de los manejadores `+server` | `fetch` |
| [`h3`](https://github.com/hector-ae21/http-response-client/tree/v3.1.0/src/h3) | Manejador de errores y función envolvente para h3 1 y 2 | `node`, `fetch` |
| [`koa`](https://github.com/hector-ae21/http-response-client/tree/v3.1.0/src/koa) | Middleware de errores que conserva el evento `error` de Koa | |
| [`hapi`](https://github.com/hector-ae21/http-response-client/tree/v3.1.0/src/hapi) | Plugin y conversión de las validaciones fallidas | |
| [`lambda`](https://github.com/hector-ae21/http-response-client/tree/v3.1.0/src/lambda) | Función envolvente que responde con la estructura de cada evento | |
| [`validation`](https://github.com/hector-ae21/http-response-client/tree/v3.1.0/src/validation) | Validar con un Standard Schema y convertir los errores de las bibliotecas de esquemas | |
| [`prisma`](https://github.com/hector-ae21/http-response-client/tree/v3.1.0/src/prisma) | Convertir los errores de Prisma Client | |
| [`i18n`](https://github.com/hector-ae21/http-response-client/tree/v3.1.0/src/i18n) | Elegir un idioma y buscar los textos | |
| [`openapi`](https://github.com/hector-ae21/http-response-client/tree/v3.1.0/src/openapi) | Describir el documento de problema y los errores de un catálogo | |
| [`testing`](https://github.com/hector-ae21/http-response-client/tree/v3.1.0/src/testing) | Comprobar que una respuesta es el problema esperado | `client` |
| [`types`](https://github.com/hector-ae21/http-response-client/tree/v3.1.0/src/types) | Tipos que comparten los demás. No tiene código en tiempo de ejecución | |

<a id="dependency-rules"></a>
## Reglas de dependencia

| Regla | Cómo se comprueba |
| --- | --- |
| `core` solo se importa a sí mismo e importa tipos | En la revisión |
| `core` y `client` no importan ningún módulo de Node.js | [`test/core.test.mjs`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/core.test.mjs), "uses no Node module in the core" |
| `core`, `client`, `fetch`, `hono`, `elysia`, `sveltekit`, `lambda`, `openapi`, `testing` y `validation` compilan con los tipos de la web, sin los de Node.js | [`tsconfig.browser.json`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/tsconfig.browser.json), que ejecuta `npm run typecheck` |
| Solo `nest` importa un framework, y sus declaraciones no nombran ningún otro | [`test/package.test.mjs`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/package.test.mjs), "declares no framework types, except those of Nest" |
| Ningún componente importa un adaptador, salvo `nest`, que usa `fastify`, y los que comparten `node` o `fetch` | En la revisión |

<a id="why-an-adapter-is-thin"></a>
## Por qué un adaptador es ligero

Un adaptador hace tres cosas. El resto está en `core`, así que una opción se comporta igual en
todos los frameworks.

1. **Convierte** los errores que crea su framework, como una validación de esquema fallida de
   Fastify.
2. **Llama** a `core` con el valor, las opciones y la petición para preparar la respuesta.
3. **Escribe** el estado, las cabeceras y el cuerpo con los métodos del framework, después de
   quitar las cabeceras de la respuesta que ya no la describen.

Describe los pocos miembros del framework que usa con [tipos propios](https://github.com/hector-ae21/http-response-client/tree/v3.1.0/src/types). Por eso
puedes instalar el paquete sin los frameworks que no usas.

<a id="next"></a>
## Siguiente

- [Modelo de dominio](domain-model.md): los conceptos que comparten estos componentes.
- [Puntos de entrada](../../reference/entry-points.md): lo que exporta cada uno.
