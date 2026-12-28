import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { createRequire } from "node:module";
import { runInNewContext } from "node:vm";
import createHttpError from "http-errors";
import Boom from "@hapi/boom";
import olderCopy from "http-response-client-2.0.4";
import * as previousCopy from "http-response-client-2.4";
import * as library from "../dist/esm/index.js";
import { errorFromResponse } from "../dist/esm/client/index.js";

const {
    BadGateway,
    BadRequest,
    HttpError,
    InternalServerError,
    NotFound,
    Unauthorized,
    createError,
    isHttpError,
    renderError,
    toHttpError,
    toProblem,
} = library;

const marker = "s3cr3t-marker-9f2c";
const notFoundMessage =
    "The requested resource could not be found but may be available in the future";

const classes = Object.entries(library).filter(
    ([, value]) => typeof value === "function" && typeof value.status === "number",
);
const firstCopy = createRequire(import.meta.url)("http-response-client-1").default;

const sent = (result) =>
    JSON.stringify([result.status, result.headers, result.body === null ? null : result.body]);

test("exports every class by name", () => {
    for (const [name, ErrorClass] of classes) {
        assert.equal(ErrorClass.name, name);
        assert.equal(new ErrorClass().name, name);
    }
});

for (const [exported, ErrorClass] of classes) {
    test(`${exported} accepts both constructor forms`, () => {
        const positional = new ErrorClass("first", { code: "A" });
        const named = new ErrorClass({ message: "second", code: "B" });
        const bare = new ErrorClass(undefined, { code: "C" });

        assert.deepEqual([positional.message, positional.code], ["first", "A"]);
        assert.deepEqual([named.message, named.code], ["second", "B"]);
        assert.deepEqual([bare.message, bare.code], [new ErrorClass().message, "C"]);
        assert.ok(positional instanceof ErrorClass && positional instanceof HttpError);
        assert.equal(positional.status, ErrorClass.status);
        assert.equal(positional.statusCode, ErrorClass.status);
        assert.equal(createError(ErrorClass.status).constructor, ErrorClass);
    });
}

test("names every constructor after its export, in both builds", () => {
    const required = createRequire(import.meta.url)("../dist/cjs/index.js");

    for (const build of [library, required]) {
        for (const [name] of classes) {
            const ErrorClass = build[name];
            assert.equal(ErrorClass.name, name);
            assert.equal(new ErrorClass().constructor.name, name);
            assert.equal(build.createError(ErrorClass.status).constructor.name, name);
        }
    }
});

test("keeps one class per status within a module format", () => {
    assert.ok(createError(404) instanceof NotFound);
    assert.equal(new NotFound() instanceof BadRequest, false);
});

test("builds errors from the base class and createError", () => {
    const base = new HttpError(404);
    assert.deepEqual([base.name, base.message], ["HttpError", "An unexpected error occurred"]);
    assert.equal(new HttpError().status, 500);
    assert.equal(new HttpError(409, "taken").message, "taken");
    assert.equal(new HttpError(409, { message: "taken", name: "Taken" }).name, "Taken");
    for (const status of [306, 499]) {
        const error = createError(status);
        assert.equal(error.constructor, HttpError);
        assert.deepEqual(
            [error.status, error.name, error.message],
            [status, "HttpError", "An unexpected error occurred"],
        );
    }
    assert.equal(createError(404).name, "NotFound");
    assert.equal(createError(404).message, notFoundMessage);
    assert.equal(createError(404, { name: "Custom" }).name, "Custom");
    assert.ok(createError(404, { name: "Custom" }) instanceof NotFound);
    assert.equal(createError(404, "gone", { code: "X" }).code, "X");
    assert.equal(createError(425).name, "TooEarly");
});

