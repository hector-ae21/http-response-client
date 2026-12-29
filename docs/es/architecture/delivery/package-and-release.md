---
title: Paquete y publicación
description: Qué contiene el paquete de npm, cómo funcionan sus dos compilaciones y cómo se publica una versión.
---

<a id="entry-points"></a>
## Puntos de entrada

El paquete tiene una raíz y una subruta por cada componente público.

| Grupo | Puntos de entrada |
| --- | --- |
| Errores y preparación de la respuesta | Raíz |
| Cliente | `/client` |
| Adaptadores | `/express`, `/fastify`, `/nest`, `/hono`, `/fetch`, `/node`, `/koa`, `/hapi`, `/h3`, `/elysia`, `/sveltekit`, `/lambda` |
| Herramientas | `/validation`, `/prisma`, `/i18n`, `/openapi`, `/testing` |

No se puede importar nada más, aparte de `package.json`. Importar un punto de entrada no carga los
demás que no necesita. [Puntos de entrada](../../reference/entry-points.md) enumera lo que exporta
cada uno.

<a id="two-builds"></a>
## Dos compilaciones

TypeScript compila el mismo código dos veces:

| Compilación | Carpeta | La usa |
| --- | --- | --- |
| Módulos ES | `dist/esm` | `import` y los empaquetadores |
| CommonJS | `dist/cjs` | `require` |

- Cada compilación tiene sus propias declaraciones de tipos. `typesVersions` ayuda a encontrarlas a
  la antigua resolución `node10` de TypeScript.
- Un programa que usa `import` y `require` puede cargar las dos compilaciones, y entonces tiene dos
  copias de cada clase. `isHttpError` reconoce los errores de ambas. `instanceof` no. Consulta
  [la decisión](../decisions/index.md#brand-instead-of-instanceof).
- `sideEffects` es `false`, así que un empaquetador puede dejar fuera lo que no importas.
- El paquete contiene `dist`, el registro de cambios y la guía de migración, además de los ficheros
  que npm añade siempre, como la licencia. No contiene el código fuente ni las pruebas.

<a id="how-a-version-is-published"></a>
## Cómo se publica una versión

![Diagrama de componentes desde una pull request, por sus comprobaciones y la compilación de main, hasta npm y la etiqueta de Git](../../../_assets/diagrams/release-pipeline-es.svg)

[Abrir el código PlantUML](../../../_assets/diagrams/sources/release-pipeline-es.puml)

| Paso | Qué hace |
| --- | --- |
| Pull request: `test` | Ejecuta `npm run verify` en Node.js 20, 22 y 24 |
| Pull request: `compat` | Prueba el paquete con otras versiones de los frameworks y de Prisma |
| `main`: `build` | Vuelve a ejecutar `npm run verify`, pregunta a npm si la versión existe y, si no existe, la empaqueta |
| `main`: `publish` | Descarga ese fichero y lo publica con su procedencia. No tiene ninguna copia del repositorio |
| `main`: `tag` | Crea la etiqueta de Git de la versión, como `v3.1.0`, y su release en GitHub con las notas del changelog |

`npm run verify` comprueba el formato, los comentarios y los tipos, compila el paquete y ejecuta las
pruebas con cobertura.

El flujo de trabajo de `main` empieza cuando cambian `src`, `package.json` o `package-lock.json`, o a
mano. Si la versión ya está en npm, no publica nada ni crea ninguna etiqueta.

<a id="who-can-do-what"></a>
## Quién puede hacer qué

| Trabajo | Permiso |
| --- | --- |
| `build` | Leer el repositorio |
| `publish` | Pedir un token de identidad, que npm acepta en lugar de uno guardado |
| `tag` | Escribir en el repositorio |

El trabajo que instala las dependencias de desarrollo no puede publicar, y el que publica no las
instala. Los scripts de instalación están desactivados, y cada acción está fijada a un commit.

<a id="evidence"></a>
## Evidencia

- Flujos de trabajo: [`.github/workflows/ci.yml`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/.github/workflows/ci.yml),
  [`.github/workflows/ci-cd.yml`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/.github/workflows/ci-cd.yml)
- Compilación: [`package.json`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/package.json), [`tsconfig.json`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/tsconfig.json),
  [`tsconfig.cjs.json`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/tsconfig.cjs.json)
- [`test/package.test.mjs`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/package.test.mjs): "can be loaded with import", "can be
  loaded with require", "exports only the root, the subpaths and package.json"
- Versiones: [Versiones](../../releases/index.md) y el
  [registro de cambios](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/CHANGELOG.md)
