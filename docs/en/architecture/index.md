---
title: Architecture
description: "How http-response-client is built: its parts, the path of an error, its trust boundaries and the decisions behind it."
nav: Architecture overview
---

These pages explain how http-response-client `3.x` turns a thrown value into a
response, and that response back into an error. They describe version `3.1.0` and
were written from its code and its tests. Links to the code open the files of that
version.

You do not need them to use the package. To start, read
[First error](../getting-started/first-error.md).

## Where to start

| If you want to | Read |
| --- | --- |
| Decide whether the package fits | [Vision and scope](requirements/vision.md), then [Verification and limits](verification/verification-and-limits.md) |
| Know exactly what a function does in each case | [Use-case specifications](requirements/use-cases/index.md) |
| Review what a response can reveal | [Life of an error](behavior/life-of-an-error.md) and [Trust and data flow](trust/trust-and-data-flow.md) |
| Change the code or write an adapter | [Components](software/components.md), [Use-case realizations](software/use-case-realizations.md) and [Decisions](decisions/index.md) |
| Check a claim | [Traceability matrix](verification/traceability-matrix.md) |
| Check how a version reaches npm | [Package and release](delivery/package-and-release.md) |

## The pages

| Page | Purpose |
| --- | --- |
| [Requirements](requirements/index.md) | List the requirement pages and explain their identifiers. |
| [Vision and scope](requirements/vision.md) | State the problem, the features and what is left out. |
| [Glossary](requirements/glossary.md) | Define each term once. |
| [Actors and use cases](requirements/actors-and-use-cases.md) | Name each role and the ten things they do. |
| [Use-case specifications](requirements/use-cases/index.md) | Specify each use case with its flows, rules and diagram. |
| [Supplementary specification](requirements/supplementary-specification.md) | List the requirements and the business rules, with their evidence. |
| [Components](software/components.md) | Give the job of each folder and the rules between them. |
| [Domain model](software/domain-model.md) | Define the error, the catalog, the document and the remote response. |
| [Use-case realizations](software/use-case-realizations.md) | Show which functions carry out each use case, and in what order. |
| [Life of an error](behavior/life-of-an-error.md) | Follow a thrown value to the response, and decide what is hidden. |
| [Recovery on the client](behavior/recovery-on-the-client.md) | Follow a response back to an error, with its limits. |
| [Trust and data flow](trust/trust-and-data-flow.md) | Say what crosses each boundary and what is checked there. |
| [Package and release](delivery/package-and-release.md) | Show the two builds and the path of a version to npm. |
| [Decisions](decisions/index.md) | Record what was decided, what follows and the evidence. |
| [Traceability matrix](verification/traceability-matrix.md) | Connect each use case with its code and its tests. |
| [Verification and limits](verification/verification-and-limits.md) | Say which tests cover what, and what no test covers. |

## Properties that hold everywhere

- Every adapter builds its response with the same function,
  [`src/core/render.ts`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/render.ts).
- A value that is not recognized as an HTTP error is answered as a 500 that says
  nothing about it.
- The built-in formats never send a stack or a cause.
- An error received from another service is answered as a 502, unless your code
  passes it to `forward`.
- An option that fails does not stop the answer.
- The package makes no network request, stores nothing and has no runtime
  dependencies.

## Diagrams

Each diagram is drawn from a PlantUML source kept with this documentation, and the page says
the same in text. On a phone, tap a diagram to open it at full size.
