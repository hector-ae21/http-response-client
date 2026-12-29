---
title: UC-002 throwError()
description: "Especificación de throwError: describir una petición fallida con un error."
---

<a id="use-case-information"></a>
## Información del caso de uso

| Atributo | Valor |
| --- | --- |
| Identificador | UC-002 |
| Actor principal | Desarrollador de la API |
| Objetivo | Describir una petición fallida con un estado, un mensaje y miembros opcionales. |
| Precondición | Una petición no se puede atender. |
| Postcondición de éxito | Un `HttpError` llega al manejador del framework. Consulta [`answerError()`](answer-error.md). |
| Postcondición de fallo | Ninguna: la construcción siempre da un error, corregido cuando sus valores no son válidos. |
| Puntos de entrada | `createError`, `HttpError` y una clase por cada estado, como `NotFound` |
| Requisito | [RF-002](../supplementary-specification.md#functional) |

<a id="specification-diagram"></a>
## Diagrama de la especificación

![Diagrama de estados de throwError(): del primer turno a cada resultado, con sus 4 flujos alternativos](../../../../_assets/diagrams/uc-throw-error-es.svg)

[Abrir el código PlantUML](../../../../_assets/diagrams/sources/uc-throw-error-es.puml)

La línea gruesa es el flujo principal. Una línea discontinua acaba en un fallo o lleva a él.

<a id="main-flow"></a>
## Flujo principal

| Paso | Actor | http-response-client |
| --- | --- | --- |
| 1 | Crea el error con una factoría del catálogo, la clase de un estado o un código de estado | Lee el mensaje y las opciones |
| 2 | | Fija el estado, el nombre, el mensaje, las cabeceras y si el error está expuesto |
| 3 | Lanza el error | Lo deja en manos de la aplicación |

<a id="alternative-flows"></a>
## Flujos alternativos

| ID | Paso | Condición | Qué ocurre | Termina |
| --- | --- | --- | --- | --- |
| A1 | 2 | El estado no es un entero de 300 a 599 | Usa 500 | Sigue en el paso 2 |
| A2 | 1 | Se pasa un Error en el lugar de las opciones o de los params | Lo conserva como causa y no lee nada más de él | Sigue en el paso 2 |
| A3 | 2 | La función de mensaje de una definición falla o no da un texto | Usa el mensaje por defecto del estado | Sigue en el paso 3 |
| A4 | 2 | El estado no tiene clase, como 306 | Crea un `HttpError` sin más | Sigue en el paso 3 |

<a id="business-rules"></a>
## Reglas de negocio

| ID | Regla |
| --- | --- |
| [RN-001](../supplementary-specification.md#business-rules) | El estado de un error es un entero de 300 a 599. Cualquier otro valor se convierte en 500, y se rechaza en un catálogo. |
| [RN-002](../supplementary-specification.md#business-rules) | Un error está expuesto por defecto cuando su estado es inferior a 500. |
| [RN-003](../supplementary-specification.md#business-rules) | Los errores de un catálogo están expuestos sea cual sea su estado, salvo que uno se cree con `expose: false`. |

<a id="references"></a>
## Referencias

- [Primer error](../../../getting-started/first-error.md)
- [Errores](../../../reference/errors.md)
- [Realización](../../software/use-case-realizations.md#uc-002): el código que lo lleva a cabo
- [Pruebas](../../verification/traceability-matrix.md#uc-002): qué comprueba cada flujo
