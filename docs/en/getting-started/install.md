---
title: Install
description: Add http-response-client to a Node.js project.
---

```console
npm install http-response-client
```

The package has no runtime dependencies. Install your framework as you always
do, for example `npm install express`. It is not installed for you.

## Requirements

- Node.js 20 or later on the server.
- The [client](../reference/client.md) uses only web APIs and also runs in
  browsers.
- NestJS only: `@nestjs/common` and `@nestjs/core` 10, 11 or 12, as optional peer
  dependencies.

Some adapters need a newer Node.js because of their framework. See
[compatibility](../releases/compatibility.md).

<a id="module-formats"></a>
## ES modules, CommonJS and TypeScript

The package ships both module formats, with type definitions for each. You do
not need an `@types` package.

```js title="server.mjs"
import { NotFound } from 'http-response-client';

console.log(new NotFound().status);
```

<!-- run -->

```js title="server.cjs"
const { NotFound } = require('http-response-client');

console.log(new NotFound().status);
```

In TypeScript, import as in ES modules.

```ts
import { NotFound, type HttpError } from 'http-response-client';

const error: HttpError = new NotFound();
```

There is no default export. Import each name you use.

## Entry points

The root has the error classes and the functions that work anywhere. Each
integration has its own subpath, so you only load what you import.

| Import from | For |
| --- | --- |
| `http-response-client` | Error classes, `createError`, `defineErrors`, `forward`, `toHttpError` |
| `http-response-client/client` | Reading error responses |
| `.../express`, `.../fastify`, `.../nest`, `.../hono`, `.../koa`, `.../hapi`, `.../h3`, `.../elysia`, `.../sveltekit`, `.../lambda` | [Framework](../frameworks/index.md) adapters |
| `.../fetch`, `.../node` | Fetch-style handlers, such as Next.js, and `node:http` |
| `.../validation` | [Schema validation](../guides/validation.md) |
| `.../prisma` | [Database errors](../guides/databases.md) |
| `.../i18n` | [Translations](../guides/translations.md) |
| `.../openapi` | [OpenAPI documents](../guides/openapi.md) |
| `.../testing` | [Tests](../guides/testing.md) |

The [entry points reference](../reference/entry-points.md) lists what each one
exports.

Next, [throw your first error](first-error.md).