test("takes an Error given as options for the cause, without its message", () => {
    const failure = Object.assign(new TypeError(marker), {
        code: marker,
        details: marker,
        headers: { "x-secret": marker },
        expose: true,
    });
    const elsewhere = runInNewContext(`new Error("elsewhere")`);
    const errors = [
        new BadRequest(failure),
        new BadRequest(undefined, failure),
        new HttpError(500, failure),
        createError(500, failure),
        createError(400, "text", failure),
        library.defineErrors({ BROKEN: { status: 409, message: "Broken" } }).BROKEN(failure),
    ];

    for (const error of errors) {
        assert.equal(error.cause, failure);
        assert.equal(error.details, undefined);
        assert.deepEqual(error.headers, {});
        assert.notEqual(error.code, marker);
        assert.ok(!sent(renderError(error)).includes(marker));
    }
    assert.equal(new BadRequest(failure).message, new BadRequest().message);
    assert.equal(new BadRequest(failure).name, "BadRequest");
    assert.equal(new BadRequest(failure, { code: "X" }).code, "X");
    assert.equal(new BadRequest(elsewhere).cause, elsewhere);
});

test("turns an invalid status into 500", () => {
    for (const status of [200, 299, 600, 404.5, Number.NaN, "404"]) {
        assert.equal(new HttpError(status).status, 500);
        assert.equal(createError(status).status, 500);
    }
});

test("has no response, toObject or msg", () => {
    const error = new NotFound({ msg: "missing" });

    assert.equal(error.response, undefined);
    assert.equal(error.toObject, undefined);
    assert.equal(error.message, notFoundMessage);
    assert.equal(library.default, undefined);
    assert.equal(library.DefaultError, undefined);
    assert.equal(library.Unused, undefined);
});

test("shows the name in the stack without making it enumerable", () => {
    const error = new NotFound("missing");

    assert.ok(error.stack.startsWith("NotFound: missing\n"));
    assert.ok(!Object.keys(error).includes("name"));
    assert.equal(String(error), "NotFound: missing");
});

test("stores every option", () => {
    const cause = new Error("why");
    const error = new BadRequest("message", {
        name: "Name",
        code: "CODE",
        details: { field: "a" },
        cause,
        headers: { "X-Trace": "1", "x-count": 2 },
        expose: false,
        type: "https://example.com/problems/code",
        title: "Title",
        instance: "/items/1",
        extensions: { extra: true },
    });

    assert.equal(error.name, "Name");
    assert.equal(error.code, "CODE");
    assert.deepEqual(error.details, { field: "a" });
    assert.equal(error.cause, cause);
    assert.deepEqual(error.headers, { "x-trace": "1", "x-count": "2" });
    assert.equal(error.expose, false);
    assert.equal(error.type, "https://example.com/problems/code");
    assert.equal(error.title, "Title");
    assert.equal(error.instance, "/items/1");
    assert.deepEqual(error.extensions, { extra: true });
});

test("turns the header shortcuts into headers", () => {
    const date = new Date("2030-01-01T00:00:00Z");
    const error = new Unauthorized({
        location: "/login",
        retryAfter: 1.5,
        allow: ["GET", "HEAD"],
        authenticate: ["Bearer", "Basic"],
    });

    assert.deepEqual(error.headers, {
        location: "/login",
        "retry-after": "2",
        allow: "GET, HEAD",
        "www-authenticate": ["Bearer", "Basic"],
    });
    assert.equal(new Unauthorized({ retryAfter: date }).headers["retry-after"], date.toUTCString());
    assert.equal(
        new Unauthorized({ authenticate: "Bearer" }).headers["www-authenticate"],
        "Bearer",
    );
    assert.deepEqual(new Unauthorized({ retryAfter: new Date("nope") }).headers, {});
    assert.deepEqual(new Unauthorized({ retryAfter: -1 }).headers, {});
});

test("exposes errors below 500 only by default", () => {
    assert.equal(new BadRequest().expose, true);
    assert.equal(new InternalServerError().expose, false);
    assert.equal(createError(503, { expose: true }).expose, true);
});

test("recognises errors by brand", () => {
    assert.equal(isHttpError(new NotFound()), true);
    assert.equal(isHttpError({ [Symbol.for("http-response-client.error")]: true }), true);
    for (const value of [null, undefined, "x", 404, {}, new Error(), olderCopy.createError(404)]) {
        assert.equal(isHttpError(value), false);
    }
});

