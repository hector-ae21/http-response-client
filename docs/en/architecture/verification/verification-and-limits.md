---
title: Verification and limits
description: Which tests of http-response-client cover what, how other versions are checked and what no test covers.
---

The tests are in [`test`](https://github.com/hector-ae21/http-response-client/tree/v3.1.0/test). They use the test runner of Node.js and run against the
built package, not against the source.

## What each group covers

| Group | What it checks |
| --- | --- |
| [Core](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/core.test.mjs), [errors](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/errors.test.mjs) and [catalog](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/catalog.test.mjs) | Classes, options, conversion, exposing rules, formats and headers |
| [Client](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/client.test.mjs) | Bodies understood, limits and hostile bodies |
| [Contract](https://github.com/hector-ae21/http-response-client/tree/v3.1.0/test/contract) | The same cases in every adapter, over HTTP |
| One file for each adapter, such as [Express](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/express.test.mjs) | What is particular to that framework |
| [Validation](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/validation.test.mjs), [Prisma](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/prisma.test.mjs), [translations](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/i18n.test.mjs), [OpenAPI](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/openapi.test.mjs) and [testing](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/testing.test.mjs) | Each tool |
| [End to end](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/end-to-end.test.mjs) | Two services and a client, with fetch and axios |
| [Package](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/package.test.mjs) | Installs the packed file, and checks `import`, `require`, the exports and the types |
| [Bundle](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/bundle.test.mjs) | The root and `/client` can be bundled for a browser with no other package |
| [Examples](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/examples.test.mjs) | The programs of the [`examples`](https://github.com/hector-ae21/http-response-client/tree/v3.1.0/examples) folder run |

## The contract

Each case is a route that throws something, and the response that it must give. The run also
checks, in every case, that:

- `onError` is called exactly once, with the request;
- a secret text placed in the hidden errors does not appear in the response;
- `content-length`, where the adapter sets it, matches the body.

Two cases do not reach the adapter in hapi, and the test says so: a revoked `Proxy`, and an
error of another realm. An adapter that builds a new response, such as `/lambda`, has no
prepared headers to check.

## Other versions

The main tests use the versions in the development dependencies. A second suite,
[`npm run test:compat`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/compat/run.mjs), packs the package, installs it in a temporary
folder with [exact versions](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/compat/versions.json) of the others and runs the same
tests there:

| Target | What runs |
| --- | --- |
| Fastify 4, Koa 2 and h3 1 | The tests of the adapter and its contract |
| NestJS 10 and 11, on Express | The same, and one test with Jest and CommonJS |
| Prisma 6 and 7 | Real errors of Prisma Client with SQLite. Version 7 also with its PostgreSQL adapter and a server that does not answer |

Both suites run on each pull request. The supported versions are in
[Compatibility](../../releases/compatibility.md).

## What is not tested

| Not covered | What there is instead |
| --- | --- |
| AWS itself | Events with the shape of API Gateway and of a load balancer |
| Next.js and SvelteKit, on each change | Their handlers are called with the objects of the fetch API, and with values that have the shape of their errors. Projects of Next.js 16 and SvelteKit 2 and 3 were checked by hand |
| Nitro, on each change | The tests of h3, on which it is built. A project of Nitro 2.14 was checked by hand |
| Bun | Elysia is tested on Node.js |
| A real browser | The bundle is built for a browser, and not run in one |
| Systems other than Linux | The workflows run on Ubuntu |
| Speed | One test limits the time of a hostile `Accept-Language`. [`scripts/benchmark.mjs`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/scripts/benchmark.mjs) measures rendering and reading an error; no test sets a limit |

The coverage of the tests is measured, but no minimum is required.

## Known limits

- **h3 1** replaces an error that has a cause with that cause. Wrap the handler with
  `withErrors` to keep the error. See [h3](../../frameworks/h3.md).
- **Hono 4** gives its error handler only `Error` objects. If you throw anything else, such as
  a text, Hono rejects the request itself. See [Hono](../../frameworks/hono.md).
- **Elysia** joins the path of a Standard Schema problem with dots, so a key that contains a dot
  is split in the pointer. See [Elysia](../../frameworks/elysia.md).
- **A load balancer without multi-value headers** can carry one cookie for each error: the last
  one. See [AWS Lambda](../../frameworks/aws-lambda.md).
- **`schemaErrors`** cannot tell where a value came from. A schema that fails on your own data
  also gives a 4xx. Use `validate` for the data of a request.
- **Several versions in one process** are supported from 2.1, by the brand. Errors of 1.x and 2.0
  are converted, and keep only their status, name and message.

Did you find something that is not here? Open an
[issue](https://github.com/hector-ae21/http-response-client/issues). For a vulnerability, follow
[Security](../../security/index.md).
