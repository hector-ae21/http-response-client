import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, execSync } from "node:child_process";
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const typeCases = readFileSync(new URL("types/catalog.mts", import.meta.url), "utf8");
const validationCases = readFileSync(new URL("types/validation.mts", import.meta.url), "utf8");
const arktypeCases = readFileSync(new URL("types/arktype.mts", import.meta.url), "utf8");

const root = fileURLToPath(new URL("..", import.meta.url));
const { devDependencies } = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));

const classNames = [
    "BadGateway",
    "BadRequest",
    "Conflict",
    "ExpectationFailed",
    "FailedDependency",
    "Forbidden",
    "Found",
    "GatewayTimeout",
    "Gone",
    "HttpVersionNotSupported",
    "ImATeapot",
    "InsufficientStorage",
    "InternalServerError",
    "LengthRequired",
    "Locked",
    "LoopDetected",
    "MethodNotAllowed",
    "MisdirectedRequest",
    "MovedPermanently",
    "MultipleChoice",
    "NetworkAuthenticationRequired",
    "NotAcceptable",
    "NotExtended",
    "NotFound",
    "NotImplemented",
    "NotModified",
    "PayloadTooLarge",
    "PaymentRequired",
    "PermanentRedirect",
    "PreconditionFailed",
    "PreconditionRequired",
    "ProxyAuthenticationRequired",
    "RequestHeaderFieldsTooLarge",
    "RequestTimeout",
    "RequestedRangeNotSatisfiable",
    "SeeOther",
    "ServiceUnavailable",
    "TemporaryRedirect",
    "TooEarly",
    "TooManyRequests",
    "Unauthorized",
    "UnavailableForLegalReasons",
    "UnprocessableEntity",
    "UnsupportedMediaType",
    "UpgradeRequired",
    "UriTooLong",
    "UseProxy",
    "VariantAlsoNegotiates",
];

const expected = {
    module: [
        ...classNames,
        "HttpError",
        "createError",
        "defineErrors",
        "forward",
        "isHttpError",
        "renderError",
        "toHttpError",
        "toProblem",
    ].sort(),
    express: ["errorHandler", "notFoundHandler"],
    client: ["ensureOk", "errorFromResponse", "forward", "parseError"],
    fastify: ["errorHandler", "notFoundHandler"],
    nest: ["HttpErrorFilter", "HttpErrorsModule"],
    hono: ["errorHandler", "notFoundHandler"],
    fetch: ["errorResponse", "withErrors"],
    node: ["sendError", "withErrors"],
    koa: ["errorHandler", "notFoundHandler"],
    hapi: ["errorHandler", "httpErrors"],
    h3: ["errorHandler", "withErrors"],
    elysia: ["errorHandler"],
    sveltekit: ["withErrors"],
    lambda: ["withErrors"],
    openapi: ["components", "errorResponses", "problemSchema"],
    testing: ["assertProblem"],
    validation: ["schemaErrors", "validate", "validateSync", "validationError", "validationIssues"],
    prisma: ["prismaErrors"],
    i18n: ["translator"],
};

const inspect = `
const names = (value) => Object.keys(value).filter((name) => name !== "__esModule").sort();
const read = consumer.errorFromResponse({ status: 404 });
const rendered = library.renderError(new library.NotFound("missing"));
console.log(JSON.stringify({
    rendered: [rendered.status, JSON.parse(rendered.body).detail],
    names: {
        module: names(library),
        express: names(adapter),
        client: names(consumer),
        fastify: names(adapters.fastify),
        nest: names(adapters.nest),
        hono: names(adapters.hono),
        fetch: names(adapters.fetch),
        node: names(adapters.node),
        koa: names(adapters.koa),
        hapi: names(adapters.hapi),
        h3: names(adapters.h3),
        elysia: names(adapters.elysia),
        sveltekit: names(adapters.sveltekit),
        lambda: names(adapters.lambda),
        openapi: names(adapters.openapi),
        testing: names(adapters.testing),
        validation: names(adapters.validation),
        prisma: names(adapters.prisma),
        i18n: names(adapters.i18n),
    },
    isHttpError: [library.isHttpError(read), library.isHttpError(new Error())],
    sameClass: read instanceof library.NotFound,
}));
`;

const subpaths = [
    "fastify",
    "nest",
    "hono",
    "fetch",
    "node",
    "koa",
    "hapi",
    "h3",
    "elysia",
    "sveltekit",
    "lambda",
    "openapi",
    "testing",
    "validation",
    "prisma",
    "i18n",
];

