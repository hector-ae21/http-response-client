import { isRecord } from "../core/record.js";
import { renderWith } from "../core/render.js";
import type { ErrorHandlerOptions, RenderedError } from "../types/handler.js";
import type { LambdaErrorResult, LambdaEventLike } from "../types/lambda.js";
import type { Uninferred } from "../types/node.js";

export type * from "../types/handler.js";
export type { LambdaErrorResult, LambdaEventLike } from "../types/lambda.js";

const toResult = (event: unknown, { status, headers, body }: RenderedError): LambdaErrorResult => {
    const shape = isRecord(event) ? event : {};
    const balancer = isRecord(shape.requestContext) && isRecord(shape.requestContext.elb);
    const entries = Object.entries(headers).map(([name, value]): [string, string[]] => [
        name,
        [value].flat(),
    ]);
    const result: LambdaErrorResult = {
        statusCode: status,
        body: body ?? "",
        isBase64Encoded: false,
    };

    if (balancer && isRecord(shape.multiValueHeaders)) {
        result.multiValueHeaders = Object.fromEntries(entries);
        return result;
    }
    if (balancer) {
        result.headers = Object.fromEntries(
            entries.map(([name, values]) => [
                name,
                name === "set-cookie" ? values[values.length - 1] : values.join(", "),
            ]),
        );
        return result;
    }
    if (shape.version === "2.0") {
        result.headers = Object.fromEntries(
            entries
                .filter(([name]) => name !== "set-cookie")
                .map(([name, values]) => [name, values.join(", ")]),
        );
        const cookies = entries.find(([name]) => name === "set-cookie")?.[1];
        if (cookies) result.cookies = cookies;
        return result;
    }
    const repeated = entries.filter(([, values]) => values.length > 1);
    result.headers = Object.fromEntries(
        entries.filter(([, values]) => values.length === 1).map(([name, [value]]) => [name, value]),
    );
    if (repeated.length > 0) result.multiValueHeaders = Object.fromEntries(repeated);
    return result;
};

/**
 * Wraps an asynchronous Lambda handler of API Gateway REST or HTTP APIs, function URLs or an
 * Application Load Balancer, so that what it throws is answered in the shape of its event. A
 * load balancer without multi-value headers carries only the last cookie of an error.
 *
 * @param handler - Asynchronous handler whose first argument is the event.
 * @param options - Handler options.
 * @returns A handler with the same arguments.
 */
export const withErrors =
    <Event = LambdaEventLike, Rest extends unknown[] = unknown[], Result = unknown>(
        handler: (event: Event, ...rest: Rest) => Result,
        options: ErrorHandlerOptions<Uninferred<Event>> = {},
    ) =>
    async (event: Event, ...rest: Rest): Promise<Awaited<Result> | LambdaErrorResult> => {
        try {
            return await handler(event, ...rest);
        } catch (error) {
            const context = { request: event };
            const rendered = renderWith<Event>(
                error,
                options as ErrorHandlerOptions<Event>,
                context,
            );
            return toResult(event, rendered);
        }
    };
