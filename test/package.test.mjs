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
        "DefaultError",
        "HttpError",
        "createError",
        "default",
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
    default: ["createError", "errors", "isHttpError", "middlewares"],
    middlewares: ["errorCatcher"],
    errors: classNames,
};

const inspect = `
const names = (value) => Object.keys(value).filter((name) => name !== "__esModule").sort();
const client = library.default;
const sent = [];
const response = {
    status(code) { sent.push(code); return this; },
    json(body) { sent.push(body); return this; },
};
const error = new client.errors.NotFound({ msg: "missing" });
await client.middlewares.errorCatcher(error, response);
await client.middlewares.errorCatcher(new TypeError("boom"), response);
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
        default: names(client),
        middlewares: names(client.middlewares),
        errors: names(client.errors),
    },
    isHttpError: [client.isHttpError(error), client.isHttpError(new Error())],
    sent,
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
    sent: [
        404,
        { name: "NotFound", message: "missing" },
        500,
        { name: "TypeError", message: "boom" },
    ],
};

const typed = `
import client, {
    DefaultError,
    HttpError,
    NotFound,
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

const error = new client.errors.NotFound({ msg: "missing" });

export const status: number = error.status;
export const body: { name: string; message: string } = error.response;
export const custom = client.createError(404, { name: "Custom" });
export const known: boolean = client.isHttpError(error);
export const catcher = client.middlewares.errorCatcher;

export const positional: HttpError = new NotFound("missing", { code: "X", retryAfter: 1 });
export const legacy: DefaultError = new DefaultError(404, { msg: "missing" });
export const created: HttpError = createError(409, "taken", { details: [1] });
export const problem: ProblemDocument = toProblem(toHttpError(new Error()));
export const options: ErrorHandlerOptions<Request> = {
    format: "classic",
    map: [() => undefined, () => new NotFound()],
    onError: (_original, { request }) => request?.url,
};
export const rendered: RenderedError = renderError(error, options);

export function narrow(value: unknown): number {
    if (isHttpError(value)) return value.status;
    return 0;
}

export function other(value: HttpError): string {
    if (value instanceof NotFound) return value.message;
    return value.message;
}

const app = express();
app.use(notFoundHandler());
app.use(errorHandler());
app.use(errorHandler(options));
app.use(errorHandler<Request>({ onError: (_original, report) => report.request?.path }));
app.use("/api", errorHandler({ expose: true }));

`;

const deepTyped = `
import { HttpError } from "http-response-client";
import { NotFound } from "http-response-client/lib/errors/client";
import DeepNotFound from "http-response-client/lib/errors/client/not-found";
import type HttpErrorConfig from "http-response-client/types/default-error-types";

const config: Partial<HttpErrorConfig.KnowError> = { msg: "missing" };

export const deep: HttpError[] = [new NotFound(config), new DeepNotFound("missing")];
`;

const node10Typed = `
import client, { HttpError, NotFound } from "http-response-client";
import { errorHandler, notFoundHandler } from "http-response-client/express";
import express from "express";

const app = express();
app.use(notFoundHandler());
app.use(errorHandler({ format: "classic" }));

export const error: HttpError = new NotFound("missing");
export const status: number = new client.errors.NotFound().status;
`;

const commonTyped = `
import library = require("http-response-client");
import adapter = require("http-response-client/express");
import consumer = require("http-response-client/client");

export const error: library.HttpError = new library.NotFound("missing");
export const status: number = new library.default.errors.NotFound({ msg: "x" }).status;
export const handler = adapter.errorHandler();
export const fallback = adapter.notFoundHandler();
export const errors = library.defineErrors({ MISSING: { status: 404, message: "Missing" } });
export const known = (value: unknown): boolean => errors.MISSING.is(value);
export const check = consumer.ensureOk;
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
                .concat("zod", "valibot", "arktype")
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

const identity = `
const same = [
    root.NotFound === deep.default,
    root.NotFound === family.NotFound,
    root.HttpError === base.default,
    new deep.default() instanceof root.NotFound,
    new root.NotFound() instanceof deep.default,
    root.default.errors.NotFound === deep.default,
];
console.log(JSON.stringify(same));
`;

const deepModules = {
    root: "http-response-client",
    deep: "http-response-client/lib/errors/client/not-found",
    family: "http-response-client/lib/errors/client",
    base: "http-response-client/lib/errors/default-error.js",
};

for (const [format, file, load] of [
    ["import", "identity.mjs", (name, path) => `import * as ${name} from "${path}";`],
    ["require", "identity.cjs", (name, path) => `const ${name} = require("${path}");`],
]) {
    test(`gives the same classes from the root and lib with ${format}`, () => {
        const loads = Object.entries(deepModules).map(([name, path]) => load(name, path));
        assert.deepEqual(script(file, `${loads.join("\n")}\n${identity}`), Array(6).fill(true));
    });
}

test("declares types for node10 resolution of every subpath", () => {
    const manifest = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
    const subpaths = Object.keys(manifest.exports)
        .filter((key) => !/^\.(\/(lib|types|package\.json)(\/.*)?)?$/.test(key))
        .map((key) => key.slice(2));

    assert.deepEqual(Object.keys(manifest.typesVersions["*"]), subpaths);
});

test("keeps deep imports reachable", () => {
    const specifiers = [
        "package.json",
        "lib",
        "lib/index",
        "lib/index.js",
        "lib/errors",
        "lib/errors/client",
        "lib/errors/redirects",
        "lib/errors/server",
        "lib/errors/client/not-found",
        "lib/errors/client/not-found.js",
        "lib/middlewares/error-response-middleware",
        "lib/errors/redirects/unused",
        "lib/errors/default-error",
    ].map((path) => `http-response-client/${path}`);
    const result = script(
        "deep.cjs",
        `for (const specifier of ${JSON.stringify(specifiers)}) require(specifier);\nconsole.log("true");`,
    );
    assert.equal(result, true);
});

for (const [moduleResolution, module] of [
    ["nodenext", "nodenext"],
    ["bundler", "esnext"],
]) {
    for (const libraries of ["true", "false"]) {
        test(`type-checks with ${moduleResolution} resolution and skipLibCheck ${libraries}`, () => {
            const files = ["types.mts", "deep.mts", "catalog.mts", "validation.mts", "arktype.mts"];
            writeFileSync(join(directory, "validation.mts"), validationCases);
            writeFileSync(join(directory, "arktype.mts"), arktypeCases);
            writeFileSync(join(directory, "types.mts"), typed);
            writeFileSync(join(directory, "catalog.mts"), typeCases);
            writeFileSync(join(directory, "deep.mts"), deepTyped);
            if (moduleResolution === "nodenext") {
                writeFileSync(join(directory, "common.cts"), commonTyped);
                writeFileSync(
                    join(directory, "deep.cts"),
                    deepTyped.replaceAll("import type", "import"),
                );
                files.push("common.cts", "deep.cts");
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
        writeFileSync(join(directory, "node10-deep.ts"), deepTyped);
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
            "node10-deep.ts",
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
    for (const folder of ["lib", "cjs"]) {
        const files = readdirSync(join(root, folder), { recursive: true });
        for (const file of files.filter((name) => name.endsWith(".d.ts"))) {
            const source = readFileSync(join(root, folder, file), "utf8");
            for (const [, specifier] of source.matchAll(/(?:from |import\()"([^".][^"]*)"/g)) {
                imported.add(`${file.split(/[\\/]/)[0]}: ${specifier}`);
            }
        }
    }

    assert.deepEqual(
        [...imported].filter((entry) => !entry.startsWith("middlewares")),
        ["nest: @nestjs/common"],
    );
});
