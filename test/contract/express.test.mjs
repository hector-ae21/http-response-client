import { createServer } from "node:http";
import express4 from "express4";
import express5 from "express5";
import { errorHandler, notFoundHandler } from "../../dist/esm/express/index.js";
import { serve } from "../support/http.mjs";
import { contract } from "./run.mjs";

const application =
    (express, version) =>
    ({ routes, options }) => {
        const app = express();
        for (const route of routes) {
            app.get(route.path, (request, response, next) => {
                response.set(route.prepare ?? {});
                if (!route.async) return route.run();
                return version === 4 ? route.run().catch(next) : route.run();
            });
        }
        app.use(notFoundHandler());
        app.use(errorHandler(options));
        return serve(createServer(app));
    };

contract("contract of Express 4", application(express4, 4));
contract("contract of Express 5", application(express5, 5));
