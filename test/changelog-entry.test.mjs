import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { changelogEntry } from "../scripts/changelog-entry.mjs";

const changelog = [
    "# Changelog",
    "",
    "## [2.0.0] - 2026-01-02",
    "",
    "See [the guide](MIGRATION.md) and the [site](https://example.com/),",
    "which is longer.",
    "",
    "### Changed",
    "",
    "- A bullet that is",
    "  wrapped.",
    "  - A nested one.",
    "- Another.",
    "",
    "```",
    "one",
    "two",
    "```",
    "",
    "## [1.0.0] - 2026-01-01",
    "",
    "## Version History",
].join("\r\n");

const script = fileURLToPath(new URL("../scripts/changelog-entry.mjs", import.meta.url));
const run = (...args) => spawnSync(process.execPath, [script, ...args], { encoding: "utf8" });

test("gives the body of a version, unwrapped and with links to its tag", () => {
    assert.equal(
        changelogEntry(changelog, "2.0.0"),
        [
            "See [the guide](https://github.com/hector-ae21/http-response-client/blob/v2.0.0/MIGRATION.md) and the [site](https://example.com/), which is longer.",
            "",
            "### Changed",
            "",
            "- A bullet that is wrapped.",
            "  - A nested one.",
            "- Another.",
            "",
            "```",
            "one",
            "two",
            "```",
        ].join("\n"),
    );
});

test("is empty for a missing or empty section", () => {
    assert.equal(changelogEntry(changelog, "1.0.0"), "");
    assert.equal(changelogEntry(changelog, "3.0.0"), "");
});

test("prints the notes, or fails with a message", () => {
    const found = run("3.0.0");
    assert.equal(found.status, 0);
    assert.match(found.stdout, /blob\/v3\.0\.0\/MIGRATION\.md/);

    for (const args of [["0.0.0"], []]) {
        const missing = run(...args);
        assert.equal(missing.status, 1);
        assert.equal(missing.stdout, "");
        assert.match(missing.stderr, /no notes/);
    }
});
