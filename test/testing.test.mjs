import { describe, test } from "node:test";
import assert from "node:assert/strict";
import fastify from "fastify";
import { Conflict, NotFound, defineErrors, renderError } from "http-response-client";
import { errorHandler } from "http-response-client/fastify";
import { errorResponse } from "http-response-client/fetch";
import { assertProblem } from "http-response-client/testing";
import { validationError } from "http-response-client/validation";

const errors = defineErrors({
    USER_NOT_FOUND: { status: 404, message: ({ id }) => `User ${id} does not exist` },
});

const missing = () => errorResponse(errors.USER_NOT_FOUND({ id: "42" }));

const failsWith =
    (...parts) =>
    (error) => {
        assert.equal(error.name, "AssertionError");
        assert.equal(error.code, "ERR_ASSERTION");
        for (const part of parts) assert.match(error.message, part);
        return true;
    };

describe("assertProblem", () => {
    test("accepts a status, a catalog entry and members", async () => {
        const response = missing();

        await assertProblem(response, 404);
        await assertProblem(response, errors.USER_NOT_FOUND);
        const error = await assertProblem(response, {
            status: 404,
            code: "USER_NOT_FOUND",
            params: { id: "42" },
            detail: "User 42 does not exist",
        });

        assert.ok(error instanceof NotFound);
        assert.deepEqual(error.params, { id: "42" });
        assert.equal(response.bodyUsed, false);
    });

    test("accepts the errors member", async () => {
        const response = errorResponse(validationError([{ message: "no", path: ["name"] }]));

        await assertProblem(response, {
            status: 422,
            errors: [{ detail: "no", pointer: "#/name" }],
        });
        await assert.rejects(
            assertProblem(response, { errors: [] }),
            failsWith(/errors: expected/),
        );
    });

    test("describes every difference", async () => {
        await assert.rejects(
            assertProblem(missing(), { status: 409, code: "OTHER", params: { id: "1" } }),
            failsWith(
                /status: expected 409, received 404/,
                /code: expected "OTHER", received "USER_NOT_FOUND"/,
                /params: expected \{"id":"1"\}, received \{"id":"42"\}/,
            ),
        );
    });

    test("rejects another entry", async () => {
        await assert.rejects(
            assertProblem(errorResponse(new Conflict()), errors.USER_NOT_FOUND),
            failsWith(/status: expected 404, received 409/),
        );
    });

    test("rejects params that the entry does not recognize, naming its code", async () => {
        const { LOW_CREDIT } = defineErrors({
            LOW_CREDIT: {
                status: 402,
                message: "Low credit",
                params: (value) => typeof value.balance === "number",
            },
        });
        const response = errorResponse(LOW_CREDIT({ balance: "none" }));

        await assert.rejects(
            assertProblem(response, LOW_CREDIT),
            failsWith(/The params do not match LOW_CREDIT: received 402/),
        );
    });

    test("rejects a response that is not a problem document", async () => {
        await assert.rejects(
            assertProblem(new Response("<h1>no</h1>", { status: 404 }), 404),
            failsWith(/Expected a problem document/),
        );
        await assert.rejects(assertProblem({}, 404), failsWith(/Expected a response/));
    });

    test("rejects a response whose body was already consumed", async () => {
        const response = missing();
        await response.text();

        await assert.rejects(assertProblem(response, 404), /already consumed/);
    });

    test("reads the response of inject", async () => {
        const app = fastify();
        app.setErrorHandler(errorHandler());
        app.get("/users", () => {
            throw errors.USER_NOT_FOUND({ id: "42" });
        });

        await assertProblem(await app.inject("/users"), errors.USER_NOT_FOUND);
        await app.close();
    });

    test("reads a response of supertest and a Lambda result", async () => {
        const rendered = renderError(new NotFound("missing"));
        const headers = rendered.headers;

        await assertProblem(
            { status: 404, headers, body: JSON.parse(rendered.body), text: rendered.body },
            { detail: "missing" },
        );
        await assertProblem({ statusCode: 404, headers, body: rendered.body }, 404);
        await assertProblem(
            {
                statusCode: 404,
                multiValueHeaders: { "content-type": [headers["content-type"]] },
                body: rendered.body,
            },
            404,
        );
    });
});
