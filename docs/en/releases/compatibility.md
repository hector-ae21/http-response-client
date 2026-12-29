---
title: Compatibility
description: The runtimes and versions that the package supports.
---

## Runtimes

The package requires Node.js 20 or later. Its checks run on Node.js 20, 22 and 24. It has no
runtime dependencies. Only the `nest` entry point imports other packages at run time:
`@nestjs/common` and `@nestjs/core`, which are optional peer dependencies.

The root entry point and `/client` use only web APIs, so they also run in browsers.

<a id="typescript"></a>
## Module systems and TypeScript

The package works with `import` and `require`, and ships types for both. Its tests type-check
with these values of `moduleResolution`:

| `moduleResolution` | Note |
| --- | --- |
| `nodenext` | ES modules and CommonJS files. |
| `bundler` | |
| `node10` | Subpaths are declared through `typesVersions`. |

## Frameworks

| Entry point | Tested with |
| --- | --- |
| `/express` | Express 4 and 5 |
| `/fastify` | Fastify 4 and 5 |
| `/nest` | NestJS 10, 11 and 12 on Express; 12 on Fastify |
| `/hono` | Hono 4, and Hono 5 on Node.js 22.12 or later |
| `/fetch` | Node.js `Request` and `Response`; Next.js 16 route handlers |
| `/node` | `node:http` |
| `/koa` | Koa 2 and 3 |
| `/hapi` | hapi 21 |
| `/h3` | h3 1 and 2; h3 2 needs Node.js 20.19 or later; Nitro 2.14 |
| `/elysia` | Elysia 1 on Node.js; Bun is not tested |
| `/sveltekit` | SvelteKit 2 and 3 |
| `/lambda` | API Gateway 1.0 and 2.0 and load balancer events, not on AWS itself |
| `/prisma` | Prisma Client 6 and 7 |

NestJS 12 ships only ES modules. To `require` `/nest` with it, Node.js 20.19 or later is needed.

## Versioning

The project follows [Semantic Versioning](https://semver.org/):

- **Major**: incompatible API changes.
- **Minor**: backward-compatible new features.
- **Patch**: backward-compatible bug fixes.

See [security](../security/index.md) for which versions get fixes.
