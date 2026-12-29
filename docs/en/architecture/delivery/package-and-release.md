---
title: Package and release
description: What the npm package contains, how its two builds work and how a version is published.
---

## Entry points

The package has a root and one subpath for each public component.

| Group | Entry points |
| --- | --- |
| Errors and rendering | Root |
| Client | `/client` |
| Adapters | `/express`, `/fastify`, `/nest`, `/hono`, `/fetch`, `/node`, `/koa`, `/hapi`, `/h3`, `/elysia`, `/sveltekit`, `/lambda` |
| Tools | `/validation`, `/prisma`, `/i18n`, `/openapi`, `/testing` |

Nothing else can be imported, apart from `package.json`. Importing one entry point does not
load the others that it does not need. [Entry points](../../reference/entry-points.md) lists what
each one exports.

## Two builds

TypeScript compiles the same source twice:

| Build | Folder | Used by |
| --- | --- | --- |
| ES modules | `dist/esm` | `import`, and bundlers |
| CommonJS | `dist/cjs` | `require` |

- Each build has its own type declarations. `typesVersions` helps the older `node10`
  resolution of TypeScript find them.
- A program that uses `import` and `require` can load both builds, and then has two copies of
  each class. `isHttpError` recognizes the errors of both. `instanceof` does not. See
  [the decision](../decisions/index.md#brand-instead-of-instanceof).
- `sideEffects` is `false`, so a bundler can leave out what you do not import.
- The package contains `dist`, the changelog and the migration guide, plus the files that npm
  always adds, such as the license. It does not contain the source or the tests.

## How a version is published

![Component diagram from a pull request, through its checks and the build of main, to the publication on npm and the Git tag](../../../_assets/diagrams/release-pipeline.svg)

[Open the PlantUML source](../../../_assets/diagrams/sources/release-pipeline.puml)

| Step | What it does |
| --- | --- |
| Pull request: `test` | Runs `npm run verify` on Node.js 20, 22 and 24 |
| Pull request: `compat` | Tests the package with other versions of the frameworks and of Prisma |
| `main`: `build` | Runs `npm run verify` again, asks npm whether the version exists and, if it does not, packs it |
| `main`: `publish` | Downloads that file and publishes it with provenance. It has no copy of the repository |
| `main`: `tag` | Creates the Git tag of the version, such as `v3.1.0`, and its GitHub release with the notes of the changelog |

`npm run verify` checks the format, the comments and the types, builds the package, and runs
the tests with coverage.

The workflow of `main` starts when `src`, `package.json` or `package-lock.json` change, or by
hand. If the version is already on npm, it publishes nothing and creates no tag.

## Who can do what

| Job | Permission |
| --- | --- |
| `build` | Read the repository |
| `publish` | Ask for an identity token, which npm accepts in place of a stored one |
| `tag` | Write to the repository |

The job that installs the development dependencies cannot publish, and the one that publishes
does not install them. Install scripts are disabled, and each action is fixed to a commit.

## Evidence

- Workflows: [`.github/workflows/ci.yml`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/.github/workflows/ci.yml),
  [`.github/workflows/ci-cd.yml`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/.github/workflows/ci-cd.yml)
- Build: [`package.json`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/package.json), [`tsconfig.json`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/tsconfig.json),
  [`tsconfig.cjs.json`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/tsconfig.cjs.json)
- [`test/package.test.mjs`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/package.test.mjs): "can be loaded with import", "can be
  loaded with require", "exports only the root, the subpaths and package.json"
- Versions: [Releases](../../releases/index.md) and the
  [changelog](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/CHANGELOG.md)
