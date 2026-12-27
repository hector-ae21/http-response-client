import { H3, serve } from "h3";
import { NotFound } from "http-response-client";
import { errorHandler } from "http-response-client/h3";

const app = new H3({ onError: errorHandler() });

app.get("/users/:id", (event) => {
    throw new NotFound(`User ${event.context.params.id} does not exist`, {
        code: "USER_NOT_FOUND",
    });
});

const server = serve(app, { port: Number(process.env.PORT ?? 3000), silent: true });

await server.ready();
console.log(`http://localhost:${new URL(server.url).port}`);
