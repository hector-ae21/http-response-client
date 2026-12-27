import { serve } from "@hono/node-server";
import { Hono } from "hono";
import { Hono as Hono5 } from "hono5";
import { errorHandler, notFoundHandler } from "../../dist/esm/hono/index.js";
import { close, listening } from "../support/http.mjs";
import { contract } from "./run.mjs";

const [major, minor] = process.versions.node.split(".").map(Number);
const tooOld = major < 22 || (major === 22 && minor < 12);

const isError = (value) => {
    try {
        return value instanceof Error;
    } catch {
        return false;
    }
};

const application =
    (Application) =>
    async ({ routes, options }) => {
        const app = new Application();
        for (const route of routes) {
            app.get(route.path, async (context) => {
                for (const [name, value] of Object.entries(route.prepare ?? {})) {
                    context.header(name, value);
                }
                try {
                    return await route.run();
                } catch (value) {
                    if (isError(value)) throw value;
                    return errorHandler(options)(value, context);
                }
            });
        }
        app.onError(errorHandler(options));
        app.notFound(notFoundHandler(options));
        const server = serve({ fetch: app.fetch, port: 0, hostname: "127.0.0.1" });
        await listening(server);
        return { port: server.address().port, close: () => close(server) };
    };

const settings = { lengthOfHead: false };

contract("contract of Hono 4", application(Hono), settings);
contract("contract of Hono 5", application(Hono5), {
    ...settings,
    skip: tooOld && "needs Node.js 22.12",
});
