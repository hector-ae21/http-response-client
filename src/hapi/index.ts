import { isRecord } from "../core/record.js";
import { renderWith } from "../core/render.js";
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
    value instanceof Error && (value as { isBoom?: unknown }).isBoom === true;

const ownHeaders = (boom: Boom): [string, string | string[]][] => {
    const headers = isRecord(boom.output?.headers) ? boom.output.headers : {};
    return Object.entries(headers)
        .filter(([, value]) => value !== undefined && value !== null)
        .map(([name, value]) => [
            name.toLowerCase(),
            Array.isArray(value) ? value.map(String) : String(value),
        ]);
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
 * Boom error are kept.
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
        const inherited = Object.fromEntries(ownHeaders(response));
        const { status, headers, body } = renderWith(response, options, { request });
        delete inherited["content-type"];
        return write(toolkit, body, status, { ...inherited, ...headers });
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
