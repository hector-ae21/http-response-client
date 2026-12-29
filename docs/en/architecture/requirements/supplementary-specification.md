---
title: Supplementary specification
description: The requirements, quality attributes and business rules of http-response-client, each with its evidence.
---

The [use-case specifications](use-cases/index.md) say what happens in each case. This page collects what holds in several of them. It describes version `3.1.0`.

<a id="functional"></a>
## Functional requirements

| ID | Requirement | Use case |
| --- | --- | --- |
| RF-001 | Declare the errors of an application once, and reject a definition that is not valid | [UC-001](use-cases/declare-error-catalog.md) |
| RF-002 | Create an error by catalog code, by class or by status | [UC-002](use-cases/throw-error.md) |
| RF-003 | Answer any thrown value with one response, the same in every framework | [UC-003](use-cases/answer-error.md) |
| RF-004 | Give a status and a code to the errors of Prisma Client and of schema libraries | [UC-004](use-cases/map-library-error.md) |
| RF-005 | Answer in a language that the caller accepts | [UC-005](use-cases/translate-error.md) |
| RF-006 | Validate the data of a request, and list each problem | [UC-006](use-cases/validate-request.md) |
| RF-007 | Pass an error of another service on, without its private parts | [UC-007](use-cases/forward-error.md) |
| RF-008 | Read an error from a response, as the class and code that the server threw | [UC-008](use-cases/recover-error.md) |
| RF-009 | Describe the errors of a catalog for OpenAPI 3.0 and 3.1 | [UC-009](use-cases/describe-error-responses.md) |
| RF-010 | Assert in any test framework that a response is the expected problem | [UC-010](use-cases/test-error-response.md) |

<a id="quality"></a>
## Quality requirements

