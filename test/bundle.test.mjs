import { test } from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const root = fileURLToPath(new URL("..", import.meta.url));

const bundle = async (contents) => {
    const result = await build({
        stdin: { contents, resolveDir: root },
        bundle: true,
        minify: true,
        write: false,
        metafile: true,
        format: "esm",
        platform: "browser",
        logLevel: "silent",
    });
    const [output] = Object.values(result.metafile.outputs);
    return {
        size: result.outputFiles[0].contents.byteLength,
        inputs: Object.keys(result.metafile.inputs).filter((input) => input !== "<stdin>"),
        imports: output.imports.map(({ path }) => path),
    };
};

for (const [entry, ceiling] of [
    ["http-response-client", 40_000],
    ["http-response-client/client", 30_000],
]) {
    test(`bundles ${entry} for the browser with no other package`, async () => {
        const { size, inputs, imports } = await bundle(`export * from "${entry}";`);

        assert.ok(inputs.length > 0);
        assert.ok(
            inputs.every((input) => input.startsWith("dist/esm/")),
            inputs.join(", "),
        );
        assert.deepEqual(imports, []);
        assert.ok(size < ceiling, `${size} bytes`);
    });
}

test("leaves out of a bundle what one imported class does not use", async () => {
    const all = await bundle(`export * from "http-response-client";`);
    const one = await bundle(`export { NotFound } from "http-response-client";`);

    assert.ok(one.size < all.size * 0.75, `${one.size} of ${all.size} bytes`);
});
