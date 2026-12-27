import { createServer } from "node:http";
import { createRequire } from "node:module";
import Koa from "koa";
import { errorHandler, notFoundHandler } from "http-response-client/koa";
import { serve } from "../support/http.mjs";
import { contract } from "./run.mjs";

const { version } = createRequire(import.meta.url)("koa/package.json");

const application = ({ routes, options }) => {
    const app = new Koa();
    const byPath = new Map(routes.map((route) => [route.path, route]));
    app.silent = true;
    app.use(errorHandler(options));
    app.use(notFoundHandler());
    app.use(async (context) => {
        const route = byPath.get(context.path);
        if (!route) return;
        for (const [name, value] of Object.entries(route.prepare ?? {})) context.set(name, value);
        context.body = await route.run();
    });
    return serve(createServer(app.callback()));
};

contract(`contract of Koa ${version.split(".")[0]}`, application);
