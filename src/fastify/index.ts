import { NotFound } from "../core/client-errors.js";
import type {
    FastifyErrorHandler,
    FastifyNotFoundHandler,
    FastifyRequestLike,
} from "../types/fastify.js";
import type { ErrorHandlerOptions } from "../types/handler.js";
import { fromFastifyError } from "./convert.js";
import { sendReply } from "./reply.js";

export type {
    FastifyErrorHandler,
    FastifyNotFoundHandler,
    FastifyReplyLike,
    FastifyRequestLike,
} from "../types/fastify.js";
export type * from "../types/handler.js";

/**
 * Error handler for Fastify 4 and 5, given to setErrorHandler. The errors of Fastify keep their
 * status, and failed schema validations are listed in the errors member.
 *
 * @param options - Handler options.
 * @returns The error handler.
 */
export const errorHandler =
    <Request = FastifyRequestLike>(
        options: ErrorHandlerOptions<Request> = {},
    ): FastifyErrorHandler<Request> =>
    (error, request, reply) => {
        sendReply(reply, error, options, { request }, fromFastifyError);
    };

/**
 * Handler for setNotFoundHandler: it throws a NotFound error, which the error handler answers.
 *
 * @returns The not found handler.
 */
export const notFoundHandler = (): FastifyNotFoundHandler => () => {
    throw new NotFound();
};
