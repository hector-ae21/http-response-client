import { Catch, Logger, type ArgumentsHost, type ExceptionFilter } from "@nestjs/common";
import { attempt, isError } from "../core/inspect.js";
import { isRecord } from "../core/record.js";
import { fromFastifyError } from "../fastify/convert.js";
import { sendReply } from "../fastify/reply.js";
import { respond } from "../node/respond.js";
import type { FastifyReplyLike } from "../types/fastify.js";
import type { ErrorHandlerOptions } from "../types/handler.js";
import type { NestRequestLike } from "../types/nest.js";
import type { NodeResponse } from "../types/node.js";
import { fromHttpException } from "./convert.js";

const isFastifyReply = (response: unknown): response is FastifyReplyLike => {
    const reply = response as Partial<FastifyReplyLike>;
    return typeof reply.code === "function" && reply.raw !== undefined;
};

interface SocketException {
    getError(): unknown;
}

const isWsException = (value: unknown): value is SocketException => {
    if (!isError(value) || typeof (value as Partial<SocketException>).getError !== "function") {
        return false;
    }
    let prototype = Object.getPrototypeOf(value) as object | null;
    while (prototype !== null) {
        if (prototype.constructor.name === "WsException") return true;
        prototype = Object.getPrototypeOf(prototype) as object | null;
    }
    return false;
};

const logSocket = (value: unknown): void => {
    attempt(() => new Logger("WsExceptionsHandler").error(value));
};

const socketPayload = (exception: unknown): unknown => {
    const unknownError = { status: "error", message: "Internal server error" };
    try {
        if (!isWsException(exception)) {
            logSocket(exception);
            return unknownError;
        }
        const error = exception.getError();
        if (isError(error)) {
            logSocket(error);
            return unknownError;
        }
        return isRecord(error) ? error : { status: "error", message: error };
    } catch {
        logSocket(exception);
        return unknownError;
    }
};

const answerSocket = (exception: unknown, host: ArgumentsHost): void => {
    const client = host.switchToWs().getClient<{
        emit?: (event: string, payload: unknown) => unknown;
    }>();
    client.emit?.("exception", socketPayload(exception));
};

/**
 * Exception filter that answers the errors of an HTTP application of Nest, on Express or on
 * Fastify. An HttpException keeps its status and message. In other contexts Nest keeps its own
 * behaviour.
 */
export class HttpErrorFilter<Incoming = NestRequestLike> implements ExceptionFilter {
    private readonly options: ErrorHandlerOptions<Incoming>;

    /**
     * @param options - Handler options.
     */
    constructor(options: ErrorHandlerOptions<Incoming> = {}) {
        this.options = options;
    }

    /**
     * @param exception - The thrown value.
     * @param host - Execution context of Nest.
     * @returns Nothing: Nest then applies its own behaviour to GraphQL and RPC contexts.
     */
    catch(exception: unknown, host: ArgumentsHost): void {
        const type = host.getType<string>();
        if (type === "ws") return answerSocket(exception, host);
        if (type !== "http") return;
        const http = host.switchToHttp();
        const context = { request: http.getRequest<Incoming>() };
        const response = http.getResponse<unknown>();
        if (isFastifyReply(response)) {
            sendReply(
                response,
                exception,
                this.options,
                context,
                (value) => fromHttpException(value) ?? fromFastifyError(value),
            );
            return;
        }
        respond(response as NodeResponse, exception, this.options, context, fromHttpException);
    }
}

Catch()(HttpErrorFilter);
