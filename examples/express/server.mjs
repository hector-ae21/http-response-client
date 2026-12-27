import express from "express";
import { NotFound } from "http-response-client";
import { errorHandler, notFoundHandler } from "http-response-client/express";

const app = express();

app.get("/users/:id", (request) => {
    throw new NotFound(`User ${request.params.id} does not exist`, { code: "USER_NOT_FOUND" });
});

app.use(notFoundHandler());
app.use(errorHandler());

const server = app.listen(process.env.PORT ?? 3000, () => {
    console.log(`http://localhost:${server.address().port}`);
});
