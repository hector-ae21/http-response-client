---
title: Especificaciones de casos de uso
description: Los diez casos de uso de http-response-client, cada uno con sus flujos, sus reglas y su diagrama.
nav: Catálogo de especificaciones
---

Cada página especifica un caso de uso: quién lo inicia, qué tiene que cumplirse antes, cada paso y todas las formas en que puede terminar.

<a id="catalog"></a>
## Catálogo

| ID | Caso de uso | Actor principal | Objetivo |
| --- | --- | --- | --- |
| UC-001 | [`declareErrorCatalog()`](declare-error-catalog.md) | Desarrollador de la API | Declarar los errores de una aplicación una sola vez, para el servidor y sus clientes. |
| UC-002 | [`throwError()`](throw-error.md) | Desarrollador de la API | Describir una petición fallida con un estado, un mensaje y miembros opcionales. |
| UC-003 | [`answerError()`](answer-error.md) | Consumidor de la API | Recibir una sola respuesta documentada, lance lo que lance la aplicación. |
| UC-004 | [`mapLibraryError()`](map-library-error.md) | Desarrollador de la API | Dar un estado adecuado a los errores de un cliente de base de datos o de una biblioteca de esquemas. |
| UC-005 | [`translateError()`](translate-error.md) | Desarrollador de la API | Responder a cada error en un idioma que acepte el consumidor. |
| UC-006 | [`validateRequest()`](validate-request.md) | Desarrollador de la API | Obtener los datos tipados de la petición, o un error que enumera cada problema. |
| UC-007 | [`forwardError()`](forward-error.md) | Desarrollador de la API | Pasar un error de otro servicio al consumidor propio, sin sus partes privadas. |
| UC-008 | [`recoverError()`](recover-error.md) | Desarrollador del cliente | Convertir de nuevo una respuesta fallida en el error que lanzó el servidor. |
| UC-009 | [`describeErrorResponses()`](describe-error-responses.md) | Desarrollador de la API | Documentar las respuestas de error de una API en su documento OpenAPI. |
| UC-010 | [`testErrorResponse()`](test-error-response.md) | Desarrollador de la API | Comprobar en una prueba que una respuesta es el problema esperado. |

Dos casos de uso extienden `answerError()`, porque cambian una respuesta que existe sin ellos: `mapLibraryError()` y `translateError()`. `testErrorResponse()` incluye `recoverError()`, porque lee el error de la respuesta que comprueba.

<a id="how-to-read"></a>
## Cómo leer una especificación

| Apartado | Qué contiene |
| --- | --- |
| Información del caso de uso | El actor, el objetivo, las condiciones y las funciones que lo inician |
| Diagrama de la especificación | Los mismos flujos como estados, del primer turno a cada resultado |
| Flujo principal | Lo que hacen el actor y la biblioteca cuando nada va por otro camino |
| Flujos alternativos | Cada otra condición, el paso en el que aparece y cómo termina |
| Reglas de negocio | Las reglas que el caso de uso tiene que respetar |
