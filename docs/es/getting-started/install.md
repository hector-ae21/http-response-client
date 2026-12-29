---
title: Instalación
description: Añade http-response-client a un proyecto de Node.js.
---

```console
npm install http-response-client
```

El paquete no tiene dependencias en tiempo de ejecución. Instala tu framework como
siempre, por ejemplo `npm install express`. No se instala solo.

<a id="requirements"></a>
## Requisitos

- Node.js 20 o posterior en el servidor.
- El [cliente](../reference/client.md) usa solo API web y funciona también en
  navegadores.
- Solo NestJS: `@nestjs/common` y `@nestjs/core` 10, 11 o 12, como dependencias
  peer opcionales.

Algunos adaptadores necesitan un Node.js más reciente por su framework. Consulta
la [compatibilidad](../releases/compatibility.md).

<a id="module-formats"></a>
## Módulos ES, CommonJS y TypeScript

El paquete incluye los dos formatos de módulo, con definiciones de tipos para cada
uno. No necesitas un paquete `@types`.

```js title="server.mjs"
import { NotFound } from 'http-response-client';

console.log(new NotFound().status);
```

<!-- run -->

```js title="server.cjs"
const { NotFound } = require('http-response-client');

console.log(new NotFound().status);
```

En TypeScript, importa como en los módulos ES.

```ts
import { NotFound, type HttpError } from 'http-response-client';

const error: HttpError = new NotFound();
```

No hay exportación por defecto. Importa cada nombre que uses.

<a id="entry-points"></a>
## Puntos de entrada

La raíz tiene las clases de error y las funciones que valen en cualquier sitio.
Cada integración tiene su propia subruta, así que solo cargas lo que importas.

| Importa de | Para |
| --- | --- |
| `http-response-client` | Clases de error, `createError`, `defineErrors`, `forward`, `toHttpError` |
| `http-response-client/client` | Leer respuestas de error |
| `.../express`, `.../fastify`, `.../nest`, `.../hono`, `.../koa`, `.../hapi`, `.../h3`, `.../elysia`, `.../sveltekit`, `.../lambda` | Adaptadores de [frameworks](../frameworks/index.md) |
| `.../fetch`, `.../node` | Manejadores de tipo fetch, como los de Next.js, y `node:http` |
| `.../validation` | [Validación con esquemas](../guides/validation.md) |
| `.../prisma` | [Errores de base de datos](../guides/databases.md) |
| `.../i18n` | [Traducciones](../guides/translations.md) |
| `.../openapi` | [Documentos OpenAPI](../guides/openapi.md) |
| `.../testing` | [Pruebas](../guides/testing.md) |

La [referencia de puntos de entrada](../reference/entry-points.md) enumera lo que
exporta cada uno.

Sigue con [tu primer error](first-error.md).
