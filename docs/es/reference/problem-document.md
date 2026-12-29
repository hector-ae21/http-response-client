---
title: Documento de problema
description: Los campos del cuerpo que describe un error.
---

Por defecto, un error se responde con un documento de problema de la
[RFC 9457](https://www.rfc-editor.org/rfc/rfc9457).

<!-- run -->

```ts
import assert from 'node:assert/strict';
import { NotFound, renderError } from 'http-response-client';

const error = new NotFound('User 42 does not exist', {
  code: 'USER_NOT_FOUND',
  extensions: { resource: 'user' },
});
const { status, headers, body } = renderError(error);

assert.equal(status, 404);
assert.equal(headers['content-type'], 'application/problem+json');
console.log(body);
```

El cuerpo que imprime es:

```json
{
  "type": "about:blank",
  "title": "Not Found",
  "status": 404,
  "detail": "User 42 does not exist",
  "code": "USER_NOT_FOUND",
  "resource": "user"
}
```

<a id="members"></a>
## Miembros

| Miembro | Se envía | Contenido |
| --- | --- | --- |
| `type` | Siempre | El `type` del error, o `about:blank`. |
| `title` | Cuando lo hay | El `title` del error, o la frase del estado. Un estado sin clase no tiene título por defecto. |
| `status` | Siempre | Código de estado. |
| `detail` | Siempre | El mensaje de un error expuesto; si no, el mensaje por defecto del estado. |
| `instance` | Si se define | La `instance` del error. |
| `code` | Si se define | Código de la aplicación. |
| `details` | Si se expone y se define | Los `details` del error. |
| `params` | Si se expone y se define | Los `params` del error. |
| `requestId` | Si la opción `requestId` da un valor válido | Identificador de la petición. Lo añaden los manejadores y `renderError`. |
| Extensiones | Si se expone | Cada entrada de `extensions`, en el primer nivel. |

Los errores de validación añaden una extensión `errors`, una lista de
`{ detail, pointer, in }`. Consulta la [validación](../guides/validation.md).

<a id="extensions"></a>
## Extensiones

- Una extensión no puede sustituir un miembro reservado. Los nombres reservados son `type`,
  `title`, `status`, `detail`, `instance`, `code`, `details`, `params` y `requestId`. Una
  extensión con uno de esos nombres se deja fuera.
- Un miembro que no se pueda serializar como JSON, como una función, un `BigInt` o un valor con
  un ciclo, se deja fuera.
- Las extensiones se envían solo cuando el error se expone.

<a id="headers"></a>
## Tipo de contenido y cabeceras

El tipo de contenido es `application/problem+json`. Una respuesta con estado 304 no tiene cuerpo
ni tipo de contenido.

Las cabeceras del error se añaden a la respuesta. Antes de escribirlas:

- Un nombre que no es un nombre de cabecera válido se descarta.
- Se ignoran `Content-Type`, `Content-Length`, `Content-Encoding`, `Trailer` y
  `Transfer-Encoding` del error.
- Un valor con caracteres de control, o con caracteres fuera de Latin-1, se descarta.
- `Location` se codifica con porcentajes, y se descarta si tiene un salto de línea o un carácter
  nulo.

Con `translate`, la respuesta lleva además `Vary: Accept-Language`, y `Content-Language` cuando
se aplica una traducción.

Un adaptador que responde sobre una respuesta que tu código ya estaba preparando quita las
cabeceras que corromperían el error: `Cache-Control`, `Content-Disposition`, `Content-Encoding`,
`Content-Language`, `Content-Length`, `Content-Range`, `ETag`, `Expires`, `Last-Modified`,
`Trailer` y `Transfer-Encoding`. Un `Cache-Control` con `no-store`, `no-cache` o `private` se
conserva. Un 304 conserva además `Cache-Control`, `ETag`, `Expires` y `Last-Modified`. Las
cabeceras del propio error se mantienen. Consulta las [páginas de
frameworks](../frameworks/index.md) para saber qué hace cada adaptador.

<a id="to-problem"></a>
## Obtener el documento sin una respuesta

`toProblem(error)` devuelve el documento, y `JSON.stringify(error)` da lo mismo. Ninguno añade
`requestId`. Describen el error tal como es, así que no los envíes para un error leído de otro
servicio. Consulta [crear y convertir](create-and-convert.md).

Para obtener un esquema de este documento, usa `problemSchema` de
[`http-response-client/openapi`](entry-points.md).
