---
title: AWS Lambda
description: Responde los errores de manejadores Lambda detrás de API Gateway o de un balanceador.
---

Envuelve un manejador asíncrono y lo que lance se devolverá con la forma de su evento.

<a id="install"></a>
## Instalación

```console
npm install http-response-client
```

El adaptador no necesita ningún paquete de AWS. Añade tú `@types/aws-lambda` si quieres sus
tipos.

<a id="application"></a>
## Una aplicación completa

Este es el archivo de tu manejador, por ejemplo `handler.ts`:

```ts title="handler.ts"
import { NotFound } from "http-response-client";
import { withErrors } from "http-response-client/lambda";

interface Event {
    version?: string;
    rawPath?: string;
    pathParameters?: { id?: string };
}

export const handler = withErrors(
    async (event: Event) => {
        const id = event.pathParameters?.id;
        throw new NotFound(`User ${id} does not exist`, { code: "USER_NOT_FOUND" });
    },
    { onError: (original) => console.error(original) },
);
```

Para ver el resultado en tu equipo, llámalo con un evento:

<!-- run -->

```ts title="try.ts"
import { handler } from "./handler.js";

const result = await handler({
    version: "2.0",
    rawPath: "/users/42",
    pathParameters: { id: "42" },
});
console.log(JSON.stringify(result, null, 2));
```

El resultado de un evento de HTTP API es:

```json
{
    "statusCode": 404,
    "body": "{\"type\":\"about:blank\",\"title\":\"Not Found\",\"status\":404,\"detail\":\"User 42 does not exist\",\"code\":\"USER_NOT_FOUND\"}",
    "isBase64Encoded": false,
    "headers": {
        "content-type": "application/problem+json"
    }
}
```

<a id="order"></a>
## Orden de registro

No hay nada que registrar. Exporta la función envuelta como manejador.

<a id="not-found"></a>
## Rutas no encontradas

La pasarela decide qué peticiones llegan a tu función. Para un recurso que no existe, lanza
`NotFound`; si una función enruta varias rutas, lánzalo en las que no sirves.

<a id="async-errors"></a>
## Errores asíncronos

El envoltorio espera al manejador. Se responde un rechazo o una excepción anterior a un
`await`. El trabajo que no esperas, no.

<a id="converted"></a>
## Qué convierte el adaptador

No hay framework, así que solo se aplica la
[conversión común](../reference/create-and-convert.md). El adaptador da al resultado la forma
del evento:

| Evento | Cabeceras |
| --- | --- |
| API Gateway REST (1.0) | `headers`, y `multiValueHeaders` para las repetidas |
| HTTP API y function URL (2.0) | `headers` y `cookies` |
| Application Load Balancer | `headers` |
| Balanceador con cabeceras multivalor | Solo `multiValueHeaders` |

<a id="options"></a>
## Opciones

Las [opciones comunes](../reference/options.md). `context.request` es el evento.

<a id="limits"></a>
## Límites

- Solo manejadores asíncronos; el estilo con callback no se admite.
- Un balanceador sin cabeceras multivalor solo transporta el último `set-cookie` de un error.
- Solo se convierte lo que lanza el manejador; los resultados correctos no se tocan.

<a id="versions"></a>
## Versiones probadas

Eventos de API Gateway 1.0 y 2.0 y de balanceador, simulados. Nada se prueba en el propio AWS.

Consulta también [pruebas](../guides/testing.md) y el [registro de errores](../guides/logging.md).
