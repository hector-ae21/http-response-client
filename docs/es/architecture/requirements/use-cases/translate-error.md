---
title: UC-005 translateError()
description: "Especificación de translateError: responder a un error en un idioma que acepte el consumidor."
---

<a id="use-case-information"></a>
## Información del caso de uso

| Atributo | Valor |
| --- | --- |
| Identificador | UC-005 |
| Actor principal | Desarrollador de la API |
| Objetivo | Responder a cada error en un idioma que acepte el consumidor. |
| Precondición | La aplicación tiene los textos de sus errores en más de un idioma. |
| Postcondición de éxito | El detalle o el título está en uno de los idiomas disponibles, y la respuesta nombra ese idioma. |
| Postcondición de fallo | La respuesta conserva los textos originales. |
| Puntos de entrada | `i18n/translator` |
| Requisito | [RF-005](../supplementary-specification.md#functional) |
| Extiende | [`answerError()`](answer-error.md) |

<a id="specification-diagram"></a>
## Diagrama de la especificación

![Diagrama de estados de translateError(): del primer turno a cada resultado, con sus 4 flujos alternativos](../../../../_assets/diagrams/uc-translate-error-es.svg)

[Abrir el código PlantUML](../../../../_assets/diagrams/sources/uc-translate-error-es.puml)

La línea gruesa es el flujo principal. Una línea discontinua acaba en un fallo o lleva a él.

<a id="main-flow"></a>
## Flujo principal

| Paso | Actor | http-response-client |
| --- | --- | --- |
| 1 | Da los textos de cada idioma, y uno de reserva, a la opción `translate` | Los guarda para cada error que responde |
| 2 | | Cuando una petición falla, elige el idioma disponible que prefiere el consumidor |
| 3 | | Busca los textos por código de aplicación y después por estado |
| 4 | | Pone los textos y su idioma en la respuesta, e indica que varía según los idiomas aceptados |

<a id="alternative-flows"></a>
## Flujos alternativos

| ID | Paso | Condición | Qué ocurre | Termina |
| --- | --- | --- | --- | --- |
| A1 | 2 | No se acepta ninguno de los idiomas disponibles | Usa el idioma de reserva | Sigue en el paso 3 |
| A2 | 3 | Ni el idioma elegido ni el de reserva tienen un texto | Conserva los textos originales | Fallo |
| A3 | 3 | La función de un texto falla | Omite ese texto y prueba el siguiente | Sigue en el paso 3 |
| A4 | 3 | El error está oculto | Busca los textos solo por estado, sin params | Sigue en el paso 4 |

<a id="business-rules"></a>
## Reglas de negocio

| ID | Regla |
| --- | --- |
| [RN-004](../supplementary-specification.md#business-rules) | Un error oculto envía el mensaje por defecto de su estado, sin details, params ni extensions. Su código, tipo, título, instancia y cabeceras se envían siempre. |
| [RN-009](../supplementary-specification.md#business-rules) | Una opción que falla nunca impide la respuesta. |

<a id="references"></a>
## Referencias

- [Traducciones](../../../guides/translations.md)
- [Realización](../../software/use-case-realizations.md#uc-005): el código que lo lleva a cabo
- [Pruebas](../../verification/traceability-matrix.md#uc-005): qué comprueba cada flujo
