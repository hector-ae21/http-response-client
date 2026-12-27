import { BadRequest, UnprocessableEntity } from "../core/client-errors.js";
import { createError } from "../core/create-error.js";
import type { HttpError } from "../core/http-error.js";
import { isRecord } from "../core/record.js";
import { renderWith } from "../core/render.js";
import { InternalServerError } from "../core/server-errors.js";
import { replacedHeaders, toHeaders } from "../fetch/response.js";
import type { ElysiaContextLike, ElysiaErrorHandler } from "../types/elysia.js";
import type { ErrorHandlerOptions } from "../types/handler.js";

export type * from "../types/handler.js";
export type { ElysiaContextLike, ElysiaErrorHandler } from "../types/elysia.js";

const text = (value: unknown): string | undefined =>
    typeof value === "string" && value !== "" ? value : undefined;

const escape = (segment: string): string => segment.replace(/~/g, "~0").replace(/\//g, "~1");

const toPointer = (value: unknown): string => {
    let path = text(value) ?? "";
    if (path !== "" && !path.startsWith("/")) {
        path = path === "root" ? "" : `/${path.split(".").map(escape).join("/")}`;
    }
    return `#${encodeURI(path).replace(/#/g, "%23")}`;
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

const fromStatus = (value: Record<string, unknown>): HttpError | undefined => {
    const { code, response } = value;
    if (typeof code !== "number" || !(code >= 300 && code <= 599)) return undefined;
    return createError(code, {
        msg: text(response),
        details: isRecord(response) ? response : undefined,
        cause: value,
    });
};

const fromValidation = (value: Record<string, unknown>): HttpError => {
    const location = text(value.type);
    const message = text(value.message);
    if (location === "response") return new InternalServerError({ msg: message, cause: value });
    const errors = failures(value).map((failure) => {
        const schema = isRecord(failure.schema) ? failure.schema : {};
        return {
            detail: text(schema.error) ?? text(failure.message),
            pointer: toPointer(failure.path),
            in: location,
        };
    });
    return new UnprocessableEntity({ code: "VALIDATION", cause: value, extensions: { errors } });
};

const fromElysiaError = (value: unknown): HttpError | undefined => {
    if (!isRecord(value)) return undefined;
    if (!(value instanceof Error)) {
        const name = (value as object).constructor?.name;
        return name === "ElysiaCustomStatusResponse" ? fromStatus(value) : undefined;
    }
    const { code, status } = value as Error & { code?: unknown; status?: unknown };
    const message = text(value.message);
    if (code === "VALIDATION" && status === 422 && "validator" in value) {
        return fromValidation(value as unknown as Record<string, unknown>);
    }
    if (code === "PARSE" && status === 400 && hasOnly(value, ["code", "status", "cause"])) {
        return new BadRequest({
            msg: message === "Bad Request" ? undefined : message,
            code,
            cause: value,
        });
    }
    if (code === "INVALID_COOKIE_SIGNATURE" && status === 400 && "key" in value) {
        return new BadRequest({ msg: message, code, cause: value });
    }
    if (code === "NOT_FOUND" && status === 404 && hasOnly(value, ["code", "status", "cause"])) {
        return createError(404, {
            msg: message === "NOT_FOUND" ? undefined : message,
            cause: value,
        });
    }
    return undefined;
};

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
 * status: a failed validation is a 422 listed in the errors member, and a response that does not
 * match its schema is a hidden 500. A thrown Response, and a thrown status below 300, are left
 * to Elysia.
 *
 * @param options - Handler options.
 * @returns The error hook.
 */
export const errorHandler =
    <Incoming = Request>(
        options: ErrorHandlerOptions<Incoming> = {},
    ): ElysiaErrorHandler<Incoming> =>
    ({ error, request, set }) => {
        if (error instanceof Response) return error;
        const { code, constructor } = (error ?? {}) as {
            code?: unknown;
            constructor?: { name?: string };
        };
        if (constructor?.name === "ElysiaCustomStatusResponse" && (code as number) < 300) {
            return undefined;
        }
        const rendered = renderWith(error, options, { request }, fromElysiaError);
        replace(set, replacedHeaders(rendered));
        set.status = rendered.status;
        return new Response(rendered.body, {
            status: rendered.status,
            headers: toHeaders(rendered),
        });
    };
