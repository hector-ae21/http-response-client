import { BadRequest } from "../core/client-errors.js";
import { mergeVary, safeHeaders, staleHeadersOf } from "../core/headers.js";
import type { HttpError } from "../core/http-error.js";
import { attempt, isError, isUpstreamError } from "../core/inspect.js";
import { escapeSegment, toFragment } from "../core/pointer.js";
import { isRecord } from "../core/record.js";
import { renderWith } from "../core/render.js";
import { maxIssues, validationIssue } from "../core/validation-issue.js";
import type { HttpHeaders } from "../types/errors.js";
import type { ErrorHandlerOptions } from "../types/handler.js";
import type {
    HapiErrorHandler,
    HapiPlugin,
    HapiRequestLike,
    HapiResponseLike,
    HapiServerLike,
    HapiToolkitLike,
} from "../types/hapi.js";

export type * from "../types/handler.js";
export type {
    HapiErrorHandler,
    HapiPlugin,
    HapiRequestLike,
    HapiResponseLike,
    HapiServerLike,
    HapiToolkitLike,
} from "../types/hapi.js";

interface Boom {
    isBoom: true;
    output: { headers: Record<string, unknown> };
}

const isBoom = (value: unknown): value is Boom =>
    attempt(() => value instanceof Error && (value as { isBoom?: unknown }).isBoom === true) ===
    true;

const pointerOf = (path: unknown): string => {
    const segments = Array.isArray(path) ? (path as PropertyKey[]) : [];
    return toFragment(segments.map((segment) => `/${escapeSegment(segment)}`).join(""));
};

const fromValidation = (value: unknown): HttpError | undefined => {
    if (!isError(value) || !isRecord(value)) return undefined;
    if (value.isBoom !== true || !Array.isArray(value.details)) {
        return undefined;
    }
    const output = isRecord(value.output) ? value.output : {};
    const payload = isRecord(output.payload) ? output.payload : {};
    const validation = isRecord(payload.validation) ? payload.validation : undefined;
    if (output.statusCode !== 400 || !validation) return undefined;
    const location = typeof validation.source === "string" ? validation.source : undefined;
    const errors = value.details
        .filter(isRecord)
        .slice(0, maxIssues)
        .map(({ message, path }) => validationIssue(message, pointerOf(path), location));
    const message = typeof payload.message === "string" ? payload.message : undefined;
    return new BadRequest({ message, cause: value, extensions: { errors } });
};

const ownHeaders = (boom: Boom): [string, string | string[]][] => {
    const headers = isRecord(boom.output?.headers) ? boom.output.headers : {};
    return Object.entries(headers)
        .filter(([, value]) => value !== undefined && value !== null)
        .map(([name, value]) => [
            name.toLowerCase(),
            Array.isArray(value) ? value.map(String) : String(value),
        ]);
};

const isCorsHeader = (name: string): boolean =>
    name === "vary" || name.startsWith("access-control-");

const mergeHeaders = (boom: Boom, status: number, rendered: HttpHeaders): HttpHeaders => {
    const own = safeHeaders(attempt(() => Object.fromEntries(ownHeaders(boom))) ?? {});
    const upstream = isUpstreamError(boom);
    const inherited = Object.entries(own).filter(([name]) => !upstream || isCorsHeader(name));
    const merged = { ...Object.fromEntries(inherited), ...rendered };
    if (rendered.vary !== undefined) merged.vary = mergeVary(own.vary, rendered.vary);
    const stale = new Set(staleHeadersOf(status, own["cache-control"]));
    return Object.fromEntries(
        Object.entries(merged).filter(
            ([name, value]) => !(stale.has(name) && String(own[name]) === String(value)),
        ),
    );
};

const write = (
    toolkit: HapiToolkitLike,
    body: string | null,
    status: number,
    headers: Record<string, string | string[]>,
): HapiResponseLike => {
    const response = toolkit.response(body ?? undefined).code(status);
    for (const [name, value] of Object.entries(headers)) {
        for (const [index, item] of [value].flat().entries()) {
            response.header(name, item, { append: index > 0 });
        }
    }
    return response;
};

/**
 * Error handler for hapi 21, given to server.ext("onPreResponse"). It answers every Boom
 * response: the errors thrown by handlers, and the ones hapi makes for unknown routes, failed
 * validations and authentication. Other responses are left as they are, and the headers of the
 * Boom error are kept, except those that would corrupt the problem or that describe another body,
 * such as ETag or a Cache-Control that allows shared caching. When it reports the response of
 * another service, only the CORS and Vary ones are kept. A validation error that a failAction throws again is listed in the errors
 * member.
 *
 * @param options - Handler options.
 * @returns The extension method.
 */
export const errorHandler =
    <Request = HapiRequestLike>(
        options: ErrorHandlerOptions<Request> = {},
    ): HapiErrorHandler<Request> =>
    (request, toolkit) => {
        const { response } = request as { response?: unknown };
        if (!isBoom(response)) return toolkit.continue;
        const rendered = renderWith(response, options, { request }, fromValidation);
        const { status, headers, body } = rendered;
        return write(toolkit, body, status, mergeHeaders(response, status, headers));
    };

/**
 * Plugin that registers the error handler, with the handler options as plugin options.
 */
export const httpErrors: HapiPlugin = {
    name: "http-response-client",
    register(server: HapiServerLike, options?: unknown): void {
        server.ext("onPreResponse", errorHandler(options as ErrorHandlerOptions<HapiRequestLike>));
    },
};
