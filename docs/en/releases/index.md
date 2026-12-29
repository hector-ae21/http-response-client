---
title: Releases
description: The releases that this documentation covers.
nav: Releases overview
---

This documentation covers http-response-client 3.x.

| Version | Date | What it brings |
| --- | --- | --- |
| 3.1.2 | 2026-12-29 | The documentation moved to <https://docs.harrechea.dev/http-response-client/>, in English and Spanish. The links of the package point there. |
| 3.1.1 | 2026-12-29 | The package is also published on [JSR](https://jsr.io/@hector-ae21/http-response-client), with every entry point except `nest`. |
| 3.1.0 | 2026-12-28 | `LibraryErrorCode` has `VALIDATION`, the code of a failed validation of Elysia. A new example logs errors without the headers and body of another service. |
| 3.0.3 | 2026-12-28 | `errorResponses` documents a 304 without content, and uses the default message of the status when a message function fails. |
| 3.0.2 | 2026-12-27 | The links of the README point to this site. |
| 3.0.1 | 2026-12-27 | `schemaErrors` reads the errors of ArkType 3. An `Error` given as the params of a catalog error is its `cause`. |
| 3.0.0 | 2026-12-27 | No runtime dependencies. Removes the default export, `errorCatcher`, `DefaultError` and other leftovers of the first versions. Renames the errors 418, 426 and 429. An `Error` given as options becomes the `cause`. The build is in `dist/esm` and `dist/cjs`. |

To move from 2.x, follow [upgrading](upgrading.md). See
[compatibility](compatibility.md) for the supported runtimes.

The full history is in the
[changelog](https://github.com/hector-ae21/http-response-client/blob/main/CHANGELOG.md). See also
the [releases](https://github.com/hector-ae21/http-response-client/releases) and
[tags](https://github.com/hector-ae21/http-response-client/tags) on GitHub.
