import { createRequire } from "node:module";
import fastify from "fastify";
import { errorHandler, notFoundHandler } from "http-response-client/fastify";
import { contract } from "./run.mjs";

const { version } = createRequire(import.meta.url)("fastify/package.json");

const application = async ({ routes, options }) => {
    const app = fastify({ forceCloseConnections: true });
    app.setErrorHandler(errorHandler(options));
    app.setNotFoundHandler(notFoundHandler());
    for (const route of routes) {
        app.get(route.path, (request, reply) => {
            reply.headers(route.prepare ?? {});
            return route.run();
        });
    }
    await app.listen({ port: 0, host: "127.0.0.1" });
    return { port: app.server.address().port, close: () => app.close() };
};

contract(`contract of Fastify ${version.split(".")[0]}`, application);