test("builds the problem document", () => {
    assert.deepEqual(toProblem(new NotFound("missing", { code: "NO_USER" })), {
        type: "about:blank",
        title: "Not Found",
        status: 404,
        detail: "missing",
        code: "NO_USER",
    });
    assert.deepEqual(toProblem(createError(499)), {
        type: "about:blank",
        status: 499,
        detail: "An unexpected error occurred",
    });
    const error = new BadRequest("bad", {
        details: [1],
        extensions: { extra: 1, status: 1, detail: "no", title: "no", type: "no" },
        instance: "/a",
    });
    assert.deepEqual(toProblem(error), {
        type: "about:blank",
        title: "Bad Request",
        status: 400,
        detail: "bad",
        instance: "/a",
        details: [1],
        extra: 1,
    });
    assert.deepEqual(toProblem(error, { expose: false }), {
        type: "about:blank",
        title: "Bad Request",
        status: 400,
        detail: "Missing or invalid data was provided in the request",
        instance: "/a",
    });
    assert.deepEqual(JSON.parse(JSON.stringify(error)), toProblem(error));
});

test("converts errors of this library to themselves", () => {
    const error = new NotFound();

    assert.equal(toHttpError(error), error);
});

for (const [version, older] of [
    ["1.x", firstCopy],
    ["2.0.x", olderCopy],
]) {
    test(`converts errors of a ${version} copy of the library`, () => {
        const original = new older.errors.NotFound({ msg: "old" });
        const error = toHttpError(original);

        assert.equal(isHttpError(original), false);
        assert.ok(error instanceof NotFound);
        assert.deepEqual([error.name, error.message], ["NotFound", "old"]);
        assert.equal(error.cause, original);
        assert.equal(toHttpError(older.createError(500, { msg: marker })).expose, false);
        assert.ok(!renderError(older.createError(500, { msg: marker })).body.includes(marker));
        const custom = toHttpError(older.createError(404, { name: "Mine" }));
        assert.deepEqual([custom.name, custom.message], ["Mine", "An unexpected error occurred"]);
        const limited = toHttpError(new older.errors.TooManyRequests({ msg: "slow" }));
        assert.ok(limited instanceof library.TooManyRequests);
    });
}

test("recognises the errors of a 2.x copy by their brand", () => {
    const original = new previousCopy.NotFound("old", { code: "NO_USER" });

    assert.equal(isHttpError(original), true);
    assert.equal(toHttpError(original), original);
    assert.equal(JSON.parse(renderError(original).body).detail, "old");
    assert.deepEqual(JSON.parse(renderError(original, { format: "classic" }).body), {
        name: "NotFound",
        message: "old",
    });
    assert.ok(!renderError(new previousCopy.InternalServerError(marker)).body.includes(marker));
});

test("reads the errors that a 2.x server sends, by status and code", () => {
    const declare = (build) =>
        build.defineErrors({ SLOW_DOWN: { status: 429, message: "Slow down" } });
    const errors = declare(library);

    for (const [ErrorClass, sentBy] of [
        [library.ImATeapot, new previousCopy.ImATeapot()],
        [library.UpgradeRequired, new previousCopy.UpgradeRequired()],
        [library.TooManyRequests, new previousCopy.TooManyRequests()],
    ]) {
        for (const format of ["problem", "classic"]) {
            const response = previousCopy.renderError(sentBy, { format });
            const error = errorFromResponse(response);
            assert.ok(error instanceof ErrorClass, format);
            assert.equal(error.status, ErrorClass.status);
            assert.equal(error.message, sentBy.message);
        }
    }
    const response = previousCopy.renderError(declare(previousCopy).SLOW_DOWN());
    assert.equal(errors.SLOW_DOWN.is(errorFromResponse(response)), true);
});

