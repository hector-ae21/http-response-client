import { createServer } from "node:http";
import { NotFound } from "../../dist/esm/index.js";
import { withErrors as withFetchErrors } from "../../dist/esm/fetch/index.js";
import { withErrors as withNodeErrors } from "../../dist/esm/node/index.js";
import { bridge, serve } from "../support/http.mjs";
import { contract } from "./run.mjs";

const router = (routes) => {
    const byPath = new Map(routes.map((route) => [route.path, route]));
    return (path) =>
        byPath.get(path) ?? {
            run: () => {
                throw new NotFound();
            },
        };
};

contract(
    "contract of fetch",
    ({ routes, options }) => {
        const find = router(routes);
        const handler = withFetchErrors(
            (request) => find(new URL(request.url).pathname).run(),
            options,
        );
        return serve(createServer(bridge(handler)));
    },
    { prepares: false, lengthOfHead: false },
);

contract("contract of node:http", ({ routes, options }) => {
    const find = router(routes);
    const listener = withNodeErrors((request, response) => {
        const route = find(request.url);
        for (const [name, value] of Object.entries(route.prepare ?? {})) {
            response.setHeader(name, value);
        }
        return route.run();
    }, options);
    return serve(createServer(listener));
});
