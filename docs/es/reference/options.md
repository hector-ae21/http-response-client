---
title: Opciones
description: Las opciones que admite un error.
---

Hay dos grupos de opciones: las de un error y las del manejador que lo responde.

<a id="error-options"></a>
## Opciones de un error

Cada [clase de error](errors.md), `new HttpError()` y [`createError`](create-and-convert.md)
admiten estas opciones. `HttpErrorInit` es el mismo conjunto más `message`, para la forma que
recibe un único objeto.

<!-- run -->

```ts
import assert from 'node:assert/strict';
import { TooManyRequests, Unauthorized, createError } from 'http-response-client';

const limited = new TooManyRequests({ retryAfter: 1.5 });
const anonymous = new Unauthorized({ authenticate: 'Bearer realm="api"' });
const moved = createError(302, { location: '/login' });

assert.equal(limited.headers['retry-after'], '2');
assert.equal(anonymous.headers['www-authenticate'], 'Bearer realm="api"');
assert.equal(moved.headers['location'], '/login');
```

| Opción | Tipo | Por defecto | Efecto |
| --- | --- | --- | --- |
| `message` | `string` | Mensaje del estado | Mensaje del error. Es el `detail` de un problema expuesto. |
| `name` | `string` | Nombre de la clase | Sustituye el nombre del error. |
| `code` | `string` | Ninguno | Código de la aplicación. Siempre se envía. |
| `details` | `unknown` | Ninguno | Información adicional, enviada solo cuando el error se expone. |
| `params` | `unknown` | Ninguno | Valores que describen este caso, enviados solo cuando el error se expone. |
| `cause` | `unknown` | Ninguno | Motivo subyacente. Nunca se envía. |
| `expose` | `boolean` | `true` por debajo de 500 | Si se envían el mensaje, `details`, `params` y `extensions`. |
| `type` | `string` | `about:blank` en el documento | URI del tipo de problema. Siempre se envía. |
| `title` | `string` | Frase del estado | Título del problema. Siempre se envía. |
| `instance` | `string` | Ninguno | URI de la instancia del problema. Siempre se envía. |
| `extensions` | `Record<string, unknown>` | Ninguno | Miembros adicionales del problema, enviados solo cuando el error se expone. |
| `headers` | `Record<string, string \| number \| readonly string[]>` | Ninguno | Cabeceras de la respuesta. Los nombres se guardan en minúsculas. |
| `location` | `string` | Ninguno | Cabecera `Location`. |
| `retryAfter` | `number \| Date` | Ninguno | Cabecera `Retry-After`. Los segundos se redondean hacia arriba, y un valor negativo o no válido se ignora. |
| `allow` | `readonly string[]` | Ninguno | Cabecera `Allow`, unida con comas. |
| `authenticate` | `string \| readonly string[]` | Ninguno | Cabecera `WWW-Authenticate`. |

- `location`, `retryAfter`, `allow` y `authenticate` prevalecen sobre una cabecera del mismo
  nombre en `headers`.
- Un valor de cabecera que no sea una cadena, un número o una lista de cadenas se ignora.
- `headers` se envían incluso cuando el error se oculta. Consulta las
  [reglas de exposición](exposing-rules.md).
- La forma `new NotFound(error)` con un `Error` lo usa como `cause`.

<a id="handler-options"></a>
## Opciones de un manejador

Cada adaptador y [`renderError`](create-and-convert.md) reciben un
`ErrorHandlerOptions<Request>`. Todas son opcionales.

<!-- run -->

```ts
import assert from 'node:assert/strict';
import { NotFound, renderError } from 'http-response-client';

const reported: number[] = [];
const rendered = renderError(new Error('database down'), {
  map: (value) => (value instanceof RangeError ? new NotFound() : undefined),
  onError: (_original, { error }) => reported.push(error.status),
  requestId: () => 'req-1',
});

assert.equal(rendered.status, 500);
assert.equal(JSON.parse(rendered.body ?? '').requestId, 'req-1');
assert.deepEqual(reported, [500]);
```

| Opción | Tipo | Por defecto | Efecto |
| --- | --- | --- | --- |
| `format` | `"problem" \| "classic" \| ErrorFormatter` | `"problem"` | Cuerpo de la respuesta. |
| `expose` | `boolean \| (error, original) => boolean` | La regla de cada error | Cambia si los errores se exponen. |
| `map` | `ErrorMapper` o una lista | Ninguno | Convierte tus errores en errores HTTP antes de la conversión propia de la librería. |
| `translate` | `ErrorTranslator` | Ninguno | Traduce `detail` y `title`. |
| `onError` | `(original, report) => unknown` | Ninguno | Se llama una vez por cada error, para registrarlo. |
| `requestId` | `(request) => string \| undefined` | Ninguno | Identificador que se envía en el miembro `requestId`. |

### `format`

| Valor | Tipo de contenido | Cuerpo |
| --- | --- | --- |
| `"problem"` | `application/problem+json` | [Documento de problema](problem-document.md). |
| `"classic"` | `application/json` | `{ "name": "...", "message": "..." }`. Un error oculto envía el nombre y el mensaje de su estado. |
| Función | `application/json`, o el `contentType` que devuelva | El `body` que devuelva. |

Una función de formato recibe el error y `{ request, expose, requestId, translation }`.
Devuelve `{ body, contentType }`. Una cadena se envía tal cual, `null` no envía cuerpo y
cualquier otro valor se serializa como JSON. La función recibe el error completo, incluido el
mensaje oculto, así que comprueba antes `expose`. Debe ser síncrona. Si falla, la respuesta es
un 500 genérico en formato de problema.

### `expose`

Un booleano se aplica a todos los errores. Una función expone un error solo si devuelve `true`.
Si lanza, el error se oculta.

### `map`

Los mapeadores se ejecutan en orden y gana el primero que devuelve un `HttpError`. Reciben el
valor lanzado y `{ request }`. Devuelve `undefined` para dejar el valor al siguiente. Deben ser
síncronos. Un mapeador que lanza o devuelve una promesa da un 500 oculto cuya causa es ese fallo.

### `translate`

La función recibe el error y `{ request, expose }`, y devuelve `{ detail, title, language }` o
`undefined`. `language` debe ser una etiqueta de idioma y se envía como `Content-Language`.
Cuando se define `translate`, `Vary` incluye `Accept-Language`. Un error oculto llega solo con
su estado y su mensaje por defecto. Si falla, se mantienen los textos originales. En el formato
clásico, `detail` sustituye a `message`. Consulta las [traducciones](../guides/translations.md).

<a id="on-error"></a>
### `onError`

Recibe el valor original y `{ error, request, requestId }`. La respuesta no lo espera, y sus
fallos se ignoran. Los valores no se limpian: consulta los
[datos privados](../guides/logging.md#private-data).

<a id="request-id"></a>
### `requestId`

El valor debe tener entre 1 y 200 caracteres ASCII visibles. Cualquier otro valor, o una función
que falle, deja fuera el miembro. También se envía en los errores ocultos, y llega a `onError` y
a las funciones de formato. El cuerpo clásico no lo incluye.

En TypeScript, indica el tipo de petición de tu framework para leerla completa, como en
`errorHandler<Request>({ ... })`.
