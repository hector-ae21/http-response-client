/** Part of an Express response used by the error handler. */
export interface ExpressResponse {
    headersSent: boolean;
    statusCode: number;
    setHeader(name: string, value: number | string | string[]): unknown;
    removeHeader(name: string): unknown;
    getHeader?(name: string): unknown;
    end(body?: string): unknown;
    statusMessage?: string;
    getHeaderNames?(): string[];
    destroy?(): unknown;
}

/** Express next callback. */
export type ExpressNext = (error?: unknown) => void;

/** Express error-handling middleware. */
export type ExpressErrorHandler = (
    error: unknown,
    request: unknown,
    response: ExpressResponse,
    next: ExpressNext,
) => void;

/** Express middleware for the requests that no route answered. */
export type ExpressNotFoundHandler = (
    request: unknown,
    response: unknown,
    next: ExpressNext,
) => void;
