---
title: Next.js y fetch
description: Envuelve los route handlers de Next.js y otros manejadores fetch para que los errores sean respuestas.
---

`withErrors` envuelve un manejador que recibe una `Request` y siempre se resuelve en una
`Response`.

<a id="install"></a>
## Instalación

```console
npm install http-response-client
```

El punto de entrada `/fetch` solo usa `Request` y `Response`. No importa nada de Next.js.

<a id="application"></a>
## Una aplicación completa

En Next.js este archivo es `app/users/[id]/route.ts`:

```ts title="route.ts"
import { NotFound } from "http-response-client";
import { withErrors } from "http-response-client/fetch";

interface Context {
    params: Promise<{ id: string }>;
}

export const GET = withErrors(
    async (_request: Request, { params }: Context) => {
        const { id } = await params;
        throw new NotFound(`User ${id} does not exist`, { code: "USER_NOT_FOUND" });
    },
    { onError: (original) => console.error(original) },
);
```

Para ver la respuesta sin servidor, llama al manejador desde otro archivo:

<!-- run -->

```ts title="try.ts"
import { GET } from "./route.js";

const response = await GET(new Request("http://localhost/users/42"), {
    params: Promise.resolve({ id: "42" }),
});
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

No hay nada que registrar. Envuelve cada manejador que exportes.

<a id="not-found"></a>
## Rutas no encontradas

Next.js decide qué rutas existen. Lanza `NotFound` para un recurso que no existe, como arriba.

<a id="async-errors"></a>
## Errores asíncronos

El envoltorio espera al manejador, así que responde los errores lanzados antes o después de un
`await`. Lo que falla en un callback que no esperas, o mientras se envía un cuerpo en
streaming, no.

<a id="converted"></a>
## Qué convierte el adaptador

| Valor lanzado | Resultado |
| --- | --- |
| Una `Response` | Se devuelve tal cual |
| Errores del flujo de control de Next.js, como `redirect()` y `notFound()` | Se vuelven a lanzar, para que los gestione Next.js |
| Cualquier otra cosa | Se convierte como cualquier otro error |

La segunda fila cubre los errores con un `digest` que empieza por `NEXT_` y los del renderizado
dinámico.

<a id="error-response"></a>
## Sin un manejador que envolver

`errorResponse(error, options, request)` construye la `Response` de un error, por ejemplo
dentro de un `catch`, en un middleware o en otro servidor que hable `fetch`.

<a id="options"></a>
## Opciones

Las [opciones comunes](../reference/options.md). La `request` que reciben es el primer
argumento del manejador, así que un `NextRequest` conserva su tipo.

<a id="limits"></a>
## Límites

- El primer argumento del manejador debe ser una `Request`.
- Cada respuesta es nueva: las cabeceras que preparaste para la respuesta correcta no están en
  ella.
- Envuelve funciones a las que tú llamas, no páginas ni layouts.

<a id="versions"></a>
## Versiones probadas

Los manejadores de ruta de Next.js 16, en un proyecto compilado, y la `Request` y la `Response`
de Node.js. Las pruebas que se ejecutan con cada cambio del paquete no arrancan Next.js:
comprueban que los errores con sus digests se vuelven a lanzar.

Consulta también [frameworks](index.md) y el [reenvío entre servicios](../guides/forwarding.md).
