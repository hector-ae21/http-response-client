import { test } from "node:test";
import assert from "node:assert/strict";
import { Found, NotFound } from "../dist/esm/index.js";
import { errorResponse, withErrors } from "../dist/esm/fetch/index.js";

const marker = "s3cr3t-marker-9f2c";
const request = new Request("http://example.com/users/1");

const failing = (value, options) =>
    withErrors(async () => {
        throw value;
    }, options);

test("keeps the arguments and the response of the handler", async () => {
    const handler = withErrors((incoming, context) => {
        assert.equal(incoming, request);
        return new Response(context.params.id);
    });

    assert.equal(await (await handler(request, { params: { id: "1" } })).text(), "1");
});

test("answers what a synchronous or asynchronous handler throws", async () => {
    const sync = withErrors(() => {
        throw new NotFound("sync");
    });

    assert.equal((await (await sync(request)).json()).detail, "sync");
    assert.equal((await failing(new Error(marker))(request)).status, 500);
});

test("passes the request to the options", async () => {
    let received;
    await failing(new NotFound(), {
        onError: (_original, report) => (received = report.request),
    })(request, {});

    assert.equal(received, request);
});

test("returns a thrown response", async () => {
    const thrown = new Response("teapot", { status: 418 });

    assert.equal(await failing(thrown)(request), thrown);
});

test("throws again the control flow errors of Next.js", async () => {
    for (const digest of [
        "NEXT_REDIRECT;replace;/login;307;",
        "NEXT_HTTP_ERROR_FALLBACK;404",
        "DYNAMIC_SERVER_USAGE",
        "BAILOUT_TO_CLIENT_SIDE_RENDERING",
        "HANGING_PROMISE_REJECTION",
    ]) {
        const signal = Object.assign(new Error(digest), { digest });

        await assert.rejects(failing(signal)(request), (error) => error === signal);
    }
});

test("answers an error with another digest", async () => {
    const error = Object.assign(new Error(marker), { digest: "123456" });

    assert.equal((await failing(error)(request)).status, 500);
});

test("builds the response of an error", async () => {
    const response = errorResponse(new Found({ location: "/next" }));

    assert.equal(response.status, 302);
    assert.equal(response.headers.get("location"), "/next");
    assert.equal(response.headers.get("content-type"), "application/problem+json");
});
