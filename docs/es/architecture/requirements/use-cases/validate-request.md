---
title: UC-006 validateRequest()
description: "Especificación de validateRequest: validar los datos de una petición y enumerar cada problema."
---

<a id="use-case-information"></a>
## Información del caso de uso

| Atributo | Valor |
| --- | --- |
| Identificador | UC-006 |
| Actor principal | Desarrollador de la API |
| Objetivo | Obtener los datos tipados de la petición, o un error que enumera cada problema. |
| Precondición | El desarrollador de la API tiene un esquema que sigue Standard Schema. |
| Postcondición de éxito | El valor tipado que da el esquema. |
| Postcondición de fallo | Un error 422, o 400 cuando se pide, que enumera cada problema con el lugar de su valor. |
| Puntos de entrada | `validation/validate`, `validation/validateSync`, `validation/validationError` |
| Requisito | [RF-006](../supplementary-specification.md#functional) |

<a id="specification-diagram"></a>
## Diagrama de la especificación

![Diagrama de estados de validateRequest(): del primer turno a cada resultado, con sus 5 flujos alternativos](../../../../_assets/diagrams/uc-validate-request-es.svg)

[Abrir el código PlantUML](../../../../_assets/diagrams/sources/uc-validate-request-es.puml)

La línea gruesa es el flujo principal. Una línea discontinua acaba en un fallo o lleva a él.

<a id="main-flow"></a>
## Flujo principal

| Paso | Actor | http-response-client |
| --- | --- | --- |
| 1 | Da un esquema y los datos de la petición | Ejecuta el esquema |
| 2 | Recibe el valor tipado | Devuelve el valor que da el esquema |

<a id="alternative-flows"></a>
## Flujos alternativos

| ID | Paso | Condición | Qué ocurre | Termina |
| --- | --- | --- | --- | --- |
| A1 | 1 | El esquema encuentra problemas | Lanza un error cuyo miembro `errors` enumera cada problema | Fallo |
| A2 | 1 | `validateSync` recibe un esquema asíncrono | Lanza un `TypeError` que nombra `validate` | Fallo |
| A3 | 1 | Hay más problemas que el máximo | Enumera los primeros, 100 por defecto | Sigue como A1 |
| A4 | 1 | El propio esquema falla | Deja que el fallo llegue a la aplicación | Fallo |
| A5 | 1 | La aplicación encuentra los problemas sin un esquema | Construye el mismo error con `validationError` | Sigue como A1 |

<a id="business-rules"></a>
## Reglas de negocio

| ID | Regla |
| --- | --- |
| [RN-014](../supplementary-specification.md#business-rules) | Un error de validación es un 422, o un 400 cuando se pide. Enumera hasta 100 problemas por defecto, con textos de hasta 500 caracteres. |

<a id="references"></a>
## Referencias

- [Validación](../../../guides/validation.md)
- [Realización](../../software/use-case-realizations.md#uc-006): el código que lo lleva a cabo
- [Pruebas](../../verification/traceability-matrix.md#uc-006): qué comprueba cada flujo
