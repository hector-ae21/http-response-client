import { mergeVary, staleHeadersOf } from "../core/headers.js";
import { renderWith, reportError, resolveError } from "../core/render.js";
import { resetStatusMessage } from "../node/status-message.js";
import type { ErrorConversion } from "../types/conversion.js";
import type { FastifyReplyLike } from "../types/fastify.js";
import type { ErrorContext, ErrorHandlerOptions } from "../types/handler.js";

/**
 * Answers a Fastify reply with an error, through its own methods so that the hooks still run.
 * When the response has already started, the error is only reported and the connection of an
 * unfinished response is destroyed.
 *
 * @param reply - Reply of the failed request.
 * @param error - The thrown value.
 * @param options - Handler options.
 * @param context - Request context.
 * @param convert - Conversion of the errors of the framework.
 */
export const sendReply = <Request>(
    reply: FastifyReplyLike,
    error: unknown,
    options: ErrorHandlerOptions<Request>,
    context: ErrorContext<Request>,
    convert: ErrorConversion,
): void => {
    if (reply.sent || reply.raw.headersSent) {
        reportError(error, resolveError(error, options, context, convert), options, context);
        if (!reply.raw.writableEnded) reply.raw.destroy();
        return;
    }
    const { status, headers, body } = renderWith(error, options, context, convert);
    resetStatusMessage(reply.raw);
    reply.code(status);
    const cacheControl = reply.getHeader?.("cache-control");
    for (const name of [...staleHeadersOf(status, cacheControl), "content-type"]) {
        reply.removeHeader(name);
        reply.raw.removeHeader(name);
    }
    for (const [name, value] of Object.entries(headers)) {
        reply.header(name, name === "vary" ? mergeVary(reply.getHeader?.("vary"), value) : value);
    }
    reply.send(body ?? undefined);
};
