import { describe, test, before, after } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import * as h3 from "h3";
import { Conflict, Unauthorized } from "http-response-client";
import { errorFromResponse } from "http-response-client/client";
import { errorHandler, withErrors } from "http-response-client/h3";
import { bridge, send, serve } from "./support/http.mjs";

const marker = "s3cr3t-marker-9f2c";
const failed = () =>
    h3.createError({ status: 409, statusCode: 409, message: "taken", data: { field: "email" } });

const routes = {
    "/h3-error": () => {
        throw failed();
    },
    "/plain": () => {
        throw new TypeError(marker);
    },
    "/string": () => {
        throw marker;
    },
    "/server": () => {
        throw h3.createError({ status: 503, statusCode: 503, message: marker, data: marker });
    },
    "/remote": () => {
        throw errorFromResponse({
            status: 404,
            headers: {},
            body: {
                name: "HTTPError",
                message: `Cannot find any route matching ${marker}`,
            },
        });
    },
    "/own": () => {
        throw new Unauthorized({ authenticate: "Bearer" });
    },
    "/caused": () => {
        throw new Conflict("caused", { cause: new Error(marker) });
    },
};

const wrapped = () => {
    throw new Conflict("caused", { cause: new Error(marker) });
};

const second = (options) => {
    const app = new h3.H3({ onError: errorHandler(options), silent: true });
    app.use((event) => {
        h3.handleCors(event, { origin: ["https://example.com"] });
        event.res.errHeaders.append("set-cookie", "a=1");
    });
    for (const [path, handler] of Object.entries(routes)) app.get(path, handler);
    app.get("/wrapped", withErrors(wrapped, options));
    return createServer(bridge((request) => app.fetch(request)));
};

const first = (options) => {
    const app = h3.createApp({ onError: errorHandler(options) });
    const router = h3.createRouter();
    app.use(
        h3.defineEventHandler((event) => {
            h3.appendResponseHeader(event, "access-control-allow-origin", "https://example.com");
            h3.appendResponseHeader(event, "etag", '"abc"');
        }),
    );
    for (const [path, handler] of Object.entries(routes)) {
        router.get(path, h3.defineEventHandler(handler));
    }
    router.get("/wrapped", h3.defineEventHandler(withErrors(wrapped, options)));
    app.use(router);
    return createServer(h3.toNodeListener(app));
};

const major = h3.H3 ? 2 : 1;

describe(`h3 ${major}`, () => {
    const reports = [];
    const options = { onError: (original, report) => reports.push({ original, report }) };
    let server;
    const get = async (path) => {
        const response = await send(server.port, path, {
            headers: { origin: "https://example.com" },
        });
        return { ...response, document: JSON.parse(response.body) };
    };

    before(async () => {
        server = await serve((major === 2 ? second : first)(options));
    });

    after(() => server.close());

    test("converts an error of h3 with its data as details", async () => {
        const response = await get("/h3-error");

        assert.equal(response.status, 409);
        assert.equal(response.document.detail, "taken");
        assert.deepEqual(response.document.details, { field: "email" });
    });

    test("hides what was thrown without a status of its own", async () => {
        for (const path of ["/plain", "/string", "/server"]) {
            const response = await get(path);

            assert.ok(response.status >= 500, path);
            assert.ok(!response.body.includes(marker), path);
        }
    });

    test("gives the thrown value to onError", async () => {
        await get("/plain");

        assert.ok(reports.at(-1).original instanceof TypeError);
    });

    test("keeps the headers of the event and of the error", async () => {
        const response = await get("/own");

        assert.equal(response.status, 401);
        assert.equal(response.headers["www-authenticate"], "Bearer");
        assert.equal(response.headers["access-control-allow-origin"], "https://example.com");
        assert.equal(response.headers.etag, undefined);
    });

    test("answers an unknown route", async () => {
        const response = await get("/nothing");

        assert.equal(response.status, 404);
        assert.equal(response.document.title, "Not Found");
        assert.ok(!response.document.detail.includes("127.0.0.1"));
    });

    test("answers 502 for an error of another service that looks like one of h3", async () => {
        const response = await get("/remote");

        assert.equal(response.status, 502);
        assert.ok(!response.body.includes(marker));
    });

    test("gives the error of h3 for an unknown route to onError", async () => {
        await get("/nothing");

        assert.match(reports.at(-1).original.message, /^Cannot find any (route|path) matching /);
    });

    test("keeps an error with a cause when the handler is wrapped", async () => {
        const response = await get("/wrapped");

        assert.equal(response.status, 409);
        assert.equal(response.document.detail, "caused");
        assert.ok(!response.body.includes(marker));
    });

    test("converts the cause of an error that h3 1 replaces", async () => {
        const response = await get("/caused");

        assert.equal(response.status, major === 1 ? 500 : 409);
        assert.ok(!response.body.includes(marker));
    });
});