test("converts http-errors", () => {
    const original = createHttpError(401, "who", {
        headers: { "WWW-Authenticate": "Bearer" },
        code: "NO_TOKEN",
    });
    const error = toHttpError(original);

    assert.ok(error instanceof Unauthorized);
    assert.deepEqual([error.message, error.expose, error.code], ["who", true, "NO_TOKEN"]);
    assert.deepEqual(error.headers, { "www-authenticate": "Bearer" });
    assert.equal(error.cause, original);

    const hidden = toHttpError(createHttpError(503, marker, { code: marker }));
    assert.deepEqual([hidden.status, hidden.expose, hidden.code], [503, false, undefined]);
    assert.equal(toHttpError(createHttpError(400, "x", { expose: false })).expose, false);
});

test("converts Boom errors", () => {
    const error = toHttpError(Boom.unauthorized("who", "Bearer"));

    assert.ok(error instanceof Unauthorized);
    assert.deepEqual([error.message, error.expose], ["who", true]);
    assert.equal(error.headers["www-authenticate"], 'Bearer error="who"');

    const hidden = toHttpError(Boom.badImplementation(marker));
    assert.ok(hidden instanceof InternalServerError);
    assert.equal(hidden.expose, false);
    assert.ok(!renderError(Boom.badGateway(marker)).body.includes(marker));
});

test("takes only a real Error for one of http-errors or Boom", () => {
    const boom = Boom.forbidden("not yours");
    const elsewhere = runInNewContext(
        `Object.assign(new Error("elsewhere"), { isBoom: true, output: { statusCode: 409 } })`,
    );
    const tagged = {
        [Symbol.toStringTag]: "Error",
        expose: true,
        status: 403,
        message: marker,
    };

    assert.equal(toHttpError(boom).status, 403);
    assert.equal(toHttpError(elsewhere).status, 409);
    for (const value of [{ ...boom }, JSON.parse(JSON.stringify(boom)), tagged]) {
        assert.equal(toHttpError(value).status, 500);
    }
});

test("answers 502 for a Boom error that reports the response of another service", () => {
    const upstream = new Boom.Boom(`Response Error: 401 ${marker}`, {
        statusCode: 401,
        data: { isResponseError: true, payload: marker },
    });
    const error = toHttpError(upstream);

    assert.ok(error instanceof BadGateway);
    assert.equal(error.cause, upstream);
    assert.ok(!renderError(upstream).body.includes(marker));
});

test("keeps the default message of a Boom error whose payload message was removed", () => {
    const removed = Boom.notFound(marker);
    delete removed.output.payload.message;
    const emptied = Boom.notFound(marker);
    emptied.output.payload.message = "";

    for (const value of [removed, emptied]) {
        const error = toHttpError(value);
        assert.equal(error.message, new NotFound().message);
    }
});

test("does not throw for a branded value that is hostile", () => {
    const hostile = new Proxy(
        {},
        {
            get: (_target, name) => {
                if (typeof name === "symbol") return true;
                throw new Error(marker);
            },
        },
    );

    assert.equal(toHttpError(hostile).status, 500);
});

test("converts a URIError with status 400 only", () => {
    const decoding = Object.assign(new URIError("Failed to decode param"), { status: 400 });

    assert.ok(toHttpError(decoding) instanceof BadRequest);
    assert.ok(toHttpError(new URIError("x")) instanceof InternalServerError);
});

test("does not trust the status of other values", () => {
    const axios = Object.assign(new Error(marker), {
        isAxiosError: true,
        status: 404,
        statusCode: 404,
        response: { status: 404, data: {} },
        toJSON: () => ({}),
    });

    for (const value of [axios, { status: 404 }, "text", 404, null, undefined, new Error(marker)]) {
        const error = toHttpError(value);
        assert.equal(error.status, 500);
        assert.equal(error.expose, false);
        assert.equal(error.cause, value);
    }
    const hostile = new Proxy(
        {},
        {
            get() {
                throw new Error("hostile");
            },
        },
    );
    assert.equal(toHttpError(hostile).status, 500);
});

