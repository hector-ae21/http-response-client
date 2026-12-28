import { NotFound, renderError } from "http-response-client";
import { errorFromResponse } from "http-response-client/client";

const warmUp = 20_000;
const samples = 200_000;

const measure = (run) => {
    for (let index = 0; index < warmUp; index += 1) run();
    const times = new Float64Array(samples);
    for (let index = 0; index < samples; index += 1) {
        const start = process.hrtime.bigint();
        run();
        times[index] = Number(process.hrtime.bigint() - start) / 1000;
    }
    times.sort();
    const at = (share) => times[Math.ceil(samples * share) - 1].toFixed(1);
    return { median: at(0.5), p95: at(0.95) };
};

const error = new NotFound("User 42 does not exist", {
    code: "USER_NOT_FOUND",
    details: { id: "42" },
});
const { status, headers, body } = renderError(error);

console.log(`Node.js ${process.version}, ${samples} samples of each`);
for (const [name, run] of [
    ["render", () => renderError(error)],
    ["read", () => errorFromResponse({ status, headers, body })],
]) {
    const { median, p95 } = measure(run);
    console.log(`${name}: median ${median} us, p95 ${p95} us`);
}
