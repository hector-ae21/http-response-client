import { describe, test, after } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import * as common from "@nestjs/common";
import * as microservices from "@nestjs/microservices";
import * as websockets from "@nestjs/websockets";
import { NotFound } from "http-response-client";
import * as adapter from "http-response-client/nest";
import { send } from "./support/http.mjs";
import { createApplication, platforms, version } from "./support/nest.mjs";

const marker = "s3cr3t-marker-9f2c";

const throwing = (path, value) => ({
    path,
    run: () => {
        throw value;
    },
});

function routes() {
    const { HttpException, NotFoundException, BadRequestException } = common;
    const cause = new Error(marker);
    return [
        throwing("/plain", new NotFoundException()),
        throwing("/message", new NotFoundException("no such user")),
        throwing("/string", new HttpException("out of stock", 409)),
        throwing("/list", new BadRequestException(["name is required", "age must be a number"])),
        throwing("/custom", new HttpException({ message: "slow down", wait: 5 }, 429)),
        throwing("/documented", new HttpException({ status: 403, error: "not allowed" }, 403)),
        throwing("/server", new HttpException({ message: marker, secret: marker }, 503)),
        throwing("/cause", new HttpException("wrapped", 400, { cause })),
        { path: "/echo", method: "post", run: () => "ok" },
        {
            path: "/started",
            run: (response) => {
                (response.raw ?? response).write("partial");
                throw new NotFound(marker);
            },
        },
    ];
}

for (const platform of platforms) {
    describe(`Nest ${version} on ${platform}`, () => {
        const reports = [];
        let application;
        const get = async (path, options) => {
            application ??= await createApplication({
                platform,
                routes: routes(),
                options: { onError: (original, report) => reports.push({ original, report }) },
            });
            return send(application.port, path, options);
        };
        const problem = async (path, status, options) => {
            const response = await get(path, options);
            assert.equal(response.status, status);
            assert.match(response.headers["content-type"], /^application\/problem\+json/);
            assert.ok(!response.body.includes(marker));
            return JSON.parse(response.body);
        };

        after(() => application?.close());

        test("converts the responses of HttpException", async () => {
            assert.equal((await problem("/plain", 404)).detail, "Not Found");
            assert.equal((await problem("/message", 404)).detail, "no such user");
            assert.equal((await problem("/message", 404)).details, undefined);
            assert.equal((await problem("/string", 409)).detail, "out of stock");
        });

        test("keeps a list of messages in details", async () => {
            const body = await problem("/list", 400);

            assert.equal(body.detail, "name is required, age must be a number");
            assert.deepEqual(body.details, ["name is required", "age must be a number"]);
        });

        test("keeps the members of a custom response in details", async () => {
            const custom = await problem("/custom", 429);
            assert.equal(custom.detail, "slow down");
            assert.deepEqual(custom.details, { wait: 5 });

            const documented = await problem("/documented", 403);
            assert.deepEqual(documented.details, { status: 403, error: "not allowed" });
        });

        test("hides a server error of Nest", async () => {
            const body = await problem("/server", 503);

            assert.equal(body.details, undefined);
        });

        test("keeps the cause of the exception", async () => {
            await problem("/cause", 400);

            assert.equal(reports.at(-1).report.error.cause.message, marker);
        });

        test("answers 400 to malformed JSON", async () => {
            const body = await problem("/echo", 400, {
                method: "POST",
                body: "{",
                headers: { "content-type": "application/json" },
            });

            assert.equal(body.title, "Bad Request");
        });

        test("destroys the connection when the response has started", async () => {
            await get("/plain");
            const count = reports.length;

            await assert.rejects(get("/started"));
            assert.equal(reports.length, count + 1);
        });
    });
}

const internal = (path) => import(`@nestjs/${path}.js`);

describe(`Nest ${version} outside HTTP`, () => {
    const reports = [];
    const filter = new adapter.HttpErrorFilter({ onError: () => reports.push(true) });
    const custom = [{ func: filter.catch.bind(filter), exceptionMetatypes: [] }];
    const host = (type, client) => ({
        getType: () => type,
        switchToWs: () => ({
            getClient: () => client,
            getPattern: () => "event",
            getData: () => undefined,
        }),
    });

    common.Logger.overrideLogger(false);

    test("leaves an RPC error to Nest", async () => {
        const { RpcExceptionsHandler } = await internal(
            "microservices/exceptions/rpc-exceptions-handler",
        );
        const handler = new RpcExceptionsHandler();
        handler.setCustomFilters(custom);
        const failure = (error) =>
            new Promise((resolve, reject) =>
                handler.handle(error, host("rpc")).subscribe({ next: reject, error: resolve }),
            );

        assert.deepEqual(await failure(new microservices.RpcException("no stock")), {
            status: "error",
            message: "no stock",
        });
        assert.equal((await failure(new Error(marker))).message, "Internal server error");
    });

    test("leaves a GraphQL error to Nest", async () => {
        const { ExternalExceptionsHandler } = await internal(
            "core/exceptions/external-exceptions-handler",
        );
        const handler = new ExternalExceptionsHandler();
        handler.setCustomFilters(custom);
        const error = new NotFound("missing");

        assert.throws(
            () => handler.next(error, host("graphql")),
            (thrown) => thrown === error,
        );
    });

    test("sends nothing of an Error or of what is not a WsException", async () => {
        const sent = [];
        const client = { emit: (_event, payload) => sent.push(payload) };
        const request = () =>
            Object.assign(new Error(marker), {
                config: { headers: { Authorization: marker } },
            });
        class Refused extends websockets.WsException {}
        const revoked = Proxy.revocable({}, {});
        revoked.revoke();

        for (const value of [
            new websockets.WsException(request()),
            new Refused(request()),
            new microservices.RpcException({ secret: marker }),
            { getError: () => ({ secret: marker }) },
            Object.assign(new Error(marker), { getError: () => marker }),
            revoked.proxy,
        ]) {
            filter.catch(value, host("ws", client));
        }
        filter.catch(new Refused({ reason: "full" }), host("ws", client));

        const generic = { status: "error", message: "Internal server error" };
        assert.deepEqual(sent, [...Array(6).fill(generic), { reason: "full" }]);
    });

    test("sends nothing of a WsException whose error cannot be read", () => {
        const sent = [];
        const client = { emit: (_event, payload) => sent.push(payload) };
        const exception = new websockets.WsException("bad");
        exception.getError = () => {
            throw new Error(marker);
        };

        filter.catch(exception, host("ws", client));

        assert.deepEqual(sent, [{ status: "error", message: "Internal server error" }]);
    });

    test("sends the error of a gateway as Nest does", async () => {
        const sent = [];
        const client = { emit: (event, payload) => sent.push([event, payload]) };

        filter.catch(new websockets.WsException("bad frame"), host("ws", client));
        filter.catch(new Error(marker), host("ws", client));

        assert.deepEqual(sent, [
            ["exception", { status: "error", message: "bad frame" }],
            ["exception", { status: "error", message: "Internal server error" }],
        ]);
        assert.equal(reports.length, 0);
    });
});

test(`loads the CommonJS build with Nest ${version}`, () => {
    const output = execFileSync(
        process.execPath,
        [
            "-e",
            'const a = require("http-response-client/nest"); console.log(Object.keys(a).filter((name) => name !== "__esModule").sort().join())',
        ],
        { cwd: new URL(".", import.meta.url), encoding: "utf8" },
    );

    assert.equal(output.trim(), "HttpErrorFilter,HttpErrorsModule");
});
