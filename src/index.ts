import { createError } from "./core/create-error.js";
import { HttpError, isHttpError } from "./core/http-error.js";
import * as client from "./errors/client/index.js";
import * as redirects from "./errors/redirects/index.js";
import * as server from "./errors/server/index.js";
import ErrorResponseMiddleware from "./middlewares/error-response-middleware.js";

export * from "./errors/client/index.js";
export * from "./errors/redirects/index.js";
export * from "./errors/server/index.js";
export { createError, HttpError, isHttpError };
export { toHttpError } from "./core/to-http-error.js";
export { toProblem } from "./core/problem.js";
export { renderError } from "./core/render.js";
export { defineErrors } from "./core/catalog.js";
export { forward } from "./core/forward.js";
export type * from "./types/catalog.js";
export type * from "./types/client.js";
export type * from "./types/errors.js";
export type * from "./types/handler.js";

/**
 * Former name of the base class.
 *
 * @deprecated Use {@link HttpError}.
 */
export const DefaultError = HttpError;

/**
 * Former name of the base class.
 *
 * @deprecated Use {@link HttpError}.
 */
export type DefaultError = HttpError;

export default {
    errors: {
        ...client,
        ...redirects,
        ...server,
    },
    isHttpError,
    createError,
    middlewares: {
        errorCatcher: ErrorResponseMiddleware.errorCatcher,
    },
};
