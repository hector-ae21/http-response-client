---
title: Get started
description: The path from installing the package to reading an error on the client.
nav: Get started overview
---

In three short steps, a server throws a typed error and the code that calls it
catches the same error.

| Step | You will |
| --- | --- |
| [Install](install.md) | Check the requirements and pick the import paths you need. |
| [First error](first-error.md) | Throw an error class and see the response. Unknown errors stay hidden. |
| [First client](first-client.md) | Share a catalog and catch the error with its type, with `fetch` or axios. |

<a id="which-part"></a>
## Which part do you need?

| Your situation | Start here |
| --- | --- |
| You have a server and want safe error responses | [First error](first-error.md), then your [framework](../frameworks/index.md) |
| You call an API and want to handle its errors | [First client](first-client.md) |
| You own both sides | [First client](first-client.md), then the [error catalog](../guides/error-catalog.md) |
| You already use 2.x | [Upgrade from 2.x to 3.0](../releases/upgrading.md) |

For a specific task, such as validation or logging, go to the
[guides](../guides/index.md).
