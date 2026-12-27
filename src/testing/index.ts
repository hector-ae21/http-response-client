import { errorFromResponse } from "../client/index.js";
import { readHeaders } from "../client/headers.js";
import { parseJson, readErrorBody } from "../client/parse.js";
import { createError } from "../core/create-error.js";
import type { HttpError } from "../core/http-error.js";
import { isRecord } from "../core/record.js";
import type { ProblemExpectation } from "../types/testing.js";

export type { ProblemExpectation } from "../types/testing.js";

interface Entry<Recognised extends HttpError> {
    readonly code: string;
    readonly status: number;
    is(error: unknown): error is Recognised;
}

interface Received {
    status: number;
    headers: Record<string, string>;
    body: unknown;
}

const show = (value: unknown): string => JSON.stringify(value) ?? String(value);

const failure = (message: string, actual: unknown, expected: unknown): Error =>
    Object.assign(new Error(message), {
        name: "AssertionError",
        code: "ERR_ASSERTION",
        operator: "assertProblem",
        actual,
        expected,
    });

const isEqual = (actual: unknown, expected: unknown): boolean => {
    if (Object.is(actual, expected)) return true;
    if (Array.isArray(expected)) {
        return (
            Array.isArray(actual) &&
            actual.length === expected.length &&
            expected.every((item, index) => isEqual(actual[index], item))
        );
    }
    if (!isRecord(expected) || !isRecord(actual)) return false;
    const names = new Set([...Object.keys(actual), ...Object.keys(expected)]);
    return [...names].every((name) => isEqual(actual[name], expected[name]));
};

const isEntry = (
    expected: number | ProblemExpectation | Entry<HttpError>,
): expected is Entry<HttpError> => typeof expected === "function";

const readText = async (response: Record<string, unknown>): Promise<unknown> => {
    const { text, body, payload, headers } = response;
    if (typeof text === "function" && typeof (headers as { get?: unknown })?.get === "function") {
        const fetched = response as { clone?: () => { text(): Promise<string> } };
        try {
            return await (fetched.clone ? fetched.clone() : (response as never as Body)).text();
        } catch (cause) {
            throw new Error("The body of the response was already consumed", { cause });
        }
    }
    return [text, payload, body].find((value) => typeof value === "string") ?? body;
};

const receive = async (response: unknown): Promise<Received> => {
    const given = (response ?? {}) as Record<string, unknown>;
    const status = [given.status, given.statusCode].find((value) => typeof value === "number");
    if (status === undefined) {
        throw failure(`Expected a response, received ${show(response)}`, response, "a response");
    }
    return {
        status: status as number,
        headers: {
            ...readHeaders(given.multiValueHeaders),
            ...readHeaders(given.headers),
        },
        body: await readText(given),
    };
};

/**
 * Checks that a response is the problem document expected, for any test framework. It takes a
 * response of fetch, of supertest, of the inject of Fastify or hapi, or a Lambda result. A
 * fetch response is cloned, so its body can still be read.
 *
 * @param response - The response.
 * @param expected - Catalog entry that must recognise the error.
 * @returns The error read from the response.
 * @throws An error named AssertionError, with actual and expected.
 */
export function assertProblem<Recognised extends HttpError>(
    response: object,
    expected: Entry<Recognised>,
): Promise<Recognised>;
/**
 * Checks that a response is the problem document expected.
 *
 * @param response - The response.
 * @param expected - Status, or members of the problem document that must be equal.
 * @returns The error read from the response.
 * @throws An error named AssertionError, with actual and expected.
 */
export function assertProblem(
    response: object,
    expected: number | ProblemExpectation,
): Promise<HttpError>;
export async function assertProblem(
    response: object,
    expected: number | ProblemExpectation | Entry<HttpError>,
): Promise<HttpError> {
    const { status, headers, body } = await receive(response);
    const contentType = headers["content-type"] ?? "";
    const document = parseJson(body);
    const answered = `${status} ${contentType || "without content type"} ${show(document)}`;
    if (!contentType.startsWith("application/problem+json") || !isRecord(document)) {
        throw failure(`Expected a problem document, received ${answered}`, document, expected);
    }

    const entry = isEntry(expected) ? expected : undefined;
    const members: ProblemExpectation =
        typeof expected === "number"
            ? { status: expected }
            : entry
              ? { status: entry.status, code: entry.code }
              : (expected as ProblemExpectation);
    const actual: Record<string, unknown> = {};
    const differences: string[] = [];
    for (const [name, value] of Object.entries(members)) {
        actual[name] = name === "status" ? status : document[name];
        if (!isEqual(actual[name], value)) {
            differences.push(`  ${name}: expected ${show(value)}, received ${show(actual[name])}`);
        }
    }
    if (document.status !== status) {
        differences.push(`  status member ${show(document.status)} differs from the response`);
    }
    if (differences.length > 0) {
        const message = ["The problem does not match", ...differences, `Received ${answered}`];
        throw failure(message.join("\n"), actual, members);
    }

    const error =
        errorFromResponse({ status, headers, body: document }) ??
        createError(status, readErrorBody(document, contentType));
    if (entry && !entry.is(error)) {
        const message = `The params do not match ${entry.code}: received ${answered}`;
        throw failure(message, document, members);
    }
    return error;
}
