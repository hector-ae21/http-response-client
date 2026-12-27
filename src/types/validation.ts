export type * from "./standard-schema.js";

/** One problem of the errors member of a problem document. */
export interface ValidationIssue {
    /** Message of the schema or of the application. */
    detail: string;
    /** JSON Pointer of RFC 6901, written as a URI fragment. "#" is the whole value. */
    pointer: string;
    /** Part of the request, such as "body" or "query". */
    in?: string;
}

/** Part of the request that was validated. */
export type ValidationLocation = "body" | "query" | "params" | "headers" | (string & {});

/** Options of a validation error. */
export interface ValidationErrorOptions {
    /** Status of the error. 422 by default. */
    status?: 400 | 422;
    /** Application code. VALIDATION_FAILED by default. */
    code?: string;
    /** Added to every item as its in member. */
    in?: ValidationLocation;
    /** Largest number of items that are listed. 100 by default. */
    maxIssues?: number;
}
