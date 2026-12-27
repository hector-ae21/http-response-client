import { staleHeadersOf } from "../core/headers.js";
import type { RenderedError } from "../types/handler.js";

/**
 * Builds the headers of a fetch response from the ones of a rendered error.
 *
 * @param rendered - Status and headers of the error.
 * @returns Headers for a new response.
 */
export const toHeaders = ({ headers }: RenderedError): Headers => {
    const result = new Headers();
    for (const [name, value] of Object.entries(headers)) {
        for (const item of [value].flat()) result.append(name, item);
    }
    return result;
};

/**
 * Names of the headers of a response being prepared that have to be removed before the ones of
 * an error are written.
 *
 * @param rendered - Status and headers of the error.
 * @param cacheControl - Cache-Control already set on the response.
 * @returns The stale headers, the content type and the names that the error replaces.
 */
export const replacedHeaders = (
    { status, headers }: RenderedError,
    cacheControl?: unknown,
): readonly string[] => [
    ...staleHeadersOf(status, cacheControl),
    "content-type",
    ...Object.keys(headers).filter((name) => name !== "set-cookie"),
];
