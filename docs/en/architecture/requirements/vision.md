---
title: Vision and scope
description: The problem http-response-client solves, its features, what it leaves out and its constraints.
---

## Problem

| Element | Statement |
| --- | --- |
| The problem | An API describes its errors twice: once where they are thrown, and again where they are read. |
| It affects | Whoever writes an API, and whoever writes the code that calls it. |
| Its impact | The two sides drift apart, each framework answers in its own shape, and an internal message can reach the caller. |
| A solution would | Declare each error once, answer in one documented shape, send only what is public and give the caller the same typed error. |

## Position

http-response-client is a library, not a service. On the server, an adapter plugs
into the error hook of your framework. On the client, a function reads a response
that you already have. Both use the same errors.

## Features

| Feature | Entry point | Use cases |
| --- | --- | --- |
| One class for each status code, and typed catalogs | Root | [UC-001](use-cases/declare-error-catalog.md), [UC-002](use-cases/throw-error.md) |
| The same answer in twelve frameworks and runtimes | One for each [adapter](../../frameworks/index.md) | [UC-003](use-cases/answer-error.md) |
| Errors recovered from a response of fetch, axios or another client | `/client` | [UC-008](use-cases/recover-error.md) |
| Errors passed from one service to the next | Root and `/client` | [UC-007](use-cases/forward-error.md) |
| Validation with any Standard Schema | `/validation` | [UC-006](use-cases/validate-request.md) |
| OpenAPI responses built from a catalog | `/openapi` | [UC-009](use-cases/describe-error-responses.md) |
| An assertion for problem documents | `/testing` | [UC-010](use-cases/test-error-response.md) |
| Errors of Prisma Client as HTTP errors | `/prisma` | [UC-004](use-cases/map-library-error.md) |
| Texts in the language of the request | `/i18n` | [UC-005](use-cases/translate-error.md) |

## What is left out

- **Sending requests.** The client reads a response. It does not call `fetch`, retry
  or set a timeout.
- **Logging.** The `onError` option gives you the error. Where it goes is your
  choice. See [Logging](../../guides/logging.md).
- **Access control.** `Unauthorized` and `Forbidden` describe a decision that your
  code has made.
- **Successful responses.** Statuses below 300 are not errors, and the package has
  nothing for them.
- **GraphQL and RPC in NestJS.** The filter leaves those errors to Nest. See
  [NestJS](../../frameworks/nestjs.md).

## Constraints

| Constraint | Source |
| --- | --- |
| Node.js 20 or later | [`package.json`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/package.json) |
| No runtime dependencies; the packages of NestJS are optional peers | [`package.json`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/package.json) |
| The root and `/client` can be bundled for a browser | [`test/bundle.test.mjs`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/bundle.test.mjs) |
| `import` and `require` both work | [`test/package.test.mjs`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/package.test.mjs) |
| The default answer follows [RFC 9457](https://www.rfc-editor.org/rfc/rfc9457) | [`src/core/problem.ts`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/problem.ts) |

The versions of each framework are in [Compatibility](../../releases/compatibility.md).
