import { NotFound } from "../core/client-errors.js";
import { staleHeadersOf } from "../core/headers.js";
import { renderError, reportError, resolveError } from "../core/render.js";
import type { ExpressErrorHandler, ExpressNotFoundHandler } from "../types/express.js";
import type { ErrorHandlerOptions } from "../types/handler.js";

export type {
    ExpressErrorHandler,
    ExpressNext,
    ExpressNotFoundHandler,
    ExpressResponse,
} from "../types/express.js";
export type * from "../types/handler.js";

/**
 * Error-handling middleware for Express 4 and 5. When the response has already started, the
 * error is reported and passed to the next handler.
 *
 * @param options - Handler options.
 * @returns The middleware, to be registered after the routes.
 */
export const errorHandler =
    <Request = unknown>(options: ErrorHandlerOptions<Request> = {}): ExpressErrorHandler =>
    (error, request, response, next) => {
        const context = { request: request as Request };
        if (response.headersSent) {
            reportError(error, resolveError(error, options, context), options, context);
            next(error);
            return;
        }
        const { status, headers, body } = renderError(error, options, context);
        response.statusCode = status;
        for (const name of staleHeadersOf(status)) response.removeHeader(name);
        for (const [name, value] of Object.entries(headers)) response.setHeader(name, value);
        if (body === null) {
            response.end();
            return;
        }
        response.setHeader("content-length", new TextEncoder().encode(body).length);
        response.end(body);
    };

/**
 * Middleware that turns an unanswered request into a NotFound error.
 *
 * @returns The middleware, to be registered after the routes and before the error handler.
 */
export const notFoundHandler = (): ExpressNotFoundHandler => (_request, _response, next) => {
    next(new NotFound());
};
