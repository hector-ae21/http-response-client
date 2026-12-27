import assert from "node:assert/strict";
import createHttpError from "http-errors";
import {
    Conflict,
    HttpError,
    InternalServerError,
    NotFound,
    TooManyRequests,
    createError,
    defineErrors,
} from "http-response-client";
import { errorFromResponse } from "http-response-client/client";

export const marker = "s3cr3t-marker-9f2c";

class DuplicateKey extends Error {}

const errors = defineErrors({
    USER_NOT_FOUND: { status: 404, message: ({ id }) => `User ${id} does not exist` },
});

export const optionSets = {
    default: {},
    classic: { format: "classic" },
    custom: {
        format: (error, { expose }) => ({
            body: { failed: error.status, expose },
            contentType: "application/vnd.custom+json",
        }),
    },
    exposed: { expose: true },
    identified: { requestId: () => "request-1" },
    mapped: {
        map: (value) =>
            value instanceof DuplicateKey ? new Conflict("Already exists") : undefined,
    },
};

const staleValues = {
    "cache-control": "public, max-age=3600",
    "content-disposition": "attachment",
    "content-language": "es",
    etag: '"abc"',
    expires: "Wed, 21 Oct 2015 07:28:00 GMT",
    "last-modified": "Wed, 21 Oct 2015 07:28:00 GMT",
};

const problemType = /^application\/problem\+json(; charset=utf-8)?$/;

const problem = (response, status, members = {}) => {
    assert.equal(response.status, status);
    assert.match(response.headers["content-type"], problemType);
    const body = JSON.parse(response.body);
    assert.equal(body.status, status);
    for (const [name, value] of Object.entries(members)) {
        assert.deepEqual(body[name], value, name);
    }
    return body;
};

const thrown = (value) => () => {
    throw value;
};

