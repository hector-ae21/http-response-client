---
title: Domain model
description: "The concepts of http-response-client: the error, the catalog, the problem document and the remote response."
---

Everything in the package creates an `HttpError`, converts something into one, or
describes one.

![Class diagram: a catalog contains factories that create HttpError, which may hold a remote response and is answered as a rendered error](../../../_assets/diagrams/domain-model.svg)

[Open the PlantUML source](../../../_assets/diagrams/sources/domain-model.puml)

A catalog contains one factory for each code, and each factory has its definition. A
factory creates errors and recognizes them. `HttpError` is the base class, with one
subclass for each of 48 statuses, not drawn. An error read from a response holds that
response in `remote`. The options of the handler decide how an error becomes a rendered
one. Nothing is stored, and an error does not change after its creation.

## Concepts

| Concept | Meaning | Defined in |
| --- | --- | --- |
| `HttpError` | Error that describes an HTTP response | [`src/core/http-error.ts:48`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/http-error.ts#L48) |
| `ProblemDocument` | Public JSON of an error, as in RFC 9457 | [`src/types/errors.ts:49`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/types/errors.ts#L49) |
| `ErrorCatalog` | Errors that an application declares once | [`src/types/catalog.ts:100`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/types/catalog.ts#L100) |
| `ErrorDefinition` | Status, message and optional members of one code | [`src/types/catalog.ts:5`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/types/catalog.ts#L5) |
| `ErrorFactory` | Function that creates and recognises the errors of one code | [`src/types/catalog.ts:77`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/types/catalog.ts#L77) |
| `RemoteResponse` | What another service answered, kept by an error read from it | [`src/types/client.ts:8`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/types/client.ts#L8) |
| `RenderedError` | Status, headers and body, ready to be written | [`src/types/handler.ts:84`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/types/handler.ts#L84) |
| `ErrorHandlerOptions` | What an application decides about its error responses | [`src/types/handler.ts:58`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/types/handler.ts#L58) |
| `Translation` | Texts of an error in one language | [`src/types/i18n.ts:5`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/types/i18n.ts#L5) |
| `ValidationIssue` | One problem found in the data of a request | [`src/types/validation.ts:4`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/types/validation.ts#L4) |
| `OpenApiResponse` | Documentation of the errors of one status | [`src/types/openapi.ts:34`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/types/openapi.ts#L34) |

The [business rules](../requirements/supplementary-specification.md#business-rules) say what always holds for them.

## Three groups of members

| Members of an error | Who can read them |
| --- | --- |
| `status`, `code`, `type`, `title`, `instance`, `headers` | The API caller, always |
| `message`, `details`, `params`, `extensions` | The API caller, only when the error is exposed |
| `cause`, `stack`, `remote` | Only your own code. The built-in formats never send them |

[Exposing rules](../../reference/exposing-rules.md) says when an error is exposed.

## Invariants

- The status of an error is an integer from 300 to 599. Any other value becomes 500.
- `statusCode` always equals `status`.
- The names of `headers` are in lower case.
- Only an error read from a response has `remote`. It is not enumerable, so spreading or
  serializing the error does not copy it.
- A factory fixes the `code` and the `status` of its errors.
- `is` compares the code, the status and the shape of the params. It accepts an error
  created here, by another copy of the package or read from a response.
- `toJSON` gives the problem document, so `JSON.stringify(error)` shows only the public
  part.
- A status without a class, such as 306, gives a plain `HttpError`.

## Next

- [Life of an error](../behavior/life-of-an-error.md): from a thrown value to a `RenderedError`.
- [Errors](../../reference/errors.md) and [Problem document](../../reference/problem-document.md):
  every member, one by one.
