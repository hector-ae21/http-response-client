import { createServer } from "node:http";
import { Elysia } from "elysia";
import { errorHandler } from "http-response-client/elysia";
import { bridge, serve } from "../support/http.mjs";
import { contract } from "./run.mjs";

const application = ({ routes, options }) => {
    const app = new Elysia().onError(errorHandler(options));
    for (const route of routes) {
        app.get(route.path, ({ set, request }) => {
            Object.assign(set.headers, route.prepare);
            if (!route.hostile) return route.run();
            try {
                return route.run();
            } catch (error) {
                return errorHandler(options)({ error, request, set, code: "UNKNOWN" });
            }
        });
    }
    return serve(createServer(bridge((request) => app.handle(request))));
};

contract("contract of Elysia 1", application, { lengthOfHead: false });
