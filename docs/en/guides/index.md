---
title: Guides
description: Task-oriented guides for working with HTTP errors.
nav: Guides overview
---

Each guide solves one task, with a small example you can copy. New here? Do
[get started](../getting-started/index.md) first.

<a id="define"></a>
## Define and throw

| You want to | Read |
| --- | --- |
| Declare the errors of your application once, with typed values | [Error catalog](error-catalog.md) |
| Report which fields of a request are not valid | [Validation](validation.md) |
| Answer database failures with the right status | [Databases](databases.md) |

<a id="shape"></a>
## Shape the response

| You want to | Read |
| --- | --- |
| Answer in the language of the caller | [Translations](translations.md) |
| Keep an older body shape, or use your own | [Response formats](formats.md) |
| Document your errors for API consumers | [OpenAPI](openapi.md) |

<a id="run"></a>
## Run it in production

| You want to | Read |
| --- | --- |
| Record what failed and find the request a user reports | [Logging](logging.md) |
| Call another service without leaking its errors | [Forwarding between services](forwarding.md) |
| Assert that a route returns the right error | [Testing](testing.md) |
| Find out why an answer is not the one you expected | [Troubleshooting](troubleshooting.md) |

For every option in detail, use the [reference](../reference/index.md).
