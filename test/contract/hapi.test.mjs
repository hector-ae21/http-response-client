import Hapi from "@hapi/hapi";
import { httpErrors } from "http-response-client/hapi";
import { contract } from "./run.mjs";

const application = async ({ routes, options }) => {
    const server = Hapi.server({ port: 0, host: "127.0.0.1", debug: false });
    await server.register({ plugin: httpErrors, options });
    for (const route of routes) {
        server.route({ method: "GET", path: route.path, handler: () => route.run() });
    }
    await server.start();
    return { port: server.info.port, close: () => server.stop({ timeout: 0 }) };
};

contract("contract of hapi 21", application, {
    prepares: false,
    ownHeaders: ["cache-control"],
    unreachable: {
        "answers a revoked Proxy": "hapi fails on it before any extension point",
        "keeps the status of an http-errors error of another realm":
            "hapi replaces what is not an Error of its own realm",
    },
});
