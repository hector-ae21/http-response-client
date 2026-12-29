---
title: Actors and use cases
description: The four roles around http-response-client and the ten use cases that answer their goals.
---

A role is not a person. In a small team, one person can have all of them.

## Actors

| Actor | Goal | Use cases |
| --- | --- | --- |
| API developer | Throw an error where it happens and have the right response sent | All except UC-003 and UC-008 |
| Client developer | Know which error came back, with its data typed | [UC-008](use-cases/recover-error.md) |
| API caller | Receive one documented response, in a language it accepts. It is the program that sends the request | [UC-003](use-cases/answer-error.md) |
| Operator | Find the cause of a failure that the response hides | [UC-003](use-cases/answer-error.md) |

## Diagram

![Use-case diagram: eight for the API developer, one for the client developer, and the API caller and the operator in the answer](../../../_assets/diagrams/use-cases.svg)

[Open the PlantUML source](../../../_assets/diagrams/sources/use-cases.puml)

The API caller starts UC-003 with a request, and the operator receives its report. Three
relations connect the use cases:

- `mapLibraryError()` and `translateError()` **extend** `answerError()`. They are options
  of an answer that also exists without them.
- `testErrorResponse()` **includes** `recoverError()`. It always reads the error of the
  response that it checks.

`forwardError()` includes no other use case. It receives an error that your code already
has, which normally comes from `recoverError()`.

The library has no users or permissions. Who may cause each error is decided by the
access control of your application.

The [specifications](use-cases/index.md) describe each use case step by step.
