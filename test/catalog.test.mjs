import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import {
    BadGateway,
    HttpError,
    NotFound,
    PaymentRequired,
    ServiceUnavailable,
    createError,
    defineErrors,
    forward,
    renderError,
    toHttpError,
    toProblem,
} from "../dist/esm/index.js";

const notFoundMessage =
    "The requested resource could not be found but may be available in the future";

const errors = defineErrors(
    {
        USER_NOT_FOUND: { status: 404, message: ({ id }) => `User ${id} does not exist` },
        OUT_OF_CREDIT: {
            status: 402,
            message: "Out of credit",
            title: "No credit",
            headers: { "x-plan": "free" },
        },
        MAINTENANCE: { status: 503, message: "Back soon", type: "https://example.com/down" },
        CUSTOM: { status: 499, message: "Closed" },
        GUARDED: {
            status: 409,
            message: "Guarded",
            params: (value) => typeof value.count === "number",
        },
        BROKEN: { status: 404, message: ({ user }) => user.name },
        NO_TEXT: { status: 404, message: (params) => params.count },
        EMPTY: { status: 400, message: () => "Empty" },
    },
    { type: (code) => `https://errors.example.com/${code.toLowerCase()}` },
);

test("creates the error of the class of the status", () => {
    const error = errors.USER_NOT_FOUND({ id: "42" });

    assert.ok(error instanceof NotFound && error instanceof HttpError);
    assert.deepEqual(
        [error.name, error.status, error.code, error.message, error.params, error.expose],
        ["NotFound", 404, "USER_NOT_FOUND", "User 42 does not exist", { id: "42" }, true],
    );
    assert.ok(errors.OUT_OF_CREDIT() instanceof PaymentRequired);
    assert.equal(errors.CUSTOM().status, 499);
    assert.equal(errors.EMPTY({ details: 1 }).details, 1);
});

test("puts the params in the problem document of an exposed error", () => {
    assert.deepEqual(toProblem(errors.USER_NOT_FOUND({ id: "42" })), {
        type: "https://errors.example.com/user_not_found",
        title: "Not Found",
        status: 404,
        detail: "User 42 does not exist",
        code: "USER_NOT_FOUND",
        params: { id: "42" },
    });
    assert.equal(
        "params" in toProblem(errors.USER_NOT_FOUND({ id: "1" }), { expose: false }),
        false,
    );
    assert.equal("params" in toProblem(errors.OUT_OF_CREDIT()), false);
    assert.equal("params" in toProblem(new NotFound({ extensions: { params: { id: 1 } } })), false);
});

test("exposes the errors whatever their status", () => {
    const error = errors.MAINTENANCE();

    assert.ok(error instanceof ServiceUnavailable);
    assert.equal(toProblem(error).detail, "Back soon");
    assert.equal(toProblem(error).type, "https://example.com/down");
    assert.equal(toProblem(errors.MAINTENANCE({ expose: false })).detail.includes("soon"), false);
});

test("accepts the usual options and keeps code and status", () => {
    const cause = new Error("why");
    const error = errors.OUT_OF_CREDIT({
        cause,
        code: "OTHER",
        status: 400,
        msg: "replaced",
        message: "replaced",
        params: { a: 1 },
        retryAfter: 5,
        headers: { "x-other": "yes" },
        details: [1],
    });

    assert.deepEqual(
        [error.code, error.status, error.message, error.params, error.cause, error.title],
        ["OUT_OF_CREDIT", 402, "Out of credit", undefined, cause, "No credit"],
    );
    assert.deepEqual(error.headers, { "x-plan": "free", "x-other": "yes", "retry-after": "5" });
});

test("falls back to the default message when the message function fails", () => {
    assert.equal(errors.BROKEN({}).message, notFoundMessage);
    assert.equal(errors.BROKEN().message, notFoundMessage);
    assert.equal(errors.NO_TEXT({ count: 3 }).message, notFoundMessage);
});

test("takes an Error given as params as the cause", () => {
    const cause = Object.assign(new Error("secret"), { id: "s3cr3t" });

    for (const [factory, message] of [
        [errors.USER_NOT_FOUND, notFoundMessage],
        [errors.BROKEN, notFoundMessage],
        [errors.GUARDED, "Guarded"],
    ]) {
        const error = factory(cause);

        assert.deepEqual([error.message, error.cause, error.params], [message, cause, undefined]);
        assert.ok(!JSON.stringify(toProblem(error)).includes("s3cr3t"));
    }
    const error = errors.USER_NOT_FOUND(cause, { cause: new Error("other"), details: 1 });
    assert.deepEqual([error.cause, error.details], [cause, 1]);
});

test("rejects invalid definitions when they are declared", () => {
    for (const definition of [
        { message: "x" },
        { status: 200, message: "x" },
        { status: 600, message: "x" },
        { status: "404", message: "x" },
        { status: 404 },
        { status: 404, message: "x", params: true },
        { status: 404, message: (params = {}) => params.id },
    ]) {
        assert.throws(() => defineErrors({ BAD: definition }), /BAD/);
    }
});

