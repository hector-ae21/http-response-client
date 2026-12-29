---
title: UC-004 mapLibraryError()
description: "Especificación de mapLibraryError: dar un estado a los errores de una base de datos o de una biblioteca de esquemas."
---

<a id="use-case-information"></a>
## Información del caso de uso

| Atributo | Valor |
| --- | --- |
| Identificador | UC-004 |
| Actor principal | Desarrollador de la API |
| Objetivo | Dar un estado adecuado a los errores de un cliente de base de datos o de una biblioteca de esquemas. |
| Precondición | El mapeador se pasa a la opción `map` de un adaptador. |
| Postcondición de éxito | El error se responde con un estado y un código de aplicación, y no se envía nada de la base de datos. |
| Postcondición de fallo | El mapeador no reconoce el valor: [`answerError()`](answer-error.md) lo convierte como cualquier otro. |
| Puntos de entrada | `prisma/prismaErrors`, `validation/schemaErrors` |
| Requisito | [RF-004](../supplementary-specification.md#functional) |
| Extiende | [`answerError()`](answer-error.md) |

<a id="specification-diagram"></a>
## Diagrama de la especificación

![Diagrama de estados de mapLibraryError(): del primer turno a cada resultado, con sus 4 flujos alternativos](../../../../_assets/diagrams/uc-map-library-error-es.svg)

[Abrir el código PlantUML](../../../../_assets/diagrams/sources/uc-map-library-error-es.puml)

La línea gruesa es el flujo principal. Una línea discontinua acaba en un fallo o lleva a él.

<a id="main-flow"></a>
## Flujo principal

| Paso | Actor | http-response-client |
| --- | --- | --- |
| 1 | Añade `prismaErrors` o `schemaErrors` a la opción `map` | Lo guarda entre los mapeadores del manejador |
| 2 | Ejecuta código en el que la biblioteca lanza un error | Reconoce el error por su clase, su nombre y sus miembros |
| 3 | | Busca el estado y el código de aplicación del error |
| 4 | | Crea el error, con el original como causa, y sigue con la respuesta |

<a id="alternative-flows"></a>
## Flujos alternativos

| ID | Paso | Condición | Qué ocurre | Termina |
| --- | --- | --- | --- | --- |
| A1 | 2 | El valor no es un error de la biblioteca, o es un objeto simple | No devuelve nada, para que se aplique la siguiente conversión | Fallo |
| A2 | 3 | El código del cliente de base de datos no tiene correspondencia | No devuelve nada, lo que acaba en un 500 oculto | Fallo |
| A3 | 3 | La aplicación dio un error propio para ese código | Usa ese error | Éxito |
| A4 | 3 | El cliente de base de datos no puede arrancar | Usa 503 con el código `DATABASE_UNAVAILABLE`, sea cual sea su propio código, salvo que se aplique A3 | Sigue en el paso 4 |

<a id="business-rules"></a>
## Reglas de negocio

| ID | Regla |
| --- | --- |
| [RN-005](../supplementary-specification.md#business-rules) | Un valor que no se reconoce como error HTTP se responde con un 500 oculto. No basta con que tenga una propiedad de estado. |
| [RN-014](../supplementary-specification.md#business-rules) | Un error de validación es un 422, o un 400 cuando se pide. Enumera hasta 100 problemas por defecto, con textos de hasta 500 caracteres. |

<a id="prisma-statuses"></a>
## Estados de Prisma Client

| Códigos | Estado | Código de aplicación |
| --- | --- | --- |
| P2001, P2015, P2018, P2025 | 404 | `RECORD_NOT_FOUND` |
| P2002 | 409 | `UNIQUE_CONSTRAINT` |
| P2003 | 409 | `FOREIGN_KEY_CONSTRAINT` |
| P2014 | 409 | `RELATION_CONSTRAINT` |
| P2034 | 409 | `WRITE_CONFLICT` |
| P2000, P2006, P2011, P2012, P2019, P2020 | 400 | `INVALID_VALUE` |
| P1001, P1002, P1008, P1017, P2024, P2037 | 503 | `DATABASE_UNAVAILABLE` |

Fuente: [`src/prisma/index.ts:12`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/prisma/index.ts#L12).

<a id="references"></a>
## Referencias

- [Bases de datos](../../../guides/databases.md)
- [Validación](../../../guides/validation.md)
- [Realización](../../software/use-case-realizations.md#uc-004): el código que lo lleva a cabo
- [Pruebas](../../verification/traceability-matrix.md#uc-004): qué comprueba cada flujo
