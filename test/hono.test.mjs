import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { Hono as Hono4 } from "hono";
import { cors as cors4 } from "hono/cors";
import { HTTPException as HTTPException4 } from "hono/http-exception";
import { Hono as Hono5 } from "hono5";
import { cors as cors5 } from "hono5/cors";
import { HTTPException as HTTPException5 } from "hono5/http-exception";
import { NotFound, Unauthorized } from "../dist/esm/index.js";
import { errorHandler, notFoundHandler } from "../dist/esm/hono/index.js";

const marker = "s3cr3t-marker-9f2c";

for (const [version, Hono, cors, HTTPException] of [
    [4, Hono4, cors4, HTTPException4],
    [5, Hono5, cors5, HTTPException5],
]) {
    describe(`Hono ${version}`, () => {
        const reports = [];
        const app = new Hono();
        const options = { onError: (original, report) => reports.push({ original, report }) };
        app.use(cors({ origin: "https://example.com", exposeHeaders: ["x-total"] }));
        app.use("/late", async (context, next) => {
            await next();
            throw new NotFound("after the response");
        });
        app.get("/late", (context) =>
            context.body("done", 200, { etag: '"abc"', "x-kept": "yes" }),
        );
        app.get("/prepared", (context) => {
            context.header("x-kept", "yes");
            context.header("cache-control", "max-age=60");
            context.header("set-cookie", "a=1", { append: true });
            throw new Unauthorized({
                authenticate: "Bearer",
                headers: { "set-cookie": "b=2" },
            });
        });
        app.get("/exception", () => {
            throw new HTTPException(403, { message: "not yours", cause: new Error(marker) });
        });
        app.get("/server-exception", () => {
            throw new HTTPException(503, { message: marker });
        });
        app.get("/own", () => {
            throw new HTTPException(401, {
                res: new Response("own body", { headers: { "x-own": "yes" } }),
            });
        });
        app.get("/read", async () => {
            const res = new Response("own body");
            await res.text();
            throw new HTTPException(401, { res, message: "read" });
        });
        app.get("/broken", () => {
            const exception = new HTTPException(401, { res: new Response(), message: "broken" });
            exception.getResponse = () => {
                throw new Error(marker);
            };
            throw exception;
        });
        app.onError(errorHandler(options));
        app.notFound(notFoundHandler(options));

        const get = (path) => app.request(path, { headers: { origin: "https://example.com" } });

        test("keeps the CORS headers", async () => {
            for (const path of ["/prepared", "/exception", "/nothing"]) {
                const response = await get(path);

                assert.equal(
                    response.headers.get("access-control-allow-origin"),
                    "https://example.com",
                    path,
                );
            }
        });

        test("keeps the headers of the context that are not stale", async () => {
            const response = await get("/prepared");

            assert.equal(response.status, 401);
            assert.equal(response.headers.get("x-kept"), "yes");
            assert.equal(response.headers.get("www-authenticate"), "Bearer");
            assert.equal(response.headers.get("cache-control"), null);
            assert.deepEqual(response.headers.getSetCookie().sort(), ["a=1", "b=2"]);
        });

        test("removes the stale headers of a response already set", async () => {
            const response = await get("/late");

            assert.equal(response.status, 404);
            assert.equal(response.headers.get("content-type"), "application/problem+json");
            assert.equal(response.headers.get("etag"), null);
            assert.equal(response.headers.get("x-kept"), "yes");
            assert.equal((await response.json()).detail, "after the response");
        });

        test("converts an HTTPException and keeps its cause", async () => {
            const response = await get("/exception");

            assert.equal(response.status, 403);
            assert.equal((await response.json()).detail, "not yours");
            assert.equal(reports.at(-1).report.error.cause.message, marker);
        });

        test("hides the message of a server HTTPException", async () => {
            const response = await get("/server-exception");

            assert.equal(response.status, 503);
            assert.ok(!(await response.text()).includes(marker));
        });

        test("answers when the response of an HTTPException cannot be built", async () => {
            for (const name of ["read", "broken"]) {
                const response = await get(`/${name}`);

                assert.equal(response.status, 401);
                assert.equal((await response.json()).detail, name);
            }
        });

        test("returns the response of an HTTPException that carries one", async () => {
            const count = reports.length;
            const response = await get("/own");

            assert.equal(response.status, 401);
            assert.equal(response.headers.get("x-own"), "yes");
            assert.equal(await response.text(), "own body");
            assert.equal(reports.length, count + 1);
        });
    });
}
