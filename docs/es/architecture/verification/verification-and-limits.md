---
title: Verificación y límites
description: Qué pruebas de http-response-client cubren qué, cómo se comprueban otras versiones y qué no cubre ninguna prueba.
---

Las pruebas están en [`test`](https://github.com/hector-ae21/http-response-client/tree/v3.1.0/test). Usan el ejecutor de pruebas de Node.js y se ejecutan contra
el paquete compilado, no contra el código fuente.

<a id="what-each-group-covers"></a>
## Qué cubre cada grupo

| Grupo | Qué comprueba |
| --- | --- |
| [Núcleo](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/core.test.mjs), [errores](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/errors.test.mjs) y [catálogo](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/catalog.test.mjs) | Clases, opciones, conversión, reglas de exposición, formatos y cabeceras |
| [Cliente](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/client.test.mjs) | Cuerpos que se entienden, límites y cuerpos hostiles |
| [Contrato](https://github.com/hector-ae21/http-response-client/tree/v3.1.0/test/contract) | Los mismos casos en todos los adaptadores, por HTTP |
| Un fichero por cada adaptador, como [Express](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/express.test.mjs) | Lo que es particular de ese framework |
| [Validación](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/validation.test.mjs), [Prisma](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/prisma.test.mjs), [traducciones](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/i18n.test.mjs), [OpenAPI](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/openapi.test.mjs) y [pruebas](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/testing.test.mjs) | Cada herramienta |
| [De extremo a extremo](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/end-to-end.test.mjs) | Dos servicios y un cliente, con fetch y axios |
| [Paquete](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/package.test.mjs) | Instala el fichero empaquetado y comprueba `import`, `require`, las exportaciones y los tipos |
| [Empaquetado para navegador](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/bundle.test.mjs) | La raíz y `/client` se pueden empaquetar para un navegador sin ningún otro paquete |
| [Ejemplos](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/examples.test.mjs) | Los programas de la carpeta [`examples`](https://github.com/hector-ae21/http-response-client/tree/v3.1.0/examples) funcionan |

<a id="the-contract"></a>
## El contrato

Cada caso es una ruta que lanza algo y la respuesta que tiene que dar. Además, en todos los casos se
comprueba que:

- `onError` se llama exactamente una vez, con la petición;
- un texto secreto colocado en los errores ocultos no aparece en la respuesta;
- `content-length`, donde lo fija el adaptador, coincide con el cuerpo.

Dos casos no llegan al adaptador en hapi, y la prueba lo dice: un `Proxy` revocado y un error de otro
contexto global de JavaScript. Un adaptador que construye una respuesta nueva, como `/lambda`, no
tiene cabeceras previas que comprobar.

<a id="other-versions"></a>
## Otras versiones

Las pruebas principales usan las versiones de las dependencias de desarrollo. Una segunda batería,
[`npm run test:compat`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/compat/run.mjs), empaqueta el paquete, lo instala en una carpeta
temporal con [versiones exactas](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/compat/versions.json) de los demás y ejecuta allí las
mismas pruebas:

| Objetivo | Qué se ejecuta |
| --- | --- |
| Fastify 4, Koa 2 y h3 1 | Las pruebas del adaptador y su contrato |
| NestJS 10 y 11, sobre Express | Lo mismo, y una prueba con Jest y CommonJS |
| Prisma 6 y 7 | Errores reales de Prisma Client con SQLite. La versión 7, también con su adaptador de PostgreSQL y un servidor que no responde |

Las dos baterías se ejecutan en cada pull request. Las versiones admitidas están en
[Compatibilidad](../../releases/compatibility.md).

<a id="what-is-not-tested"></a>
## Qué no se prueba

| Sin cubrir | Qué hay en su lugar |
| --- | --- |
| AWS | Eventos con la estructura de API Gateway y de un balanceador de carga |
| Next.js y SvelteKit, en cada cambio | Se llama a sus manejadores con los objetos de la API fetch y con valores que tienen la estructura de sus errores. Se comprobaron a mano proyectos de Next.js 16 y de SvelteKit 2 y 3 |
| Nitro, en cada cambio | Las pruebas de h3, sobre el que está construido. Se comprobó a mano un proyecto de Nitro 2.14 |
| Bun | Elysia se prueba en Node.js |
| Un navegador real | El código se empaqueta para un navegador, pero no se ejecuta en uno |
| Sistemas distintos de Linux | Los flujos de trabajo se ejecutan en Ubuntu |
| La velocidad | Una prueba limita el tiempo de un `Accept-Language` hostil. [`scripts/benchmark.mjs`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/scripts/benchmark.mjs) mide cuánto tarda preparar y leer un error; ninguna prueba fija un límite |

Se mide la cobertura de las pruebas, pero no se exige un mínimo.

<a id="known-limits"></a>
## Límites conocidos

- **h3 1** sustituye un error que tiene causa por esa causa. Envuelve el manejador con `withErrors`
  para conservar el error. Consulta [h3](../../frameworks/h3.md).
- **Hono 4** solo da a su manejador de errores objetos `Error`. Si lanzas otra cosa, como un texto,
  es Hono quien rechaza la petición. Consulta [Hono](../../frameworks/hono.md).
- **Elysia** une con puntos la ruta de un problema de Standard Schema, así que una clave que contiene
  un punto se divide en el puntero. Consulta [Elysia](../../frameworks/elysia.md).
- **Un balanceador de carga sin cabeceras de varios valores** solo puede llevar una cookie por cada
  error: la última. Consulta [AWS Lambda](../../frameworks/aws-lambda.md).
- **`schemaErrors`** no puede saber de dónde vino un valor. Un esquema que falla con tus propios datos
  también da un 4xx. Usa `validate` para los datos de una petición.
- **Varias versiones en un proceso** se admiten desde la 2.1, gracias a la marca. Los errores de 1.x y
  2.0 se convierten, y solo conservan su estado, su nombre y su mensaje.

¿Has encontrado algo que no está aquí? Abre una
[issue](https://github.com/hector-ae21/http-response-client/issues). Si es una vulnerabilidad, sigue
[Seguridad](../../security/index.md).
