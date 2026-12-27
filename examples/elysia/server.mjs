import { Elysia } from "elysia";
import { node } from "@elysiajs/node";
import { NotFound } from "http-response-client";
import { errorHandler } from "http-response-client/elysia";

const app = new Elysia({ adapter: node() })
    .onError(errorHandler())
    .get("/users/:id", ({ params }) => {
        throw new NotFound(`User ${params.id} does not exist`, { code: "USER_NOT_FOUND" });
    });

app.listen(Number(process.env.PORT ?? 3000), async ({ raw }) => {
    await raw.ready();
    console.log(`http://localhost:${new URL(raw.url).port}`);
});
