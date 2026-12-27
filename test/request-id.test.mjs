import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { Conflict, renderError, toProblem } from "http-response-client";
import { errorFromResponse, forward } from "http-response-client/client";

const render = (options, error = new Conflict("taken")) =>
    renderError(error, options, { request: { id: "request-1" } });

const identified = { requestId: (request) => request.id };

describe("requestId", () => {
    test("is sent in the problem document and reported", () => {
        let report;
        const rendered = render({ ...identified, onError: (_original, given) => (report = given) });

        assert.equal(JSON.parse(rendered.body).requestId, "request-1");
        assert.equal(report.requestId, "request-1");
    });

    test("is sent for a hidden error", () => {
        const rendered = render(identified, new Error("secret"));

        assert.equal(JSON.parse(rendered.body).requestId, "request-1");
    });

    test("is given to a custom format and left out of the classic one", () => {
        const custom = render({
            ...identified,
            format: (_error, { requestId }) => ({ body: { id: requestId } }),
        });
        const classic = render({ ...identified, format: "classic" });

        assert.deepEqual(JSON.parse(custom.body), { id: "request-1" });
        assert.deepEqual(JSON.parse(classic.body), { name: "Conflict", message: "taken" });
    });

    test("is kept when the format fails", () => {
        const rendered = render({
            ...identified,
            format: () => {
                throw new Error("broken");
            },
        });

        assert.equal(JSON.parse(rendered.body).requestId, "request-1");
    });

    test("is ignored when it is not a short visible text or the function fails", () => {
        const values = ["", "two words", "line\nbreak", "a".repeat(201), "é", 42, undefined];
        const functions = [
            ...values.map((value) => () => value),
            async () => "request-1",
            () => {
                throw new Error("broken");
            },
        ];
        for (const requestId of functions) {
            const rendered = render({ requestId });

            assert.equal(rendered.status, 409);
            assert.ok(!("requestId" in JSON.parse(rendered.body)));
        }
    });

    test("accepts 200 characters", () => {
        const id = "a".repeat(200);

        assert.equal(JSON.parse(render({ requestId: () => id }).body).requestId, id);
    });

    test("cannot be set by the extensions", () => {
        const error = new Conflict({ extensions: { requestId: "forged" } });

        assert.equal(toProblem(error).requestId, undefined);
    });

    test("is read by the client into remote, and not passed on", () => {
        const body = JSON.parse(render(identified).body);
        const error = errorFromResponse({ status: 409, body });

        assert.equal(error.remote.requestId, "request-1");
        assert.equal(error.extensions, undefined);
        assert.equal(toProblem(forward(error)).requestId, undefined);
    });

    test("is not read by the client when it is not safe", () => {
        const error = errorFromResponse({
            status: 409,
            body: { status: 409, detail: "taken", requestId: "two words" },
        });

        assert.equal(error.remote.requestId, undefined);
    });
});
