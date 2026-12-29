---
title: UC-003 answerError()
description: "Specification of answerError: receive one documented response, whatever the application threw."
---

## Use-case information

| Attribute | Value |
| --- | --- |
| Identifier | UC-003 |
| Primary actor | API caller. The operator receives the report |
| Goal | Receive one documented response, whatever the application threw. The operator receives the original value. |
| Precondition | The API developer registered the adapter of the framework. A route threw a value, or no route matched. |
| Successful postcondition | The caller has one response with the public part of the error. `onError` was called once with the original value. |
| Failure postcondition | The response had already started: the error is reported, and the caller sees a broken connection. |
| Entry points | `*/errorHandler`, `*/notFoundHandler`, `*/withErrors`, `hapi/httpErrors`, `fetch/errorResponse`, `node/sendError`, `nest/HttpErrorFilter`, `nest/HttpErrorsModule`, `renderError`, `toHttpError`, `toProblem` |
| Requirement | [RF-003](../supplementary-specification.md#functional) |

`*/name` is the function of that name in every adapter that has one.

## Specification diagram

![State diagram of answerError(): from the first turn to each result, with its 8 alternative flows](../../../../_assets/diagrams/uc-answer-error.svg)

[Open the PlantUML source](../../../../_assets/diagrams/sources/uc-answer-error.puml)

The thick line is the main flow. A dashed line ends in a failure or leads to one.

## Main flow

| Step | Actor | http-response-client |
| --- | --- | --- |
| 1 | API caller: sends a request that fails | Checks that the response has not started |
| 2 | | Turns the value into an HTTP error: first the `map` option, then the conversion of the framework, then the built-in one |
| 3 | | Decides whether the error is exposed |
| 4 | | Builds the body in the chosen format, and headers that are safe to send |
| 5 | Operator: receives the original value and the error answered | Calls `onError` without waiting for it |
| 6 | API caller: receives the response | Removes the headers that no longer describe the response and writes it |

## Alternative flows

| ID | Step | Condition | What happens | Ends |
| --- | --- | --- | --- | --- |
| A1 | 2 | Nothing recognizes the value | Uses a hidden 500 with the value as cause | Continues at step 4 |
| A2 | 2 | The error was read from the response of another service | Uses a hidden 502 with the error as cause | Continues at step 4 |
| A3 | 3 | The error is not exposed | Uses the default message of the status, without details, params or extensions | Continues at step 4 |
| A4 | 2 or 4 | The `map` option, the conversion or the format fails | Uses a hidden 500 with the failure as cause, in a built-in format | Continues at step 5 |
| A5 | 4 | The status is 304 | Leaves the body out | Continues at step 5 |
| A6 | 1 | The response has already started | Reports the error. Express passes it to the next handler; the Node.js, Fastify, Nest, Koa and h3 1 adapters destroy an unfinished connection | Failure |
| A7 | 1 | The value is a response or a redirect of the framework | Leaves it to the framework, or returns the response it carries | Outside the use case |
| A8 | 1 | No route matches and `notFoundHandler` is registered | Raises a 404 error | Continues at step 2 |

## Business rules

| ID | Rule |
| --- | --- |
| [RN-002](../supplementary-specification.md#business-rules) | An error is exposed by default when its status is below 500. |
| [RN-004](../supplementary-specification.md#business-rules) | A hidden error sends the default message of its status, without details, params or extensions. Its code, type, title, instance and headers are always sent. |
| [RN-005](../supplementary-specification.md#business-rules) | A value that is not recognized as an HTTP error is answered as a hidden 500. A status property alone is not trusted. |
| [RN-006](../supplementary-specification.md#business-rules) | An error read from another service is answered as a hidden 502, unless it is forwarded. |
| [RN-008](../supplementary-specification.md#business-rules) | Headers that describe the body, or that are not valid, are not sent. A location is encoded. |
| [RN-009](../supplementary-specification.md#business-rules) | An option that fails never stops the answer. |
| [RN-010](../supplementary-specification.md#business-rules) | A 304 response has no body, and is documented without content. |
| [RN-015](../supplementary-specification.md#business-rules) | A request identifier has 1 to 200 visible ASCII characters. Any other is left out. |

## Adapters

Every adapter converts the errors of its framework, builds the response with the same code and writes it.

| Framework | Public functions | Own conversion | Code |
| --- | --- | --- | --- |
| Express | `errorHandler`, `notFoundHandler` | None | [`src/express/index.ts:22`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/express/index.ts#L22) |
| Fastify | `errorHandler`, `notFoundHandler` | Schema validation, coded errors, malformed JSON | [`src/fastify/convert.ts:29`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/fastify/convert.ts#L29) |
| NestJS | `HttpErrorFilter`, `HttpErrorsModule` | `HttpException`; on Fastify, also its errors | [`src/nest/filter.ts:69`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/nest/filter.ts#L69) |
| Hono | `errorHandler`, `notFoundHandler` | `HTTPException` | [`src/hono/index.ts:60`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/hono/index.ts#L60) |
| Fetch and Next.js | `withErrors`, `errorResponse` | None | [`src/fetch/index.ts:29`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/fetch/index.ts#L29) |
| Node.js | `withErrors`, `sendError` | None | [`src/node/index.ts:18`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/node/index.ts#L18) |
| Koa | `errorHandler`, `notFoundHandler` | None | [`src/koa/index.ts:48`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/koa/index.ts#L48) |
| hapi | `errorHandler`, `httpErrors` | Failed validations | [`src/hapi/index.ts:116`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/hapi/index.ts#L116) |
| h3 | `errorHandler`, `withErrors` | `H3Error` and `HTTPError` | [`src/h3/index.ts:109`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/h3/index.ts#L109) |
| Elysia | `errorHandler` | Validation, parsing, cookies, unknown routes, thrown status | [`src/elysia/index.ts:131`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/elysia/index.ts#L131) |
| SvelteKit | `withErrors` | The `error` function | [`src/sveltekit/index.ts:62`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/sveltekit/index.ts#L62) |
| AWS Lambda | `withErrors` | None; the result takes the shape of the event | [`src/lambda/index.ts:63`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/lambda/index.ts#L63) |

## References

- [Life of an error](../../behavior/life-of-an-error.md)
- [Frameworks](../../../frameworks/index.md)
- [Options](../../../reference/options.md)
- [Realization](../../software/use-case-realizations.md#uc-003): the code that carries it out
- [Tests](../../verification/traceability-matrix.md#uc-003): what checks each flow
