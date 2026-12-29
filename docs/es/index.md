---
title: Lánzalo en el servidor. Atrápalo en el cliente
description: Errores HTTP tipados y seguros para cualquier framework de Node.js.
nav: Inicio
hero:
  eyebrow: Errores HTTP tipados · http-response-client 3.x
  title: Lánzalo en el servidor.
  highlight: Atrápalo en el cliente.
  lead: Errores HTTP tipados y seguros para cualquier framework de Node.js. Tu servidor responde con un documento de problema estándar, y quien llama recupera el error.
actions:
  - label: Primeros pasos
    page: getting-started/index
    primary: true
  - label: Ver ejemplos
    page: examples/index
    primary: false
facts:
  - value: MIT
    label: Licencia de código abierto
  - value: TypeScript
    label: Incluye definiciones de tipos
  - value: Node.js 20+
    label: Sin dependencias en ejecución
  - value: 3.x
    label: Línea documentada, ver compatibilidad
---

```console
npm install http-response-client
```

1 · El servidor lanza

```ts title="server.ts"
import express from 'express';
import { NotFound } from 'http-response-client';
import { errorHandler } from 'http-response-client/express';

const app = express();

app.get('/users/:id', () => {
  throw new NotFound('No such user');
});
app.use(errorHandler());
app.listen(3000);
```

2 · La respuesta viaja

```json title="404 application/problem+json"
{
  "type": "about:blank",
  "title": "Not Found",
  "status": 404,
  "detail": "No such user"
}
```

3 · El cliente atrapa

```ts title="client.ts"
import { NotFound } from 'http-response-client';
import { ensureOk } from 'http-response-client/client';

try {
  const url = 'http://localhost:3000/users/42';
  await ensureOk(await fetch(url));
} catch (error) {
  if (!(error instanceof NotFound)) throw error;
  console.log(error.message);
}
```

La página de [compatibilidad](releases/compatibility.md) dice qué admite la línea 3.x.

<a id="problem"></a>
## El problema que resuelve

Una API necesita que cada fallo tenga el estado correcto y un cuerpo predecible.
No debe enviar a quien llama el mensaje de un error interno. Y el código que la
llama no debería tener que adivinar qué ha pasado a partir de un estado y un
texto.

<a id="what-it-does"></a>
## Qué hace

<!-- cards steps -->

1. **[Lánzalo](guides/error-catalog.md)**

   <a id="throw"></a>
   *Servidor*

   Una clase para cada estado, o tu propio [catálogo](guides/error-catalog.md) con
   valores tipados.

2. **[Envíalo](reference/problem-document.md)**

   <a id="send"></a>
   *Respuesta*

   Un manejador para tu framework responde con un
   [documento de problema](reference/problem-document.md) de la RFC 9457.

3. **[Atrápalo](getting-started/first-client.md)**

   <a id="catch"></a>
   *Cliente*

   `fetch`, axios y otros clientes convierten la respuesta de nuevo en
   [el mismo error](getting-started/first-client.md).

<!-- /cards -->

También cubre la [validación](guides/validation.md), los
[errores de base de datos](guides/databases.md), las
[traducciones](guides/translations.md), [OpenAPI](guides/openapi.md) y las
[pruebas](guides/testing.md).

## Frameworks

Todos los adaptadores aceptan las mismas opciones y responden el mismo documento
de problema.

[Express](frameworks/express.md) · [Fastify](frameworks/fastify.md) ·
[NestJS](frameworks/nestjs.md) · [Hono](frameworks/hono.md) ·
[Next.js y fetch](frameworks/nextjs-and-fetch.md) ·
[node:http](frameworks/node-http.md) · [Koa](frameworks/koa.md) ·
[hapi](frameworks/hapi.md) · [h3](frameworks/h3.md) ·
[Elysia](frameworks/elysia.md) · [SvelteKit](frameworks/sveltekit.md) ·
[AWS Lambda](frameworks/aws-lambda.md)

<a id="safety"></a>
## Seguro por defecto

<a id="private"></a>
### Los errores del servidor son privados

Con estado 500 o superior, no se envían el mensaje ni los detalles de un error. La
excepción es un error del catálogo: lo declaras para que se lea.

<a id="unknown"></a>
### Lo desconocido se oculta

Todo lo que no sea un error HTTP, o un error conocido de otra librería, responde un
500 genérico.

<a id="upstream"></a>
### Otros servicios no se filtran

Un error leído de otro servicio responde un 502 oculto, salvo que lo
[reenvíes](guides/forwarding.md).

Las trazas y las causas no se envían nunca. `code`, `type`, `title`, `instance` y
las cabeceras sí, así que no pongas datos privados en ellos. Consulta las
[reglas de exposición](reference/exposing-rules.md) y el
[resumen de seguridad](security/index.md).

<a id="next"></a>
## Por dónde seguir

<!-- cards two -->

- **[Primeros pasos](getting-started/index.md)**

  <a id="get-started"></a>
  Instala el paquete, lanza un primer error y atrápalo.

  [Abrir los primeros pasos](getting-started/index.md)

- **[Guías](guides/index.md)**

  <a id="guides"></a>
  Catálogos, validación, reenvío, registro y más.

  [Abrir las guías](guides/index.md)

- **[Referencia](reference/index.md)**

  <a id="reference"></a>
  Errores, opciones, cliente y puntos de entrada.

  [Abrir la referencia](reference/index.md)

- **[Actualizar](releases/upgrading.md)**

  <a id="upgrading"></a>
  El paso de 2.x a 3.0, punto por punto.

  [Abrir la guía de actualización](releases/upgrading.md)

<!-- /cards -->
