import type { ForwardOptions } from "../types/client.js";
import { createError } from "./create-error.js";
import { isHttpError, type HttpError } from "./http-error.js";
import { toHttpError } from "./to-http-error.js";

const ownCredentials = new Set([401, 407]);

const isListed = (error: HttpError, only: NonNullable<ForwardOptions["only"]>): boolean =>
    only.some((entry) => {
        if (typeof entry === "number") return entry === error.status;
        if (typeof entry === "string") return entry === error.code;
        return entry.is(error);
    });

/**
 * Decides that an error received from another service is the answer for our own caller. A 4xx
 * error is copied without what is known about the other response: of its headers only
 * retry-after is kept. A 401 or a 407 is passed on only when listed, as the credentials that
 * failed are those of this service. Any other error is converted as toHttpError does, which
 * answers 502 for an error of another service.
 *
 * @param error - The thrown value.
 * @param options - Set only to restrict what is passed on.
 * @returns The error to throw.
 */
export const forward = (error: unknown, options: ForwardOptions = {}): HttpError => {
    if (!isHttpError(error) || error.remote === undefined) return toHttpError(error);
    const { status } = error;
    const { only } = options;
    const passes =
        status >= 400 &&
        status < 500 &&
        (only === undefined ? !ownCredentials.has(status) : isListed(error, only));
    if (!passes) return toHttpError(error);
    return createError(status, {
        name: error.name,
        message: error.message,
        code: error.code,
        details: error.details,
        params: error.params,
        type: error.type,
        title: error.title,
        instance: error.instance,
        extensions: error.extensions,
        retryAfter: error.remote.retryAfter,
        cause: error,
    });
};
