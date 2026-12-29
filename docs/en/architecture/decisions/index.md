---
title: Decisions
description: The decisions that shape http-response-client, each with its context, its consequences and its evidence.
---

Each record says what the situation is, what was decided, what follows from it and where you
can see it. All of them are in force in `3.1.0`.

| Decision | Since |
| --- | --- |
| [Answer with RFC 9457 by default](#rfc-9457-by-default) | `2.1.0` |
| [Recognize errors by a brand, not by `instanceof`](#brand-instead-of-instanceof) | `2.1.0` |
| [Hide the message from 500](#hidden-from-500) | `2.1.0` |
| [Answer 502 for the errors of other services](#upstream-errors-as-502) | `2.2.0` |
| [Have no runtime dependencies](#no-runtime-dependencies) | `3.0.0` |
| [Check every adapter with one contract](#one-contract-for-every-adapter) | `2.3.0` |

<a id="rfc-9457-by-default"></a>
## Answer with RFC 9457 by default

**Context.** Each framework has its own error body, so a client has to know what the server
runs on. RFC 9457 defines a JSON document for errors, with its own content type and room for
more members.

**Decision.** Every adapter answers with a problem document. The members `code`, `details`,
`params` and `requestId` are added to the standard ones. The older `{ name, message }` body and
a format of your own are options.

**Consequences.**

- One client reads the errors of every adapter.
- The added members have reserved names, in one list that the server and the client share:
  `extensions` cannot replace them.
- An API with another published shape has to set the `format` option.

**Evidence.** [`src/core/problem.ts`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/problem.ts);
[`src/core/reserved-members.ts`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/reserved-members.ts);
[`test/core.test.mjs`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/core.test.mjs), "renders the problem format by default".

<a id="brand-instead-of-instanceof"></a>
## Recognize errors by a brand

**Context.** A process can hold more than one copy of the package: its two builds, or two
installed versions. Each copy has its own classes, and `instanceof` is false between them.

**Decision.** The prototype of `HttpError` carries a symbol from the global registry,
`Symbol.for('http-response-client.error')`. `isHttpError` and the handlers look for that symbol.

**Consequences.**

- An error thrown by a dependency with its own copy keeps its status.
- `instanceof` still works within one copy. Between copies, use `isHttpError` or the `is` of a
  catalog.
- JSON cannot carry a symbol, so a parsed object never passes for an error.

**Evidence.** [`src/core/http-error.ts`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/http-error.ts);
[`test/core.test.mjs`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/core.test.mjs), "recognises errors by brand", "recognises the
errors of a 2.x copy by their brand".

<a id="hidden-from-500"></a>
## Hide the message from 500

**Context.** The message of an unexpected error is written for the developer. It can name a
table, a host or a file.

**Decision.** From 500, and for anything that is not an HTTP error, the response has the default
message of the status. Below 500 the message is sent, because it tells the caller what to
change. The errors of a catalog are exposed at any status, because their text was written to be
read.

**Consequences.**

- Forgetting to handle an error does not reveal it.
- The cause has to be looked for in the log, so an application needs an `onError`.
- The message of a 4xx error is public. It must not hold private data.
- `expose`, on an error or on the handler, changes the rule.

**Evidence.** [`src/core/render.ts`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/render.ts);
[`test/core.test.mjs`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/core.test.mjs), "exposes errors below 500 only by default",
"never leaks the internals of unknown and server errors".

<a id="upstream-errors-as-502"></a>
## Answer 502 for the errors of other services

**Context.** A recovered error is a normal `HttpError`. If it were answered as it is, the 404 of
an internal service would become the 404 of your route, with its message.

**Decision.** An error with `remote` is answered as a hidden 502. To pass it on, the code has to
say so with `forward`, which copies only a 4xx error. A 401 or a 407 is copied only when it is
listed, because the credentials that failed are those of your service.

**Consequences.**

- The internal structure of a system stays private by default.
- Passing an error on takes one more line, which can be read in a review.
- A 5xx error is never forwarded, even when it is listed.

**Evidence.** [`src/core/to-http-error.ts`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/to-http-error.ts),
[`src/core/forward.ts`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/src/core/forward.ts);
[`test/catalog.test.mjs`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/catalog.test.mjs), "answers 502 for an error of another
service", "forwards only what is listed".

<a id="no-runtime-dependencies"></a>
## Have no runtime dependencies

**Context.** An application uses one or two of the frameworks that the package supports. Up to
2.5 the package installed Express for everyone.

**Decision.** The package depends on nothing at run time. An adapter describes what it uses of
its framework with its own types. Only `/nest` imports its framework, as an optional peer
dependency.

**Consequences.**

- Installing the package adds one package.
- The framework is always the one of your application, in its version.
- A change in the types of a framework is not seen when the source is compiled. A separate test
  compiles each handler against the real types.

**Evidence.** [`package.json`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/package.json);
[`test/package.test.mjs`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/package.test.mjs), "installs no dependency of its own",
"accepts its handlers in the types of each framework".

<a id="one-contract-for-every-adapter"></a>
## Check every adapter with one contract

**Context.** Twelve adapters promise the same answer, but each one meets a framework with its own
way of writing headers, cookies and empty bodies.

**Decision.** One list of cases runs against a real server of each adapter. An adapter that
cannot meet a case has to declare it, with the reason.

**Consequences.**

- A new case is checked in every adapter at once.
- A difference between adapters is written down. In `3.1.0`, hapi declares two cases that it
  replaces before the adapter can act.
- What is particular to a framework still needs its own test file.

**Evidence.** [`test/contract/cases.mjs`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/contract/cases.mjs),
[`test/contract/run.mjs`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/contract/run.mjs),
[`test/contract/hapi.test.mjs`](https://github.com/hector-ae21/http-response-client/blob/v3.1.0/test/contract/hapi.test.mjs).
