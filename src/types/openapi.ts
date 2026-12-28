import type { CatalogEntry, ErrorCatalog, ErrorDefinition } from "./catalog.js";
import type { ValidationErrorOptions } from "./validation.js";

/** A JSON Schema object. */
export type JsonSchema = Record<string, unknown>;

/** Options of the OpenAPI functions. */
export interface OpenApiOptions {
    /** OpenAPI version of the document. Defaults to "3.1". */
    version?: "3.0" | "3.1";
}

/** Options of errorResponses. */
export interface ErrorResponsesOptions extends OpenApiOptions {
    /** Refers to the Problem schema of components instead of repeating it. */
    ref?: boolean;
    /** Params of the example of each code whose message is built from them. */
    params?: Record<string, object>;
    /** Adds the response of a failed validation, with the options given to validate. */
    validation?: boolean | Pick<ValidationErrorOptions, "status" | "code" | "in">;
}

/** A catalog, or some of its entries. */
export type DocumentedErrors =
    ErrorCatalog | readonly (CatalogEntry & { readonly definition: ErrorDefinition })[];

/** Example object of OpenAPI. */
export interface OpenApiExample {
    summary?: string;
    value: Record<string, unknown>;
}

/** Response object of OpenAPI. */
export interface OpenApiResponse {
    description: string;
    /** Empty for a status without a body. */
    content: {
        "application/problem+json": {
            schema: JsonSchema;
            examples: Record<string, OpenApiExample>;
        };
    };
}

/** Components that the responses with ref refer to. */
export interface OpenApiComponents {
    schemas: { Problem: JsonSchema };
}
