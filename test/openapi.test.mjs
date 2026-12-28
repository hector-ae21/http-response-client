import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { Validator } from "@seriousme/openapi-schema-validator";
import { defineErrors, renderError } from "http-response-client";
import { components, errorResponses, problemSchema } from "http-response-client/openapi";
import { validationError } from "http-response-client/validation";

const errors = defineErrors(
    {
        USER_NOT_FOUND: { status: 404, message: ({ id }) => `User ${id} does not exist` },
        ORDER_NOT_FOUND: { status: 404, title: "No order", message: "There is no such order" },
        OUT_OF_CREDIT: { status: 402, message: "Not enough credit" },
    },
    { type: (code) => `https://example.com/problems/${code}` },
);

const document = (openapi, responses, shared) => ({
    openapi,
    info: { title: "Test", version: "1.0.0" },
    paths: { "/users": { get: { responses } } },
    ...(shared && { components: shared }),
});

const validate = async (value) => {
    const result = await new Validator().validate(structuredClone(value));
    assert.ok(result.valid, JSON.stringify(result.errors));
};

describe("openapi", () => {
    for (const [version, openapi] of [
        ["3.1", "3.1.0"],
        ["3.0", "3.0.3"],
    ]) {
        test(`is valid in an OpenAPI ${version} document`, async () => {
            await validate(document(openapi, errorResponses(errors, { version })));
            await validate(
                document(
                    openapi,
                    errorResponses(errors, { version, ref: true }),
                    components({ version }),
                ),
            );
        });
    }

    test("groups the codes by status", () => {
        const responses = errorResponses(errors, { params: { USER_NOT_FOUND: { id: "42" } } });
        const found = responses[404].content["application/problem+json"].examples;

        assert.deepEqual(Object.keys(responses), ["402", "404"]);
        assert.equal(responses[404].description, "Not Found");
        assert.deepEqual(Object.keys(found), ["USER_NOT_FOUND", "ORDER_NOT_FOUND"]);
        assert.equal(found.ORDER_NOT_FOUND.value.title, "No order");
    });

    test("describes the documents that the handlers send", () => {
        const params = { id: "42" };
        const responses = errorResponses([errors.USER_NOT_FOUND], {
            params: { USER_NOT_FOUND: params },
        });
        const example = responses[404].content["application/problem+json"].examples.USER_NOT_FOUND;
        const sent = renderError(errors.USER_NOT_FOUND(params));

        assert.deepEqual(example.value, JSON.parse(sent.body));
    });

    test("uses the default message of the status without params", () => {
        const responses = errorResponses([errors.USER_NOT_FOUND]);
        const example = responses[404].content["application/problem+json"].examples.USER_NOT_FOUND;

        assert.equal(
            example.value.detail,
            "The requested resource could not be found but may be available in the future",
        );
        assert.equal(example.value.params, undefined);
    });

    test("uses the default message of the status when the message function fails", () => {
        const broken = defineErrors({
            BROKEN: { status: 404, message: ({ user }) => `User ${user.id} does not exist` },
            NO_TEXT: { status: 404, message: ({ count }) => count },
        });
        const params = { BROKEN: {}, NO_TEXT: { count: 3 } };
        const responses = errorResponses(broken, { params });
        const found = responses[404].content["application/problem+json"].examples;

        for (const code of ["BROKEN", "NO_TEXT"]) {
            const sent = renderError(broken[code](params[code]));
            assert.deepEqual(found[code].value, JSON.parse(sent.body));
        }
    });

    test("gives no content to the response of a status without a body", async () => {
        const cached = defineErrors({ CACHED: { status: 304, message: "Not modified" } });
        const responses = errorResponses(cached);

        assert.deepEqual(responses, { 304: { description: "Not Modified", content: {} } });
        assert.equal(renderError(cached.CACHED()).body, null);
        await validate(document("3.1.0", responses));
        await validate(document("3.0.3", errorResponses(cached, { version: "3.0" })));
    });

    test("documents a failed validation as it is sent", async () => {
        const validation = { in: "body" };
        const responses = errorResponses(errors, { validation });
        const example = responses[422].content["application/problem+json"].examples;
        const sent = renderError(
            validationError([{ message: "Invalid value", path: ["name"] }], validation),
        );

        assert.deepEqual(example.VALIDATION_FAILED.value, JSON.parse(sent.body));
        assert.deepEqual(Object.keys(errorResponses([], { validation: true })), ["422"]);
        await validate(document("3.1.0", responses));
    });

    test("names the members of the problem document", () => {
        const names = Object.keys(problemSchema().properties);

        for (const name of ["params", "details", "errors", "requestId", "code"]) {
            assert.ok(names.includes(name), name);
        }
    });
});
