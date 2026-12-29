---
title: Versiones
description: Las versiones que cubre esta documentación.
nav: Introducción a las versiones
---

Esta documentación cubre http-response-client 3.x.

| Versión | Fecha | Qué aporta |
| --- | --- | --- |
| 3.1.2 | 2026-12-29 | La documentación se trasladó a <https://docs.harrechea.dev/http-response-client/>, en inglés y español. Los enlaces del paquete apuntan allí. |
| 3.1.1 | 2026-12-29 | El paquete también se publica en [JSR](https://jsr.io/@hector-ae21/http-response-client), con todos los puntos de entrada menos `nest`. |
| 3.1.0 | 2026-12-28 | `LibraryErrorCode` incluye `VALIDATION`, el código de una validación fallida de Elysia. Un ejemplo nuevo registra errores sin las cabeceras ni el cuerpo de otro servicio. |
| 3.0.3 | 2026-12-28 | `errorResponses` documenta un 304 sin contenido y usa el mensaje por defecto del estado cuando falla la función de un mensaje. |
| 3.0.2 | 2026-12-27 | Los enlaces del README llevan a este sitio. |
| 3.0.1 | 2026-12-27 | `schemaErrors` lee los errores de ArkType 3. Un `Error` pasado como params de un error del catálogo es su `cause`. |
| 3.0.0 | 2026-12-27 | Sin dependencias en ejecución. Elimina la exportación por defecto, `errorCatcher`, `DefaultError` y otros restos de las primeras versiones. Cambia el nombre de los errores 418, 426 y 429. Un `Error` pasado como opciones pasa a ser la `cause`. La compilación está en `dist/esm` y `dist/cjs`. |

Para pasar de 2.x, sigue la [actualización](upgrading.md). Consulta la
[compatibilidad](compatibility.md) para ver los entornos admitidos.

El historial completo está en el
[registro de cambios](https://github.com/hector-ae21/http-response-client/blob/main/CHANGELOG.md).
Consulta también las [versiones publicadas](https://github.com/hector-ae21/http-response-client/releases)
y las [etiquetas](https://github.com/hector-ae21/http-response-client/tags) en GitHub.
