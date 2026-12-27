import { createServer } from "node:http";
import * as h3 from "h3";
import { errorHandler, withErrors } from "http-response-client/h3";
import { bridge, serve } from "../support/http.mjs";
import { contract } from "./run.mjs";

const second = ({ routes, options }) => {
    const app = new h3.H3({ onError: errorHandler(options), silent: true });
    for (const route of routes) {
        app.get(route.path, (event) => {
            for (const [name, value] of Object.entries(route.prepare ?? {})) {
                event.res.errHeaders.set(name, value);
            }
            return route.opaque ? withErrors(route.run, options)(event) : route.run();
        });
    }
    return serve(createServer(bridge((request) => app.fetch(request))));
};

const first = ({ routes, options }) => {
    const app = h3.createApp({ onError: errorHandler(options) });
    const router = h3.createRouter();
    for (const route of routes) {
        router.get(
            route.path,
            h3.defineEventHandler(
                withErrors((event) => {
                    h3.setResponseHeaders(event, route.prepare ?? {});
                    return route.run();
                }, options),
            ),
        );
    }
    app.use(router);
    return serve(createServer(h3.toNodeListener(app)));
};

contract(`contract of h3 ${h3.H3 ? 2 : 1}`, h3.H3 ? second : first, {
    lengthOfHead: false,
});
