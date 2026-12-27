import { NotFound } from "../core/client-errors.js";
import { mergeVary, staleHeadersOf } from "../core/headers.js";
import { isError } from "../core/inspect.js";
import { renderWith, reportError, resolveError } from "../core/render.js";
import type { ErrorHandlerOptions, RenderedError } from "../types/handler.js";
import type { KoaContextLike, KoaMiddleware, KoaRequestLike } from "../types/koa.js";

export type * from "../types/handler.js";
export type { KoaContextLike, KoaMiddleware, KoaRequestLike } from "../types/koa.js";

const emit = <Request>(context: KoaContextLike<Request>, value: unknown): void => {
    const error = isError(value) ? value : new Error("non-error thrown", { cause: value });
    try {
        context.app.emit("error", error, context);
    } catch {
        return;
    }
};

const write = <Request>(
    context: KoaContextLike<Request>,
    { status, headers, body }: RenderedError,
): void => {
    const cacheControl = context.res.getHeader?.("cache-control");
    for (const name of [...staleHeadersOf(status, cacheControl), "content-type"]) {
        context.remove(name);
    }
    for (const [name, value] of Object.entries(headers)) {
        context.set(
            name,
            name === "vary" ? mergeVary(context.res.getHeader?.("vary"), value) : value,
        );
    }
    context.status = status;
    context.body = body ?? "";
    if (body === null) context.remove("content-type");
};

/**
 * Error-handling middleware for Koa 2 and 3, to be registered before every other middleware.
 * Each caught value is also emitted as the error event of the application, as Koa does, so its
 * listeners and its default logger keep working. When the response has already started, the
 * error is reported and the connection of an unfinished response is destroyed.
 *
 * @param options - Handler options.
 * @returns The middleware.
 */
export const errorHandler =
    <Request = KoaRequestLike>(
        options: ErrorHandlerOptions<Request> = {},
    ): KoaMiddleware<Request> =>
    async (context, next) => {
        try {
            await next();
        } catch (error) {
            const details = { request: context.request };
            if (context.headerSent || context.res.writableEnded) {
                reportError(error, resolveError(error, options, details), options, details);
                emit(context, error);
                if (!context.res.writableEnded) context.res.destroy();
                return;
            }
            write(context, renderWith(error, options, details));
            emit(context, error);
        }
    };

/**
 * Middleware that turns an unanswered request, a 404 without a body, into a NotFound error. It
 * is registered after the error handler, either before or after the routes.
 *
 * @returns The middleware.
 */
export const notFoundHandler = (): KoaMiddleware<unknown> => async (context, next) => {
    await next();
    const unanswered = context.status === 404 && (context.body ?? null) === null;
    if (unanswered && !context.headerSent && context.respond !== false) throw new NotFound();
};
