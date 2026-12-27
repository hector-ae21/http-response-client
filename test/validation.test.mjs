import { describe, test } from "node:test";
import assert from "node:assert/strict";
import * as z from "zod";
import * as z3 from "zod/v3";
import * as v from "valibot";
import { type } from "arktype";
import { type as type2 } from "arktype2";
import { isHttpError, renderError } from "http-response-client";
import { errorFromResponse } from "http-response-client/client";
import {
    schemaErrors,
    validate,
    validateSync,
    validationError,
    validationIssues,
} from "http-response-client/validation";

const libraries = {
    "zod 4": z.object({ age: z.number(), "a/b~c": z.array(z.string()) }),
    "zod 3": z3.z.object({ age: z3.z.number(), "a/b~c": z3.z.array(z3.z.string()) }),
    valibot: v.object({ age: v.number(), "a/b~c": v.array(v.string()) }),
    "arktype 3": type({ age: "number", "a/b~c": "string[]" }),
    "arktype 2": type2({ age: "number", "a/b~c": "string[]" }),
};

const schemaOf = (validate) => ({ "~standard": { version: 1, vendor: "test", validate } });
const failing = (issues) => schemaOf(() => ({ issues }));

const caught = (run) => {
    try {
        run();
    } catch (error) {
        return error;
    }
    return assert.fail("nothing was thrown");
};

const body = (error, options) => JSON.parse(renderError(error, options).body);

describe("validate", () => {
    for (const [name, schema] of Object.entries(libraries)) {
        test(`gives the value of ${name}, or the issues`, async () => {
            const valid = { age: 1, "a/b~c": ["x"] };
            assert.deepEqual(await validate(schema, valid), valid);
            assert.deepEqual(validateSync(schema, valid), valid);

            const error = await validate(schema, { age: "x", "a/b~c": [1] }).catch((e) => e);
            assert.equal(error.status, 422);
            assert.equal(error.code, "VALIDATION_FAILED");
            assert.deepEqual(
                body(error)
                    .errors.map((item) => item.pointer)
                    .sort(),
                ["#/age", "#/a~1b~0c/0"],
            );
            assert.ok(body(error).errors.every((item) => item.detail !== ""));
        });
    }

    test("takes the status, code and location of the options", async () => {
        const options = { status: 400, code: "BAD_QUERY", in: "query" };
        const error = await validate(failing([{ message: "no" }]), 1, options).catch((e) => e);

        assert.equal(error.status, 400);
        assert.equal(error.code, "BAD_QUERY");
        assert.deepEqual(body(error).errors, [{ detail: "no", pointer: "#", in: "query" }]);
    });

    test("waits for an asynchronous schema", async () => {
        const schema = schemaOf(async (value) => ({ value: value + 1 }));

        assert.equal(await validate(schema, 1), 2);
    });

    test("rejects what a schema throws", async () => {
        const schema = schemaOf(() => {
            throw new RangeError("broken");
        });

        await assert.rejects(validate(schema, 1), RangeError);
    });

    test("fails on an asynchronous schema when synchronous", () => {
        const schema = schemaOf(async () => {
            throw new Error("later");
        });

        const error = caught(() => validateSync(schema, 1));

        assert.ok(error instanceof TypeError);
        assert.ok(!isHttpError(error));
    });
});

describe("validationError", () => {
    test("writes pointers as URI fragments", () => {
        const error = validationError(
            [
                { message: "a", path: ["a", 0, "b/c"] },
                { message: "b", path: [{ key: "~" }, { key: 1 }] },
                { message: "c", path: [] },
                { message: "d" },
                { message: "e", path: [Symbol("secret name"), ""] },
                { message: "f", path: ["sp ace", "#%", "\uD800"] },
            ],
            {},
        );

        assert.deepEqual(
            body(error).errors.map((item) => item.pointer),
            [
                "#/a/0/b~1c",
                "#/~0/1",
                "#",
                "#",
                "#/Symbol(secret%20name)/",
                "#/sp%20ace/%23%25/%EF%BF%BD",
            ],
        );
    });

    test("lists 100 issues, or the maximum given", () => {
        const issues = Array.from({ length: 500 }, (_, index) => ({ message: `${index}` }));

        assert.equal(body(validationError(issues)).errors.length, 100);
        assert.equal(body(validationError(issues, { maxIssues: 2 })).errors.length, 2);
        assert.equal(body(validationError(issues, { maxIssues: -1 })).errors.length, 100);
    });

    test("copies only the message and path of an issue", () => {
        const error = validationError([{ message: "no", input: "s3cr3t", received: "s3cr3t" }]);

        assert.ok(!JSON.stringify(body(error)).includes("s3cr3t"));
    });
});

