import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, execSync } from "node:child_process";
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const { devDependencies } = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));

const expected = {
    module: ["default"],
    default: ["createError", "errors", "isHttpError", "middlewares"],
    middlewares: ["errorCatcher"],
    errors: [
        "BadGateway", "BadRequest", "Conflict", "ExpectationFailed", "FailedDependency",
        "Forbidden", "Found", "GatewayTimeout", "Gone", "HttpVersionNotSupported",
        "ImATeapot", "InsufficientStorage", "InternalServerError", "LengthRequired", "Locked",
        "LoopDetected", "MethodNotAllowed", "MisdirectedRequest", "MovedPermanently",
        "MultipleChoice", "NetworkAuthenticationRequired", "NotAcceptable", "NotExtended",
        "NotFound", "NotImplemented", "NotModified", "PayloadTooLarge", "PaymentRequired",
        "PermanentRedirect", "PreconditionFailed", "PreconditionRequired",
        "ProxyAuthenticationRequired", "RequestHeaderFieldsTooLarge", "RequestTimeout",
        "RequestedRangeNotSatisfiable", "SeeOther", "ServiceUnavailable", "TemporaryRedirect",
        "TooManyRequests", "Unauthorized", "UnavailableForLegalReasons", "UnprocessableEntity",
        "UnsupportedMediaType", "UpgradeRequired", "UriTooLong", "UseProxy",
        "VariantAlsoNegotiates",
    ],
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
console.log(JSON.stringify({
    names: {
        module: names(library),
        default: names(client),
        middlewares: names(client.middlewares),
        errors: names(client.errors),
    },
    isHttpError: [client.isHttpError(error), client.isHttpError(new Error())],
    sent,
}));
`;

const behaviour = {
    names: expected,
    isHttpError: [true, false],
    sent: [
        404, { name: "NotFound", message: "missing" },
        500, { name: "TypeError", message: "boom" },
    ],
};

const typed = `
import client from "http-response-client";

const error = new client.errors.NotFound({ msg: "missing" });

export const status: number = error.status;
export const body: { name: string; message: string } = error.response;
export const custom = client.createError(404, { name: "Custom" });
export const known: boolean = client.isHttpError(error);
export const catcher = client.middlewares.errorCatcher;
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
    return run(() => execFileSync(process.execPath, args, { cwd: directory, encoding: "utf8", stdio: "pipe" }));
}

function script(name, content) {
    writeFileSync(join(directory, name), content);
    return JSON.parse(node([name]));
}

before(() => {
    directory = mkdtempSync(join(tmpdir(), "http-response-client-"));
    shell(`npm pack --pack-destination "${directory}"`, root);
    const tarball = readdirSync(directory).find((name) => name.endsWith(".tgz"));
    writeFileSync(join(directory, "package.json"), JSON.stringify({ private: true, type: "module" }));
    shell(
        `npm install --no-audit --no-fund "./${tarball}" "typescript@${devDependencies.typescript}" ` +
        `"@types/express@${devDependencies["@types/express"]}"`,
        directory,
    );
});

after(() => {
    if (directory) rmSync(directory, { recursive: true, force: true });
});

test("can be loaded with import", () => {
    const result = script("import.mjs", `import * as library from "http-response-client";\n${inspect}`);
    assert.deepEqual(result, behaviour);
});

test("can be loaded with require", () => {
    const result = script("require.cjs", `const library = require("http-response-client");\n(async () => {${inspect}})();`);
    assert.deepEqual(result, behaviour);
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
    ].map((path) => `http-response-client/${path}`);
    const result = script(
        "deep.cjs",
        `for (const specifier of ${JSON.stringify(specifiers)}) require(specifier);\nconsole.log("true");`,
    );
    assert.equal(result, true);
});

for (const [moduleResolution, module] of [["nodenext", "nodenext"], ["bundler", "esnext"]]) {
    test(`type-checks with ${moduleResolution} module resolution`, () => {
        writeFileSync(join(directory, "types.ts"), typed);
        node([
            join("node_modules", "typescript", "bin", "tsc"),
            "--noEmit", "--strict", "--target", "es2022",
            "--module", module, "--moduleResolution", moduleResolution,
            "types.ts",
        ]);
    });
}
