---
title: Especificación complementaria
description: Los requisitos, los atributos de calidad y las reglas de negocio de http-response-client, cada uno con su evidencia.
---

Las [especificaciones de casos de uso](use-cases/index.md) dicen qué ocurre en cada caso. Esta página reúne lo que se cumple en varios. Describe la versión `3.1.0`.

<a id="functional"></a>
## Requisitos funcionales

| ID | Requisito | Caso de uso |
| --- | --- | --- |
| RF-001 | Declarar los errores de una aplicación una sola vez, y rechazar una definición que no sea válida | [UC-001](use-cases/declare-error-catalog.md) |
| RF-002 | Crear un error por código de catálogo, por clase o por estado | [UC-002](use-cases/throw-error.md) |
| RF-003 | Responder a cualquier valor lanzado con una sola respuesta, igual en todos los frameworks | [UC-003](use-cases/answer-error.md) |
| RF-004 | Dar un estado y un código a los errores de Prisma Client y de las bibliotecas de esquemas | [UC-004](use-cases/map-library-error.md) |
| RF-005 | Responder en un idioma que acepte el consumidor | [UC-005](use-cases/translate-error.md) |
| RF-006 | Validar los datos de una petición y enumerar cada problema | [UC-006](use-cases/validate-request.md) |
| RF-007 | Pasar un error de otro servicio, sin sus partes privadas | [UC-007](use-cases/forward-error.md) |
| RF-008 | Leer un error de una respuesta, con la clase y el código que lanzó el servidor | [UC-008](use-cases/recover-error.md) |
| RF-009 | Describir los errores de un catálogo para OpenAPI 3.0 y 3.1 | [UC-009](use-cases/describe-error-responses.md) |
| RF-010 | Comprobar en cualquier framework de pruebas que una respuesta es el problema esperado | [UC-010](use-cases/test-error-response.md) |

<a id="quality"></a>
## Requisitos de calidad

