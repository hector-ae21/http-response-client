import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { NotFound, Unauthorized } from "http-response-client";
import { withErrors } from "http-response-client/lambda";
import { events } from "./support/lambda.mjs";

const url = new URL("http://localhost/users");

const handler = withErrors(async () => {
    throw new Unauthorized({
        authenticate: "Bearer",
        headers: { "set-cookie": ["a=1", "b=2"] },
    });
});

const answer = (name) => handler(events[name]("GET", url, {}), {});

describe("Lambda", () => {
    test("answers API Gateway 1.0 with multi-value headers for the repeated ones", async () => {
        const result = await answer("API Gateway 1.0");

        assert.equal(result.statusCode, 401);
        assert.equal(result.headers["www-authenticate"], "Bearer");
        assert.equal(result.headers["set-cookie"], undefined);
        assert.deepEqual(result.multiValueHeaders, { "set-cookie": ["a=1", "b=2"] });
        assert.equal(result.isBase64Encoded, false);
    });

    test("answers API Gateway 2.0 with cookies", async () => {
        const result = await answer("API Gateway 2.0");

        assert.deepEqual(result.cookies, ["a=1", "b=2"]);
        assert.equal(result.headers["set-cookie"], undefined);
        assert.equal(result.multiValueHeaders, undefined);
    });

    test("answers a load balancer with one value for each header", async () => {
        const result = await answer("a load balancer");

        assert.equal(result.headers["set-cookie"], "b=2");
        assert.equal(result.multiValueHeaders, undefined);
    });

    test("answers a multi-value load balancer", async () => {
        const result = await answer("a multi-value load balancer");

        assert.equal(result.headers, undefined);
        assert.deepEqual(result.multiValueHeaders["set-cookie"], ["a=1", "b=2"]);
        assert.deepEqual(result.multiValueHeaders["content-type"], ["application/problem+json"]);
    });

    test("keeps the result and the arguments of the handler", async () => {
        const wrapped = withErrors(async (event, context) => ({ event, context }));

        assert.deepEqual(await wrapped(1, 2), { event: 1, context: 2 });
    });

    test("answers an event of an unknown kind", async () => {
        const result = await withErrors(() => {
            throw new NotFound();
        })(undefined);

        assert.equal(result.statusCode, 404);
        assert.equal(JSON.parse(result.body).status, 404);
    });
});
