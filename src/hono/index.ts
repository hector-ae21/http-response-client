import { NotFound } from "../core/client-errors.js";
import { createError } from "../core/create-error.js";
import { mergeVary } from "../core/headers.js";
import { attempt } from "../core/inspect.js";
import { renderWith } from "../core/render.js";
import { replacedHeaders, toHeaders } from "../fetch/response.js";
import type { ErrorHandlerOptions, RenderedError } from "../types/handler.js";
import type {
    HonoContextLike,
    HonoErrorHandler,
    HonoNotFoundHandler,
    HonoRequestLike,
} from "../types/hono.js";

export type * from "../types/handler.js";
export type {
    HonoContextLike,
    HonoErrorHandler,
    HonoNotFoundHandler,
    HonoRequestLike,
} from "../types/hono.js";

interface HonoException extends Error {
    status: number;
    res?: Response;
    getResponse: () => Response;
}

const isHonoException = (value: unknown): value is HonoException =>
    value instanceof Error &&
    typeof (value as HonoException).status === "number" &&
    typeof (value as HonoException).getResponse === "function";

const write = <Incoming>(context: HonoContextLike<Incoming>, rendered: RenderedError): Response => {
    const { vary, ...own } = rendered.headers;
    const written = { ...rendered, headers: own };
    const cacheControl = attempt(() => context.res?.headers.get("cache-control"));
    for (const name of replacedHeaders(written, cacheControl)) context.header(name, undefined);
    const headers = toHeaders(written);
    if (vary !== undefined) context.header("vary", mergeVary(vary), { append: true });
    for (const cookie of headers.getSetCookie()) {
        context.header("set-cookie", cookie, { append: true });
    }
    headers.delete("set-cookie");
    return context.newResponse(
        rendered.body,
        new Response(null, { status: rendered.status, headers }),
    );
};

/**
 * Error handler for Hono, given to onError. An HTTPException keeps its status and cause, and one
 * built with its own response gives that response, unless it cannot be built, as when its body
 * was already read. Headers already set on the context are kept, except those that would corrupt
 * the error.
 *
 * @param options - Handler options.
 * @returns The error handler.
 */
export const errorHandler =
    <Incoming = HonoRequestLike>(
        options: ErrorHandlerOptions<Incoming> = {},
    ): HonoErrorHandler<Incoming> =>
    (error, context) => {
        let own: HonoException | undefined;
        const rendered = renderWith(error, options, { request: context.req }, (value) => {
            if (!isHonoException(value)) return undefined;
            if (value.res) own = value;
            return createError(value.status, {
                message: value.message || undefined,
                cause: value.cause ?? value,
            });
        });
        if (!own) return write(context, rendered);
        try {
            const response = own.getResponse();
            return context.newResponse(response.body, response);
        } catch {
            return write(context, rendered);
        }
    };

/**
 * Handler for notFound: it answers a NotFound error.
 *
 * @param options - Handler options.
 * @returns The not found handler.
 */
export const notFoundHandler = <Incoming = HonoRequestLike>(
    options: ErrorHandlerOptions<Incoming> = {},
): HonoNotFoundHandler<Incoming> => {
    const handle = errorHandler(options);
    return (context) => handle(new NotFound(), context);
};
