---
title: Examples
description: Complete programs that use http-response-client.
nav: Examples overview
---

Each example is a small program that you can copy, run and change. It combines several features
of the library.

| Example | Shows |
| --- | --- |
| [Shared catalog](shared-catalog.md) | An Express API and its client share one error catalog |
| [Gateway](gateway.md) | A service forwards some errors of another one and hides the rest |
| [Validation and OpenAPI](validation-openapi.md) | Validated requests and the document that describes their errors |

<a id="run"></a>
## Run an example

Each file is named in the title of its block. Put the files in one folder, set
`"type": "module"` in its `package.json`, compile with TypeScript and run `main.js` with
Node.js 20 or later.

<a id="repository"></a>
## One file for each framework

The repository has a minimal server for each framework in
[`examples/`](https://github.com/hector-ae21/http-response-client/tree/main/examples). The
[framework pages](../frameworks/index.md) explain each of them.
