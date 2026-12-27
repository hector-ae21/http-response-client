import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import axios from "axios";
import express from "express5";
import { BadGateway, NotFound, defineErrors, forward } from "../dist/esm/index.js";
import { errorHandler } from "../dist/esm/express/index.js";
import { ensureOk, errorFromResponse } from "../dist/esm/client/index.js";

const marker = "s3cr3t-marker-9f2c";

const errors = defineErrors({
    USER_NOT_FOUND: { status: 404, message: ({ id }) => `User ${id} does not exist` },
    OUT_OF_CREDIT: { status: 402, message: "Out of credit" },
});

const servers = [];
const reported = [];
let serviceB;
let serviceA;

async function listen(routes) {
    const app = express();
    routes(app);
    app.use(errorHandler({ onError: (original) => reported.push(original) }));
    const server = app.listen(0);
    await new Promise((resolve) => server.once("listening", resolve));
    servers.push(server);
    return `http://127.0.0.1:${server.address().port}`;
}

before(async () => {
    serviceB = await listen((app) => {
        app.get("/users/:id", (request) => {
            throw errors.USER_NOT_FOUND({ id: request.params.id });
        });
        app.get("/private", (_request, response) => {
            response.setHeader("x-internal", marker);
            throw new NotFound(marker, {
                code: marker,
                details: marker,
                headers: { "x-error": marker },
            });
        });
        app.get("/credit", () => {
            throw errors.OUT_OF_CREDIT({ retryAfter: 30, headers: { "x-error": marker } });
        });
        app.get("/ok", (_request, response) => response.json({ ok: true }));
        app.get("/half-prepared", (_request, response) => {
            response.setHeader("ETag", '"abc"');
            response.setHeader("Cache-Control", "max-age=60");
            response.setHeader("Expires", "Wed, 21 Oct 2015 07:28:00 GMT");
            response.setHeader("Last-Modified", "Wed, 21 Oct 2015 07:28:00 GMT");
            response.setHeader("Content-Length", "999");
            throw new (class extends Error {})();
        });
        app.get("/not-modified", (_request, response) => {
            response.setHeader("ETag", '"abc"');
            response.setHeader("Cache-Control", "max-age=60");
            response.setHeader("Expires", "Wed, 21 Oct 2015 07:28:00 GMT");
            response.setHeader("Last-Modified", "Wed, 21 Oct 2015 07:28:00 GMT");
            response.setHeader("Content-Length", "999");
            throw errors304.NOT_MODIFIED();
        });
    });
    serviceA = await listen((app) => {
        const call = async (path) => ensureOk(await fetch(`${serviceB}${path}`));
        app.get("/plain/*path", async (request) => {
            await call(`/${request.params.path.join("/")}`);
        });
        app.get("/forward/*path", async (request) => {
            try {
                await call(`/${request.params.path.join("/")}`);
            } catch (error) {
                throw forward(error);
            }
        });
    });
});

after(async () => {
    for (const server of servers) {
        await new Promise((resolve) => server.close(resolve));
    }
});

const errors304 = defineErrors({ NOT_MODIFIED: { status: 304, message: "Not modified" } });

const failure = async (url) => {
    try {
        await ensureOk(await fetch(url));
    } catch (error) {
        return error;
    }
    throw new Error("no error");
};

test("recovers in the client what the server threw", async () => {
    const error = await failure(`${serviceB}/users/42`);

    assert.ok(error instanceof NotFound);
    assert.equal(errors.USER_NOT_FOUND.is(error), true);
    assert.equal(error.params.id, "42");
    assert.equal(error.message, "User 42 does not exist");
    assert.equal((await ensureOk(await fetch(`${serviceB}/ok`))).status, 200);
});

test("answers 502 for the error of another service and leaks nothing of it", async () => {
    for (const path of ["private", "credit"]) {
        const response = await fetch(`${serviceA}/plain/${path}`);
        const sent = JSON.stringify([[...response.headers], await response.text()]);

        assert.equal(response.status, 502);
        assert.ok(!sent.includes(marker));
        assert.ok(!sent.includes("OUT_OF_CREDIT"));
        assert.equal(response.headers.get("retry-after"), null);
    }
    assert.equal(reported.at(-1).status, 402);
    assert.ok((await failure(`${serviceA}/plain/users/1`)) instanceof BadGateway);
});

test("passes a forwarded error to the client of the chain", async () => {
    const error = await failure(`${serviceA}/forward/users/7`);

    assert.equal(errors.USER_NOT_FOUND.is(error), true);
    assert.equal(error.params.id, "7");

    const response = await fetch(`${serviceA}/forward/credit`);
    assert.equal(response.status, 402);
    assert.equal(response.headers.get("retry-after"), "30");
    assert.equal(response.headers.get("x-error"), null);
});

test("works with an axios interceptor", async () => {
    const api = axios.create({ baseURL: serviceB });
    api.interceptors.response.use(undefined, (error) => {
        const { response } = error;
        const httpError =
            response &&
            errorFromResponse({
                status: response.status,
                headers: response.headers,
                body: response.data,
                url: response.config.url,
            });
        throw httpError ?? error;
    });

    await assert.rejects(api.get("/users/9"), (error) => {
        assert.equal(errors.USER_NOT_FOUND.is(error), true);
        assert.equal(error.params.id, "9");
        assert.equal(error.remote.headers["content-type"], "application/problem+json");
        return true;
    });
    await assert.rejects(api.get("/credit"), (error) => error.remote.retryAfter === 30);
});

const cacheHeaders = ["etag", "cache-control", "expires", "last-modified"];

test("removes stale headers of an error and keeps the cache headers of a 304", async () => {
    const failed = await fetch(`${serviceB}/half-prepared`);
    assert.equal(failed.status, 500);
    assert.equal((await failed.json()).status, 500);
    for (const name of cacheHeaders) assert.equal(failed.headers.get(name), null, name);

    const response = await fetch(`${serviceB}/not-modified`);
    assert.equal(response.status, 304);
    for (const name of cacheHeaders) assert.notEqual(response.headers.get(name), null, name);
    assert.equal(response.headers.get("content-length"), null);
});
