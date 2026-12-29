---
title: UC-008 recoverError()
description: "Especificación de recoverError: convertir una respuesta fallida en el error que lanzó el servidor."
---

<a id="use-case-information"></a>
## Información del caso de uso

| Atributo | Valor |
| --- | --- |
| Identificador | UC-008 |
| Actor principal | Desarrollador del cliente |
| Objetivo | Convertir de nuevo una respuesta fallida en el error que lanzó el servidor. |
| Precondición | Ha llegado una respuesta. Para `errorFromResponse`, su cuerpo ya se ha leído. |
| Postcondición de éxito | Un error de la clase del estado, con la respuesta en `remote`. `ensureOk` lo lanza; las otras funciones lo devuelven. |
| Postcondición de fallo | El cuerpo no dice nada: el error solo tiene su estado y el mensaje por defecto. |
| Puntos de entrada | `client/ensureOk`, `client/parseError`, `client/errorFromResponse`, `validation/validationIssues`, `isHttpError` |
| Requisito | [RF-008](../supplementary-specification.md#functional) |

<a id="specification-diagram"></a>
## Diagrama de la especificación

![Diagrama de estados de recoverError(): del primer turno a cada resultado, con sus 5 flujos alternativos](../../../../_assets/diagrams/uc-recover-error-es.svg)

[Abrir el código PlantUML](../../../../_assets/diagrams/sources/uc-recover-error-es.puml)

La línea gruesa es el flujo principal. Una línea discontinua acaba en un fallo o lleva a él.

<a id="main-flow"></a>
## Flujo principal

| Paso | Actor | http-response-client |
| --- | --- | --- |
| 1 | Da la respuesta | Comprueba que el estado es 400 o superior |
| 2 | | Lee el cuerpo hasta el límite |
| 3 | | Lee del cuerpo los miembros que conoce y comprueba el tipo de cada uno |
| 4 | | Crea el error según el estado de la respuesta, diga lo que diga el cuerpo, y guarda la respuesta con él |
| 5 | Reconoce el error con su catálogo, su clase o su estado | Compara el código, el estado y los params |

<a id="alternative-flows"></a>
## Flujos alternativos

| ID | Paso | Condición | Qué ocurre | Termina |
| --- | --- | --- | --- | --- |
| A1 | 1 | El estado es inferior a 400 | No da ningún error y deja el cuerpo sin leer | Éxito |
| A2 | 2 | El cuerpo supera el límite, 1 MiB por defecto | Lo corta, cancela el resto y no lo interpreta | Sigue en el paso 4 |
| A3 | 2 | El cuerpo ya se había leído, falla o tiene una estructura desconocida | Usa el mensaje por defecto del estado | Sigue en el paso 4 |
| A4 | 5 | El error enumera problemas de validación | `validationIssues` da los que tienen un texto y un puntero | Éxito |
| A5 | 4 | El estado es superior a 599 | Crea un `HttpError` oculto de estado 500, sin la clase de un estado; `remote` conserva el estado recibido | Sigue en el paso 5 |

<a id="business-rules"></a>
## Reglas de negocio

| ID | Regla |
| --- | --- |
| [RN-011](../supplementary-specification.md#business-rules) | Una factoría fija el código y el estado de sus errores, y reconoce un error por su código, su estado y sus params. |
| [RN-012](../supplementary-specification.md#business-rules) | El cliente toma el estado de la respuesta, nunca de su cuerpo. |
| [RN-013](../supplementary-specification.md#business-rules) | El cliente lee un cuerpo hasta un límite, 1 MiB por defecto. |
| [RN-016](../supplementary-specification.md#business-rules) | El cliente descarta los nombres que podrían alterar un prototipo y todo lo que esté anidado a más de 64 niveles. |

<a id="references"></a>
## Referencias

- [Recuperación en el cliente](../../behavior/recovery-on-the-client.md)
- [Cliente](../../../reference/client.md)
- [Realización](../../software/use-case-realizations.md#uc-008): el código que lo lleva a cabo
- [Pruebas](../../verification/traceability-matrix.md#uc-008): qué comprueba cada flujo
