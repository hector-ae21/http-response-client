---
title: Crear y convertir
description: Funciones que crean errores y convierten otros valores en ellos.
---

Todas estas funciones las exporta `http-response-client`.

<a id="create-error"></a>
## `createError`

```text
createError(status: number, message?: string, options?: HttpErrorOptions): HttpError
createError(status: number, options?: HttpErrorInit): HttpError
```

Devuelve una instancia de la clase del estado. Si no hay clase, devuelve un `HttpError`. Un
estado fuera del rango de 300 a 599 pasa a ser 500.

<!-- run -->

```ts
import assert from 'node:assert/strict';
import { Conflict, createError } from 'http-response-client';

assert.ok(createError(409, 'Email already registered') instanceof Conflict);
assert.equal(createError(499, { name: 'ClientClosedRequest' }).status, 499);
assert.equal(createError(42).status, 500);
```

<a id="is-http-error"></a>
## `isHttpError`

`isHttpError(value)` devuelve `true` para un error de esta librería, incluido uno creado por
otra copia del paquete. Nunca lanza.

<a id="to-http-error"></a>
## `toHttpError`

`toHttpError(value)` convierte cualquier valor lanzado en un `HttpError`. Nunca lanza.

| Valor lanzado | Resultado |
| --- | --- |
| Error de esta librería | El mismo objeto. |
| Error leído de otro servicio, con `remote` | `BadGateway` oculto con él como `cause`. |
| Error de una versión anterior de esta librería, con `toObject()` | Error con el mismo estado, nombre y mensaje. |
| Error de `http-errors`: un `Error` real con un `expose` booleano y un estado de 400 a 599 | Mismo estado, mensaje, `expose` y cabeceras. `code` se mantiene cuando se expone. |
| Error de Boom: un `Error` real con `isBoom` y un estado de 400 a 599 | Mismo estado y cabeceras. Por debajo de 500 el mensaje es el del contenido; a partir de 500, el del error. |
| Error de Boom con `data.isResponseError`, como los de Wreck | `BadGateway` oculto, sin sus cabeceras. |
| `URIError` con `status` 400 | `BadRequest`. |
| Cualquier otro `Error` | `InternalServerError` oculto con el mismo mensaje y el error como `cause`. |
| Cualquier otra cosa | `InternalServerError` oculto con el valor como `cause`. |

Una propiedad `status` o `statusCode` por sí sola no es de fiar. Un objeto simple con los
miembros de un error de `http-errors` o de Boom, como un JSON analizado, es un 500 oculto. Los
adaptadores convierten además los errores de su framework. Consulta las
[páginas de frameworks](../frameworks/index.md).

<!-- run -->

```ts
import assert from 'node:assert/strict';
import { toHttpError } from 'http-response-client';

const unknown = toHttpError(new Error('connection refused'));

assert.equal(unknown.status, 500);
assert.equal(unknown.expose, false);
assert.equal(toHttpError({ status: 404 }).status, 500);
```

<a id="to-problem"></a>
## `toProblem`

```text
toProblem(error: HttpError, options?: { expose?: boolean }): ProblemDocument
```

Devuelve el [documento de problema](problem-document.md) de un error. `options.expose` cambia la
regla del error.

<a id="render-error"></a>
## `renderError`

```text
renderError(value: unknown, options?: ErrorHandlerOptions, context?: { request? }): RenderedError
```

Construye la respuesta de un valor lanzado, igual que hacen todos los adaptadores. Devuelve
`status`, `headers`, `body` (una cadena, o `null`) y `error`. Nunca lanza: un `map` o un
`format` que falle da un 500 genérico. Úsala para responder desde un servidor sin adaptador.
Consulta las [opciones del manejador](options.md).

<!-- run -->

```ts
import assert from 'node:assert/strict';
import { renderError } from 'http-response-client';

const { status, headers, body } = renderError(new Error('database down'));

assert.equal(status, 500);
assert.equal(headers['content-type'], 'application/problem+json');
assert.ok(!body?.includes('database down'));
```

<a id="define-errors"></a>
## `defineErrors`

```text
defineErrors(definitions, options?: { type?: string | ((code: string) => string) })
```

Declara una sola vez los errores de tu aplicación, para el servidor y el cliente. Cada código
pasa a ser una función que crea un error de la clase de su estado. Consulta la
[guía del catálogo de errores](../guides/error-catalog.md).

| Miembro de una definición | Obligatorio | Efecto |
| --- | --- | --- |
| `status` | Sí | Entero de 300 a 599. |
| `message` | Sí | Una cadena, o una función de un objeto de parámetros. |
| `title` | No | Título del problema. |
| `type` | No | URI del tipo de problema. Prevalece sobre la opción `type`. |
| `headers` | No | Cabeceras de la respuesta. |
| `params` | No | Guarda de tipo de los parámetros, que aplica `is`. |

- Llama a `errors.CODE(params, options)`, o a `errors.CODE(options)` cuando la definición no
  tiene parámetros. Las opciones son las de cualquier error, salvo `code` y `params`.
- Los errores de un catálogo se exponen sea cual sea su estado. Pasa `{ expose: false }` para
  ocultar uno.
- Una definición no válida lanza un `TypeError`. Una función de mensaje que lanza, o que no
  devuelve una cadena, da el mensaje por defecto del estado. Su parámetro no puede tener valor
  por defecto.
- Cada entrada tiene `code`, `status`, `definition` e `is(value)`. `is` compara por código y
  estado, y comprueba que `params` sea un objeto, y que pase la guarda, cuando la definición
  recibe parámetros.

<!-- run -->

```ts
import assert from 'node:assert/strict';
import { NotFound, defineErrors } from 'http-response-client';

const errors = defineErrors({
  USER_NOT_FOUND: {
    status: 404,
    message: ({ id }: { id: string }) => `User ${id} does not exist`,
  },
});
const error = errors.USER_NOT_FOUND({ id: '42' });

assert.ok(error instanceof NotFound);
assert.equal(error.message, 'User 42 does not exist');
assert.ok(errors.USER_NOT_FOUND.is(error));
```

## `forward`

```text
forward(error: unknown, options?: { only?: (CatalogEntry | string | number)[] }): HttpError
```

Decide que el error de otro servicio es la respuesta para quien te llama. La exportan
`http-response-client` y `http-response-client/client`. Consulta el
[reenvío entre servicios](../guides/forwarding.md).

- Un error 4xx con `remote` se copia sin `remote`. De las cabeceras del otro servicio solo se
  conserva `Retry-After`.
- `only` limita lo que se reenvía a las entradas de catálogo, códigos y estados de la lista. Sin
  ella, se reenvía cualquier 4xx salvo 401 y 407, con su mensaje y sus detalles.
- 401 y 407 solo se reenvían si están en la lista, porque las credenciales que fallaron son las
  tuyas.
- Todo lo demás, incluidos los 5xx, pasa a ser un 502 oculto.
- Un valor sin `remote` se convierte como lo hace `toHttpError`.
