import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const repository = "https://github.com/hector-ae21/http-response-client";
const blockStart = /^\s*(?:$|#|[-*+]\s|\d+\.\s|[|>]|```)/;
const unjoinable = /^\s*(?:$|#|\||```)/;

const unwrap = (lines) => {
    const joined = [];
    let fenced = false;
    for (const line of lines) {
        const fence = line.trimStart().startsWith("```");
        const previous = joined.at(-1);
        if (!fenced && previous !== undefined && !blockStart.test(line)) {
            if (!unjoinable.test(previous)) {
                joined[joined.length - 1] = `${previous} ${line.trim()}`;
                continue;
            }
        }
        if (fence) fenced = !fenced;
        joined.push(line);
    }
    return joined;
};

/**
 * Gives the notes of one version of the changelog, as the body of its release: wrapped lines are
 * joined and relative links point to the files of the tag.
 *
 * @param changelog - Text of CHANGELOG.md.
 * @param version - Version, without the v.
 * @returns The body of the section without its heading, empty when there is none.
 */
export const changelogEntry = (changelog, version) => {
    const lines = changelog.split(/\r?\n/);
    const start = lines.findIndex((line) => line.startsWith(`## [${version}]`));
    if (start === -1) return "";
    const end = lines.findIndex((line, index) => index > start && line.startsWith("## "));
    const base = `${repository}/blob/v${version}/CHANGELOG.md`;
    return unwrap(lines.slice(start + 1, end === -1 ? undefined : end))
        .join("\n")
        .trim()
        .replace(
            /\]\((?![a-z][a-z\d+.-]*:)([^)\s]+)\)/gi,
            (_, target) => `](${new URL(target, base).href})`,
        );
};

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    const version = process.argv[2];
    const changelog = readFileSync(new URL("../CHANGELOG.md", import.meta.url), "utf8");
    const entry = version ? changelogEntry(changelog, version) : "";
    if (entry) {
        console.log(entry);
    } else {
        console.error(`CHANGELOG.md has no notes for version ${version ?? "(none given)"}`);
        process.exitCode = 1;
    }
}
