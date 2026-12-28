import { describe, test, before, after } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import fastify from "fastify";
import { NotFound } from "http-response-client";
import { errorHandler, notFoundHandler } from "http-response-client/fastify";
import { send } from "./support/http.mjs";

const version = createRequire(import.meta.url)("fastify/package.json").version.split(".")[0];

const marker = "s3cr3t-marker-9f2c";

async function application(reports) {
    const app = fastify({ forceCloseConnections: true, bodyLimit: 64 });
    app.addHook("onSend", async (_request, reply, payload) => {
        reply.header("x-hook", "ran");
        return payload;
    });
    app.setErrorHandler(
        errorHandler({ onError: (original, report) => reports.push({ original, report }) }),
    );
    app.setNotFoundHandler(notFoundHandler());
    app.post(
        "/users",
        {
            schema: {
                body: {
                    type: "object",
                    required: ["name", "a/b"],
                    properties: { age: { type: "integer" } },
                },
            },
        },
        () => "ok",
    );
    app.get(
        "/search",
        { schema: { querystring: { type: "object", required: ["term"] } } },
        () => "ok",
    );
    app.get("/many", () => {
        throw Object.assign(new Error("invalid"), {
            validation: Array.from({ length: 150 }, () => ({ instancePath: "", message: "bad" })),
            validationContext: "body",
        });
    });
    app.get("/syntax", () => {
        throw Object.assign(new SyntaxError("Unexpected token"), { statusCode: 400 });
    });
    app.get("/trailer", (_request, reply) => {
        reply.header("trailer", "x-checksum");
        reply.raw.statusMessage = "bad\r\nmessage";
        throw new NotFound("trailer");
    });
    app.get("/started", (_request, reply) => {
        reply.raw.write("partial");
        throw new NotFound(marker);
    });
    app.register(
        async (plugin) => {
            plugin.get("/missing", async () => {
                throw new NotFound("inside a plugin");
            });
        },
        { prefix: "/plugin" },
    );
    await app.listen({ port: 0, host: "127.0.0.1" });
    return app;
}

describe(`Fastify ${version}`, () => {
    const reports = [];
    let app;
    const request = (path, options) => send(app.server.address().port, path, options);
    const post = (body, type = "application/json") =>
        request("/users", { method: "POST", body, headers: { "content-type": type } });

    before(async () => {
        app = await application(reports);
    });

    after(() => app.close());

    test("lists the failures of a body schema", async () => {
        const response = await post('{"age":"old"}');
        const body = JSON.parse(response.body);

        assert.equal(response.status, 400);
        assert.equal(body.code, "FST_ERR_VALIDATION");
        assert.equal(body.errors.length, 1);
        assert.equal(body.errors[0].in, "body");
        assert.equal(body.errors[0].pointer, "#/name");
        assert.match(body.errors[0].detail, /required/);
    });

    test("lists at most 100 failures", async () => {
        const body = JSON.parse((await request("/many")).body);

        assert.equal(body.errors.length, 100);
    });

    test("answers when the route set a Trailer and an invalid status message", async () => {
        const response = await request("/trailer");

        assert.equal(response.status, 404);
        assert.equal(JSON.parse(response.body).detail, "trailer");
    });

    test("answers 400 to a syntax error that carries that status", async () => {
        const response = await request("/syntax");

        assert.equal(response.status, 400);
        assert.equal(JSON.parse(response.body).detail, "Unexpected token");
    });

    test("writes JSON Pointers", async () => {
        const nested = JSON.parse((await post('{"name":"x","a/b":1,"age":"old"}')).body);
        assert.equal(nested.errors[0].pointer, "#/age");

        const escaped = JSON.parse((await post('{"name":"x"}')).body);
        assert.equal(escaped.errors[0].pointer, "#/a~1b");
    });

    test("names the part of the request that failed", async () => {
        const body = JSON.parse((await request("/search")).body);

        assert.equal(body.errors[0].in, "querystring");
        assert.equal(body.errors[0].pointer, "#/term");
    });

    test("keeps the status of the errors of Fastify", async () => {
        for (const [response, status] of [
            [await post("{"), 400],
            [await post(""), 400],
            [await post("<a/>", "application/xml"), 415],
            [await post(`{"name":"${"x".repeat(100)}"}`), 413],
        ]) {
            assert.equal(response.status, status);
            assert.match(response.headers["content-type"], /^application\/problem\+json/);
            assert.ok(JSON.parse(response.body).detail);
        }
    });

    test("runs the hooks of the reply", async () => {
        assert.equal((await request("/search")).headers["x-hook"], "ran");
        assert.equal((await request("/nothing")).headers["x-hook"], "ran");
    });

    test("answers inside an encapsulated plugin", async () => {
        const response = await request("/plugin/missing");

        assert.equal(response.status, 404);
        assert.equal(JSON.parse(response.body).detail, "inside a plugin");
    });

    test("destroys the connection when the response has started", async () => {
        const count = reports.length;

        await assert.rejects(request("/started"));
        assert.equal(reports.length, count + 1);
    });
});
