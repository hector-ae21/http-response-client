---
title: Compatibilidad
description: Los entornos y versiones que admite el paquete.
---

<a id="runtimes"></a>
## Entornos

El paquete requiere Node.js 20 o posterior. Sus comprobaciones se ejecutan en Node.js 20, 22 y
24. No tiene dependencias en ejecución. Solo el punto de entrada `nest` importa otros paquetes al
ejecutarse: `@nestjs/common` y `@nestjs/core`, que son dependencias opcionales del mismo nivel
(`peerDependencies`).

El punto de entrada raíz y `/client` usan solo API web, así que también funcionan en
navegadores.

<a id="typescript"></a>
## Sistemas de módulos y TypeScript

El paquete funciona con `import` y con `require`, e incluye tipos para ambos. Sus pruebas
comprueban los tipos con estos valores de `moduleResolution`:

| `moduleResolution` | Nota |
| --- | --- |
| `nodenext` | Archivos ES modules y CommonJS. |
| `bundler` | |
| `node10` | Las rutas se declaran mediante `typesVersions`. |

## Frameworks

| Punto de entrada | Probado con |
| --- | --- |
| `/express` | Express 4 y 5 |
| `/fastify` | Fastify 4 y 5 |
| `/nest` | NestJS 10, 11 y 12 sobre Express; 12 sobre Fastify |
| `/hono` | Hono 4, y Hono 5 en Node.js 22.12 o posterior |
| `/fetch` | `Request` y `Response` de Node.js; manejadores de ruta de Next.js 16 |
| `/node` | `node:http` |
| `/koa` | Koa 2 y 3 |
| `/hapi` | hapi 21 |
| `/h3` | h3 1 y 2; h3 2 necesita Node.js 20.19 o posterior; Nitro 2.14 |
| `/elysia` | Elysia 1 en Node.js; Bun no está probado |
| `/sveltekit` | SvelteKit 2 y 3 |
| `/lambda` | Eventos de API Gateway 1.0 y 2.0 y de balanceadores de carga, no en el propio AWS |
| `/prisma` | Prisma Client 6 y 7 |

NestJS 12 solo publica ES modules. Para cargar `/nest` con `require` junto a él se necesita
Node.js 20.19 o posterior.

<a id="versioning"></a>
## Política de versiones

El proyecto sigue [Semantic Versioning](https://semver.org/):

- **Mayor**: cambios incompatibles en la API.
- **Menor**: funciones nuevas compatibles hacia atrás.
- **Parche**: correcciones de errores compatibles hacia atrás.

Consulta [seguridad](../security/index.md) para saber qué versiones reciben correcciones.
