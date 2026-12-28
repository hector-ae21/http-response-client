import { test } from "node:test";
import assert from "node:assert/strict";
import { Readable } from "node:stream";
import {
    HttpError,
    NotFound,
    ServiceUnavailable,
    createError,
    toProblem,
} from "../dist/esm/index.js";
import { ensureOk, errorFromResponse, parseError } from "../dist/esm/client/index.js";

const marker = "s3cr3t-marker-9f2c";
const defaultMessage = new NotFound().message;

const from = (body, { status = 404, type = "application/json" } = {}) =>
    errorFromResponse({ status, headers: { "Content-Type": type }, body });

const respond = (body, init = {}) => new Response(body, { status: 404, ...init });

test("reads a problem document", () => {
    const body = {
        type: "https://example.com/x",
        title: "Missing",
        status: 500,
        detail: "No user",
        instance: "/users/1",
        code: "NO_USER",
        details: [1],
        params: { id: "1" },
        trace: "abc",
    };

    for (const type of ["application/problem+json; charset=utf-8", "application/json"]) {
        for (const sent of [body, JSON.stringify(body)]) {
            const error = from(sent, { type });

            assert.ok(error instanceof NotFound);
            assert.equal(error.status, 404);
            assert.deepEqual(
                [error.message, error.title, error.type, error.instance, error.code],
                ["No user", "Missing", body.type, body.instance, "NO_USER"],
            );
            assert.deepEqual(
                [error.details, error.params, error.extensions],
                [[1], { id: "1" }, { trace: "abc" }],
            );
        }
    }
});

test("reads the bodies of classic handlers, Nest and Fastify", () => {
    const classic = from({ name: "UserMissing", message: "No user" });
    const nest = from({ statusCode: 400, message: "No user", error: "Not Found" });
    const list = from({ statusCode: 400, message: ["a", 1, "b"], error: "Bad Request" });
    const fastify = from({ statusCode: 404, code: "FST_X", error: "Not Found", message: "No" });

    assert.deepEqual([classic.name, classic.message], ["UserMissing", "No user"]);
    assert.deepEqual([nest.name, nest.message, nest.status], ["NotFound", "No user", 404]);
    assert.deepEqual([list.message, list.details], ["a, b", ["a", "b"]]);
    assert.deepEqual([fastify.code, fastify.message], ["FST_X", "No"]);
});

test("keeps unknown text out of the message", () => {
    for (const body of [
        `<html>${marker}</html>`,
        marker,
        { error: marker },
        { message: marker },
        [marker],
        `"${marker}"`,
        null,
        undefined,
        42,
    ]) {
        const error = from(body);

        assert.equal(error.message, defaultMessage);
        assert.ok(!JSON.stringify(error).includes(marker));
    }
    assert.equal(from(marker).remote.body, marker);
});

test("ignores members of the wrong type", () => {
    const error = from(
        {
            type: 1,
            title: {},
            status: "404",
            detail: ["x"],
            instance: null,
            code: 7,
            params: [1],
        },
        { type: "application/problem+json" },
    );

    assert.deepEqual(toProblem(error), {
        type: "about:blank",
        title: "Not Found",
        status: 404,
        detail: defaultMessage,
    });
    assert.equal(error.params, undefined);
});

test("does not let a hostile body pollute prototypes or throw", () => {
    const hostile =
        '{"status":400,"title":"x","__proto__":{"polluted":1},"constructor":{"prototype":{"polluted":1}},' +
        '"params":{"__proto__":{"polluted":1},"constructor":1,"ok":1},' +
        '"details":[{"__proto__":{"polluted":1}}],' +
        `"deep":${"[".repeat(100000)}${"]".repeat(100000)}}`;
    const error = from(hostile);
    const merged = Object.assign({}, error.params);

    assert.equal({}.polluted, undefined);
    assert.deepEqual(error.params, { ok: 1 });
    assert.equal(Object.getPrototypeOf(merged), Object.prototype);
    assert.equal(Object.getPrototypeOf(error.extensions), Object.prototype);
    assert.equal(Object.hasOwn(error.extensions, "constructor"), false);
    assert.equal(Object.hasOwn(error.details[0], "__proto__"), false);
    assert.doesNotThrow(() => JSON.stringify(error));

    const throwing = {
        status: 400,
        get title() {
            throw new Error("no");
        },
    };
    assert.equal(errorFromResponse({ status: 400, body: throwing }).status, 400);
});

test("keeps the response in remote, which is not enumerable", () => {
    const error = errorFromResponse({
        status: 503,
        url: "https://api.example.com/x",
        headers: { "Retry-After": "120", "Set-Cookie": ["a=1", "b=2"], "x-n": 3, "x-o": {} },
        body: "down",
    });

    assert.ok(error instanceof ServiceUnavailable);
    assert.deepEqual(error.remote, {
        status: 503,
        url: "https://api.example.com/x",
        headers: { "retry-after": "120", "set-cookie": "a=1, b=2", "x-n": "3" },
        body: "down",
        retryAfter: 120,
    });
    assert.deepEqual(error.headers, {});
    assert.equal(Object.keys(error).includes("remote"), false);
});

