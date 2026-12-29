---
title: Components
description: What each folder of http-response-client is responsible for, and the dependency rules between them.
---

Each folder of [`src`](https://github.com/hector-ae21/http-response-client/tree/v3.1.0/src) is one component. All of them except `core` and `types`
are also an entry point of the package, with the same name.

![Component diagram where every adapter and every tool depends on core, some adapters share the node and fetch components, and testing uses client](../../../_assets/diagrams/components.svg)

[Open the PlantUML source](../../../_assets/diagrams/sources/components.puml)

All the adapters, the client and the tools depend on `core`. The adapters `express`,
`fastify`, `nest` and `h3` share code of `node`. The adapters `hono`, `elysia`,
`sveltekit` and `h3` share code of `fetch`. `nest` also uses `fastify`, because Nest can
run on it, and `testing` uses `client`.

## What each one does

| Component | Responsibility | Uses, besides `core` |
| --- | --- | --- |
| [`core`](https://github.com/hector-ae21/http-response-client/tree/v3.1.0/src/core) | Error classes, catalog, conversion of thrown values, problem document and rendering | |
| [`client`](https://github.com/hector-ae21/http-response-client/tree/v3.1.0/src/client) | Read a response with limits and build its error | |
| [`node`](https://github.com/hector-ae21/http-response-client/tree/v3.1.0/src/node) | Wrap a `node:http` listener, and write a rendered error on a Node.js response | |
| [`fetch`](https://github.com/hector-ae21/http-response-client/tree/v3.1.0/src/fetch) | Wrap a fetch handler, and turn a rendered error into headers of the fetch API | |
| [`express`](https://github.com/hector-ae21/http-response-client/tree/v3.1.0/src/express) | Error middleware | `node` |
| [`fastify`](https://github.com/hector-ae21/http-response-client/tree/v3.1.0/src/fastify) | Error handler, and conversion of the errors of Fastify | `node` |
| [`nest`](https://github.com/hector-ae21/http-response-client/tree/v3.1.0/src/nest) | Exception filter and module, and conversion of `HttpException` | `node`, `fastify` |
| [`hono`](https://github.com/hector-ae21/http-response-client/tree/v3.1.0/src/hono) | Error handler, and conversion of `HTTPException` | `fetch` |
| [`elysia`](https://github.com/hector-ae21/http-response-client/tree/v3.1.0/src/elysia) | Error hook, and conversion of the errors of Elysia | `fetch` |
| [`sveltekit`](https://github.com/hector-ae21/http-response-client/tree/v3.1.0/src/sveltekit) | Wrapper of `+server` handlers | `fetch` |
| [`h3`](https://github.com/hector-ae21/http-response-client/tree/v3.1.0/src/h3) | Error handler and wrapper for h3 1 and 2 | `node`, `fetch` |
| [`koa`](https://github.com/hector-ae21/http-response-client/tree/v3.1.0/src/koa) | Error middleware that keeps the `error` event of Koa | |
| [`hapi`](https://github.com/hector-ae21/http-response-client/tree/v3.1.0/src/hapi) | Plugin, and conversion of failed validations | |
| [`lambda`](https://github.com/hector-ae21/http-response-client/tree/v3.1.0/src/lambda) | Wrapper that answers in the shape of each event | |
| [`validation`](https://github.com/hector-ae21/http-response-client/tree/v3.1.0/src/validation) | Validate with a Standard Schema, and convert the errors of schema libraries | |
| [`prisma`](https://github.com/hector-ae21/http-response-client/tree/v3.1.0/src/prisma) | Convert the errors of Prisma Client | |
| [`i18n`](https://github.com/hector-ae21/http-response-client/tree/v3.1.0/src/i18n) | Choose a language and look up the texts | |
| [`openapi`](https://github.com/hector-ae21/http-response-client/tree/v3.1.0/src/openapi) | Describe the problem document and the errors of a catalog | |
| [`testing`](https://github.com/hector-ae21/http-response-client/tree/v3.1.0/src/testing) | Assert that a response is the expected problem | `client` |
| [`types`](https://github.com/hector-ae21/http-response-client/tree/v3.1.0/src/types) | Types shared by the others. It has no code at run time | |

## Dependency rules

| Rule | How it is checked |
| --- | --- |
| `core` imports only itself and types | By review |
| `core` and `client` import no Node.js module | [`test/core.test.mjs`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/core.test.mjs), "uses no Node module in the core" |
| `core`, `client`, `fetch`, `hono`, `elysia`, `sveltekit`, `lambda`, `openapi`, `testing` and `validation` compile with the types of the web, without those of Node.js | [`tsconfig.browser.json`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/tsconfig.browser.json), run by `npm run typecheck` |
| Only `nest` imports a framework, and its declarations name no other one | [`test/package.test.mjs`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/package.test.mjs), "declares no framework types, except those of Nest" |
| No component imports an adapter, except `nest`, which uses `fastify`, and those that share `node` or `fetch` | By review |

## Why an adapter is thin

An adapter does three things. The rest is in `core`, so an option behaves in the same way
in every framework.

1. **Convert** the errors that its framework makes, such as a failed schema validation of
   Fastify.
2. **Call** the rendering of `core` with the value, the options and the request.
3. **Write** the status, headers and body with the methods of the framework, after
   removing the headers of the response that no longer describe it.

It describes the few members of the framework that it uses with
[types of its own](https://github.com/hector-ae21/http-response-client/tree/v3.1.0/src/types). This is why you can install the package without the
frameworks that you do not use.

## Next

- [Domain model](domain-model.md): the concepts that these components share.
- [Entry points](../../reference/entry-points.md): what each one exports.
