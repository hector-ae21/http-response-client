import Hapi from "@hapi/hapi";
import { NotFound } from "http-response-client";
import { httpErrors } from "http-response-client/hapi";

const server = Hapi.server({ port: Number(process.env.PORT ?? 3000) });

await server.register(httpErrors);

server.route({
    method: "GET",
    path: "/users/{id}",
    handler: (request) => {
        throw new NotFound(`User ${request.params.id} does not exist`, { code: "USER_NOT_FOUND" });
    },
});

await server.start();
console.log(`http://localhost:${server.info.port}`);
