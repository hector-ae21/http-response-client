---
title: Catálogo compartido
description: Una API Express y su cliente que comparten un catálogo de errores, de extremo a extremo.
---

Declara los errores una sola vez. El servidor los lanza y el cliente los reconoce, con
parámetros tipados.

```console
npm install http-response-client express
```

<a id="catalog"></a>
## El catálogo

Los dos lados importan este archivo.

```ts title="errors.ts"
import { defineErrors } from "http-response-client";

export const errors = defineErrors(
    {
        USER_NOT_FOUND: {
            status: 404,
            message: ({ id }: { id: string }) => `User ${id} does not exist`,
        },
        EMAIL_TAKEN: { status: 409, message: "That email is already registered" },
    },
    { type: (code) => `https://example.com/problems/${code}` },
);
```

<a id="server"></a>
## El servidor

```ts title="server.ts"
import express from "express";
import { errorHandler, notFoundHandler } from "http-response-client/express";
import { errors } from "./errors.js";

const users = new Map([["1", { id: "1", email: "ada@example.com" }]]);

export const app = express();
app.use(express.json());

app.get("/users/:id", (request, response) => {
    const user = users.get(request.params.id);
    if (!user) throw errors.USER_NOT_FOUND({ id: request.params.id });
    response.json(user);
});

app.post("/users", (request, response) => {
    const { email } = request.body as { email: string };
    if ([...users.values()].some((user) => user.email === email)) throw errors.EMAIL_TAKEN();
    const user = { id: String(users.size + 1), email };
    users.set(user.id, user);
    response.status(201).json(user);
});

app.use(notFoundHandler());
app.use(errorHandler());
```

<a id="client"></a>
## El cliente

El cliente convierte un usuario inexistente en `undefined`. Cualquier otro error se lanza.

```ts title="client.ts"
import { ensureOk } from "http-response-client/client";
import { errors } from "./errors.js";

export interface User {
    id: string;
    email: string;
}

export const createClient = (base: string) => ({
    async findUser(id: string): Promise<User | undefined> {
        try {
            const response = await ensureOk(await fetch(`${base}/users/${id}`));
            return (await response.json()) as User;
        } catch (error) {
            if (errors.USER_NOT_FOUND.is(error)) return undefined;
            throw error;
        }
    },
    async createUser(email: string): Promise<User> {
        const response = await ensureOk(
            await fetch(`${base}/users`, {
                method: "POST",
                headers: { "content-type": "application/json" },
                body: JSON.stringify({ email }),
            }),
        );
        return (await response.json()) as User;
    },
});
```

<a id="run"></a>
## Ejecútalo

<!-- run -->

```ts title="main.ts"
import assert from "node:assert/strict";
import { createClient } from "./client.js";
import { errors } from "./errors.js";
import { app } from "./server.js";

const server = app.listen(0, async () => {
    const address = server.address();
    if (address === null || typeof address === "string") throw new Error("No port");
    const client = createClient(`http://localhost:${address.port}`);

    console.log(await client.findUser("1"));
    console.log(await client.findUser("42"));

    await assert.rejects(client.createUser("ada@example.com"), (error) => {
        if (!errors.EMAIL_TAKEN.is(error)) return false;
        console.log(error.status, error.code, error.message);
        return true;
    });
    server.close();
});
```

Imprime:

```text
{ id: '1', email: 'ada@example.com' }
undefined
409 EMAIL_TAKEN That email is already registered
```

<a id="next"></a>
## Siguiente

[Catálogo de errores](../guides/error-catalog.md), [cliente](../reference/client.md) y
[Express](../frameworks/express.md).
