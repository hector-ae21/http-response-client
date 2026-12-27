import { createServer } from "node:http";
import { NotFound } from "http-response-client";
import { withErrors } from "http-response-client/sveltekit";
import { bridge, serve } from "../support/http.mjs";
import { contract } from "./run.mjs";

const application = ({ routes, options }) => {
    const byPath = new Map(routes.map((route) => [route.path, route]));
    const handler = withErrors((event) => {
        const route = byPath.get(event.url.pathname);
        if (!route) throw new NotFound();
        return route.run();
    }, options);
    return serve(
        createServer(bridge((request) => handler({ request, url: new URL(request.url) }))),
    );
};

contract("contract of a SvelteKit handler", application, { prepares: false, lengthOfHead: false });
