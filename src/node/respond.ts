import { renderWith, reportError, resolveError } from "../core/render.js";
import type { ErrorConversion } from "../types/conversion.js";
import type { ErrorContext, ErrorHandlerOptions } from "../types/handler.js";
import type { NodeResponse } from "../types/node.js";
import { writeResponse } from "./write.js";

/**
 * Answers a Node.js response with an error. When the response has already started, the error is
 * only reported, and the connection of an unfinished response is destroyed so that the client
 * does not take it as complete.
 *
 * @param response - Response of the failed request.
 * @param error - The thrown value.
 * @param options - Handler options.
 * @param context - Request context.
 * @param convert - Conversion of the errors of one framework.
 */
export const respond = <Request>(
    response: NodeResponse,
    error: unknown,
    options: ErrorHandlerOptions<Request>,
    context: ErrorContext<Request>,
    convert?: ErrorConversion,
): void => {
    if (response.headersSent) {
        reportError(error, resolveError(error, options, context, convert), options, context);
        if (!response.writableEnded) response.destroy();
        return;
    }
    writeResponse(response, renderWith(error, options, context, convert));
};
