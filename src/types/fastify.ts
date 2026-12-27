import type { IncomingRequest } from "./request.js";

/** Part of a Fastify request given to the options by default. */
export interface FastifyRequestLike extends IncomingRequest {
    method: string;
    url: string;
}

/** Part of a Fastify reply used by the error handler. */
export interface FastifyReplyLike {
    readonly sent: boolean;
    readonly raw: {
        readonly headersSent: boolean;
        readonly writableEnded: boolean;
        statusMessage?: string;
        removeHeader(name: string): unknown;
        destroy(): unknown;
    };
    code(status: number): unknown;
    header(name: string, value: unknown): unknown;
    removeHeader(name: string): unknown;
    getHeader?(name: string): unknown;
    send(payload?: string): unknown;
}

/** Fastify error handler. */
export type FastifyErrorHandler<Request = FastifyRequestLike> = (
    error: unknown,
    request: Request,
    reply: FastifyReplyLike,
) => void;

/** Fastify handler for the requests that match no route. */
export type FastifyNotFoundHandler = (request: unknown, reply: unknown) => never;