const behaviour = {
    rendered: [404, "missing"],
    names: expected,
    isHttpError: [true, false],
    sameClass: true,
};

const typed = `
import {
    BadRequest,
    HttpError,
    NotFound,
    TooManyRequests,
    createError,
    isHttpError,
    renderError,
    toHttpError,
    toProblem,
    type ErrorHandlerOptions,
    type ProblemDocument,
    type RenderedError,
} from "http-response-client";
import { errorHandler, notFoundHandler } from "http-response-client/express";
import express, { type Request } from "express";

export const positional: HttpError = new NotFound("missing", { code: "X", retryAfter: 1 });
export const named: HttpError = new TooManyRequests({ message: "slow" });
export const created: HttpError = createError(409, "taken", { details: [1] });
export const problem: ProblemDocument = toProblem(toHttpError(new Error()));
export const options: ErrorHandlerOptions<Request> = {
    format: "classic",
    map: [() => undefined, () => new NotFound()],
    onError: (_original, { request }) => request?.url,
};
export const rendered: RenderedError = renderError(positional, options);

export function narrow(value: unknown): number {
    if (isHttpError(value)) return value.status;
    return 0;
}

export function other(value: HttpError): string {
    if (value instanceof NotFound) return value.message;
    return value.message;
}

export function rejected(failure: Error, known: HttpError): void {
    // @ts-expect-error an Error is not options
    new BadRequest(failure);
    // @ts-expect-error an HttpError is not options
    new BadRequest(known);
    // @ts-expect-error an Error is not options
    new BadRequest("message", failure);
    // @ts-expect-error an Error is not options
    createError(500, failure);
    // @ts-expect-error an Error is not options
    new HttpError(500, failure);
    // @ts-expect-error msg was removed
    new BadRequest({ msg: "x" });
    // @ts-expect-error response was removed
    known.response;
    // @ts-expect-error toObject was removed
    known.toObject();
}

const app = express();
app.use(notFoundHandler());
app.use(errorHandler());
app.use(errorHandler(options));
app.use(errorHandler<Request>({ onError: (_original, report) => report.request?.path }));
app.use("/api", errorHandler({ expose: true }));

`;

const node10Typed = `
import { HttpError, NotFound } from "http-response-client";
import { errorHandler, notFoundHandler } from "http-response-client/express";
import express from "express";

const app = express();
app.use(notFoundHandler());
app.use(errorHandler({ format: "classic" }));

export const error: HttpError = new NotFound("missing");
export const status: number = new NotFound().status;
`;

const commonTyped = `
import library = require("http-response-client");
import adapter = require("http-response-client/express");
import consumer = require("http-response-client/client");

export const error: library.HttpError = new library.NotFound("missing");
export const handler = adapter.errorHandler();
export const fallback = adapter.notFoundHandler();
export const errors = library.defineErrors({ MISSING: { status: 404, message: "Missing" } });
export const known = (value: unknown): boolean => errors.MISSING.is(value);
export const check = consumer.ensureOk;
`;

const emitted = `
import { NotFound, createError, defineErrors, forward, renderError } from "http-response-client";
import { parseError } from "http-response-client/client";
import * as express from "http-response-client/express";
import * as fastify from "http-response-client/fastify";
import * as nest from "http-response-client/nest";
import * as hono from "http-response-client/hono";
import * as fetching from "http-response-client/fetch";
import * as node from "http-response-client/node";
import * as koa from "http-response-client/koa";
import * as hapi from "http-response-client/hapi";
import * as h3 from "http-response-client/h3";
import * as elysia from "http-response-client/elysia";
import * as sveltekit from "http-response-client/sveltekit";
import * as lambda from "http-response-client/lambda";
import { components, errorResponses, problemSchema } from "http-response-client/openapi";
import { assertProblem } from "http-response-client/testing";
import { schemaErrors, validationError, validationIssues } from "http-response-client/validation";
import { prismaErrors } from "http-response-client/prisma";
import { translator } from "http-response-client/i18n";

export const errors = defineErrors({
    MISSING: { status: 404, message: ({ id }: { id: string }) => id },
    DENIED: { status: 403, message: "Denied" },
});
export const thrown = [errors.MISSING({ id: "1" }), errors.DENIED()];
export const classes = [NotFound, new NotFound(), createError(1), forward(1), renderError(1)];
export const read = () => parseError(new Response());
export const handlers = [
    express.errorHandler(),
    express.notFoundHandler(),
    fastify.errorHandler(),
    fastify.notFoundHandler(),
    new nest.HttpErrorFilter(),
    nest.HttpErrorsModule.forRoot(),
    hono.errorHandler(),
    hono.notFoundHandler(),
    fetching.withErrors(async (request: Request) => new Response(request.url)),
    node.withErrors(() => undefined),
    koa.errorHandler(),
    koa.notFoundHandler(),
    hapi.errorHandler(),
    h3.errorHandler(),
    h3.withErrors((event: string) => event),
    elysia.errorHandler(),
    sveltekit.withErrors(async () => new Response()),
    lambda.withErrors(async () => 1),
] as const;
export const plugin = hapi.httpErrors;
export const documents = [components(), problemSchema(), errorResponses(errors)];
export const asserting = () => assertProblem(new Response(), errors.MISSING);
export const failures = [validationError([]), validationIssues(1)];
export const mappers = [schemaErrors(), prismaErrors()];
export const translate = translator({ es: {} });
`;

