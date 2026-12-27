import { createServer } from "node:http";
import { NotFound } from "http-response-client";
import { withErrors } from "http-response-client/lambda";
import { serve } from "../support/http.mjs";
import { events, gateway } from "../support/lambda.mjs";
import { contract } from "./run.mjs";

for (const [name, toEvent] of Object.entries(events)) {
    const application = ({ routes, options }) => {
        const byPath = new Map(routes.map((route) => [route.path, route]));
        const handler = withErrors(async (event) => {
            const route = byPath.get(event.path ?? event.rawPath);
            if (!route) throw new NotFound();
            return route.run();
        }, options);
        return serve(createServer(gateway(handler, toEvent)));
    };

    contract(`contract of Lambda behind ${name}`, application, {
        prepares: false,
        lengthOfHead: false,
    });
}
