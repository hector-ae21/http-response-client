import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { NotFound } from "../dist/esm/index.js";
import { sendError, withErrors } from "../dist/esm/node/index.js";
import { send, serve } from "./support/http.mjs";

const marker = "s3cr3t-marker-9f2c";
const reports = [];
const options = { onError: (original, report) => reports.push({ original, report }) };
let application;

before(async () => {
    const listener = withErrors((request, response) => {
        if (request.url === "/sync") throw new NotFound("sync");
        if (request.url === "/rejected") return Promise.reject(new NotFound("rejected"));
        if (request.url === "/send") {
            return sendError(response, new NotFound("sent"), options, request);
        }
        if (request.url === "/started") {
            response.write("partial");
            throw new Error(marker);
        }
        if (request.url === "/trailer") {
            response.setHeader("trailer", "x-checksum");
            response.statusMessage = "bad\r\nmessage";
            throw new NotFound("trailer");
        }
        if (request.url === "/ended") {
            response.end("done");
            throw new Error(marker);
        }
        response.end("ok");
    }, options);
    application = await serve(createServer(listener));
});

after(() => application.close());

const get = (path) => send(application.port, path);

test("answers a synchronous throw and a rejected promise", async () => {
    for (const [path, detail] of [
        ["/sync", "sync"],
        ["/rejected", "rejected"],
        ["/send", "sent"],
    ]) {
        const response = await get(path);

        assert.equal(response.status, 404);
        assert.equal(JSON.parse(response.body).detail, detail);
        assert.equal(reports.at(-1).report.request.url, path);
    }
    assert.equal((await get("/ok")).body, "ok");
});

test("destroys the connection when the response has started", async () => {
    const count = reports.length;

    await assert.rejects(get("/started"));
    assert.equal(reports.length, count + 1);
    assert.equal(reports.at(-1).original.message, marker);
});

test("leaves a finished response as it is", async () => {
    const count = reports.length;

    assert.equal((await get("/ended")).body, "done");
    assert.equal(reports.length, count + 1);
});

test("answers when the route set a Trailer and an invalid status message", async () => {
    const response = await get("/trailer");

    assert.equal(response.status, 404);
    assert.equal(response.headers.trailer, undefined);
    assert.equal(JSON.parse(response.body).detail, "trailer");
});

const failing = (failures) => {
    const calls = [];
    const headers = new Map([["x-kept", "yes"]]);
    const call = (name) => {
        calls.push(name);
        if (failures.includes(name)) throw new Error(marker);
    };
    const response = {
        headersSent: false,
        writableEnded: false,
        statusCode: 200,
        getHeaderNames: () => [...headers.keys()],
        setHeader: (name, value) => {
            if (name === "content-type") throw new Error(marker);
            headers.set(name, value);
        },
        removeHeader: (name) => headers.delete(name),
        end: () => call("end"),
        destroy: () => call("destroy"),
    };
    return { response, headers, calls };
};

test("sends an empty 500 when the error cannot be written, or destroys", () => {
    const written = failing([]);
    sendError(written.response, new NotFound());

    assert.equal(written.response.statusCode, 500);
    assert.deepEqual([...written.headers], [["content-length", 0]]);
    assert.deepEqual(written.calls, ["end"]);

    const broken = failing(["end", "destroy"]);
    assert.doesNotThrow(() => sendError(broken.response, new NotFound()));
    assert.deepEqual(broken.calls, ["end", "destroy"]);
});