let directory;

function run(action) {
    try {
        return action();
    } catch (error) {
        throw new Error(`${error.message}\n${error.stdout ?? ""}${error.stderr ?? ""}`);
    }
}

function shell(command, cwd) {
    return run(() => execSync(command, { cwd, encoding: "utf8", stdio: "pipe" }));
}

function node(args) {
    return run(() =>
        execFileSync(process.execPath, args, { cwd: directory, encoding: "utf8", stdio: "pipe" }),
    );
}

function script(name, content) {
    writeFileSync(join(directory, name), content);
    return JSON.parse(node([name]));
}

before(() => {
    directory = mkdtempSync(join(tmpdir(), "http-response-client-"));
    shell(`npm pack --pack-destination "${directory}"`, root);
    const tarball = readdirSync(directory).find((name) => name.endsWith(".tgz"));
    writeFileSync(
        join(directory, "package.json"),
        JSON.stringify({ private: true, type: "module" }),
    );
    shell(
        `npm install --no-audit --no-fund "./${tarball}" "typescript@${devDependencies.typescript}" ` +
            `"@types/express@${devDependencies["@types/express"]}" ` +
            ["@nestjs/common", "@nestjs/core", "rxjs", "reflect-metadata"]
                .concat("zod", "valibot", "arktype", "express")
                .map((name) => `"${name}@${devDependencies[name]}"`)
                .join(" "),
        directory,
    );
});

after(() => {
    if (directory) rmSync(directory, { recursive: true, force: true });
});

test("can be loaded with import", () => {
    const result = script(
        "import.mjs",
        [
            `import * as library from "http-response-client";`,
            `import * as adapter from "http-response-client/express";`,
            `import * as consumer from "http-response-client/client";`,
            ...subpaths.map(
                (name) => `import * as ${name}Adapter from "http-response-client/${name}";`,
            ),
            `const adapters = { ${subpaths.map((name) => `${name}: ${name}Adapter`).join(", ")} };`,
            inspect,
        ].join("\n"),
    );
    assert.deepEqual(result, behaviour);
});

test("can be loaded with require", () => {
    const result = script(
        "require.cjs",
        [
            `const library = require("http-response-client");`,
            `const adapter = require("http-response-client/express");`,
            `const consumer = require("http-response-client/client");`,
            `const adapters = Object.fromEntries(${JSON.stringify(subpaths)}.map((name) => [name, require("http-response-client/" + name)]));`,
            `(async () => {${inspect}})();`,
        ].join("\n"),
    );
    assert.deepEqual(result, behaviour);
});

const manifest = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
const documented = Object.keys(manifest.exports)
    .filter((key) => key !== "." && key !== "./package.json")
    .map((key) => key.slice(2));

test("declares types for node10 resolution of every subpath", () => {
    assert.deepEqual(Object.keys(manifest.typesVersions["*"]), documented);
});

test("declares for JSR the version, every entry point but nest and no imports", () => {
    const jsr = JSON.parse(readFileSync(join(root, "jsr.json"), "utf8"));
    const entries = [
        ".",
        ...documented.filter((name) => name !== "nest").map((name) => `./${name}`),
    ];

    assert.equal(jsr.version, manifest.version);
    assert.equal(jsr.imports, undefined);
    assert.deepEqual(
        jsr.exports,
        Object.fromEntries(
            entries.map((entry) => [
                entry,
                `./${join("src", entry, "index.ts").replace(/\\/g, "/")}`,
            ]),
        ),
    );
});

