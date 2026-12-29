---
title: Arquitectura
description: "Cómo está construido http-response-client: sus partes, el recorrido de un error, sus fronteras de confianza y las decisiones que lo explican."
nav: Introducción a la arquitectura
---

Estas páginas explican cómo http-response-client `3.x` convierte un valor lanzado en
una respuesta, y esa respuesta de nuevo en un error. Describen la versión `3.1.0` y se
han escrito a partir de su código y de sus pruebas. Los enlaces al código abren los
ficheros de esa versión.

No las necesitas para usar el paquete. Para empezar, lee
[Primer error](../getting-started/first-error.md).

<a id="where-to-start"></a>
## Por dónde empezar

| Si quieres | Lee |
| --- | --- |
| Decidir si el paquete te encaja | [Visión y alcance](requirements/vision.md) y después [Verificación y límites](verification/verification-and-limits.md) |
| Saber exactamente qué hace una función en cada caso | [Especificaciones de casos de uso](requirements/use-cases/index.md) |
| Revisar qué puede revelar una respuesta | [Vida de un error](behavior/life-of-an-error.md) y [Confianza y flujo de datos](trust/trust-and-data-flow.md) |
| Cambiar el código o escribir un adaptador | [Componentes](software/components.md), [Realizaciones de casos de uso](software/use-case-realizations.md) y [Decisiones](decisions/index.md) |
| Comprobar una afirmación | [Matriz de trazabilidad](verification/traceability-matrix.md) |
| Comprobar cómo llega una versión a npm | [Paquete y publicación](delivery/package-and-release.md) |

<a id="the-pages"></a>
## Las páginas

| Página | Propósito |
| --- | --- |
| [Requisitos](requirements/index.md) | Enumerar las páginas de requisitos y explicar sus identificadores. |
| [Visión y alcance](requirements/vision.md) | Exponer el problema, las funciones y lo que queda fuera. |
| [Glosario](requirements/glossary.md) | Definir cada término una sola vez. |
| [Actores y casos de uso](requirements/actors-and-use-cases.md) | Nombrar cada rol y las diez cosas que hacen. |
| [Especificaciones de casos de uso](requirements/use-cases/index.md) | Especificar cada caso de uso con sus flujos, sus reglas y su diagrama. |
| [Especificación complementaria](requirements/supplementary-specification.md) | Enumerar los requisitos y las reglas de negocio, con su evidencia. |
| [Componentes](software/components.md) | Explicar el trabajo de cada carpeta y las reglas entre ellas. |
| [Modelo de dominio](software/domain-model.md) | Definir el error, el catálogo, el documento y la respuesta remota. |
| [Realizaciones de casos de uso](software/use-case-realizations.md) | Mostrar qué funciones llevan a cabo cada caso de uso, y en qué orden. |
| [Vida de un error](behavior/life-of-an-error.md) | Seguir un valor lanzado hasta la respuesta y decidir qué se oculta. |
| [Recuperación en el cliente](behavior/recovery-on-the-client.md) | Seguir una respuesta hasta volver a ser un error, con sus límites. |
| [Confianza y flujo de datos](trust/trust-and-data-flow.md) | Decir qué cruza cada frontera y qué se comprueba en ella. |
| [Paquete y publicación](delivery/package-and-release.md) | Mostrar las dos compilaciones y el camino de una versión hasta npm. |
| [Decisiones](decisions/index.md) | Registrar qué se decidió, qué consecuencias tiene y la evidencia. |
| [Matriz de trazabilidad](verification/traceability-matrix.md) | Relacionar cada caso de uso con su código y sus pruebas. |
| [Verificación y límites](verification/verification-and-limits.md) | Decir qué pruebas cubren qué, y qué no cubre ninguna. |

<a id="properties-that-hold-everywhere"></a>
## Propiedades que se cumplen siempre

- Todos los adaptadores construyen su respuesta con la misma función,
  [`src/core/render.ts`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/render.ts).
- Un valor que no se reconoce como error HTTP se responde con un 500 que no dice nada
  de él.
- Los formatos incluidos nunca envían una pila ni una causa.
- Un error recibido de otro servicio se responde con un 502, salvo que tu código lo pase
  a `forward`.
- Una opción que falla no impide la respuesta.
- El paquete no hace peticiones de red, no guarda nada y no tiene dependencias en tiempo
  de ejecución.

<a id="diagrams"></a>
## Diagramas

Cada diagrama se dibuja a partir de un código PlantUML que se guarda con esta documentación, y la
página dice lo mismo en texto. En un teléfono, toca un diagrama para abrirlo a tamaño
completo.
