import { describe, test, before, after } from "node:test";
import assert from "node:assert/strict";
import { request as httpRequest } from "node:http";
import express4 from "express4";
import express5 from "express5";
import { createError, NotFound } from "../dist/esm/index.js";
import { errorHandler, notFoundHandler } from "../dist/esm/express/index.js";

const marker = "s3cr3t-marker-9f2c";
const reported = [];
const passed = [];

function application(express) {
    const app = express();
    app.use(express.json());
    app.get("/throw", () => {
        throw new NotFound("missing", { code: "NO_USER" });
    });
    app.get("/next", (_request, _response, next) => next(new Error(marker)));
    app.get("/rejected", async () => {
        throw new NotFound("rejected");
    });
    app.get("/started", (_request, response, next) => {
        response.write("partial");
        next(new Error(marker));
    });
    app.get("/not-modified", () => {
        throw createError(304, { headers: { etag: '"1"' } });
    });
    app.get("/half-prepared", (_request, response) => {
        response.setHeader("Content-Encoding", "gzip");
        response.setHeader("ETag", '"abc"');
        response.setHeader("Cache-Control", "public, max-age=3600");
        throw new NotFound("half prepared");
    });
    app.get("/users/:id", (_request, response) => response.end("ok"));
    app.post("/json", (_request, response) => response.end("ok"));
    app.use(notFoundHandler());
    app.use(errorHandler({ onError: (original, report) => reported.push({ original, report }) }));
    app.use((error, _request, response, _next) => {
        passed.push(error);
        response.end();
    });
    return app;
}

function send(port, path, { method = "GET", body, headers } = {}) {
    return new Promise((resolve, reject) => {
        const request = httpRequest({ port, path, method, headers }, (response) => {
            let text = "";
            response.setEncoding("utf8");
            response.on("data", (chunk) => (text += chunk));
            response.on("end", () =>
                resolve({ status: response.statusCode, headers: response.headers, body: text }),
            );
        });
        request.on("error", reject);
        request.end(body);
    });
}

for (const [version, express] of [
    [4, express4],
    [5, express5],
]) {
    describe(`Express ${version}`, () => {
        let server;
        let port;
        const get = (path, options) => send(port, path, options);

        before(async () => {
            server = application(express).listen(0);
            await new Promise((resolve) => server.once("listening", resolve));
            port = server.address().port;
        });

        after(() => new Promise((resolve) => server.close(resolve)));

        test("answers a thrown error", async () => {
            const response = await get("/throw");

            assert.equal(response.status, 404);
            assert.equal(response.headers["content-type"], "application/problem+json");
            assert.equal(Number(response.headers["content-length"]), response.body.length);
            assert.deepEqual(JSON.parse(response.body), {
                type: "about:blank",
                title: "Not Found",
                status: 404,
                detail: "missing",
                code: "NO_USER",
            });
            assert.equal(reported.at(-1).report.request.url, "/throw");
        });

        test("hides an error given to next", async () => {
            const response = await get("/next");

            assert.equal(response.status, 500);
            assert.ok(!JSON.stringify(response).includes(marker));
        });

        test("answers a rejected promise", { skip: version === 4 }, async () => {
            const response = await get("/rejected");

            assert.equal(JSON.parse(response.body).detail, "rejected");
        });

        test("answers 400 to malformed JSON", async () => {
            const response = await get("/json", {
                method: "POST",
                body: "{",
                headers: { "content-type": "application/json" },
            });

            assert.equal(response.status, 400);
            assert.equal(JSON.parse(response.body).title, "Bad Request");
        });

        test("answers 400 to a path that cannot be decoded", async () => {
            const response = await get("/users/%E0%A4%A");

            assert.equal(response.status, 400);
            assert.equal(JSON.parse(response.body).title, "Bad Request");
        });

        test("passes on an error when the response has started", async () => {
            const count = reported.length;
            const response = await get("/started");

            assert.equal(response.status, 200);
            assert.equal(response.body, "partial");
            assert.equal(passed.at(-1).message, marker);
            assert.equal(reported.length, count + 1);
        });

        test("answers HEAD without a body", async () => {
            const response = await get("/throw", { method: "HEAD" });

            assert.equal(response.status, 404);
            assert.equal(response.body, "");
            assert.ok(Number(response.headers["content-length"]) > 0);
        });

        test("answers 304 without a body", async () => {
            const response = await get("/not-modified");

            assert.equal(response.status, 304);
            assert.equal(response.body, "");
            assert.equal(response.headers.etag, '"1"');
            assert.equal(response.headers["content-type"], undefined);
        });

        test("removes the headers of a half-prepared response", async () => {
            const response = await fetch(`http://localhost:${port}/half-prepared`);

            assert.equal(response.status, 404);
            assert.equal((await response.json()).detail, "half prepared");
            for (const name of ["content-encoding", "etag", "cache-control"]) {
                assert.equal(response.headers.get(name), null, name);
            }
        });

        test("answers the requests that no route handled", async () => {
            const response = await get("/nothing");

            assert.equal(response.status, 404);
            assert.equal(JSON.parse(response.body).title, "Not Found");
        });
    });
}