test("exports only the root, the subpaths and package.json", () => {
    assert.deepEqual(documented, ["express", "client", ...subpaths]);
    const removed = [
        "lib",
        "lib/index.js",
        "lib/errors/client/not-found",
        "types/default-error-types",
        "dist/esm/index.js",
        "errors",
        "middlewares",
    ].map((path) => `http-response-client/${path}`);
    const result = script(
        "removed.cjs",
        `require("http-response-client/package.json");
console.log(JSON.stringify(${JSON.stringify(removed)}.map((specifier) => {
    try {
        require.resolve(specifier);
        return specifier;
    } catch (error) {
        return error.code;
    }
})));`,
    );
    assert.deepEqual(result, Array(removed.length).fill("ERR_PACKAGE_PATH_NOT_EXPORTED"));
});

test("installs no dependency of its own", () => {
    const installed = join(directory, "node_modules", "http-response-client");
    const published = JSON.parse(readFileSync(join(installed, "package.json"), "utf8"));

    assert.equal(published.dependencies, undefined);
    assert.deepEqual(Object.keys(published.peerDependenciesMeta), [
        "@nestjs/common",
        "@nestjs/core",
    ]);
});

test("emits declarations for what its functions return", () => {
    writeFileSync(join(directory, "emitted.mts"), emitted);
    node([
        join("node_modules", "typescript", "bin", "tsc"),
        "--declaration",
        "--emitDeclarationOnly",
        "--outDir",
        "declarations",
        "--strict",
        "--skipLibCheck",
        "--target",
        "es2022",
        "--lib",
        "es2023,dom,dom.iterable",
        "--module",
        "nodenext",
        "emitted.mts",
    ]);
});

for (const [moduleResolution, module] of [
    ["nodenext", "nodenext"],
    ["bundler", "esnext"],
]) {
    for (const libraries of ["true", "false"]) {
        test(`type-checks with ${moduleResolution} resolution and skipLibCheck ${libraries}`, () => {
            const files = ["types.mts", "catalog.mts", "validation.mts", "arktype.mts"];
            writeFileSync(join(directory, "validation.mts"), validationCases);
            writeFileSync(join(directory, "arktype.mts"), arktypeCases);
            writeFileSync(join(directory, "types.mts"), typed);
            writeFileSync(join(directory, "catalog.mts"), typeCases);
            if (moduleResolution === "nodenext") {
                writeFileSync(join(directory, "common.cts"), commonTyped);
                files.push("common.cts");
            }
            node([
                join("node_modules", "typescript", "bin", "tsc"),
                "--noEmit",
                "--strict",
                "--target",
                "es2022",
                "--skipLibCheck",
                libraries,
                "--module",
                module,
                "--moduleResolution",
                moduleResolution,
                ...files,
            ]);
        });
    }
}

for (const libraries of ["true", "false"]) {
    test(`type-checks with node10 resolution and skipLibCheck ${libraries}`, () => {
        writeFileSync(join(directory, "node10.ts"), node10Typed);
        writeFileSync(join(directory, "node10-catalog.ts"), typeCases);
        writeFileSync(join(directory, "node10-validation.ts"), validationCases);
        node([
            join("node_modules", "typescript", "bin", "tsc"),
            "--noEmit",
            "--strict",
            "--target",
            "es2022",
            "--skipLibCheck",
            libraries,
            "--module",
            "commonjs",
            "--moduleResolution",
            "node10",
            "--esModuleInterop",
            "node10.ts",
            "node10-catalog.ts",
            "node10-validation.ts",
        ]);
    });
}

test("accepts its handlers in the types of each framework", () => {
    run(() =>
        execFileSync(
            process.execPath,
            [
                join("node_modules", "typescript", "bin", "tsc"),
                "--noEmit",
                "--strict",
                "--skipLibCheck",
                "--target",
                "es2022",
                "--lib",
                "es2023,dom,dom.iterable",
                "--module",
                "nodenext",
                "test/types/adapters.mts",
            ],
            { cwd: root, encoding: "utf8", stdio: "pipe" },
        ),
    );
});

test("declares no framework types, except those of Nest", () => {
    const imported = new Set();
    for (const folder of ["dist/esm", "dist/cjs"]) {
        const files = readdirSync(join(root, folder), { recursive: true });
        for (const file of files.filter((name) => name.endsWith(".d.ts"))) {
            const source = readFileSync(join(root, folder, file), "utf8");
            for (const [, specifier] of source.matchAll(/(?:from |import\()"([^".][^"]*)"/g)) {
                imported.add(`${file.split(/[\\/]/)[0]}: ${specifier}`);
            }
        }
    }

    assert.deepEqual([...imported], ["nest: @nestjs/common"]);
});