| ID | Attribute | Requirement | Measure and evidence |
| --- | --- | --- | --- |
| RNF-001 | Portability | Runs on Node.js 20 or later | [`package.json:68`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/package.json#L68); CI runs Node.js 20, 22 and 24 ([`.github/workflows/ci.yml:16`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/.github/workflows/ci.yml#L16)) |
| RNF-002 | Portability | The root and the client run without Node.js modules | 0 imports of Node.js modules, [`test/core.test.mjs:686`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/core.test.mjs#L686) |
| RNF-003 | Maintainability | Installs no dependency of its own | 0 runtime dependencies, [`test/package.test.mjs:420`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/package.test.mjs#L420) |
| RNF-004 | Reliability | Rendering an error never throws | 0 exceptions with hostile values, [`test/core.test.mjs:578`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/core.test.mjs#L578) |
| RNF-005 | Security | A hidden error reveals nothing of its value | 0 appearances of a marker in every contract case, [`test/contract/run.mjs:44`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/contract/run.mjs#L44) |
| RNF-006 | Security | A response of another service cannot exhaust the client | 1 MiB read by default, [`test/client.test.mjs:205`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/client.test.mjs#L205) |
| RNF-007 | Compatibility | Works with `import` and `require` | 2 builds, loaded by [`test/package.test.mjs:354`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/package.test.mjs#L354) and [`test/package.test.mjs:371`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/package.test.mjs#L371) |
| RNF-008 | Performance | Time added to a request | No target. One run of [`scripts/benchmark.mjs`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/scripts/benchmark.mjs) with Node.js 24.14.0: rendering, median 1.1 µs and p95 1.2 µs; reading, median 22.0 µs and p95 30.9 µs. These figures come from one run, and they varied up to about 2 µs (render) and 42 µs (read) with the load of the machine |

## Business rules

| ID | Rule | Use cases | Code |
| --- | --- | --- | --- |
| RN-001 | The status of an error is an integer from 300 to 599. Any other value becomes 500, and is rejected in a catalog. | [UC-001](use-cases/declare-error-catalog.md), [UC-002](use-cases/throw-error.md) | [`src/core/http-error.ts:44`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/http-error.ts#L44), [`src/core/http-error.ts:105`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/http-error.ts#L105), [`src/core/catalog.ts:18`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/catalog.ts#L18) |
| RN-002 | An error is exposed by default when its status is below 500. | [UC-002](use-cases/throw-error.md), [UC-003](use-cases/answer-error.md) | [`src/core/http-error.ts:110`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/http-error.ts#L110) |
| RN-003 | The errors of a catalog are exposed whatever their status, unless one is created with `expose: false`. | [UC-001](use-cases/declare-error-catalog.md), [UC-002](use-cases/throw-error.md) | [`src/core/catalog.ts:58`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/catalog.ts#L58) |
| RN-004 | A hidden error sends the default message of its status, without details, params or extensions. Its code, type, title, instance and headers are always sent. | [UC-003](use-cases/answer-error.md), [UC-005](use-cases/translate-error.md) | [`src/core/problem.ts:35`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/problem.ts#L35) |
| RN-005 | A value that is not recognized as an HTTP error is answered as a hidden 500. A status property alone is not trusted. | [UC-003](use-cases/answer-error.md), [UC-004](use-cases/map-library-error.md) | [`src/core/to-http-error.ts:78`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/to-http-error.ts#L78) |
| RN-006 | An error read from another service is answered as a hidden 502, unless it is forwarded. | [UC-003](use-cases/answer-error.md), [UC-007](use-cases/forward-error.md) | [`src/core/to-http-error.ts:81`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/to-http-error.ts#L81) |
| RN-007 | Only 4xx errors are forwarded; 401 and 407 only when listed. Of the headers received, only the time to wait is kept. | [UC-007](use-cases/forward-error.md) | [`src/core/forward.ts:30`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/forward.ts#L30), [`src/core/forward.ts:45`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/forward.ts#L45) |
| RN-008 | Headers that describe the body, or that are not valid, are not sent. A location is encoded. | [UC-003](use-cases/answer-error.md) | [`src/core/headers.ts:128`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/headers.ts#L128) |
| RN-009 | An option that fails never stops the answer. | [UC-003](use-cases/answer-error.md), [UC-005](use-cases/translate-error.md) | [`src/core/render.ts:58`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/render.ts#L58), [`src/core/render.ts:72`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/render.ts#L72), [`src/core/render.ts:87`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/render.ts#L87), [`src/core/render.ts:138`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/render.ts#L138), [`src/core/render.ts:223`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/render.ts#L223) |
| RN-010 | A 304 response has no body, and is documented without content. | [UC-003](use-cases/answer-error.md), [UC-009](use-cases/describe-error-responses.md) | [`src/core/definitions.ts:15`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/definitions.ts#L15), [`src/core/render.ts:154`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/render.ts#L154), [`src/openapi/index.ts:85`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/openapi/index.ts#L85) |
| RN-011 | A factory fixes the code and the status of its errors, and recognizes an error by its code, its status and its params. | [UC-001](use-cases/declare-error-catalog.md), [UC-008](use-cases/recover-error.md), [UC-009](use-cases/describe-error-responses.md), [UC-010](use-cases/test-error-response.md) | [`src/core/catalog.ts:46`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/catalog.ts#L46), [`src/core/catalog.ts:69`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/catalog.ts#L69) |
| RN-012 | The client takes the status from the response, never from its body. | [UC-008](use-cases/recover-error.md), [UC-010](use-cases/test-error-response.md) | [`src/client/index.ts:28`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/client/index.ts#L28) |
| RN-013 | The client reads a body up to a limit, 1 MiB by default. | [UC-008](use-cases/recover-error.md) | [`src/client/index.ts:13`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/client/index.ts#L13) |
| RN-014 | A validation error is a 422, or a 400 when asked. It lists up to 100 problems by default, with texts of up to 500 characters. | [UC-004](use-cases/map-library-error.md), [UC-006](use-cases/validate-request.md) | [`src/validation/error.ts:36`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/validation/error.ts#L36), [`src/core/validation-issue.ts:4`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/validation-issue.ts#L4) |
| RN-015 | A request identifier has 1 to 200 visible ASCII characters. Any other is left out. | [UC-003](use-cases/answer-error.md) | [`src/core/request-id.ts:1`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/request-id.ts#L1) |
| RN-016 | The client drops the names that could alter a prototype, and anything nested deeper than 64 levels. | [UC-008](use-cases/recover-error.md) | [`src/client/parse.ts:5`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/client/parse.ts#L5) |
