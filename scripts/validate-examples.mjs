import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(import.meta.url);
const FILE_NAME = /^[\w-]+(?:\.[\w-]+)*\.[cm]?[jt]s$/u;
const RUN_MARK = /^[ \t]*<!-- run -->[ \t]*$/gmu;
const BLOCK =
    /(^[ \t]*<!-- run -->[ \t]*\n(?:[ \t]*\n)*)?^([ \t]*)```(ts|js)(?![\w-])([^\n]*)\n([\s\S]*?)^\2```[ \t]*$/gmu;
const TIMEOUT = 10_000;

/**
 * Turns the `ts` and `js` blocks of a page into its example files. A block with a
 * `title` that is a file name belongs to that file, after the earlier blocks of
 * the same title; any other block is a file of its own. A file is run when one of
 * its blocks follows the `run` mark.
 */
function exampleFiles(source) {
    const text = source.replaceAll("\r\n", "\n");
    const files = new Map();
    let marked = 0;
    let blocks = 0;
    for (const [, mark, indent, language, options, body] of text.matchAll(BLOCK)) {
        blocks += 1;
        if (mark) marked += 1;
        const title = /title="([^"]*)"/u.exec(options)?.[1] ?? "";
        const name = FILE_NAME.test(title) ? title : `block-${blocks}.${language}`;
        const code = body
            .split("\n")
            .map((line) => line.slice(indent.length))
            .join("\n");
        const file = files.get(name) ?? { name, code: "", run: false };
        file.code += code;
        file.run ||= Boolean(mark);
        files.set(name, file);
    }
    if ((text.match(RUN_MARK)?.length ?? 0) !== marked) {
        throw new Error("A run mark is not followed by a ts or js block");
    }
    return [...files.values()];
}

/**
 * Type-checks the examples of every page against the built package and its
 * dependencies, and runs the marked ones. The files of one page share a
 * directory, so they can import each other.
 */
function validateExamples(docs) {
    const pages = readdirSync(docs, { recursive: true })
        .filter((path) => path.endsWith(".md"))
        .map((path) => path.split(sep).join("/"))
        .sort();
    mkdirSync(resolve(root, ".cache"), { recursive: true });
    const work = mkdtempSync(resolve(root, ".cache", "examples-"));
    try {
        const examples = [];
        let withExamples = 0;
        for (const page of pages) {
            let files;
            try {
                files = exampleFiles(readFileSync(resolve(docs, page), "utf8"));
            } catch (error) {
                throw new Error(`${page}: ${error.message}`);
            }
            if (files.length) withExamples += 1;
            for (const file of files) {
                const directory = page.slice(0, -".md".length);
                mkdirSync(join(work, "src", directory), { recursive: true });
                writeFileSync(join(work, "src", directory, file.name), file.code);
                examples.push({ ...file, page, directory });
            }
        }
        if (examples.length) {
            compile(work);
            runMarked(
                work,
                examples.filter(({ run }) => run),
            );
        }
        return {
            pages: withExamples,
            files: examples.length,
            run: examples.filter(({ run }) => run).length,
        };
    } finally {
        rmSync(work, { recursive: true, force: true });
    }
}

function compile(work) {
    writeFileSync(
        join(work, "tsconfig.json"),
        JSON.stringify({
            compilerOptions: {
                target: "es2023",
                module: "nodenext",
                moduleDetection: "force",
                strict: true,
                allowJs: true,
                checkJs: true,
                skipLibCheck: true,
                experimentalDecorators: true,
                emitDecoratorMetadata: true,
                types: ["node"],
                rootDir: "src",
                outDir: "out",
            },
            include: ["src/**/*"],
        }),
    );
    const typescript = require.resolve("typescript/package.json");
    const tsc = resolve(dirname(typescript), require(typescript).bin.tsc);
    const result = spawnSync(
        process.execPath,
        [tsc, "--project", "tsconfig.json", "--pretty", "false"],
        {
            cwd: work,
            encoding: "utf8",
        },
    );
    if (result.error) throw result.error;
    if (result.status !== 0)
        throw new Error(`Examples do not type-check:\n${result.stdout}${result.stderr}`);
}

function runMarked(work, examples) {
    const failures = [];
    for (const { page, directory, name } of examples) {
        const output = name.replace(/ts$/u, "js");
        const result = spawnSync(process.execPath, [join(work, "out", directory, output)], {
            cwd: join(work, "out", directory),
            encoding: "utf8",
            timeout: TIMEOUT,
        });
        if (result.status !== 0) {
            failures.push(`${page} (${name}): ${result.error?.message ?? result.stderr}`);
        }
    }
    if (failures.length) throw new Error(`Examples fail when run:\n${failures.join("\n")}`);
}

const { pages, files, run } = validateExamples(resolve(root, "docs/en"));
console.log(`Type-checked ${files} example files of ${pages} pages and ran ${run} of them.`);