test("recognises an error by code, status and params", () => {
    const is = errors.USER_NOT_FOUND.is;

    assert.equal(is(errors.USER_NOT_FOUND({ id: "1" })), true);
    assert.equal(is(createError(404, { code: "USER_NOT_FOUND", params: {} })), true);
    for (const value of [
        createError(404, { code: "USER_NOT_FOUND" }),
        createError(404, { code: "USER_NOT_FOUND", params: [] }),
        createError(404, { code: "USER_NOT_FOUND", params: "1" }),
        createError(400, { code: "USER_NOT_FOUND", params: {} }),
        createError(404, { code: "OTHER", params: {} }),
        { code: "USER_NOT_FOUND", status: 404, params: {} },
        null,
        "USER_NOT_FOUND",
    ]) {
        assert.equal(is(value), false);
    }
    assert.equal(errors.OUT_OF_CREDIT.is(createError(402, { code: "OUT_OF_CREDIT" })), true);
    assert.equal(errors.GUARDED.is(errors.GUARDED({ count: 1 })), true);
    assert.equal(errors.GUARDED.is(errors.GUARDED({ count: "1" })), false);
    assert.equal(errors.GUARDED.is(createError(409, { code: "GUARDED" })), false);
});

test("does not recognise an error when the params guard fails", () => {
    const strict = defineErrors({
        STRICT: {
            status: 409,
            message: "Strict",
            params: () => {
                throw new Error("no");
            },
        },
    });

    assert.equal(strict.STRICT.is(createError(409, { code: "STRICT", params: {} })), false);
});

test("recognises the errors of another copy of the package", () => {
    const other = createRequire(import.meta.url)("../dist/cjs/index.js").defineErrors({
        USER_NOT_FOUND: { status: 404, message: ({ id }) => id },
    });

    assert.equal(errors.USER_NOT_FOUND.is(other.USER_NOT_FOUND({ id: "1" })), true);
});

test("can be enumerated", () => {
    assert.deepEqual(Object.keys(errors).slice(0, 2), ["USER_NOT_FOUND", "OUT_OF_CREDIT"]);
    const { code, status, definition } = errors.OUT_OF_CREDIT;
    assert.deepEqual([code, status, definition.title], ["OUT_OF_CREDIT", 402, "No credit"]);
    assert.equal(definition.type, "https://errors.example.com/out_of_credit");
    assert.equal(errors.OUT_OF_CREDIT.name, "OUT_OF_CREDIT");
});

const received = (status, extra = {}) => {
    const error = createError(status, { code: "UPSTREAM", ...extra });
    Object.defineProperty(error, "remote", { value: { status, retryAfter: 7 } });
    return error;
};

test("answers 502 for an error of another service", () => {
    const error = received(404);
    let reported;
    const result = renderError(error, { onError: (original) => (reported = original) });

    assert.ok(toHttpError(error) instanceof BadGateway);
    assert.equal(toHttpError(error).cause, error);
    assert.equal(result.status, 502);
    assert.ok(!result.body.includes("UPSTREAM"));
    assert.equal(reported, error);
    assert.equal(renderError(1, { map: () => error }).status, 502);
});

test("forwards a clean copy of a 4xx error", () => {
    const error = received(429, {
        message: "Slow down",
        params: { limit: 1 },
        details: [1],
        extensions: { extra: true },
        headers: { "x-secret": "no" },
    });
    const copy = forward(error);

    assert.equal(copy.remote, undefined);
    assert.equal(copy.cause, error);
    assert.deepEqual(copy.headers, { "retry-after": "7" });
    assert.deepEqual(toProblem(copy), {
        type: "about:blank",
        title: "Too Many Requests",
        status: 429,
        detail: "Slow down",
        code: "UPSTREAM",
        details: [1],
        params: { limit: 1 },
        extra: true,
    });
});

test("forwards only what is listed", () => {
    const status = (error, only) => forward(error, only && { only }).status;

    assert.equal(status(received(401)), 502);
    assert.equal(status(received(407)), 502);
    assert.equal(status(received(500)), 502);
    assert.equal(status(received(503), [503]), 502);
    assert.equal(status(received(401), [401]), 401);
    assert.equal(status(received(407), ["UPSTREAM"]), 407);
    assert.equal(status(received(404), [409]), 502);
    assert.equal(status(received(404), []), 502);
    assert.equal(status(received(404), ["UPSTREAM"]), 404);
    const user = received(404, { code: "USER_NOT_FOUND", params: { id: "1" } });
    assert.equal(status(user, [errors.USER_NOT_FOUND]), 404);
    assert.equal(status(user, [errors.OUT_OF_CREDIT]), 502);
});

test("converts anything that is not a remote error", () => {
    const local = new NotFound();

    assert.equal(forward(local, { only: [] }), local);
    assert.equal(forward(new Error("x")).status, 500);
});
