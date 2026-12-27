import { createError } from "../core/create-error.js";
import { NotFound } from "../core/client-errors.js";
import { mergeVary, staleHeadersOf } from "../core/headers.js";
import { renderWith } from "../core/render.js";
import { isHttpError, type HttpError } from "../core/http-error.js";
import { attempt } from "../core/inspect.js";
import { toHeaders } from "../fetch/response.js";
import { respond } from "../node/respond.js";
import type { H3ErrorHandler, H3EventLike, H3Internals } from "../types/h3.js";
import type { ErrorHandlerOptions, RenderedError } from "../types/handler.js";

export type * from "../types/handler.js";
export type { H3ErrorHandler, H3EventLike } from "../types/h3.js";

const text = (value: unknown): string | undefined =>
    typeof value === "string" && value !== "" ? value : undefined;

const isH3Error = (value: unknown): value is Error & Record<string, unknown> =>
    attempt(() => {
        if (!(value instanceof Error) || isHttpError(value)) return false;
        const constructor = value.constructor as { __h3_error__?: unknown };
        return (
            constructor.__h3_error__ === true ||
            (value.name === "HTTPError" &&
                typeof (value as { status?: unknown }).status === "number")
        );
    }) === true;

const message = (error: Record<string, unknown>, status: number): string | undefined => {
    const statusText = text(error.statusText) ?? text(error.statusMessage);
    const automatic = ["HTTPError", status, statusText].filter(Boolean).join(" ");
    const own = text(error.message);
    return own === automatic ? statusText : (own ?? statusText);
};

const fromH3Error = (value: unknown): HttpError | undefined => {
    if (!isH3Error(value)) return undefined;
    if (
        value.status === 404 &&
        (value.message ?? "").startsWith("Cannot find any route matching ")
    ) {
        return new NotFound({ cause: value });
    }
    if (value.unhandled === true) return undefined;
    const status = (value.status ?? value.statusCode) as number;
    if (!(status >= 400 && status <= 599)) return undefined;
    const headers = value.headers instanceof Headers ? value.headers : undefined;
    const cookies = headers?.getSetCookie() ?? [];
    return createError(status, {
        message: message(value, status),
        details: value.data,
        headers: headers && {
            ...Object.fromEntries(headers),
            ...(cookies.length > 0 && { "set-cookie": cookies }),
        },
        cause: value,
    });
};

const thrown = (value: unknown): unknown => {
    const cause = attempt(() =>
        isH3Error(value) && value.unhandled === true ? value.cause : undefined,
    );
    return cause === undefined ? value : cause;
};

const isWebRequest = (event: H3Internals): boolean => typeof event.req?.headers?.get === "function";

const toResponse = (rendered: RenderedError, staged: Headers | undefined): Response => {
    const headers = new Headers(staged);
    const stale = staleHeadersOf(rendered.status, headers.get("cache-control"));
    for (const name of [...stale, "content-type"]) headers.delete(name);
    for (const [name, value] of toHeaders(rendered)) {
        if (name === "set-cookie") headers.append(name, value);
        else headers.set(name, name === "vary" ? mergeVary(headers.get(name), value) : value);
    }
    return new Response(rendered.body, { status: rendered.status, headers });
};

const answer = <Event>(
    error: unknown,
    event: Event,
    options: ErrorHandlerOptions<Event>,
    merge: boolean,
): Response | undefined => {
    const internals = event as H3Internals;
    const context = { request: event };
    if (isWebRequest(internals)) {
        const rendered = renderWith(error, options, context, fromH3Error);
        return toResponse(rendered, merge ? internals.res?.errHeaders : undefined);
    }
    const response = internals.node?.res;
    if (response) respond(response, error, options, context, fromH3Error);
    return undefined;
};

/**
 * Error handler for h3 1 and 2, given to the onError option of createApp or of new H3, and for
 * the error handler of Nitro 2. H3Error and HTTPError keep their status and message, with data
 * as details; what was thrown without being one of them is converted as any other value. h3 2
 * gets a Response that keeps the error headers of the event, and h3 1 gets the response written.
 *
 * h3 1 keeps only the cause of a thrown error that has one, so that cause is what is converted:
 * wrap the handler with withErrors to keep the error itself.
 *
 * @param options - Handler options.
 * @returns The error handler.
 */
export const errorHandler =
    <Event = H3EventLike>(options: ErrorHandlerOptions<Event> = {}): H3ErrorHandler<Event> =>
    (error, event) =>
        answer(thrown(error), event, options, true);

/**
 * Wraps an event handler of h3 1 or 2 so that what it throws is answered before h3 replaces it.
 *
 * @param handler - Event handler.
 * @param options - Handler options.
 * @returns A handler with the same argument.
 */
export const withErrors =
    <Event, Result>(handler: (event: Event) => Result, options: ErrorHandlerOptions<Event> = {}) =>
    async (event: Event): Promise<Awaited<Result> | Response | undefined> => {
        try {
            return await handler(event);
        } catch (error) {
            return answer(error, event, options, false);
        }
    };