test("never leaks the internals of unknown and server errors", () => {
    const cause = new Error(marker);
    const unknown = new Error(marker, { cause });
    unknown.stack = `Error: ${marker}\n at ${marker}`;
    unknown.details = marker;
    unknown.headers = { "x-secret": marker };
    const values = [
        unknown,
        marker,
        { message: marker, details: marker },
        new InternalServerError(marker, {
            name: marker,
            cause,
            details: marker,
            extensions: { secret: marker },
        }),
        createError(599, marker, { details: marker, cause }),
        createHttpError(500, marker),
        Boom.boomify(new Error(marker)),
        olderCopy.createError(500, { msg: marker, name: marker }),
    ];

    for (const value of values) {
        for (const format of ["problem", "classic"]) {
            const result = renderError(value, { format });
            assert.ok(!sent(result).includes(marker), sent(result));
            assert.ok(result.status >= 500);
        }
    }
});

test("renders the problem format by default", () => {
    const result = renderError(new NotFound("missing"));

    assert.equal(result.status, 404);
    assert.deepEqual(result.headers, { "content-type": "application/problem+json" });
    assert.equal(JSON.parse(result.body).detail, "missing");
    assert.ok(result.error instanceof NotFound);
});

test("renders the classic format", () => {
    const result = renderError(new NotFound("missing"), { format: "classic" });
    const hidden = renderError(new Error("boom"), { format: "classic" });

    assert.deepEqual(result.headers, { "content-type": "application/json" });
    assert.deepEqual(JSON.parse(result.body), { name: "NotFound", message: "missing" });
    assert.deepEqual(JSON.parse(hidden.body), {
        name: "InternalServerError",
        message: new InternalServerError().message,
    });
});

test("renders a custom format", () => {
    const request = { id: 1 };
    let received;
    const result = renderError(
        new NotFound("missing"),
        {
            format: (error, context) => {
                received = context;
                return { body: { error: error.message }, contentType: "application/vnd.x+json" };
            },
        },
        { request },
    );

    assert.equal(result.body, '{"error":"missing"}');
    assert.equal(result.headers["content-type"], "application/vnd.x+json");
    assert.deepEqual(received, { request, expose: true });
    assert.equal(renderError("x", { format: () => ({ body: "plain" }) }).body, "plain");
    assert.equal(renderError("x", { format: () => ({ body: undefined }) }).body, null);
    assert.equal(
        renderError("x", { format: () => ({ body: 1, contentType: "a\r\nb" }) }).headers[
            "content-type"
        ],
        "application/json",
    );
});

test("lets expose override the rule", () => {
    const original = new Error("real reason");
    const development = renderError(original, { expose: true });
    const strict = renderError(new NotFound(marker), { expose: false });
    let received;
    const byFunction = renderError(original, {
        expose: (error, value) => {
            received = [error.status, value];
            return true;
        },
    });
    const failing = renderError(new NotFound(marker), {
        expose: () => {
            throw new Error("expose");
        },
    });

    assert.equal(JSON.parse(development.body).detail, "real reason");
    assert.equal(JSON.parse(strict.body).detail, notFoundMessage);
    assert.equal(JSON.parse(byFunction.body).detail, "real reason");
    assert.deepEqual(received, [500, original]);
    assert.equal(JSON.parse(failing.body).detail, notFoundMessage);
});

test("applies the mappers in order before the conversion", () => {
    const original = new Error("P2025");
    const request = {};
    const calls = [];
    const result = renderError(
        original,
        {
            map: [
                (value, context) => void calls.push([value, context.request]),
                () => new NotFound("mapped"),
                () => new BadRequest(),
            ],
        },
        { request },
    );

    assert.equal(result.status, 404);
    assert.deepEqual(calls, [[original, request]]);
    assert.equal(renderError(original, { map: () => new BadRequest() }).status, 400);
    assert.equal(renderError(original, { map: () => undefined }).status, 500);
});

test("calls onError once with the original value", () => {
    const original = new Error("x");
    const request = {};
    const calls = [];
    const result = renderError(original, { onError: (...args) => calls.push(args) }, { request });

    assert.equal(calls.length, 1);
    assert.equal(calls[0][0], original);
    assert.deepEqual(calls[0][1], { error: result.error, request });
});

