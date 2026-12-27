/** Part of a Hono request given to the options by default. */
export interface HonoRequestLike {
    method: string;
    url: string;
    path: string;
    raw: Request;
}

/** Part of a Hono context used by the handlers. */
export interface HonoContextLike<Incoming = HonoRequestLike> {
    req: Incoming;
    header(name: string, value: string | undefined, options?: { append?: boolean }): void;
    res?: { headers: { get(name: string): string | null } };
    newResponse(data: string | ReadableStream | null, init: Response): Response;
}

/** Hono error handler, given to onError. */
export type HonoErrorHandler<Incoming = HonoRequestLike> = (
    error: unknown,
    context: HonoContextLike<Incoming>,
) => Response;

/** Hono handler for the requests that match no route, given to notFound. */
export type HonoNotFoundHandler<Incoming = HonoRequestLike> = (
    context: HonoContextLike<Incoming>,
) => Response;
