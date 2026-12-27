import { mergeVary, staleHeadersOf } from "../core/headers.js";
import type { ExpressResponse } from "../types/express.js";
import type { RenderedError } from "../types/handler.js";

/**
 * Writes a rendered error on a Node.js response that has not started: the headers that would
 * corrupt it are removed, Vary is added to the one already set, and a body gets its length. Node.js leaves out the body of HEAD.
 *
 * @param response - Response to write on.
 * @param rendered - Status, headers and body of the error.
 */
export const writeResponse = (
    response: Omit<ExpressResponse, "headersSent">,
    { status, headers, body }: RenderedError,
): void => {
    response.statusCode = status;
    for (const name of staleHeadersOf(status)) response.removeHeader(name);
    for (const [name, value] of Object.entries(headers)) {
        response.setHeader(
            name,
            name === "vary" ? mergeVary(response.getHeader?.("vary"), value) : value,
        );
    }
    if (body === null) {
        response.end();
        return;
    }
    response.setHeader("content-length", new TextEncoder().encode(body).length);
    response.end(body);
};
