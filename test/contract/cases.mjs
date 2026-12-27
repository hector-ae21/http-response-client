import assert from "node:assert/strict";
import { runInNewContext } from "node:vm";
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
import { translator } from "http-response-client/i18n";
import { schemaErrors, validate } from "http-response-client/validation";

export const marker = "s3cr3t-marker-9f2c";

class DuplicateKey extends Error {}

const errors = defineErrors({
    USER_NOT_FOUND: { status: 404, message: ({ id }) => `User ${id} does not exist` },
});

const positive = {
    "~standard": {
        version: 1,
        vendor: "contract",
        validate: async (value) => ({
            issues: [{ message: "must be positive", path: ["items", { key: value.key }] }],
        }),
    },
};

const translate = translator(
    {
        es: {
            USER_NOT_FOUND: ({ id }) => `No existe el usuario ${id}`,
            404: { title: "No encontrado" },
            500: "Error del servidor",
        },
    },
    { fallback: "en" },
);

const spanish = { "accept-language": "fr;q=0.9, es-MX;q=0.8, en;q=0.1" };

const variesOn = (response, ...names) => {
    const vary = String(response.headers.vary)
        .split(",")
        .map((name) => name.trim().toLowerCase());
    for (const name of names) assert.ok(vary.includes(name.toLowerCase()), `vary ${vary}`);
};

export const optionSets = {
    translated: { translate },
    schemas: { map: schemaErrors() },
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

const hidden = (response) => {
    problem(response, 500, { code: undefined, errors: undefined, details: undefined });
    assert.equal(response.headers["set-cookie"], undefined);
    assert.equal(response.headers.location, undefined);
};

const impostor = (members) => () => {
    throw JSON.parse(JSON.stringify(members));
};

const forged = { "set-cookie": "sid=evil", location: "https://evil.example" };

const impostors = {
    "http-errors": { expose: true, status: 503, message: marker, headers: forged },
    "a client error of http-errors": { expose: true, status: 403, message: marker },
    Boom: {
        isBoom: true,
        message: marker,
        output: { statusCode: 401, payload: { message: marker }, headers: forged },
    },
    Fastify: {
        validation: [{ instancePath: "", message: marker }],
        validationContext: "body",
        message: marker,
    },
    "a coded Fastify error": { code: "FST_ERR_X", statusCode: 400, message: marker },
    "hapi validation": {
        isBoom: true,
        details: [{ message: marker, path: ["a"] }],
        output: { statusCode: 400, payload: { message: marker, validation: {} } },
    },
    "an Elysia status": {
        constructor: { name: "ElysiaCustomStatusResponse" },
        code: 418,
        response: marker,
    },
    "an h3 error": {
        name: "HTTPError",
        status: 404,
        statusCode: 404,
        message: marker,
        headers: forged,
    },
    "the error of SvelteKit": { status: 404, body: { status: 404, message: marker } },
    "a redirect": { status: 302, location: "https://evil.example" },
};

const trap = () => {
    throw new Error(marker);
};

const traps = Object.fromEntries(Object.getOwnPropertyNames(Reflect).map((name) => [name, trap]));

const revoked = () => {
    const { proxy, revoke } = Proxy.revocable({}, {});
    revoke();
    return proxy;
};

const guarded = () => {
    const error = new Error(marker);
    for (const name of [
        "cause",
        "code",
        "constructor",
        "digest",
        "headers",
        "isBoom",
        "output",
        "remote",
        "response",
        "status",
        "statusCode",
        "unhandled",
        "validation",
    ]) {
        Object.defineProperty(error, name, { get: trap });
    }
    return error;
};

const hostile = {
    "a revoked Proxy": revoked,
    "a Proxy whose traps throw": () => new Proxy({}, traps),
    "an error whose getters throw": guarded,
};

export const cases = [
    ...Object.entries(impostors).map(([name, members], index) => ({
        name: `does not trust a JSON value that looks like ${name}`,
        path: `/impostor-${index}`,
        run: impostor(members),
        check: hidden,
    })),
    {
        name: "does not trust a JSON value that looks like a zod error",
        options: "schemas",
        path: "/impostor-zod",
        run: impostor({ name: "ZodError", issues: [{ message: marker, path: [] }] }),
        check: hidden,
    },
    ...Object.entries(hostile).map(([name, make], index) => ({
        name: `answers ${name}`,
        path: `/hostile-${index}`,
        hostile: true,
        opaque: name.includes("Proxy"),
        run: () => {
            throw make();
        },
        check: (response) => problem(response, 500),
    })),
    {
        name: "keeps the status of an http-errors error of another realm",
        path: "/realm",
        run: () => {
            throw runInNewContext(
                `Object.assign(new Error("elsewhere"), { status: 403, expose: true })`,
            );
        },
        check: (response) => problem(response, 403, { detail: "elsewhere" }),
    },
    {
        name: "answers when the route set a Trailer",
        path: "/trailer",
        prepare: { trailer: "x-checksum" },
        run: () => {
            throw new NotFound("trailer");
        },
        check: (response) => {
            problem(response, 404, { detail: "trailer" });
            assert.equal(response.headers.trailer, undefined);
        },
    },
    {
        name: "keeps a Cache-Control that forbids shared caching",
        path: "/private",
        prepare: { "cache-control": "private, no-store", expires: staleValues.expires },
        run: () => {
            throw new NotFound("private");
        },
        check: (response, { prepares }) => {
            problem(response, 404);
            assert.equal(response.headers.expires, undefined);
            if (prepares) assert.equal(response.headers["cache-control"], "private, no-store");
        },
    },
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
        name: "lists the issues of a failed validation",
        path: "/validation",
        async: true,
        run: () => validate(positive, { key: "a/b" }, { in: "body" }),
        check: (response) =>
            problem(response, 422, {
                code: "VALIDATION_FAILED",
                detail: "Validation failed",
                errors: [{ detail: "must be positive", pointer: "#/items/a~1b", in: "body" }],
            }),
    },
    {
        name: "translates and keeps the Vary already set",
        options: "translated",
        path: "/translated",
        headers: spanish,
        prepare: { vary: "Origin" },
        run: () => {
            throw errors.USER_NOT_FOUND({ id: "42" });
        },
        check: (response, { prepares }) => {
            problem(response, 404, {
                title: "No encontrado",
                detail: "No existe el usuario 42",
                code: "USER_NOT_FOUND",
            });
            assert.equal(response.headers["content-language"], "es");
            variesOn(response, "Accept-Language", ...(prepares ? ["Origin"] : []));
        },
    },
    {
        name: "translates a hidden error by its status",
        options: "translated",
        path: "/translated-hidden",
        headers: spanish,
        run: () => {
            throw new InternalServerError(marker, { code: "USER_NOT_FOUND" });
        },
        check: (response) => {
            problem(response, 500, { detail: "Error del servidor" });
            assert.equal(response.headers["content-language"], "es");
        },
    },
    {
        name: "keeps the text when no language is accepted",
        options: "translated",
        path: "/untranslated",
        headers: { "accept-language": "de" },
        run: () => {
            throw new NotFound("missing");
        },
        check: (response) => {
            problem(response, 404, { title: "Not Found", detail: "missing" });
            assert.equal(response.headers["content-language"], undefined);
            variesOn(response, "Accept-Language");
        },
    },
    {
        name: "applies the map option",
        options: "mapped",
        path: "/mapped",
        run: thrown(new DuplicateKey(marker)),
        check: (response) => problem(response, 409, { detail: "Already exists" }),
    },
];
