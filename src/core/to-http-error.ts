import type { HttpErrorOptions } from "../types/errors.js";
import { BadRequest } from "./client-errors.js";
import { createError } from "./create-error.js";
import { HttpError, isHttpError } from "./http-error.js";
import { isError, isUpstreamError } from "./inspect.js";
import { BadGateway, InternalServerError } from "./server-errors.js";

type Foreign = Record<string, unknown>;

const isResponseStatus = (status: unknown): status is number =>
    Number.isInteger(status) && (status as number) >= 400 && (status as number) <= 599;

const text = (value: unknown): string | undefined =>
    typeof value === "string" && value !== "" ? value : undefined;

const fromOlderCopy = (value: Foreign): HttpError | undefined => {
    const response = value.response as Foreign | undefined;
    if (typeof value.status !== "number" || typeof value.toObject !== "function") return undefined;
    if (typeof response?.name !== "string") return undefined;
    return createError(value.status, {
        name: response.name,
        message: typeof response.message === "string" ? response.message : undefined,
        cause: value,
    });
};

const fromHttpErrors = (value: Foreign): HttpError | undefined => {
    const status = value.status ?? value.statusCode;
    if (!isError(value) || typeof value.expose !== "boolean" || !isResponseStatus(status)) {
        return undefined;
    }
    return createError(status, {
        message: text(value.message),
        expose: value.expose,
        headers: value.headers as HttpErrorOptions["headers"],
        code: value.expose ? text(value.code) : undefined,
        cause: value,
    });
};

const fromBoom = (value: Foreign): HttpError | undefined => {
    const output = value.output as Foreign | undefined;
    const status = output?.statusCode;
    if (!isError(value) || value.isBoom !== true || !isResponseStatus(status)) return undefined;
    if (isUpstreamError(value)) return new BadGateway({ cause: value });
    const payload = output?.payload as Foreign | undefined;
    return createError(status, {
        message: text(status < 500 ? payload?.message : value.message),
        headers: output?.headers as HttpErrorOptions["headers"],
        cause: value,
    });
};

const convert = (value: unknown): HttpError | undefined => {
    if (typeof value !== "object" || value === null) return undefined;
    const foreign = value as Foreign;
    const converted = fromOlderCopy(foreign) ?? fromHttpErrors(foreign) ?? fromBoom(foreign);
    if (converted) return converted;
    if (value instanceof URIError && foreign.status === 400) {
        return new BadRequest({ cause: value });
    }
    if (isError(value)) {
        return new InternalServerError({ message: text(value.message), cause: value });
    }
    return undefined;
};

/**
 * Turns any thrown value into an HTTP error. Errors of this library, of older copies of it, of
 * http-errors and of Boom keep their status. Anything else becomes a hidden 500 that keeps the
 * value as its cause: a status or statusCode property alone is not trusted, and only a real
 * Error is taken for one of http-errors or Boom. An error read from the response of another
 * service, and a Boom error that reports such a response, become a hidden 502 with it as cause.
 *
 * @param value - The thrown value.
 * @returns The value itself when it is an HTTP error of this application, otherwise a new error.
 */
export const toHttpError = (value: unknown): HttpError => {
    try {
        if (isHttpError(value)) {
            return value.remote === undefined ? value : new BadGateway({ cause: value });
        }
        return convert(value) ?? new InternalServerError({ cause: value });
    } catch {
        return new InternalServerError({ cause: value });
    }
};
