import { BadRequest, UnprocessableEntity } from "../core/client-errors.js";
import { createError } from "../core/create-error.js";
import { mergeVary } from "../core/headers.js";
import type { HttpError } from "../core/http-error.js";
import { attempt, isError, isInstanceOf } from "../core/inspect.js";
import { escapeSegment, toFragment } from "../core/pointer.js";
import { isRecord } from "../core/record.js";
import { renderWith } from "../core/render.js";
import { InternalServerError } from "../core/server-errors.js";
import { maxIssues, validationIssue } from "../core/validation-issue.js";
import { replacedHeaders, toHeaders } from "../fetch/response.js";
import type { ElysiaContextLike, ElysiaErrorHandler } from "../types/elysia.js";
import type { ErrorHandlerOptions } from "../types/handler.js";

export type * from "../types/handler.js";
export type { ElysiaContextLike, ElysiaErrorHandler } from "../types/elysia.js";

const text = (value: unknown): string | undefined =>
    typeof value === "string" && value !== "" ? value : undefined;

/**
 * Turns the path of a failure into a JSON Pointer. TypeBox gives a pointer already. Standard
 * Schema paths arrive joined with dots, so a key with a dot is split, and a key named root
 * cannot be told apart from the whole value.
 */
const toPointer = (value: unknown): string => {
    let path = text(value) ?? "";
    if (path !== "" && !path.startsWith("/")) {
        const segments = path === "root" ? [] : path.split(".");
        path = segments.map((segment) => `/${escapeSegment(segment)}`).join("");
    }
    return toFragment(path);
};

const failures = (value: Record<string, unknown>): Record<string, unknown>[] => {
    try {
        return Array.isArray(value.all) ? value.all.filter(isRecord) : [];
    } catch {
        return [];
    }
};

const hasOnly = (value: object, members: readonly string[]): boolean =>
    Object.keys(value).every((name) => members.includes(name));

const isCustomStatus = (value: unknown): boolean =>
    attempt(() => {
        const { constructor } = value as { constructor?: unknown };
        return (
            typeof constructor === "function" &&
            !Object.hasOwn(value as object, "constructor") &&
            constructor.name === "ElysiaCustomStatusResponse"
        );
    }) === true;

const fromStatus = (value: Record<string, unknown>): HttpError | undefined => {
    const { code, response } = value;
    if (typeof code !== "number" || !(code >= 300 && code <= 599)) return undefined;
    return createError(code, {
        message: text(response),
        details: isRecord(response) ? response : undefined,
        cause: value,
    });
};

const fromValidation = (value: Record<string, unknown>): HttpError => {
    const location = text(value.type);
    const message = text(value.message);
    if (location === "response") return new InternalServerError({ message, cause: value });
    const errors = failures(value)
        .slice(0, maxIssues)
        .map((failure) => {
            const schema = isRecord(failure.schema) ? failure.schema : {};
            const detail = text(schema.error) ?? failure.message;
            return validationIssue(detail, toPointer(failure.path), location);
        });
    return new UnprocessableEntity({ code: "VALIDATION", cause: value, extensions: { errors } });
};

const fromElysiaError = (value: unknown): HttpError | undefined => {
    if (!isRecord(value)) return undefined;
    if (!isError(value)) return isCustomStatus(value) ? fromStatus(value) : undefined;
    const { code, status } = value as Error & { code?: unknown; status?: unknown };
    const message = text(value.message);
    if (code === "VALIDATION" && status === 422 && "validator" in value) {
        return fromValidation(value as unknown as Record<string, unknown>);
    }
    if (code === "PARSE" && status === 400 && hasOnly(value, ["code", "status", "cause"])) {
        return new BadRequest({
            message: message === "Bad Request" ? undefined : message,
            code,
            cause: value,
        });
    }
    if (code === "INVALID_COOKIE_SIGNATURE" && status === 400 && "key" in value) {
        return new BadRequest({ message, code, cause: value });
    }
    if (code === "NOT_FOUND" && status === 404 && hasOnly(value, ["code", "status", "cause"])) {
        return createError(404, {
            message: message === "NOT_FOUND" ? undefined : message,
            cause: value,
        });
    }
    return undefined;
};

const headerOf = (headers: Record<string, unknown>, header: string): unknown[] =>
    Object.entries(headers)
        .filter(([name]) => name.toLowerCase() === header)
        .map(([, value]) => value);

const replace = <Incoming>(
    set: ElysiaContextLike<Incoming>["set"],
    names: readonly string[],
): void => {
    const replaced = new Set(names);
    for (const name of Object.keys(set.headers)) {
        if (replaced.has(name.toLowerCase())) delete set.headers[name];
    }
};

/**
 * Error hook for Elysia 1, given to onError before the routes. The errors of Elysia keep their
 * status: a failed validation is a 422 with the code VALIDATION, listed in the errors member, and
 * a response that does not match its schema is a hidden 500. A thrown Response, and a thrown
 * status below 300, are left to Elysia.
 *
 * @param options - Handler options.
 * @returns The error hook.
 */
export const errorHandler =
    <Incoming = Request>(
        options: ErrorHandlerOptions<Incoming> = {},
    ): ElysiaErrorHandler<Incoming> =>
    ({ error, request, set }) => {
        if (isInstanceOf(error, Response)) return error;
        const code = attempt(() => (error as { code?: unknown } | null | undefined)?.code);
        if (isCustomStatus(error) && (code as number) < 300) return undefined;
        const rendered = renderWith(error, options, { request }, fromElysiaError);
        const { vary } = rendered.headers;
        const headers = toHeaders(rendered);
        if (vary !== undefined) {
            headers.set("vary", mergeVary(...headerOf(set.headers, "vary"), vary));
        }
        replace(set, replacedHeaders(rendered, headerOf(set.headers, "cache-control")));
        set.status = rendered.status;
        return new Response(rendered.body, { status: rendered.status, headers });
    };
