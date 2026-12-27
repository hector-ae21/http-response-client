/** Part of a hapi request given to the options by default. */
export interface HapiRequestLike {
    method: string;
    path: string;
    url: URL;
    headers: Record<string, string | string[] | undefined>;
    response: unknown;
}

/** Part of a hapi response used to write an error. */
export interface HapiResponseLike {
    code(status: number): HapiResponseLike;
    header(name: string, value: string, options?: { append?: boolean }): HapiResponseLike;
}

/** Part of the hapi response toolkit used by the handler. */
export interface HapiToolkitLike {
    readonly continue: symbol;
    response(source?: string): HapiResponseLike;
}

/** Method of the onPreResponse extension point. */
export type HapiErrorHandler<Request = HapiRequestLike> = (
    request: Request,
    toolkit: HapiToolkitLike,
) => symbol | HapiResponseLike;

/** Part of a hapi server used by the plugin. */
export interface HapiServerLike {
    ext(event: "onPreResponse", method: unknown): void;
}

/** Plugin given to server.register. */
export interface HapiPlugin {
    name: string;
    register(server: HapiServerLike, options?: unknown): void;
}
