import type { HttpError } from "../core/http-error.js";

/** Response headers of an error. */
export type HttpHeaders = Record<string, string | string[]>;

/** Options accepted by every error. */
export interface HttpErrorOptions {
    /** Replaces the default name of the error. */
    name?: string;
    /** Application code, always part of the response. */
    code?: string;
    /** Extra information, sent only when the error is exposed. */
    details?: unknown;
    /** Underlying reason, never sent. */
    cause?: unknown;
    /** Response headers. Names are stored in lower case. */
    headers?: Record<string, string | number | readonly string[]>;
    /** Whether the message, details and extensions are sent. Defaults to true below 500. */
    expose?: boolean;
    /** Problem type URI. */
    type?: string;
    /** Problem title. */
    title?: string;
    /** Problem instance URI. */
    instance?: string;
    /** Additional problem members, sent only when the error is exposed. */
    extensions?: Record<string, unknown>;
    /** Values that describe this occurrence, sent only when the error is exposed. */
    params?: unknown;
    /** Value of the location header. */
    location?: string;
    /** Value of the retry-after header, in seconds or as a date. */
    retryAfter?: number | Date;
    /** Methods of the allow header. */
    allow?: readonly string[];
    /** Challenges of the www-authenticate header. */
    authenticate?: string | readonly string[];
    /** Never given. It makes the types reject an Error where options are expected. */
    stack?: never;
}

/** Options that also carry the message. */
export interface HttpErrorInit extends HttpErrorOptions {
    /** Message of the error. */
    message?: string;
}

/** RFC 9457 problem document. */
export interface ProblemDocument {
    type: string;
    title?: string;
    status: number;
    detail: string;
    instance?: string;
    code?: string;
    details?: unknown;
    params?: unknown;
    requestId?: string;
    [member: string]: unknown;
}

/** Constructor of the error class of one status code. */
export interface HttpErrorClass<Status extends number = number> {
    new (message?: string, options?: HttpErrorOptions): HttpError & { readonly status: Status };
    new (options?: HttpErrorInit): HttpError & { readonly status: Status };
    readonly status: Status;
}
