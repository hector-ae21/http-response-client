import { describe, test, before, after } from "node:test";
import assert from "node:assert/strict";
import { send } from "../support/http.mjs";
import { cases, marker, optionSets } from "./cases.mjs";

export function contract(
    name,
    start,
    { prepares = true, lengthOfHead = true, skip = false, ownHeaders = [], unreachable = {} } = {},
) {
    describe(name, { skip }, () => {
        const applications = new Map();

        before(async () => {
            const routes = cases.filter((item) => item.run);
            for (const [set, options] of Object.entries(optionSets)) {
                const reports = [];
                const application = await start({
                    routes,
                    options: {
                        ...options,
                        onError: (original, report) => reports.push({ original, report }),
                    },
                });
                applications.set(set, { ...application, reports });
            }
        });

        after(async () => {
            for (const application of applications.values()) await application.close();
        });

        for (const item of cases) {
            test(item.name, { timeout: 5000, skip: unreachable[item.name] ?? false }, async () => {
                const { port, reports } = applications.get(item.options ?? "default");
                const count = reports.length;
                const response = await send(port, item.path, {
                    method: item.method,
                    headers: item.headers,
                });

                for (const header of ownHeaders) delete response.headers[header];
                item.check(response, { prepares, lengthOfHead });
                assert.ok(!JSON.stringify(response).includes(marker), "leaks the marker");
                assert.equal(reports.length, count + 1, "onError calls");
                const { url, path, rawPath } = reports.at(-1).report.request;
                assert.ok(String(url ?? path ?? rawPath).endsWith(item.path));
                if (lengthOfHead && response.body !== "") {
                    assert.equal(
                        Number(response.headers["content-length"]),
                        Buffer.byteLength(response.body),
                    );
                }
            });
        }
    });
}