export const cases = [
    {
        name: "answers a thrown class",
        path: "/thrown",
        run: () => {
            throw new NotFound("missing", { code: "NO_USER" });
        },
        check: (response) =>
            assert.deepEqual(problem(response, 404), {
                type: "about:blank",
                title: "Not Found",
                status: 404,
                detail: "missing",
                code: "NO_USER",
            }),
    },
    {
        name: "sends the members given as options",
        path: "/options",
        run: () => {
            throw new Conflict("taken", {
                type: "https://example.com/problems/taken",
                title: "Taken",
                instance: "/users/1",
                extensions: { hint: "choose another" },
                details: [1, 2],
                cause: new Error(marker),
            });
        },
        check: (response) =>
            problem(response, 409, {
                type: "https://example.com/problems/taken",
                title: "Taken",
                instance: "/users/1",
                hint: "choose another",
                details: [1, 2],
            }),
    },
    {
        name: "sends the params of a catalog error",
        path: "/catalog",
        run: () => {
            throw errors.USER_NOT_FOUND({ id: "42" });
        },
        check: (response) =>
            problem(response, 404, {
                code: "USER_NOT_FOUND",
                detail: "User 42 does not exist",
                params: { id: "42" },
            }),
    },
    {
        name: "hides an unknown error",
        path: "/unknown",
        run: thrown(Object.assign(new Error(marker), { status: 418, statusCode: 418 })),
        check: (response) => problem(response, 500),
    },
    {
        name: "hides a server error",
        path: "/server-error",
        run: () => {
            throw new InternalServerError(marker, {
                details: marker,
                extensions: { marker },
            });
        },
        check: (response) => problem(response, 500, { details: undefined }),
    },
    {
        name: "writes the headers and retryAfter of an error",
        path: "/headers",
        run: () => {
            throw new TooManyRequests({ retryAfter: 60, headers: { "x-error": "yes" } });
        },
        check: (response) => {
            problem(response, 429);
            assert.equal(response.headers["retry-after"], "60");
            assert.equal(response.headers["x-error"], "yes");
        },
    },
    {
        name: "redirects to the location",
        path: "/redirect",
        run: () => {
            throw createError(302, { location: "/login" });
        },
        check: (response) => {
            assert.equal(response.status, 302);
            assert.equal(response.headers.location, "/login");
        },
    },
    {
        name: "answers 304 without a body",
        path: "/not-modified",
        prepare: staleValues,
        run: () => {
            throw createError(304, { headers: { etag: '"1"' } });
        },
        check: (response, { prepares }) => {
            assert.equal(response.status, 304);
            assert.equal(response.body, "");
            assert.equal(response.headers.etag, '"1"');
            assert.equal(response.headers["content-type"], undefined);
            if (prepares) {
                assert.equal(response.headers["cache-control"], staleValues["cache-control"]);
                assert.equal(response.headers["content-disposition"], undefined);
            }
        },
    },
    {
        name: "answers 502 for the error of another service",
        path: "/remote",
        run: thrown(
            errorFromResponse({
                status: 404,
                headers: { "content-type": "application/problem+json", "x-remote": marker },
                body: { status: 404, detail: marker, code: marker },
            }),
        ),
        check: (response) => problem(response, 502, { code: undefined }),
    },
    {
        name: "keeps the status of an http-errors error",
        path: "/http-errors",
        run: thrown(createHttpError(403, "not yours")),
        check: (response) => problem(response, 403, { detail: "not yours" }),
    },
    {
        name: "answers an asynchronous throw",
        path: "/async",
        async: true,
        run: async () => {
            await new Promise((resolve) => setImmediate(resolve));
            throw new NotFound("later");
        },
        check: (response) => problem(response, 404, { detail: "later" }),
    },
    {
        name: "answers a request that matches no route",
        path: "/nothing",
        check: (response) => problem(response, 404, { title: "Not Found" }),
    },
    {
        name: "answers HEAD without a body",
        path: "/head",
        method: "HEAD",
        run: () => {
            throw new NotFound("missing");
        },
        check: (response, { lengthOfHead }) => {
            assert.equal(response.status, 404);
            assert.equal(response.body, "");
            assert.match(response.headers["content-type"], problemType);
            if (lengthOfHead) assert.ok(Number(response.headers["content-length"]) > 0);
        },
    },
    {
        name: "removes the stale headers of a prepared response",
        path: "/stale",
        prepare: { ...staleValues, "x-kept": "yes" },
        run: () => {
            throw new NotFound("stale");
        },
        check: (response, { prepares }) => {
            problem(response, 404, { detail: "stale" });
            for (const name of Object.keys(staleValues)) {
                assert.equal(response.headers[name], undefined, name);
            }
            if (prepares) assert.equal(response.headers["x-kept"], "yes");
        },
    },
    {
        name: "answers in the classic format",
        options: "classic",
        path: "/classic",
        run: () => {
            throw new NotFound("missing");
        },
        check: (response) => {
            assert.equal(response.status, 404);
            assert.match(response.headers["content-type"], /^application\/json/);
            assert.deepEqual(JSON.parse(response.body), { name: "NotFound", message: "missing" });
        },
    },
    {
        name: "hides an unknown error in the classic format",
        options: "classic",
        path: "/classic-hidden",
        run: thrown(new TypeError(marker)),
        check: (response) => {
            assert.equal(response.status, 500);
            assert.equal(JSON.parse(response.body).name, "InternalServerError");
        },
    },
    {
        name: "answers in a custom format",
        options: "custom",
        path: "/custom",
        run: () => {
            throw new HttpError(503, marker);
        },
        check: (response) => {
            assert.equal(response.status, 503);
            assert.match(response.headers["content-type"], /^application\/vnd\.custom\+json/);
            assert.deepEqual(JSON.parse(response.body), { failed: 503, expose: false });
        },
    },
    {
        name: "applies the expose option",
        options: "exposed",
        path: "/exposed",
        run: thrown(new Error("visible while developing")),
        check: (response) => problem(response, 500, { detail: "visible while developing" }),
    },
    {
        name: "sends the request id",
        options: "identified",
        path: "/request-id",
        run: () => {
            throw new NotFound("missing");
        },
        check: (response) => problem(response, 404, { requestId: "request-1" }),
    },
    {
        name: "applies the map option",
        options: "mapped",
        path: "/mapped",
        run: thrown(new DuplicateKey(marker)),
        check: (response) => problem(response, 409, { detail: "Already exists" }),
    },
];
