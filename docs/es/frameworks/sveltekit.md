---
title: SvelteKit
description: Envuelve los manejadores +server de SvelteKit para que sus errores sean documentos de problema.
---

`withErrors` envuelve un manejador de un archivo `+server.ts` y mantiene `redirect()`
funcionando.

<a id="install"></a>
## Instalación

```console
npm install http-response-client
```

El adaptador no importa nada de SvelteKit.

<a id="application"></a>
## Una aplicación completa

Pon este código en `src/routes/users/[id]/+server.ts`. En tu proyecto puedes tipar el evento
con los tipos `RequestHandler` que genera SvelteKit; aquí basta una interfaz pequeña.

```ts title="route.ts"
import { NotFound } from "http-response-client";
import { withErrors, type SvelteKitEventLike } from "http-response-client/sveltekit";

interface Event extends SvelteKitEventLike {
    params: { id: string };
}

export const GET = withErrors(
    async ({ params }: Event) => {
        throw new NotFound(`User ${params.id} does not exist`, { code: "USER_NOT_FOUND" });
    },
    { onError: (original) => console.error(original) },
);
```

Para ver la respuesta sin SvelteKit, llama al manejador desde otro archivo:

<!-- run -->

```ts title="try.ts"
import { GET } from "./route.js";

const url = new URL("http://localhost/users/42");
const response = await GET({ request: new Request(url), url, params: { id: "42" } });
console.log(response.status, response.headers.get("content-type"));
console.log(await response.text());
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

No hay nada que registrar. Envuelve cada manejador que exportes: `GET`, `POST` y los demás.

<a id="not-found"></a>
## Rutas no encontradas

SvelteKit responde él mismo las rutas desconocidas. Lanza `NotFound` para un recurso que no
existe.

<a id="async-errors"></a>
## Errores asíncronos

El envoltorio espera al manejador, así que responde los errores lanzados antes o después de un
`await`.

<a id="converted"></a>
## Qué convierte el adaptador

| Valor lanzado | Resultado |
| --- | --- |
| `redirect()` | Se vuelve a lanzar, para que SvelteKit redirija |
| Una `Response` | Se devuelve tal cual |
| `error(status, body)` | Problema con el mensaje como `detail`, el `code` y los demás miembros del cuerpo |
| Errores de SvelteKit con estado, como un cuerpo demasiado grande | Mismo estado y mensaje |

El mensaje de `error()` se oculta desde 500, como en cualquier otro error. Un objeto plano con
un `status`, como el resultado de otro cliente, no se toma por un valor de SvelteKit y se
convierte en un 500 oculto.

<a id="options"></a>
## Opciones

Las [opciones comunes](../reference/options.md). `context.request` es el evento de la petición.

<a id="limits"></a>
## Límites

- Solo los manejadores `+server`: las funciones `load`, las acciones de formulario y los hooks
  no están cubiertos.
- La respuesta de error es nueva. Las cabeceras puestas con `setHeaders` las aplica SvelteKit,
  así que el manejador no puede quitarlas. Pon las cabeceras de caché en la `Response` que
  devuelves.

<a id="versions"></a>
## Versiones probadas

SvelteKit 2 y 3, en un proyecto compilado. Las pruebas que se ejecutan con cada cambio del paquete
usan sustitutos del evento y de los valores de `redirect()` y `error()`.

Consulta también [frameworks](index.md) y [pruebas](../guides/testing.md).
