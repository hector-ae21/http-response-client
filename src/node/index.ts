import type { ErrorHandlerOptions } from "../types/handler.js";
import type { IncomingRequest, NodeListener, NodeResponse, Uninferred } from "../types/node.js";
import { respond } from "./respond.js";

export type * from "../types/handler.js";
export type { IncomingRequest, NodeListener, NodeResponse, Uninferred } from "../types/node.js";

/**
 * Answers a request of a Node.js server with an error. When the response has already started,
 * the error is reported through onError and the connection of an unfinished response is
 * destroyed.
 *
 * @param response - Response of the failed request.
 * @param error - The thrown value.
 * @param options - Handler options.
 * @param request - Request received by the options.
 */
export const sendError = <Request = IncomingRequest>(
    response: NodeResponse,
    error: unknown,
    options: ErrorHandlerOptions<Request> = {},
    request?: Request,
): void => {
    respond(response, error, options, { request });
};

/**
 * Wraps a request listener of node:http so that what it throws, and what its promise rejects
 * with, is answered.
 *
 * @param listener - Request listener.
 * @param options - Handler options.
 * @returns The listener to give to the server.
 */
export const withErrors =
    <Request = IncomingRequest, Response extends NodeResponse = NodeResponse>(
        listener: NodeListener<Request, Response>,
        options: ErrorHandlerOptions<Uninferred<Request>> = {},
    ) =>
    (request: Request, response: Response): void => {
        const fail = (error: unknown): void =>
            sendError<Request>(response, error, options, request);
        try {
            const result = listener(request, response) as PromiseLike<unknown> | undefined;
            if (typeof result?.then === "function") result.then(undefined, fail);
        } catch (error) {
            fail(error);
        }
    };
