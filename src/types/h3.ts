/** Part of an h3 event given to the options by default, common to h3 1 and 2. */
export interface H3EventLike {
    readonly method: string;
    readonly path: string;
}

/** Error handler for h3, given to the onError option of the application. */
export type H3ErrorHandler<Event = H3EventLike> = (
    error: unknown,
    event: Event,
) => Response | undefined;

/** Members of an h3 event that only one of the major versions has. */
export interface H3Internals {
    req?: { headers?: { get?: unknown } };
    res?: { errHeaders?: Headers };
    node?: { res?: import("./node.js").NodeResponse };
}
