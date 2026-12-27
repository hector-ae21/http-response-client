import { Catch, Logger, type ArgumentsHost, type ExceptionFilter } from "@nestjs/common";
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

const answerSocket = (exception: unknown, host: ArgumentsHost): void => {
    const client = host.switchToWs().getClient<{
        emit?: (event: string, payload: unknown) => unknown;
    }>();
    const getError = (exception as { getError?: () => unknown } | null)?.getError;
    let payload: unknown = { status: "error", message: "Internal server error" };
    if (typeof getError === "function") {
        const error = getError.call(exception);
        payload = isRecord(error) ? error : { status: "error", message: error };
    } else {
        new Logger("WsExceptionsHandler").error(exception);
    }
    client.emit?.("exception", payload);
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
