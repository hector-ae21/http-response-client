---
title: UC-003 answerError()
description: "Especificación de answerError: responder a cualquier valor lanzado con una sola respuesta."
---

<a id="use-case-information"></a>
## Información del caso de uso

| Atributo | Valor |
| --- | --- |
| Identificador | UC-003 |
| Actor principal | Consumidor de la API. El operador recibe el informe |
| Objetivo | Recibir una sola respuesta documentada, lance lo que lance la aplicación. El operador recibe el valor original. |
| Precondición | El desarrollador de la API registró el adaptador del framework. Una ruta lanzó un valor, o ninguna ruta coincidió. |
| Postcondición de éxito | El consumidor tiene una respuesta con la parte pública del error. `onError` se llamó una vez con el valor original. |
| Postcondición de fallo | La respuesta ya había empezado: se informa del error, y el consumidor ve una conexión cortada. |
| Puntos de entrada | `*/errorHandler`, `*/notFoundHandler`, `*/withErrors`, `hapi/httpErrors`, `fetch/errorResponse`, `node/sendError`, `nest/HttpErrorFilter`, `nest/HttpErrorsModule`, `renderError`, `toHttpError`, `toProblem` |
| Requisito | [RF-003](../supplementary-specification.md#functional) |

`*/nombre` es la función de ese nombre en cada adaptador que la tiene.

<a id="specification-diagram"></a>
## Diagrama de la especificación

![Diagrama de estados de answerError(): del primer turno a cada resultado, con sus 8 flujos alternativos](../../../../_assets/diagrams/uc-answer-error-es.svg)

[Abrir el código PlantUML](../../../../_assets/diagrams/sources/uc-answer-error-es.puml)

La línea gruesa es el flujo principal. Una línea discontinua acaba en un fallo o lleva a él.

<a id="main-flow"></a>
## Flujo principal

| Paso | Actor | http-response-client |
| --- | --- | --- |
| 1 | Consumidor de la API: envía una petición que falla | Comprueba que la respuesta no ha empezado |
| 2 | | Convierte el valor en un error HTTP: primero la opción `map`, después la conversión del framework y por último la incluida |
| 3 | | Decide si el error está expuesto |
| 4 | | Construye el cuerpo en el formato elegido y las cabeceras que se pueden enviar sin riesgo |
| 5 | Operador: recibe el valor original y el error con el que se responde | Llama a `onError` sin esperarlo |
| 6 | Consumidor de la API: recibe la respuesta | Quita las cabeceras que ya no describen la respuesta y la escribe |

<a id="alternative-flows"></a>
## Flujos alternativos

| ID | Paso | Condición | Qué ocurre | Termina |
| --- | --- | --- | --- | --- |
| A1 | 2 | Nada reconoce el valor | Usa un 500 oculto con el valor como causa | Sigue en el paso 4 |
| A2 | 2 | El error se leyó de la respuesta de otro servicio | Usa un 502 oculto con el error como causa | Sigue en el paso 4 |
| A3 | 3 | El error no está expuesto | Usa el mensaje por defecto del estado, sin details, params ni extensions | Sigue en el paso 4 |
| A4 | 2 o 4 | Falla la opción `map`, la conversión o el formato | Usa un 500 oculto con el fallo como causa, en un formato incluido | Sigue en el paso 5 |
| A5 | 4 | El estado es 304 | Omite el cuerpo | Sigue en el paso 5 |
| A6 | 1 | La respuesta ya ha empezado | Informa del error. Express lo pasa al siguiente manejador; los adaptadores de Node.js, Fastify, Nest, Koa y h3 1 cortan una conexión sin terminar | Fallo |
| A7 | 1 | El valor es una respuesta o una redirección del framework | Lo deja al framework, o devuelve la respuesta que contiene | Fuera del caso de uso |
| A8 | 1 | Ninguna ruta coincide y `notFoundHandler` está registrado | Lanza un error 404 | Sigue en el paso 2 |

<a id="business-rules"></a>
## Reglas de negocio

| ID | Regla |
| --- | --- |
| [RN-002](../supplementary-specification.md#business-rules) | Un error está expuesto por defecto cuando su estado es inferior a 500. |
| [RN-004](../supplementary-specification.md#business-rules) | Un error oculto envía el mensaje por defecto de su estado, sin details, params ni extensions. Su código, tipo, título, instancia y cabeceras se envían siempre. |
| [RN-005](../supplementary-specification.md#business-rules) | Un valor que no se reconoce como error HTTP se responde con un 500 oculto. No basta con que tenga una propiedad de estado. |
| [RN-006](../supplementary-specification.md#business-rules) | Un error leído de otro servicio se responde con un 502 oculto, salvo que se reenvíe. |
| [RN-008](../supplementary-specification.md#business-rules) | No se envían las cabeceras que describen el cuerpo ni las que no son válidas. Una dirección de redirección se codifica. |
| [RN-009](../supplementary-specification.md#business-rules) | Una opción que falla nunca impide la respuesta. |
| [RN-010](../supplementary-specification.md#business-rules) | Una respuesta 304 no tiene cuerpo, y se documenta sin contenido. |
| [RN-015](../supplementary-specification.md#business-rules) | Un identificador de petición tiene de 1 a 200 caracteres ASCII visibles. Cualquier otro se omite. |

<a id="adapters"></a>
## Adaptadores

Cada adaptador convierte los errores de su framework, construye la respuesta con el mismo código y la escribe.

| Framework | Funciones públicas | Conversión propia | Código |
| --- | --- | --- | --- |
| Express | `errorHandler`, `notFoundHandler` | Ninguna | [`src/express/index.ts:22`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/express/index.ts#L22) |
| Fastify | `errorHandler`, `notFoundHandler` | Validación de esquemas, errores con código, JSON mal formado | [`src/fastify/convert.ts:29`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/fastify/convert.ts#L29) |
| NestJS | `HttpErrorFilter`, `HttpErrorsModule` | `HttpException`; sobre Fastify, también sus errores | [`src/nest/filter.ts:69`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/nest/filter.ts#L69) |
| Hono | `errorHandler`, `notFoundHandler` | `HTTPException` | [`src/hono/index.ts:60`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/hono/index.ts#L60) |
| Fetch y Next.js | `withErrors`, `errorResponse` | Ninguna | [`src/fetch/index.ts:29`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/fetch/index.ts#L29) |
| Node.js | `withErrors`, `sendError` | Ninguna | [`src/node/index.ts:18`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/node/index.ts#L18) |
| Koa | `errorHandler`, `notFoundHandler` | Ninguna | [`src/koa/index.ts:48`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/koa/index.ts#L48) |
| hapi | `errorHandler`, `httpErrors` | Validaciones fallidas | [`src/hapi/index.ts:116`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/hapi/index.ts#L116) |
| h3 | `errorHandler`, `withErrors` | `H3Error` y `HTTPError` | [`src/h3/index.ts:109`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/h3/index.ts#L109) |
| Elysia | `errorHandler` | Validación, análisis del cuerpo, cookies, rutas desconocidas, estado lanzado | [`src/elysia/index.ts:131`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/elysia/index.ts#L131) |
| SvelteKit | `withErrors` | La función `error` | [`src/sveltekit/index.ts:62`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/sveltekit/index.ts#L62) |
| AWS Lambda | `withErrors` | Ninguna; el resultado toma la estructura del evento | [`src/lambda/index.ts:63`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/lambda/index.ts#L63) |

<a id="references"></a>
## Referencias

- [Vida de un error](../../behavior/life-of-an-error.md)
- [Frameworks](../../../frameworks/index.md)
- [Opciones](../../../reference/options.md)
- [Realización](../../software/use-case-realizations.md#uc-003): el código que lo lleva a cabo
- [Pruebas](../../verification/traceability-matrix.md#uc-003): qué comprueba cada flujo