test("never throws while rendering", async () => {
    const rejections = [];
    const listen = (reason) => rejections.push(reason);
    process.on("unhandledRejection", listen);

    const circular = {};
    circular.self = circular;
    for (const details of [circular, 1n]) {
        const result = renderError(
            new BadRequest("bad", { details, extensions: { details2: details, ok: 1 } }),
        );
        const body = JSON.parse(result.body);
        assert.equal(result.status, 400);
        assert.equal(body.details, undefined);
        assert.equal(body.details2, undefined);
        assert.equal(body.ok, 1);
        assert.doesNotThrow(() => JSON.stringify(new BadRequest({ details })));
    }

    const fail = () => {
        throw new Error(marker);
    };
    const reject = async () => fail();
    for (const options of [
        { map: fail },
        { map: reject },
        { format: fail },
        { format: reject },
        { format: () => undefined },
        { format: () => ({ body: 1n }) },
        { format: () => ({ body: circular }) },
    ]) {
        let reported;
        const result = renderError(new NotFound(), {
            ...options,
            onError: (_original, report) => (reported = report.error),
        });
        assert.equal(result.status, 500);
        assert.equal(JSON.parse(result.body).status, 500);
        assert.ok(!sent(result).includes(marker));
        assert.equal(reported, result.error);
        assert.ok(result.error.cause instanceof Error);
    }
    assert.equal(
        renderError("x", { format: "classic", map: fail }).headers["content-type"],
        "application/json",
    );

    for (const onError of [fail, reject]) {
        assert.equal(renderError(new NotFound(), { onError }).status, 404);
    }

    await new Promise((resolve) => setImmediate(resolve));
    process.off("unhandledRejection", listen);
    assert.deepEqual(rejections, []);
});

test("drops unsafe headers and encodes the location", () => {
    const error = new BadRequest({
        headers: {
            "x-ok": "fine",
            "x-split": "a\r\nb",
            "x-list": ["a", "b\n"],
            "x-unicode": "\u20ac",
            "bad name": "x",
            "content-type": "text/html",
            "Content-Length": "1",
            "content-encoding": "gzip",
            "transfer-encoding": "chunked",
        },
    });

    assert.deepEqual(renderError(error).headers, {
        "x-ok": "fine",
        "content-type": "application/problem+json",
    });
    const location = (value) => renderError(createError(302, { location: value })).headers.location;
    assert.equal(location("/caf\u00e9 a?q=%20&r=100%"), "/caf%C3%A9%20a?q=%20&r=100%25");
    assert.equal(location("https://example.com/\u{1f600}"), "https://example.com/%F0%9F%98%80");
    assert.equal(location("/a\r\nset-cookie: x"), undefined);
    assert.equal(location("/\ud800"), undefined);
});

test("sends a 304 without a body", () => {
    const result = renderError(createError(304, { headers: { etag: '"1"' } }));

    assert.deepEqual([result.status, result.headers, result.body], [304, { etag: '"1"' }, null]);
});

test("sends no body for a 304 in any format", () => {
    const format = () => assert.fail("a 304 is not formatted");
    for (const options of [{ format: "classic" }, { format }]) {
        const result = renderError(createError(304), options);

        assert.deepEqual([result.status, result.headers, result.body], [304, {}, null]);
    }
});

test("renders with require too", () => {
    const required = createRequire(import.meta.url)("../dist/cjs/index.js");
    const result = required.renderError(new required.NotFound("missing"));

    assert.equal(JSON.parse(result.body).detail, "missing");
    assert.notEqual(required.NotFound, NotFound);
    assert.equal(isHttpError(new required.NotFound()), true);
    assert.equal(renderError(new required.NotFound()).status, 404);
});

test("uses no Node module in the core", () => {
    for (const folder of ["../src/core/", "../src/types/", "../src/client/"]) {
        const url = new URL(folder, import.meta.url);
        for (const file of readdirSync(url)) {
            const source = readFileSync(new URL(file, url), "utf8");
            assert.doesNotMatch(source, /["']node:/, file);
        }
    }
});
