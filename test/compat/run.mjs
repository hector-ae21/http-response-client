import { exec, execFile } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const shell = promisify(exec);
const file = promisify(execFile);

const root = fileURLToPath(new URL("../..", import.meta.url));
const tests = fileURLToPath(new URL("..", import.meta.url));
const targets = JSON.parse(readFileSync(new URL("versions.json", import.meta.url), "utf8"));

const suites = {
    fastify: ["fastify.test.mjs", "contract/fastify.test.mjs"],
    nest: ["nest.test.mjs", "contract/nest.test.mjs"],
    koa: ["koa.test.mjs", "contract/koa.test.mjs"],
    h3: ["h3.test.mjs", "contract/h3.test.mjs"],
    prisma: ["compat/prisma.test.mjs"],
    prismaPostgres: ["compat/prisma-postgres.test.mjs"],
};

const shared = ["support", "contract/cases.mjs", "contract/run.mjs"];

const limits = { maxBuffer: 32 * 1024 * 1024 };

async function run(name, tarball, directory) {
    const { suite, dependencies } = targets[name];
    writeFileSync(join(directory, "package.json"), JSON.stringify({ private: true, dependencies }));
    await shell(`npm install --ignore-scripts --no-audit --no-fund "${tarball}"`, {
        cwd: directory,
        ...limits,
    });
    for (const entry of [...shared, ...suites[suite]]) {
        cpSync(join(tests, entry), join(directory, "test", entry), { recursive: true });
    }
    const options = { cwd: directory, ...limits };
    const paths = suites[suite].map((entry) => join("test", entry));
    let { stdout } = await file(process.execPath, ["--test", ...paths], options);
    if (dependencies.jest) {
        const jest = join(tests, "compat", "jest");
        cpSync(join(jest, "filter.spec.ts"), join(directory, "jest", "filter.spec.ts"));
        for (const config of ["jest.config.json", "tsconfig.json"]) {
            cpSync(join(jest, config), join(directory, config));
        }
        const bin = join("node_modules", "jest", "bin", "jest.js");
        const result = await file(process.execPath, [bin], options);
        stdout += result.stderr;
    }
    return stdout;
}

const requested = process.argv.slice(2);
const unknown = requested.filter((name) => !Object.hasOwn(targets, name));
if (unknown.length > 0) {
    console.error(
        `Unknown target: ${unknown.join(", ")}. Known: ${Object.keys(targets).join(", ")}`,
    );
    process.exit(1);
}

const workspace = mkdtempSync(join(tmpdir(), "http-response-client-compat-"));
try {
    await shell(`npm pack --pack-destination "${workspace}"`, { cwd: root, ...limits });
    const tarball = join(
        workspace,
        readdirSync(workspace).find((entry) => entry.endsWith(".tgz")),
    );
    const names = requested.length > 0 ? requested : Object.keys(targets);
    await Promise.all(
        names.map(async (name) => {
            const directory = mkdtempSync(join(workspace, `${name}-`));
            try {
                const output = await run(name, tarball, directory);
                console.log(`== ${name}: passed\n${output}`);
            } catch (error) {
                process.exitCode = 1;
                console.error(
                    `== ${name}: failed\n${error.message}\n${error.stdout ?? ""}${error.stderr ?? ""}`,
                );
            }
        }),
    );
} finally {
    rmSync(workspace, { recursive: true, force: true, maxRetries: 5 });
}
