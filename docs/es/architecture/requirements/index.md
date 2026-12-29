---
title: Requisitos
description: Qué hace http-response-client, para quién y dónde se describe cada requisito.
nav: Introducción a los requisitos
---

Estas páginas dicen qué hace el paquete para las personas y los programas que lo usan, aparte de cómo está construido.

| Página | Pregunta que responde |
| --- | --- |
| [Visión y alcance](vision.md) | Qué problema resuelve y qué deja fuera |
| [Glosario](glossary.md) | Qué significa cada término |
| [Actores y casos de uso](actors-and-use-cases.md) | Quién hace qué con él |
| [Especificaciones de casos de uso](use-cases/index.md) | Qué ocurre en cada caso de uso, paso a paso |
| [Especificación complementaria](supplementary-specification.md) | Qué requisitos y reglas se cumplen en varios de ellos |

<a id="version"></a>
## Versión descrita

Describen la versión publicada `3.1.0`.

<a id="names"></a>
## Nombres e identificadores

| Forma | Significado |
| --- | --- |
| `UC-003` | Un caso de uso. Su nombre, como `answerError()`, es una etiqueta y no una función del paquete |
| `A1` | Un flujo alternativo de un caso de uso |
| `RF-001`, `RNF-001` | Un requisito funcional y un requisito de calidad |
| `RN-001` | Una regla de negocio |
| `client/ensureOk` | La exportación `ensureOk` de `http-response-client/client`. Un nombre sin ruta es una exportación de la raíz |
