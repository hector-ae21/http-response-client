import { isRecord } from "../core/record.js";
import type { HttpErrorInit } from "../types/errors.js";

const members = new Set([
    "type",
    "title",
    "status",
    "detail",
    "instance",
    "code",
    "details",
    "params",
    "requestId",
]);
const unsafe = new Set(["__proto__", "constructor", "prototype"]);
const maxDepth = 64;

const text = (value: unknown): string | undefined =>
    typeof value === "string" && value !== "" ? value : undefined;

const clean = (value: unknown, depth = 0): unknown => {
    if (typeof value !== "object" || value === null) return value;
    if (depth >= maxDepth) return undefined;
    if (Array.isArray(value)) return value.map((item) => clean(item, depth + 1));
    return Object.fromEntries(
        Object.entries(value)
            .filter(([name]) => !unsafe.has(name))
            .map(([name, member]) => [name, clean(member, depth + 1)]),
    );
};

const fromProblem = (body: Record<string, unknown>): HttpErrorInit => {
    const { type, params } = body;
    const extensions = Object.entries(body).filter(
        ([name]) => !members.has(name) && !unsafe.has(name),
    );
    return {
        message: text(body.detail),
        type: type === "about:blank" ? undefined : text(type),
        title: text(body.title),
        instance: text(body.instance),
        code: text(body.code),
        details: clean(body.details),
        params: isRecord(params) ? (clean(params) as Record<string, unknown>) : undefined,
        extensions:
            extensions.length > 0
                ? (clean(Object.fromEntries(extensions)) as Record<string, unknown>)
                : undefined,
    };
};

const fromStatusCode = (body: Record<string, unknown>): HttpErrorInit | undefined => {
    const { statusCode, message, code } = body;
    if (typeof statusCode !== "number") return undefined;
    if (Array.isArray(message)) {
        const messages = message.filter((item) => typeof item === "string" && item !== "");
        return {
            message: text(messages.join(", ")),
            details: messages.length > 0 ? messages : undefined,
            code: text(code),
        };
    }
    if (typeof message !== "string") return undefined;
    return { message: text(message), code: text(code) };
};

const fromNameAndMessage = (body: Record<string, unknown>): HttpErrorInit | undefined => {
    const { name, message } = body;
    if (typeof name !== "string" || typeof message !== "string") return undefined;
    return { name: text(name), message: text(message) };
};

/**
 * Parses a text as JSON.
 *
 * @param body - Body of a response.
 * @returns The parsed value, or the body itself when it is not JSON text.
 */
export const parseJson = (body: unknown): unknown => {
    if (typeof body !== "string") return body;
    try {
        return JSON.parse(body.replace(/^\uFEFF/, ""));
    } catch {
        return body;
    }
};

/**
 * Reads the options of an error from the body of a response: a problem document, the body of
 * Nest or Fastify, or a name and a message. Every member is checked, and text of an unknown
 * shape is not used.
 *
 * @param body - Parsed body.
 * @param contentType - Content type of the response.
 * @returns Options of the error, empty for an unknown body.
 */
export const readErrorBody = (body: unknown, contentType: string = ""): HttpErrorInit => {
    try {
        if (!isRecord(body)) return {};
        const isProblem =
            contentType.split(";")[0].trim().toLowerCase() === "application/problem+json" ||
            (typeof body.status === "number" &&
                (typeof body.title === "string" || typeof body.detail === "string"));
        if (isProblem) return fromProblem(body);
        return fromStatusCode(body) ?? fromNameAndMessage(body) ?? {};
    } catch {
        return {};
    }
};
