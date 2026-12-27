import { createServer } from "node:http";
import { NotFound } from "http-response-client";
import { withErrors } from "http-response-client/node";

const server = createServer(
    withErrors((request) => {
        const id = request.url.split("/").at(-1);
        throw new NotFound(`User ${id} does not exist`, { code: "USER_NOT_FOUND" });
    }),
);

server.listen(process.env.PORT ?? 3000, () => {
    console.log(`http://localhost:${server.address().port}`);
});
