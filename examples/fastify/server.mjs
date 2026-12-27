import fastify from "fastify";
import { NotFound } from "http-response-client";
import { errorHandler, notFoundHandler } from "http-response-client/fastify";

const app = fastify();

app.setErrorHandler(errorHandler());
app.setNotFoundHandler(notFoundHandler());

app.get("/users/:id", async (request) => {
    throw new NotFound(`User ${request.params.id} does not exist`, { code: "USER_NOT_FOUND" });
});

await app.listen({ port: Number(process.env.PORT ?? 3000) });
console.log(`http://localhost:${app.server.address().port}`);
