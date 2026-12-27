import type { NodeResponse } from "./node.js";
import type { IncomingRequest } from "./request.js";

/** Part of a Koa request given to the options by default. */
export interface KoaRequestLike extends IncomingRequest {
    method: string;
    url: string;
}

/** Part of a Koa context used by the middleware. */
export interface KoaContextLike<Request = KoaRequestLike> {
    request: Request;
    method: string;
    res: NodeResponse & { getHeader?(name: string): unknown };
    status: number;
    body?: unknown;
    headerSent: boolean;
    respond?: boolean;
    set(name: string, value: string | string[]): void;
    remove(name: string): void;
    app: { emit(event: string, ...args: unknown[]): unknown };
}

/** Koa middleware. */
export type KoaMiddleware<Request = KoaRequestLike> = (
    context: KoaContextLike<Request>,
    next: () => Promise<unknown>,
) => Promise<void>;
