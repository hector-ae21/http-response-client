---
title: Formatos de respuesta
description: Elige la forma del cuerpo de una respuesta de error.
---

Mantén los documentos de problema por defecto, o envía la forma que tus clientes
ya leen. Se elige con la opción `format` de cualquier manejador.

| `format` | Tipo de contenido | Cuerpo |
| --- | --- | --- |
| `'problem'` (por defecto) | `application/problem+json` | Documento de problema de la RFC 9457 |
| `'classic'` | `application/json` | `{ "name": "...", "message": "..." }` |
| una función | `application/json` salvo que devuelva `contentType` | el tuyo |

Usa `problem` en las API nuevas: el [cliente](../getting-started/first-client.md)
lee de él `code`, `params` y los errores de validación. Usa `classic` para
conservar el cuerpo de versiones anteriores de esta librería. Usa una función para
cumplir un contrato que ya existe.

<a id="compare"></a>
## Compáralos

<!-- run -->

```ts title="main.ts"
import assert from 'node:assert/strict';
import { NotFound, renderError, type ErrorFormat } from 'http-response-client';

const error = new NotFound('User 42 does not exist', { code: 'USER_NOT_FOUND' });

const own: ErrorFormat = (error, { expose }) => ({
  body: { error: error.code ?? error.status, ...(expose && { reason: error.message }) },
});

for (const format of ['problem', 'classic', own] as const) {
  console.log(renderError(error, { format }).body);
}

assert.equal(renderError(error, { format: 'classic' }).headers['content-type'], 'application/json');
```

```text
{"type":"about:blank","title":"Not Found","status":404,"detail":"User 42 does not exist","code":"USER_NOT_FOUND"}
{"name":"NotFound","message":"User 42 does not exist"}
{"error":"USER_NOT_FOUND","reason":"User 42 does not exist"}
```

En una aplicación, pasa la misma opción al manejador, por ejemplo
`errorHandler({ format: 'classic' })`.

<a id="function"></a>
## Escribe una función de formato

La función recibe el error y `{ request, expose, requestId, translation }`, y
devuelve `{ body, contentType? }`. Un cuerpo de texto se envía tal cual; todo lo
demás se serializa como JSON.

> [!WARNING]
> **Atención**
>
> Una función de formato recibe el error completo, incluido el mensaje oculto.
> Comprueba `expose` antes de enviar `message`, `details` o `params`.

Tiene que ser síncrona. Si falla, la respuesta es un 500 genérico.

<a id="watch-out"></a>
## Ten cuidado

- `classic` no envía `code`, `params`, `errors` ni `requestId`.
- Un 304 no tiene cuerpo en ningún formato.
- `expose` en el manejador cambia lo que se oculta, en todos los formatos.

Relacionado: [referencia del documento de problema](../reference/problem-document.md),
[reglas de exposición](../reference/exposing-rules.md),
[traducciones](translations.md).