test("reads retry-after as seconds or as a date", () => {
    const seconds = (value) =>
        errorFromResponse({ status: 429, headers: { "retry-after": value } }).remote.retryAfter;
    const later = seconds(new Date(Date.now() + 60000).toUTCString());

    assert.ok(later >= 58 && later <= 61);
    assert.equal(seconds("Wed, 21 Oct 2015 07:28:00 GMT"), 0);
    for (const value of ["soon", "1.5", "-1", "", "9".repeat(400)]) {
        assert.equal(seconds(value), undefined);
    }
});

test("gives no error below 400", async () => {
    for (const status of [0, 200, 204, 304, 399]) {
        assert.equal(errorFromResponse({ status }), undefined);
        assert.equal(await parseError({ status }), undefined);
        assert.deepEqual(await ensureOk({ status }), { status });
    }
    const response = new Response("ok");
    assert.equal(await ensureOk(response), response);
    assert.equal(await response.text(), "ok");
});

test("throws the error of a fetch response", async () => {
    const response = respond(JSON.stringify({ name: "NotFound", message: "No user" }));

    await assert.rejects(ensureOk(response), (error) => {
        assert.ok(error instanceof NotFound);
        assert.equal(error.message, "No user");
        return true;
    });
});

test("gives the status of a body that cannot be read", async () => {
    const consumed = respond("{}");
    await consumed.text();
    const locked = respond("{}");
    locked.body.getReader();
    const failing = respond(
        new ReadableStream({ pull: (controller) => controller.error(new Error("cut")) }),
    );
    const rejecting = { status: 404, text: () => Promise.reject(new Error("no")) };

    for (const response of [consumed, locked, failing, rejecting, respond(null)]) {
        const error = await parseError(response);

        assert.ok(error instanceof NotFound);
        assert.equal(error.message, defaultMessage);
    }
    assert.equal((await parseError(respond("x", { status: 599 }))).status, 599);
});

test("reads a stream only up to the limit and cancels it", async () => {
    let cancelled = false;
    let chunks = 0;
    const endless = new ReadableStream({
        pull(controller) {
            chunks += 1;
            controller.enqueue(new Uint8Array(64 * 1024).fill(97));
        },
        cancel() {
            cancelled = true;
        },
    });
    const error = await parseError(respond(endless));

    assert.equal(error.remote.body.length, 1024 * 1024);
    assert.equal(cancelled, true);
    assert.ok(chunks < 25);
});

test("applies maxBodySize to every kind of body", async () => {
    const body = JSON.stringify({ name: "A", message: "b".repeat(50) });
    const options = { maxBodySize: 10 };

    for (const error of [
        await parseError(respond(body), options),
        await parseError({ status: 404, body: Readable.from([Buffer.from(body)]) }, options),
        await parseError({ status: 404, text: async () => body }, options),
        errorFromResponse({ status: 404, body }, options),
    ]) {
        assert.equal(error.message, defaultMessage);
        assert.equal(error.remote.body, body.slice(0, 10));
    }
    assert.equal((await parseError(respond(body), { maxBodySize: body.length })).name, "A");
});

test("reads Node streams and characters split between chunks", async () => {
    const bytes = Buffer.from(JSON.stringify({ name: "A", message: "caf\u00e9" }));
    const cut = bytes.indexOf(0xc3) + 1;
    const body = Readable.from([bytes.subarray(0, cut), bytes.subarray(cut)]);

    assert.equal((await parseError({ status: 404, body })).message, "caf\u00e9");
});

test("treats a status above 599 as a server error", async () => {
    for (const status of [600, 999]) {
        for (const error of [
            errorFromResponse({ status }),
            await parseError({ status, text: async () => "" }),
        ]) {
            assert.equal(error.constructor, HttpError);
            assert.deepEqual([error.status, error.remote.status], [500, status]);
            assert.equal(error.expose, false);
        }
        await assert.rejects(ensureOk({ status }), { status: 500 });
    }
});

test("keeps the headers read before one that cannot be", () => {
    const headers = {
        forEach(add) {
            add("1", "retry-after");
            throw new Error("no");
        },
    };
    const error = errorFromResponse({ status: 503, headers });

    assert.deepEqual(error.remote.headers, { "retry-after": "1" });
});

test("creates an HttpError for a status without a class", () => {
    const error = errorFromResponse({ status: 499, body: null });

    assert.equal(error.constructor, createError(499).constructor);
    assert.equal(error.status, 499);
});
