---
title: Actores y casos de uso
description: Los cuatro roles en torno a http-response-client y los diez casos de uso que responden a sus objetivos.
---

Un rol no es una persona. En un equipo pequeño, una sola persona puede tenerlos todos.

<a id="actors"></a>
## Actores

| Actor | Objetivo | Casos de uso |
| --- | --- | --- |
| Desarrollador de la API | Lanzar un error donde ocurre y que se envíe la respuesta adecuada | Todos menos UC-003 y UC-008 |
| Desarrollador del cliente | Saber qué error ha llegado, con sus datos tipados | [UC-008](use-cases/recover-error.md) |
| Consumidor de la API | Recibir una sola respuesta documentada, en un idioma que acepte. Es el programa que envía la petición | [UC-003](use-cases/answer-error.md) |
| Operador | Encontrar la causa de un fallo que la respuesta oculta | [UC-003](use-cases/answer-error.md) |

<a id="diagram"></a>
## Diagrama

![Diagrama de casos de uso: ocho del desarrollador de la API, uno del desarrollador del cliente, y el consumidor y el operador en la respuesta](../../../_assets/diagrams/use-cases-es.svg)

[Abrir el código PlantUML](../../../_assets/diagrams/sources/use-cases-es.puml)

El consumidor de la API inicia UC-003 con una petición, y el operador recibe su informe. Tres
relaciones conectan los casos de uso:

- `mapLibraryError()` y `translateError()` **extienden** `answerError()`. Son opciones de una
  respuesta que también existe sin ellas.
- `testErrorResponse()` **incluye** `recoverError()`. Siempre lee el error de la respuesta que
  comprueba.

`forwardError()` no incluye ningún otro caso de uso. Recibe un error que tu código ya tiene, y que
normalmente viene de `recoverError()`.

La biblioteca no tiene usuarios ni permisos. Quién puede provocar cada error lo decide el
control de acceso de tu aplicación.

Las [especificaciones](use-cases/index.md) describen cada caso de uso paso a paso.
