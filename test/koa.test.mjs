import { describe, test, before, after } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { createServer } from "node:http";
import { Readable } from "node:stream";
import Koa from "koa";
import { NotFound } from "http-response-client";
import { errorHandler, notFoundHandler } from "http-response-client/koa";
import { send, serve } from "./support/http.mjs";

const version = createRequire(import.meta.url)("koa/package.json").version.split(".")[0];

const marker = "s3cr3t-marker-9f2c";

const routes = {
    "/throw": (context) =>
        context.throw(401, "no token", { headers: { "www-authenticate": "Bearer" } }),
    "/string": () => {
        throw marker;
    },
    "/own-404": (context) => {
        context.status = 404;
        context.body = "nothing here";
    },
    "/bare-404": (context) => {
        context.status = 404;
    },
    "/no-content": (context) => {
        context.body = null;
    },
    "/empty-format": () => {
        throw new NotFound("empty");
    },
    "/stream": (context) => {
        context.set("etag", '"abc"');
        context.body = Readable.from(["partial"]);
        throw new NotFound("replaced");
    },
    "/started": (context) => {
        context.res.write("partial");
        throw new NotFound(marker);
    },
};

describe(`Koa ${version}`, () => {
    const reports = [];
    const emitted = [];
    let server;
    const request = (path, options) => send(server.port, path, options);

    before(async () => {
        const app = new Koa();
        app.on("error", (error, context) => emitted.push({ error, path: context.path }));
        app.use(
            errorHandler({
                onError: (original, report) => reports.push({ original, report }),
                format: (error, { request }) =>
                    request.url === "/empty-format"
                        ? { body: null }
                        : { body: { status: error.status, detail: error.message } },
            }),
        );
        app.use(async (context, next) => {
            const route = routes[context.path];
            await (route ? route(context) : next());
        });
        app.use(notFoundHandler());
        server = await serve(createServer(app.callback()));
    });

    after(() => server.close());

    test("converts ctx.throw and keeps its headers", async () => {
        const response = await request("/throw");

        assert.equal(response.status, 401);
        assert.equal(response.headers["www-authenticate"], "Bearer");
        assert.equal(JSON.parse(response.body).detail, "no token");
    });

    test("emits the error event with the thrown value", async () => {
        await request("/throw");

        assert.equal(emitted.at(-1).path, "/throw");
        assert.equal(emitted.at(-1).error, reports.at(-1).original);
    });

    test("emits an error for a thrown value that is not one", async () => {
        const response = await request("/string");

        assert.equal(response.status, 500);
        assert.ok(!response.body.includes(marker));
        assert.equal(emitted.at(-1).error.cause, marker);
    });

    test("leaves a 404 that has a body", async () => {
        const response = await request("/own-404");

        assert.equal(response.body, "nothing here");
    });

    test("answers a 404 without body when the handler is registered after the routes", async () => {
        const response = await request("/nothing");

        assert.equal(response.status, 404);
        assert.equal(JSON.parse(response.body).status, 404);
    });

    test("leaves a response that is empty on purpose", async () => {
        const response = await request("/no-content");

        assert.equal(response.status, 204);
    });

    test("keeps the status of a format without body", async () => {
        const response = await request("/empty-format");

        assert.equal(response.status, 404);
        assert.equal(response.body, "");
        assert.equal(response.headers["content-type"], undefined);
    });

    test("replaces a body that was not sent yet", async () => {
        const response = await request("/stream");

        assert.equal(response.status, 404);
        assert.equal(response.headers.etag, undefined);
        assert.equal(JSON.parse(response.body).detail, "replaced");
    });

    test("reports and destroys a response already started", async () => {
        const count = reports.length;

        await assert.rejects(request("/started"));

        assert.equal(reports.length, count + 1);
        assert.equal(emitted.at(-1).path, "/started");
    });
});
