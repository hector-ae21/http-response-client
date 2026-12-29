---
title: Validation and OpenAPI
description: Validate requests and publish an OpenAPI document that describes their errors.
---

One schema validates the request and describes it. One catalog throws the errors and documents
them.

```console
npm install http-response-client express zod
```

<a id="application"></a>
## The application

```ts title="app.ts"
import express from "express";
import { defineErrors } from "http-response-client";
import { errorHandler, notFoundHandler } from "http-response-client/express";
import { components, errorResponses } from "http-response-client/openapi";
import { validate } from "http-response-client/validation";
import { z } from "zod";

const errors = defineErrors({
    EMAIL_TAKEN: { status: 409, message: "That email is already registered" },
});

const NewUser = z.object({ email: z.email(), age: z.number().int().min(18) });

export const document = {
    openapi: "3.1.0",
    info: { title: "Users", version: "1.0.0" },
    paths: {
        "/users": {
            post: {
                requestBody: {
                    required: true,
                    content: { "application/json": { schema: z.toJSONSchema(NewUser) } },
                },
                responses: {
                    201: { description: "Created" },
                    ...errorResponses(errors, { ref: true, validation: { in: "body" } }),
                },
            },
        },
    },
    components: components(),
};

export const app = express();
app.use(express.json());

app.get("/openapi.json", (_request, response) => {
    response.json(document);
});

app.post("/users", async (request, response) => {
    const user = await validate(NewUser, request.body, { in: "body" });
    if (user.email === "ada@example.com") throw errors.EMAIL_TAKEN();
    response.status(201).json(user);
});

app.use(notFoundHandler());
app.use(errorHandler());
```

`errorResponses` gives one response for each status of the catalog. `validation` adds the 422 of
`validate`, with the same options as your call.

<a id="run"></a>
## Run it

`assertProblem` checks the responses.

<!-- run -->

```ts title="main.ts"
import { assertProblem } from "http-response-client/testing";
import { app, document } from "./app.js";

const server = app.listen(0, async () => {
    const address = server.address();
    if (address === null || typeof address === "string") throw new Error("No port");
    const post = (body: unknown): Promise<Response> =>
        fetch(`http://localhost:${address.port}/users`, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify(body),
        });

    const invalid = await post({ email: "ada@example.com", age: 12 });
    await assertProblem(invalid.clone(), { status: 422, code: "VALIDATION_FAILED" });
    console.log(await invalid.text());

    const taken = await post({ email: "ada@example.com", age: 36 });
    await assertProblem(taken, { status: 409, code: "EMAIL_TAKEN" });

    console.log(Object.keys(document.paths["/users"].post.responses));
    server.close();
});
```

A request with `"age": 12` answers `422`:

```json
{
    "type": "about:blank",
    "title": "Unprocessable Content",
    "status": 422,
    "detail": "Validation failed",
    "code": "VALIDATION_FAILED",
    "errors": [
        {
            "detail": "Too small: expected number to be >=18",
            "pointer": "#/age",
            "in": "body"
        }
    ]
}
```

The document lists the responses `201`, `409` and `422` for `POST /users`, and
`GET /openapi.json` serves it.

## Next

[Validation](../guides/validation.md), [OpenAPI](../guides/openapi.md) and
[testing](../guides/testing.md).
