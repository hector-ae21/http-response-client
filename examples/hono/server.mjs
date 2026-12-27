import { serve } from "@hono/node-server";
import { Hono } from "hono";
import { NotFound } from "http-response-client";
import { errorHandler, notFoundHandler } from "http-response-client/hono";

const app = new Hono();

app.onError(errorHandler());
app.notFound(notFoundHandler());

app.get("/users/:id", (context) => {
    throw new NotFound(`User ${context.req.param("id")} does not exist`, {
        code: "USER_NOT_FOUND",
    });
});

serve({ fetch: app.fetch, port: Number(process.env.PORT ?? 3000) }, ({ port }) => {
    console.log(`http://localhost:${port}`);
});
