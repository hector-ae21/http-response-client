/** Part of the context of an Elysia error hook used by the handler. */
export interface ElysiaContextLike<Incoming = Request> {
    code: unknown;
    error: unknown;
    request: Incoming;
    set: {
        status?: number | string;
        headers: Record<string, unknown>;
    };
}

/** Error hook of Elysia, given to onError. */
export type ElysiaErrorHandler<Incoming = Request> = (
    context: ElysiaContextLike<Incoming>,
) => Response | undefined;
