import { test } from "node:test";
import assert from "node:assert/strict";
import { Conflict, renderError } from "http-response-client";
import { prismaErrors } from "http-response-client/prisma";

const marker = "s3cr3t-marker-9f2c";

const failure = (name, members) =>
    Object.assign(new Error(marker), { name, clientVersion: "7.0.0", ...members });

const known = (code) =>
    failure("PrismaClientKnownRequestError", { code, meta: { target: [marker] } });

const render = (value, options) => renderError(value, { map: prismaErrors(options) });

const table = {
    RECORD_NOT_FOUND: [404, ["P2001", "P2015", "P2018", "P2025"]],
    UNIQUE_CONSTRAINT: [409, ["P2002"]],
    FOREIGN_KEY_CONSTRAINT: [409, ["P2003"]],
    RELATION_CONSTRAINT: [409, ["P2014"]],
    WRITE_CONFLICT: [409, ["P2034"]],
    INVALID_VALUE: [400, ["P2000", "P2006", "P2011", "P2012", "P2019", "P2020"]],
    DATABASE_UNAVAILABLE: [503, ["P1001", "P1002", "P1008", "P1017", "P2024", "P2037"]],
};

for (const [application, [status, codes]] of Object.entries(table)) {
    test(`answers ${status} ${application}`, () => {
        for (const code of codes) {
            const original = known(code);
            const rendered = render(original);

            assert.equal(rendered.status, status, code);
            assert.equal(JSON.parse(rendered.body).code, application, code);
            assert.equal(rendered.error.cause, original);
            assert.ok(!JSON.stringify([rendered.body, rendered.headers]).includes(marker));
            assert.ok(!rendered.error.message.includes(marker));
        }
    });
}

test("answers 503 when the client cannot start", () => {
    const rendered = render(failure("PrismaClientInitializationError", { errorCode: "P1000" }));

    assert.equal(rendered.status, 503);
    assert.equal(rendered.headers["retry-after"], undefined);
});

test("adds Retry-After to a 503 only", () => {
    assert.equal(render(known("P1001"), { retryAfter: 30 }).headers["retry-after"], "30");
    assert.equal(render(known("P2002"), { retryAfter: 30 }).headers["retry-after"], undefined);
});

test("leaves other errors to the hidden 500", () => {
    const values = [
        known("P2005"),
        known("P2021"),
        failure("PrismaClientValidationError"),
        failure("PrismaClientRustPanicError"),
        failure("PrismaClientUnknownRequestError"),
        Object.assign(new Error(marker), { code: "P2002" }),
        Object.assign(new Error(marker), { code: "P20", clientVersion: "7" }),
    ];

    for (const value of values) {
        const rendered = render(value);
        assert.equal(rendered.status, 500);
        assert.ok(!rendered.body.includes(marker));
    }
});

test("ignores plain objects", () => {
    const original = known("P2002");
    const codes = { P2002: () => new Conflict("Taken") };

    for (const value of [
        { ...original, name: original.name, message: marker },
        JSON.parse(JSON.stringify({ ...original, clientVersion: "7.0.0", code: "P2002" })),
    ]) {
        for (const options of [undefined, { codes }]) {
            const rendered = render(value, options);
            assert.equal(rendered.status, 500);
            assert.ok(!rendered.body.includes(marker));
        }
    }
});

test("takes the error of a code from the options", () => {
    const codes = {
        P2002: (error) =>
            error.meta.target.length > 0 ? new Conflict("Taken", { code: "TAKEN" }) : undefined,
        P2021: () => new Conflict("No table"),
        P2003: () => undefined,
    };

    assert.equal(JSON.parse(render(known("P2002"), { codes }).body).code, "TAKEN");
    assert.equal(render(known("P2021"), { codes }).status, 409);
    assert.equal(JSON.parse(render(known("P2003"), { codes }).body).code, "FOREIGN_KEY_CONSTRAINT");
});
