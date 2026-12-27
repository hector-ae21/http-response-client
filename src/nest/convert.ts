import { HttpException } from "@nestjs/common";
import { createError } from "../core/create-error.js";
import type { HttpError } from "../core/http-error.js";
import { isRecord } from "../core/record.js";

const standard = new Set(["message", "error", "statusCode"]);

const readBody = (body: unknown): { message?: string; details?: unknown } => {
    if (typeof body === "string") return { message: body || undefined };
    if (!isRecord(body)) return {};
    const { message, statusCode, ...rest } = body;
    const isStandard =
        typeof statusCode === "number" && Object.keys(body).every((name) => standard.has(name));
    const list = Array.isArray(message) ? message : undefined;
    const joined = list ? list.join(", ") : typeof message === "string" ? message : undefined;
    let details: unknown;
    if (isStandard) {
        details = list;
    } else {
        const members = { ...(list && { message: list }), ...rest };
        const keys = Object.keys(members);
        if (keys.length > 0) details = list && keys.length === 1 ? list : members;
    }
    return { message: joined || undefined, details };
};

/**
 * Converts an HttpException of Nest, with the status and message of its response. A message list,
 * such as the one of ValidationPipe, is joined and kept in details, and the other members of a
 * custom response are kept in details.
 *
 * @param value - The thrown value.
 * @returns The HTTP error, or undefined for any other value.
 */
export const fromHttpException = (value: unknown): HttpError | undefined => {
    if (!(value instanceof HttpException)) return undefined;
    return createError(value.getStatus(), {
        ...readBody(value.getResponse()),
        cause: value.cause ?? value,
    });
};
