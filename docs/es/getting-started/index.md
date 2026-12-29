---
title: Primeros pasos
description: El recorrido desde instalar el paquete hasta leer un error en el cliente.
nav: Introducción
---

En tres pasos cortos, un servidor lanza un error tipado y el código que lo llama
atrapa ese mismo error.

| Paso | Qué harás |
| --- | --- |
| [Instalación](install.md) | Comprobar los requisitos y elegir las rutas de importación que necesitas. |
| [Primer error](first-error.md) | Lanzar una clase de error y ver la respuesta. Los errores desconocidos quedan ocultos. |
| [Primer cliente](first-client.md) | Compartir un catálogo y atrapar el error con su tipo, con `fetch` o axios. |

<a id="which-part"></a>
## ¿Qué parte necesitas?

| Tu situación | Empieza por |
| --- | --- |
| Tienes un servidor y quieres respuestas de error seguras | [Primer error](first-error.md) y después tu [framework](../frameworks/index.md) |
| Llamas a una API y quieres tratar sus errores | [Primer cliente](first-client.md) |
| Los dos lados son tuyos | [Primer cliente](first-client.md) y después el [catálogo de errores](../guides/error-catalog.md) |
| Ya usas 2.x | [Actualizar de 2.x a 3.0](../releases/upgrading.md) |

Para una tarea concreta, como validar o registrar errores, ve a las
[guías](../guides/index.md).
