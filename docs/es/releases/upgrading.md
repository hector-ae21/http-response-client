---
title: Actualizar de 2.x a 3.0
description: Pasa una aplicación de 2.x a 3.0.
---

La versión 3.0 elimina la API de las primeras versiones, no tiene dependencias en ejecución y
cambia algunos nombres. Las clases de error, los manejadores, el cliente y los documentos de
problema funcionan como en 2.5.

<a id="steps"></a>
## Paso a paso

La versión 2.5 ya tiene casi todo lo que conserva la 3.0, así que puedes cambiar antes tu código
y actualizar después.

1. Actualiza a 2.5: `npm install http-response-client@^2.5`.
2. Añade `express` a tus propias dependencias si lo usas.
3. Sustituye la exportación por defecto y las rutas profundas por importaciones con nombre desde
   `http-response-client` y sus subrutas.
4. Sustituye `errorCatcher` por `errorHandler`.
5. Sustituye `msg`, `DefaultError`, `response`, `toObject()`, `new Unused()` y los `Error` usados
   como opciones, como se muestra más abajo.
6. Sustituye las comparaciones con los nombres de 418, 426 y 429, y con `"DefaultError"`, por
   comparaciones de `status` o con `instanceof`.
7. Actualiza a 3.0: `npm install http-response-client@^3`.

<a id="imports"></a>
## Importaciones

Antes:

```text
import client from 'http-response-client';
new client.errors.NotFound();

import NotFound from 'http-response-client/lib/errors/client/not-found';
import type { ... } from 'http-response-client/types/default-error-types';
```

Después:

```js
import { NotFound } from 'http-response-client';

new NotFound();
```

Los tipos vienen de la raíz del paquete, como
`import type { HttpErrorOptions, ProblemDocument } from 'http-response-client'`.

<a id="error-catcher"></a>
## El manejador de errores

`errorCatcher` enviaba el nombre y el mensaje de todos los errores, incluidos los internos.

Antes:

```text
import client from 'http-response-client';

app.use((error, request, response, next) => {
    client.middlewares.errorCatcher(error, response);
});
```

Después:

```js
import express from 'express';
import { errorHandler } from 'http-response-client/express';

const app = express();

app.use(errorHandler({ format: 'classic', onError: (error) => console.error(error) }));
```

Con `format: 'classic'` el cuerpo mantiene la forma `{ name, message }`, con estas diferencias:

- Los errores desconocidos y del servidor envían solo el nombre y el mensaje de su estado. Para
  ver los suyos durante el desarrollo, define `expose: true`.
- Los errores de `http-errors`, como los de `express.json()`, y los de Boom conservan su estado en
  lugar de convertirse en un 500.

Quita `format` para responder con [documentos de problema](../reference/problem-document.md).

<a id="errors"></a>
## Errores y opciones

Antes:

```text
error instanceof DefaultError;
error.response;
error.toObject();
new NotFound({ msg: 'Missing' });
new Unused();
new NotFound(cause);
```

Después:

```js
import { HttpError, NotFound, createError } from 'http-response-client';

const error = new NotFound({ message: 'Missing' });
const cause = new Error('row not found');

console.log(error instanceof HttpError);
console.log({ name: error.name, message: error.message });
console.log({ status: error.status, res: { name: error.name, message: error.message } });
createError(306);
new NotFound({ cause });
```

- TypeScript rechaza `msg`. JavaScript no: un objeto con `msg` da el mensaje por defecto del
  estado, así que búscalo en tu código.
- Un `Error` puesto en el lugar de las opciones es ahora la `cause`. Antes, su `message` pasaba a
  ser el mensaje del nuevo error.

<a id="other-changes"></a>
## Otros cambios

| Cambio | Antes | Después |
| --- | --- | --- |
| Dependencia `express` | La instalaba este paquete | Añádela a tu aplicación |
| Nombre del 418 | `"IAmATeapot"` | `"ImATeapot"` |
| Nombre del 426 | `"Upgrade Required"` | `"UpgradeRequired"` |
| Nombre del 429 | `"Too Many Requests"` | `"TooManyRequests"` |
| Nombre de un `HttpError` sin clase | `"DefaultError"` | `"HttpError"` |
| `prismaErrors` y objetos simples | Se mapeaba un objeto simple con `code` y `clientVersion` | Solo se mapean errores. Un objeto simple es un 500 oculto |
| Carpetas de salida | `lib/`, `cjs/` | `dist/esm/`, `dist/cjs/`, a las que se llega por el nombre del paquete y sus subrutas |

<a id="both-sides"></a>
## Actualizar cada lado por separado

Un cliente 3.0 lee las respuestas de un servidor 2.x por estado y `code`, así que puedes
actualizar cada lado por separado. Conserva el `name` que envía el servidor en el formato
clásico.

`toHttpError` sigue convirtiendo los errores que lanzan las copias 1.x y 2.0 del paquete, y
reconoce como propios los de la 2.1 en adelante.
