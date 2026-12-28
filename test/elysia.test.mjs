import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { Elysia, InternalServerError, t } from "elysia";
import { Conflict } from "http-response-client";
import { errorHandler } from "http-response-client/elysia";

const marker = "s3cr3t-marker-9f2c";

const reports = [];
const app = new Elysia()
    .onError(errorHandler({ onError: (original, report) => reports.push({ original, report }) }))
    .onRequest(({ set }) => {
        set.headers["x-kept"] = "yes";
        set.headers["cache-control"] = "max-age=60";
        set.headers["content-type"] = "text/html";
    })
    .post("/users", ({ body }) => body, {
        body: t.Object({ age: t.Number(), "a/b": t.Optional(t.Number({ error: "not a number" })) }),
    })
    .get("/search", () => "ok", { query: t.Object({ term: t.String() }) })
    .get("/response", () => marker.length, { response: t.String() })
    .get("/cookie", ({ cookie }) => cookie.session.value, {
        cookie: t.Cookie(
            { session: t.Optional(t.String()) },
            { secrets: "secret", sign: ["session"] },
        ),
    })
    .get("/status", ({ status }) => {
        throw status(403, { reason: "not yours" });
    })
    .get("/thrown-response", () => {
        throw new Response("own", { status: 409 });
    })
    .get("/internal", () => {
        throw new InternalServerError(marker);
    })
    .get("/foreign", () => {
        throw Object.assign(new Error(marker), { code: "NOT_FOUND", status: 404, url: marker });
    })
    .get("/conflict", () => {
        throw new Conflict("taken", { headers: { "set-cookie": "b=2" } });
    });

const hit = async (path, options) => {
    const response = await app.handle(new Request(`http://localhost${path}`, options));
    const body = await response.text();
    return { response, body, document: () => JSON.parse(body) };
};

const post = (body) => ({
    method: "POST",
    headers: { "content-type": "application/json" },
    body,
});

describe("Elysia 1", () => {
    test("lists a failed validation in the errors member", async () => {
        const { response, document } = await hit("/users", post('{"age":"x","a/b":"y"}'));

        assert.equal(response.status, 422);
        assert.equal(document().code, "VALIDATION");
        assert.deepEqual(document().errors, [
            { detail: "Expected number", pointer: "#/age", in: "body" },
            { detail: "not a number", pointer: "#/a~1b", in: "body" },
        ]);
    });

    test("names the part of the request that failed", async () => {
        const { document } = await hit("/search");

        assert.equal(document().errors[0].in, "query");
        assert.equal(document().errors[0].pointer, "#/term");
    });

    test("splits the dotted path of a Standard Schema failure into a pointer", async () => {
        const failing = {
            "~standard": {
                version: 1,
                vendor: "test",
                validate: () => ({ issues: [{ message: "Bad", path: ["a", "b"] }] }),
            },
        };
        const standard = new Elysia()
            .onError(errorHandler())
            .post("/standard", () => "ok", { body: failing });
        const response = await standard.handle(
            new Request("http://localhost/standard", post("{}")),
        );
        const body = await response.json();

        assert.equal(response.status, 422);
        assert.deepEqual(body.errors, [{ detail: "Bad", pointer: "#/a/b", in: "body" }]);
    });

    test("hides a response that does not match its schema", async () => {
        const { response, body } = await hit("/response");

        assert.equal(response.status, 500);
        assert.ok(!body.includes("errors"));
    });

    test("keeps the Vary of the context when translating", async () => {
        const translated = new Elysia()
            .onError(errorHandler({ translate: () => ({ detail: "No", language: "es" }) }))
            .onRequest(({ set }) => {
                set.headers.Vary = "Origin";
            });
        const response = await translated.handle(new Request("http://localhost/nothing"));

        assert.equal(response.headers.get("vary"), "Origin, Accept-Language");
    });

    test("answers a body that cannot be parsed", async () => {
        const { response, document } = await hit("/users", post("{bad"));

        assert.equal(response.status, 400);
        assert.equal(document().code, "PARSE");
    });

    test("answers a cookie with a wrong signature", async () => {
        const { response, document } = await hit("/cookie", {
            headers: { cookie: "session=abc.wrong" },
        });

        assert.equal(response.status, 400);
        assert.equal(document().code, "INVALID_COOKIE_SIGNATURE");
    });

    test("answers an unknown route", async () => {
        const { response, document } = await hit("/nothing");

        assert.equal(response.status, 404);
        assert.equal(
            document().detail,
            "The requested resource could not be found but may be available in the future",
        );
    });

    test("converts a thrown status", async () => {
        const { response, document } = await hit("/status");

        assert.equal(response.status, 403);
        assert.deepEqual(document().details, { reason: "not yours" });
    });

    test("returns a thrown response", async () => {
        const { response, body } = await hit("/thrown-response");

        assert.equal(response.status, 409);
        assert.equal(body, "own");
    });

    test("hides the errors of the server and those that only look like its own", async () => {
        for (const path of ["/internal", "/foreign"]) {
            const { response, body } = await hit(path);

            assert.equal(response.status, 500, path);
            assert.ok(!body.includes(marker), path);
        }
    });

    test("keeps the headers of the context that are not stale", async () => {
        const { response } = await hit("/conflict");

        assert.equal(response.headers.get("content-type"), "application/problem+json");
        assert.equal(response.headers.get("x-kept"), "yes");
        assert.equal(response.headers.get("cache-control"), null);
        assert.deepEqual(response.headers.getSetCookie(), ["b=2"]);
    });
});
