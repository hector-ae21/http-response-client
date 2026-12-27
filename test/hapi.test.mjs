import { describe, test, before, after } from "node:test";
import assert from "node:assert/strict";
import Boom from "@hapi/boom";
import Hapi from "@hapi/hapi";
import { Unauthorized } from "http-response-client";
import { errorHandler } from "http-response-client/hapi";

const marker = "s3cr3t-marker-9f2c";

class DuplicateKey extends Error {}

describe("hapi 21", () => {
    const reports = [];
    let server;
    const get = (url, options) => server.inject({ url, ...options });
    const last = () => reports.at(-1);

    before(async () => {
        server = Hapi.server({ debug: false, routes: { cors: true } });
        server.ext("onPreResponse", (request, toolkit) => {
            if (request.response.isBoom) request.response.output.headers["x-earlier"] = "yes";
            return toolkit.continue;
        });
        server.ext(
            "onPreResponse",
            errorHandler({ onError: (original, report) => reports.push({ original, report }) }),
        );
        const thrown = new DuplicateKey(marker);
        const routes = {
            "/plain": () => {
                throw thrown;
            },
            "/string": () => {
                throw marker;
            },
            "/boom": () => {
                throw Boom.unauthorized("expired", "Bearer");
            },
            "/developer": () => {
                throw Boom.badImplementation(marker);
            },
            "/cookies": () => {
                throw new Unauthorized({ headers: { "set-cookie": ["a=1", "b=2"] } });
            },
            "/takeover": (_request, toolkit) => toolkit.response("handled").code(409).takeover(),
        };
        for (const [path, handler] of Object.entries(routes)) {
            server.route({ method: "GET", path, handler });
        }
        const invalid = async () => {
            throw new Error(marker);
        };
        server.route({
            method: "GET",
            path: "/invalid",
            options: { validate: { query: invalid } },
            handler: () => "ok",
        });
        server.route({
            method: "GET",
            path: "/explained",
            options: {
                validate: {
                    query: invalid,
                    failAction: () => {
                        throw Boom.badRequest("term is required");
                    },
                },
            },
            handler: () => "ok",
        });
        server.route({
            method: "GET",
            path: "/listed",
            options: {
                validate: {
                    query: async () => {
                        throw Object.assign(new Error("term is required"), {
                            details: Array.from({ length: 101 }, () => ({
                                message: "bad term",
                                path: ["a/b", 0],
                            })),
                        });
                    },
                    failAction: (_request, _toolkit, error) => {
                        throw error;
                    },
                },
            },
            handler: () => "ok",
        });
        await server.initialize();
    });

    after(() => server.stop());

    test("hides a thrown error and gives it to onError", async () => {
        const response = await get("/plain");

        assert.equal(response.statusCode, 500);
        assert.ok(!response.payload.includes(marker));
        assert.ok(last().original instanceof DuplicateKey);
        assert.equal(last().report.error.cause, last().original);
    });

    test("hides a thrown value that is not an error", async () => {
        const response = await get("/string");

        assert.equal(response.statusCode, 500);
        assert.ok(!response.payload.includes(marker));
    });

    test("keeps the message and challenge of a Boom error", async () => {
        const response = await get("/boom");

        assert.equal(response.statusCode, 401);
        assert.match(response.headers["www-authenticate"], /^Bearer/);
        assert.equal(JSON.parse(response.payload).detail, "expired");
    });

    test("hides the message of a server Boom error", async () => {
        const response = await get("/developer");

        assert.equal(response.statusCode, 500);
        assert.ok(!response.payload.includes(marker));
    });

    test("answers an unknown route", async () => {
        const response = await get("/nothing");

        assert.equal(response.statusCode, 404);
        assert.match(response.headers["content-type"], /^application\/problem\+json/);
        assert.equal(JSON.parse(response.payload).detail, "Not Found");
    });

    test("answers a failed validation", async () => {
        const hidden = await get("/invalid");
        const explained = await get("/explained");

        assert.equal(hidden.statusCode, 400);
        assert.ok(!hidden.payload.includes(marker));
        assert.equal(JSON.parse(explained.payload).detail, "term is required");
    });

    test("keeps the headers added to the Boom error and the CORS headers", async () => {
        const response = await get("/boom", { headers: { origin: "https://example.com" } });

        assert.equal(response.headers["x-earlier"], "yes");
        assert.equal(response.headers["access-control-allow-origin"], "https://example.com");
    });

    test("lists a validation error that failAction throws again", async () => {
        const response = await get("/listed");
        const document = JSON.parse(response.payload);

        assert.equal(response.statusCode, 400);
        assert.equal(document.detail, "term is required");
        assert.equal(document.errors.length, 100);
        assert.deepEqual(document.errors[0], {
            detail: "bad term",
            pointer: "#/a~1b/0",
            in: "query",
        });
    });

    test("writes every cookie", async () => {
        const response = await get("/cookies");

        assert.deepEqual(response.headers["set-cookie"], ["a=1", "b=2"]);
    });

    test("leaves the responses that are not errors", async () => {
        const count = reports.length;
        const response = await get("/takeover");

        assert.equal(response.statusCode, 409);
        assert.equal(response.payload, "handled");
        assert.equal(reports.length, count);
    });
});