| ID | Atributo | Requisito | Medida y evidencia |
| --- | --- | --- | --- |
| RNF-001 | Portabilidad | Funciona en Node.js 20 o posterior | [`package.json:68`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/package.json#L68); la integración continua ejecuta Node.js 20, 22 y 24 ([`.github/workflows/ci.yml:16`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/.github/workflows/ci.yml#L16)) |
| RNF-002 | Portabilidad | La raíz y el cliente funcionan sin módulos de Node.js | 0 importaciones de módulos de Node.js, [`test/core.test.mjs:686`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/core.test.mjs#L686) |
| RNF-003 | Mantenibilidad | No instala ninguna dependencia propia | 0 dependencias en tiempo de ejecución, [`test/package.test.mjs:420`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/package.test.mjs#L420) |
| RNF-004 | Fiabilidad | Preparar la respuesta de un error nunca lanza otro | 0 excepciones con valores hostiles, [`test/core.test.mjs:578`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/core.test.mjs#L578) |
| RNF-005 | Seguridad | Un error oculto no revela nada de su valor | 0 apariciones de una marca en todos los casos del contrato, [`test/contract/run.mjs:44`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/contract/run.mjs#L44) |
| RNF-006 | Seguridad | Una respuesta de otro servicio no puede agotar al cliente | 1 MiB leído por defecto, [`test/client.test.mjs:205`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/client.test.mjs#L205) |
| RNF-007 | Compatibilidad | Funciona con `import` y con `require` | 2 compilaciones, que cargan [`test/package.test.mjs:354`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/package.test.mjs#L354) y [`test/package.test.mjs:371`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/package.test.mjs#L371) |
| RNF-008 | Rendimiento | Tiempo añadido a una petición | Sin objetivo. Una ejecución de [`scripts/benchmark.mjs`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/scripts/benchmark.mjs) con Node.js 24.14.0: preparar, mediana 1,1 µs y p95 1,2 µs; leer, mediana 22,0 µs y p95 30,9 µs. Estas cifras son de una ejecución, y variaron hasta unos 2 µs (preparar) y 42 µs (leer) según la carga de la máquina |

<a id="business-rules"></a>
## Reglas de negocio

| ID | Regla | Casos de uso | Código |
| --- | --- | --- | --- |
| RN-001 | El estado de un error es un entero de 300 a 599. Cualquier otro valor se convierte en 500, y se rechaza en un catálogo. | [UC-001](use-cases/declare-error-catalog.md), [UC-002](use-cases/throw-error.md) | [`src/core/http-error.ts:44`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/http-error.ts#L44), [`src/core/http-error.ts:105`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/http-error.ts#L105), [`src/core/catalog.ts:18`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/catalog.ts#L18) |
| RN-002 | Un error está expuesto por defecto cuando su estado es inferior a 500. | [UC-002](use-cases/throw-error.md), [UC-003](use-cases/answer-error.md) | [`src/core/http-error.ts:110`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/http-error.ts#L110) |
| RN-003 | Los errores de un catálogo están expuestos sea cual sea su estado, salvo que uno se cree con `expose: false`. | [UC-001](use-cases/declare-error-catalog.md), [UC-002](use-cases/throw-error.md) | [`src/core/catalog.ts:58`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/catalog.ts#L58) |
| RN-004 | Un error oculto envía el mensaje por defecto de su estado, sin details, params ni extensions. Su código, tipo, título, instancia y cabeceras se envían siempre. | [UC-003](use-cases/answer-error.md), [UC-005](use-cases/translate-error.md) | [`src/core/problem.ts:35`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/problem.ts#L35) |
| RN-005 | Un valor que no se reconoce como error HTTP se responde con un 500 oculto. No basta con que tenga una propiedad de estado. | [UC-003](use-cases/answer-error.md), [UC-004](use-cases/map-library-error.md) | [`src/core/to-http-error.ts:78`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/to-http-error.ts#L78) |
| RN-006 | Un error leído de otro servicio se responde con un 502 oculto, salvo que se reenvíe. | [UC-003](use-cases/answer-error.md), [UC-007](use-cases/forward-error.md) | [`src/core/to-http-error.ts:81`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/to-http-error.ts#L81) |
| RN-007 | Solo se reenvían los errores 4xx; 401 y 407, únicamente si están en la lista. De las cabeceras recibidas solo se conserva el tiempo de espera. | [UC-007](use-cases/forward-error.md) | [`src/core/forward.ts:30`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/forward.ts#L30), [`src/core/forward.ts:45`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/forward.ts#L45) |
| RN-008 | No se envían las cabeceras que describen el cuerpo ni las que no son válidas. Una dirección de redirección se codifica. | [UC-003](use-cases/answer-error.md) | [`src/core/headers.ts:128`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/headers.ts#L128) |
| RN-009 | Una opción que falla nunca impide la respuesta. | [UC-003](use-cases/answer-error.md), [UC-005](use-cases/translate-error.md) | [`src/core/render.ts:58`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/render.ts#L58), [`src/core/render.ts:72`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/render.ts#L72), [`src/core/render.ts:87`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/render.ts#L87), [`src/core/render.ts:138`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/render.ts#L138), [`src/core/render.ts:223`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/render.ts#L223) |
| RN-010 | Una respuesta 304 no tiene cuerpo, y se documenta sin contenido. | [UC-003](use-cases/answer-error.md), [UC-009](use-cases/describe-error-responses.md) | [`src/core/definitions.ts:15`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/definitions.ts#L15), [`src/core/render.ts:154`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/render.ts#L154), [`src/openapi/index.ts:85`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/openapi/index.ts#L85) |
| RN-011 | Una factoría fija el código y el estado de sus errores, y reconoce un error por su código, su estado y sus params. | [UC-001](use-cases/declare-error-catalog.md), [UC-008](use-cases/recover-error.md), [UC-009](use-cases/describe-error-responses.md), [UC-010](use-cases/test-error-response.md) | [`src/core/catalog.ts:46`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/catalog.ts#L46), [`src/core/catalog.ts:69`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/catalog.ts#L69) |
| RN-012 | El cliente toma el estado de la respuesta, nunca de su cuerpo. | [UC-008](use-cases/recover-error.md), [UC-010](use-cases/test-error-response.md) | [`src/client/index.ts:28`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/client/index.ts#L28) |
| RN-013 | El cliente lee un cuerpo hasta un límite, 1 MiB por defecto. | [UC-008](use-cases/recover-error.md) | [`src/client/index.ts:13`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/client/index.ts#L13) |
| RN-014 | Un error de validación es un 422, o un 400 cuando se pide. Enumera hasta 100 problemas por defecto, con textos de hasta 500 caracteres. | [UC-004](use-cases/map-library-error.md), [UC-006](use-cases/validate-request.md) | [`src/validation/error.ts:36`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/validation/error.ts#L36), [`src/core/validation-issue.ts:4`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/validation-issue.ts#L4) |
| RN-015 | Un identificador de petición tiene de 1 a 200 caracteres ASCII visibles. Cualquier otro se omite. | [UC-003](use-cases/answer-error.md) | [`src/core/request-id.ts:1`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/request-id.ts#L1) |
| RN-016 | El cliente descarta los nombres que podrían alterar un prototipo y todo lo que esté anidado a más de 64 niveles. | [UC-008](use-cases/recover-error.md) | [`src/client/parse.ts:5`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/client/parse.ts#L5) |
