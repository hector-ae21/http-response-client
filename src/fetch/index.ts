import { attempt, isInstanceOf } from "../core/inspect.js";
import { renderError } from "../core/render.js";
import type { FetchHandler } from "../types/fetch.js";
import type { ErrorHandlerOptions } from "../types/handler.js";
import { toHeaders } from "./response.js";

export type { FetchHandler } from "../types/fetch.js";
export type * from "../types/handler.js";

const signals = new Set([
    "DYNAMIC_SERVER_USAGE",
    "BAILOUT_TO_CLIENT_SIDE_RENDERING",
    "HANGING_PROMISE_REJECTION",
]);

const isFrameworkSignal = (value: unknown): boolean => {
    const digest = attempt(() => (value as { digest?: unknown } | null | undefined)?.digest);
    return typeof digest === "string" && (digest.startsWith("NEXT_") || signals.has(digest));
};

/**
 * Builds the response of a thrown value.
 *
 * @param error - The thrown value.
 * @param options - Handler options.
 * @param request - Request received by the options.
 * @returns The response of the error.
 */
export const errorResponse = <Incoming = Request>(
    error: unknown,
    options: ErrorHandlerOptions<Incoming> = {},
    request?: Incoming,
): Response => {
    const rendered = renderError(error, options, { request });
    return new Response(rendered.body, {
        status: rendered.status,
        headers: toHeaders(rendered),
    });
};

/**
 * Wraps a handler of the fetch API, such as a route handler of Next.js, so that it always
 * resolves to a response. A thrown Response is returned as it is, and the errors that Next.js
 * uses for its control flow are thrown again.
 *
 * @param handler - Handler whose first argument is the request.
 * @param options - Handler options.
 * @returns A handler with the same arguments.
 */
export const withErrors =
    <Arguments extends [Request, ...unknown[]]>(
        handler: FetchHandler<Arguments>,
        options: ErrorHandlerOptions<Arguments[0]> = {},
    ) =>
    async (...args: Arguments): Promise<Response> => {
        try {
            return await handler(...args);
        } catch (error) {
            if (isInstanceOf(error, Response)) return error;
            if (isFrameworkSignal(error)) throw error;
            return errorResponse(error, options, args[0]);
        }
    };
