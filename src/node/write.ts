import { mergeVary, staleHeadersOf } from "../core/headers.js";
import { attempt } from "../core/inspect.js";
import type { ExpressResponse } from "../types/express.js";
import type { RenderedError } from "../types/handler.js";
import { resetStatusMessage } from "./status-message.js";

type Writable = Omit<ExpressResponse, "headersSent">;

const send = (response: Writable, { status, headers, body }: RenderedError): void => {
    resetStatusMessage(response);
    response.statusCode = status;
    const cacheControl = response.getHeader?.("cache-control");
    for (const name of staleHeadersOf(status, cacheControl)) response.removeHeader(name);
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

const sendMinimal = (response: Writable): void => {
    try {
        for (const name of response.getHeaderNames?.() ?? []) response.removeHeader(name);
        resetStatusMessage(response);
        response.statusCode = 500;
        response.setHeader("content-length", 0);
        response.end();
    } catch {
        attempt(() => response.destroy?.());
    }
};

/**
 * Writes a rendered error on a Node.js response that has not started: the headers that would
 * corrupt it are removed, Vary is added to the one already set, the status message is reset
 * and a body gets its length. Node.js leaves out the body of HEAD. It does not throw: when the
 * response cannot be written, an empty 500 without headers is sent, or else the connection is
 * destroyed.
 *
 * @param response - Response to write on.
 * @param rendered - Status, headers and body of the error.
 */
export const writeResponse = (response: Writable, rendered: RenderedError): void => {
    try {
        send(response, rendered);
    } catch {
        sendMinimal(response);
    }
};
