import { createError } from "../core/create-error.js";
import type { HttpError } from "../core/http-error.js";
import { isRecord } from "../core/record.js";
import { renderWith } from "../core/render.js";
import { toHeaders } from "../fetch/response.js";
import type { ErrorHandlerOptions } from "../types/handler.js";
import type { SvelteKitEventLike, SvelteKitHandler } from "../types/sveltekit.js";

export type * from "../types/handler.js";
export type { SvelteKitEventLike, SvelteKitHandler } from "../types/sveltekit.js";

const text = (value: unknown): string | undefined =>
    typeof value === "string" && value !== "" ? value : undefined;

const isRedirect = (value: unknown): boolean => {
    if (!isRecord(value) || value instanceof Error) return false;
    const { status, location } = value;
    return typeof location === "string" && (status as number) >= 300 && (status as number) <= 308;
};

const fromSvelteKitError = (value: unknown): HttpError | undefined => {
    if (!isRecord(value)) return undefined;
    const { status, body } = value;
    if (!((status as number) >= 400 && (status as number) <= 599)) return undefined;
    if (value instanceof Error) {
        if (typeof value.text !== "string") return undefined;
        return createError(status as number, { msg: text(value.message), cause: value });
    }
    if (!isRecord(body) || typeof body.message !== "string") return undefined;
    const { message, code, status: _status, ...extensions } = body;
    return createError(status as number, {
        msg: text(message),
        code: text(code),
        extensions,
        cause: value,
    });
};

/**
 * Wraps a handler of a +server file of SvelteKit 2 and 3, so that what it throws is answered
 * with the problem document. The redirect function keeps working, as its value is thrown again,
 * as does a thrown Response, which is returned. The error function gives a problem with its
 * message as detail, hidden from 500 like any other error.
 *
 * @param handler - Handler whose argument is the request event.
 * @param options - Handler options.
 * @returns A handler with the same argument.
 */
export const withErrors =
    <Event extends SvelteKitEventLike>(
        handler: SvelteKitHandler<Event>,
        options: ErrorHandlerOptions<Event> = {},
    ) =>
    async (event: Event): Promise<Response> => {
        try {
            return await handler(event);
        } catch (error) {
            if (error instanceof Response) return error;
            if (isRedirect(error)) throw error;
            const rendered = renderWith(error, options, { request: event }, fromSvelteKitError);
            return new Response(rendered.body, {
                status: rendered.status,
                headers: toHeaders(rendered),
            });
        }
    };
