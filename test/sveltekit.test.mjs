import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { withErrors } from "http-response-client/sveltekit";

const marker = "s3cr3t-marker-9f2c";

class Redirect {
    constructor(status, location) {
        this.status = status;
        this.location = location;
    }
}

class KitError {
    constructor(status, body) {
        this.status = status;
        this.body = body;
    }
}

class SvelteKitError extends Error {
    constructor(status, text, message) {
        super(message);
        this.status = status;
        this.text = text;
    }
}

const event = {
    request: new Request("http://localhost/users"),
    url: new URL("http://localhost/users"),
};

const answer = (value, options) =>
    withErrors(() => {
        throw value;
    }, options)(event);

describe("SvelteKit", () => {
    test("throws a redirect again", async () => {
        const redirect = new Redirect(303, "/login");

        await assert.rejects(answer(redirect), (thrown) => thrown === redirect);
    });

    test("converts the value of the error function", async () => {
        const response = await answer(
            new KitError(404, { status: 404, message: "no user", code: "NO_USER", id: "42" }),
        );
        const document = await response.json();

        assert.equal(response.status, 404);
        assert.equal(document.detail, "no user");
        assert.equal(document.code, "NO_USER");
        assert.equal(document.id, "42");
    });

    test("hides the message of a server error of the error function", async () => {
        const response = await answer(new KitError(503, { message: marker, secret: marker }));

        assert.equal(response.status, 503);
        assert.ok(!(await response.text()).includes(marker));
    });

    test("keeps the status of an error of SvelteKit", async () => {
        const response = await answer(
            new SvelteKitError(413, "Payload Too Large", "body is too large"),
        );

        assert.equal(response.status, 413);
        assert.equal((await response.json()).detail, "body is too large");
    });

    test("does not take a plain result of another client for an error", async () => {
        const body = { message: marker };
        const extra = Object.assign(new KitError(404, body), { headers: {} });
        const client = Object.assign(new Error(marker), {
            status: 404,
            text: marker,
            response: {},
        });

        for (const value of [{ status: 404, body }, extra, client]) {
            const response = await answer(value);

            assert.equal(response.status, 500);
            assert.ok(!(await response.text()).includes(marker));
        }
    });

    test("returns a thrown response", async () => {
        const thrown = new Response("own", { status: 409 });

        assert.equal(await answer(thrown), thrown);
    });

    test("gives the event to the options", async () => {
        let received;
        await answer(new Error(), { onError: (_original, { request }) => (received = request) });

        assert.equal(received, event);
    });
});
