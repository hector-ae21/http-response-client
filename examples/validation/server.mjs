import express from "express";
import { z } from "zod";
import { errorHandler } from "http-response-client/express";
import { validate } from "http-response-client/validation";

const NewUser = z.object({ name: z.string(), age: z.number().min(18) });

const app = express();
app.use(express.json());

app.post("/users", async (request, response) => {
    const user = await validate(NewUser, request.body, { in: "body" });
    response.status(201).json(user);
});

app.use(errorHandler());

const server = app.listen(process.env.PORT ?? 3000, () => {
    console.log(`http://localhost:${server.address().port}`);
});