describe("schemaErrors", () => {
    const throwers = {
        "zod 4": () => libraries["zod 4"].parse({}),
        "zod 3": () => libraries["zod 3"].parse({}),
        valibot: () => v.parse(libraries.valibot, {}),
        "arktype 3": () => libraries["arktype 3"].assert({}),
        "arktype 2": () => libraries["arktype 2"].assert({}),
    };

    for (const [name, run] of Object.entries(throwers)) {
        test(`maps the error that ${name} throws`, () => {
            const original = caught(run);
            const rendered = renderError(original, { map: schemaErrors({ in: "body" }) });

            assert.equal(rendered.status, 422);
            assert.equal(rendered.error.cause, original);
            assert.ok(
                JSON.parse(rendered.body).errors.some(
                    (item) => item.pointer === "#/age" && item.in === "body",
                ),
            );
        });
    }

    test("maps an error class that does not extend Error", () => {
        const original = new z.core.$ZodError([{ message: "bad", path: ["age"] }]);
        const parsed = JSON.parse(JSON.stringify({ name: "$ZodError", issues: original.issues }));

        assert.equal(original instanceof Error, false);
        assert.equal(schemaErrors()(original).status, 422);
        assert.equal(schemaErrors()(parsed), undefined);
    });

    test("takes the list of arkErrors only from an instance of a class", () => {
        const issues = [{ message: "bad", path: ["age"] }];
        const traversal = (arkErrors) =>
            Object.assign(new Error(), { name: "TraversalError", arkErrors });
        class Listing {
            issues = issues;
        }

        assert.equal(schemaErrors()(traversal(new Listing())).status, 422);
        for (const value of [
            traversal({ issues }),
            { name: "TraversalError", arkErrors: new Listing() },
            errorFromResponse({
                status: 422,
                headers: { "content-type": "application/problem+json" },
                body: { status: 422, name: "TraversalError", arkErrors: { issues } },
            }),
        ]) {
            assert.equal(schemaErrors()(value), undefined);
        }
    });

    test("leaves other values", () => {
        const map = schemaErrors();
        const lookalike = Object.assign(new Error(), { name: "ZodError", issues: ["no"] });

        for (const value of [new Error(), { issues: [] }, lookalike, null, "ZodError"]) {
            assert.equal(map(value), undefined);
        }
    });
});

describe("validationIssues", () => {
    const remote = (errors) =>
        errorFromResponse({
            status: 422,
            headers: { "content-type": "application/problem+json" },
            body: { status: 422, title: "Unprocessable Content", errors },
        });

    test("reads the issues of an error", () => {
        const issues = [
            { message: "a", path: ["x"] },
            { message: "b", path: ["y"] },
        ];
        const rendered = renderError(validationError(issues, { in: "body" }));
        const error = errorFromResponse(rendered);

        assert.deepEqual(validationIssues(error), [
            { detail: "a", pointer: "#/x", in: "body" },
            { detail: "b", pointer: "#/y", in: "body" },
        ]);
    });

    test("leaves out what is malformed", () => {
        const error = remote([
            null,
            "text",
            { detail: 1, pointer: "#" },
            { detail: "no pointer" },
            { detail: "ok", pointer: "#/a", in: 5, extra: true },
        ]);

        assert.deepEqual(validationIssues(error), [{ detail: "ok", pointer: "#/a" }]);
    });

    test("is empty without issues", () => {
        for (const value of [remote("no"), remote(undefined), new Error(), null, undefined, 1]) {
            assert.deepEqual(validationIssues(value), []);
        }
    });
});

describe("length of an item", () => {
    test("stays small and fast with a hostile body", () => {
        const key = "k".repeat(1024 * 1024);
        const issues = Array.from({ length: 100 }, (_, index) => ({
            message: `received ${key}`,
            path: ["items", key, index],
        }));
        const started = performance.now();

        const rendered = renderError(validationError(issues));

        assert.ok(performance.now() - started < 1000);
        assert.ok(Buffer.byteLength(rendered.body) < 150 * 1024);
        const [first] = JSON.parse(rendered.body).errors;
        assert.equal(first.pointer, "#/items");
        assert.equal(first.detail.length, 500);
        assert.ok(first.detail.endsWith("..."));
    });

    test("cuts a pointer at a segment, also when encoding makes it long", () => {
        const pointerOf = (path) =>
            body(validationError([{ message: "no", path }])).errors[0].pointer;
        const deep = pointerOf(Array(1000).fill("ab"));

        assert.ok(deep.length <= 500);
        assert.match(deep, /^#(\/ab)+$/);
        assert.equal(pointerOf(["a", " ".repeat(400)]), "#/a");
        assert.equal(pointerOf([" ".repeat(400)]), "#");
        assert.equal(pointerOf(["x".repeat(498)]), `#/${"x".repeat(498)}`);
    });
});
