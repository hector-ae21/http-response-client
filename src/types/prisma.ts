import type { HttpError } from "../core/http-error.js";
import type { HttpErrorOptions } from "./errors.js";

/** Members of a Prisma Client error that has a code. */
export interface PrismaErrorLike {
    readonly name: string;
    readonly message: string;
    readonly code: string;
    readonly clientVersion: string;
    readonly meta?: Record<string, unknown>;
}

/** Options of prismaErrors. */
export interface PrismaErrorsOptions {
    /** Retry-After of the 503 errors, in seconds or as a date. */
    retryAfter?: HttpErrorOptions["retryAfter"];
    /**
     * Error of each Prisma code, in place of the built-in one. When it returns undefined the
     * built-in one applies.
     */
    codes?: Readonly<Record<string, (error: PrismaErrorLike) => HttpError | undefined>>;
}
