import { test } from "node:test";
import assert from "node:assert/strict";
import { execFile, spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { GET } from "../examples/next/route.js";
import { GET as svelteKitGet } from "../examples/sveltekit/+server.js";
import { handler } from "../examples/lambda/handler.mjs";

const expected = {
    type: "about:blank",
    title: "Not Found",
    status: 404,
    detail: "User 42 does not exist",
    code: "USER_NOT_FOUND",
};

const serverTimeout = 120_000;

function start(framework, signal) {
    const file = fileURLToPath(new URL(`../examples/${framework}/server.mjs`, import.meta.url));
    const child = spawn(process.execPath, [file], {
        env: { ...process.env, PORT: "0" },
        stdio: ["ignore", "pipe", "pipe"],
        signal,
    });
    const url = new Promise((resolve, reject) => {
        let errors = "";
        child.stderr.on("data", (chunk) => (errors += chunk));
        child.once("error", reject);
        child.once("exit", (code) => reject(new Error(`exit ${code}: ${errors}`)));
        child.stdout.on("data", (chunk) => {
            const found = /http:\/\/localhost:\d+/.exec(String(chunk));
            if (found) resolve(found[0]);
        });
    });
    return { child, url };
}

const servers = ["express", "fastify", "nest", "hono", "node", "koa", "hapi", "h3", "elysia"];

for (const framework of servers) {
    test(`runs the ${framework} example`, { timeout: serverTimeout }, async ({ signal }) => {
        const { child, url } = start(framework, signal);
        try {
            const response = await fetch(`${await url}/users/42`, { signal });

            assert.equal(response.status, 404);
            assert.deepEqual(await response.json(), expected);
        } finally {
            child.kill();
        }
    });
}

test("runs the route handler of the Next.js example", async () => {
    const request = new Request("http://localhost/users/42");
    const response = await GET(request, { params: Promise.resolve({ id: "42" }) });

    assert.equal(response.status, 404);
    assert.deepEqual(await response.json(), expected);
});

test("runs the handler of the SvelteKit example", async () => {
    const url = new URL("http://localhost/users/42");
    const response = await svelteKitGet({
        request: new Request(url),
        url,
        params: { id: "42" },
    });

    assert.equal(response.status, 404);
    assert.deepEqual(await response.json(), expected);
});

test("runs the Lambda example", async () => {
    const result = await handler({ version: "2.0", pathParameters: { id: "42" } });

    assert.equal(result.statusCode, 404);
    assert.deepEqual(JSON.parse(result.body), expected);
});

test("runs the logging example, which leaves out what the other service sent", async () => {
    const file = fileURLToPath(new URL("../examples/logging/redact.mjs", import.meta.url));
    const { stdout } = await promisify(execFile)(process.execPath, [file]);

    assert.deepEqual(JSON.parse(stdout), {
        requestId: "req-7f3a",
        status: 502,
        thrown: "Unauthorized",
        upstream: { status: 401 },
    });
});

test("runs the validation example", { timeout: serverTimeout }, async ({ signal }) => {
    const { child, url } = start("validation", signal);
    try {
        const response = await fetch(`${await url}/users`, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ name: "Ada", age: 12 }),
            signal,
        });

        assert.equal(response.status, 422);
        assert.deepEqual(await response.json(), {
            type: "about:blank",
            title: "Unprocessable Content",
            status: 422,
            detail: "Validation failed",
            code: "VALIDATION_FAILED",
            errors: [
                { detail: "Too small: expected number to be >=18", pointer: "#/age", in: "body" },
            ],
        });
    } finally {
        child.kill();
    }
});
