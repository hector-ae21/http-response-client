import type { CatalogEntry } from "./catalog.js";

/**
 * What another service answered, kept by the errors read from a response. Its address, headers
 * and body are kept as received and can hold personal data or credentials: the application
 * removes them before logging.
 */
export interface RemoteResponse {
    readonly status: number;
    readonly url?: string;
    /** Response headers, with lower-case names. */
    readonly headers: Readonly<Record<string, string>>;
    /** Parsed JSON, or the text of the body, cut at the size limit. Not trusted. */
    readonly body: unknown;
    /** Seconds given by the retry-after header. */
    readonly retryAfter?: number;
    /** Identifier the other service gave to the request, from the requestId member. */
    readonly requestId?: string;
}

/** Part of a fetch response used by the client. */
export interface ResponseLike {
    readonly status: number;
    /** Headers object or plain object. */
    readonly headers?: object | null;
    readonly url?: string;
    /** Web stream or async iterable of bytes. */
    readonly body?: unknown;
    readonly bodyUsed?: boolean;
    text?(): Promise<string>;
}

/** Response already received, as given by clients other than fetch. */
export interface ResponseData {
    status: number;
    /** Headers object or plain object. */
    headers?: object | null;
    /** Parsed body or text. */
    body?: unknown;
    url?: string;
}

/** Options of the functions that read a response. */
export interface ClientOptions {
    /** Largest body that is read, in bytes of a stream or characters of a text. 1 MiB. */
    maxBodySize?: number;
}

/** Options of forward. */
export interface ForwardOptions {
    /** Catalog entries, codes and status codes that may be passed on. */
    only?: readonly (CatalogEntry | string | number)[];
}
