import { definitions, unexpectedMessage } from "../core/definitions.js";
import type {
    DocumentedErrors,
    ErrorResponsesOptions,
    JsonSchema,
    OpenApiComponents,
    OpenApiOptions,
    OpenApiResponse,
} from "../types/openapi.js";

export type * from "../types/openapi.js";

/**
 * Describes the problem document that the handlers send.
 *
 * @param options - Set version to 3.0 for an OpenAPI 3.0 document.
 * @returns A schema valid as JSON Schema and in an OpenAPI document of that version.
 */
export const problemSchema = (options: OpenApiOptions = {}): JsonSchema => {
    const example = (value: unknown): JsonSchema =>
        options.version === "3.0" ? { example: value } : { examples: [value] };
    const string = { type: "string" };
    return {
        type: "object",
        description: "Problem details of RFC 9457",
        required: ["type", "status", "detail"],
        properties: {
            type: { type: "string", format: "uri-reference", ...example("about:blank") },
            title: string,
            status: { type: "integer", minimum: 300, maximum: 599, ...example(404) },
            detail: string,
            instance: { type: "string", format: "uri-reference" },
            code: string,
            details: {},
            params: { type: "object", additionalProperties: true },
            errors: {
                type: "array",
                items: {
                    type: "object",
                    properties: { detail: string, pointer: string, in: string },
                },
            },
            requestId: { type: "string", maxLength: 200 },
        },
        additionalProperties: true,
    };
};

/**
 * Gives the components that the responses created with ref refer to.
 *
 * @param options - OpenAPI version.
 * @returns A components object with the Problem schema.
 */
export const components = (options: OpenApiOptions = {}): OpenApiComponents => ({
    schemas: { Problem: problemSchema(options) },
});

/**
 * Builds the OpenAPI responses of the errors of a catalog: one response for each status, with
 * one example for each code. A message built from params uses the params given for its code,
 * and the default message of its status without them.
 *
 * @param errors - A catalog, or a list of its entries.
 * @param options - OpenAPI version, use of components and params of the examples.
 * @returns A responses object, keyed by status.
 */
export const errorResponses = (
    errors: DocumentedErrors,
    options: ErrorResponsesOptions = {},
): Record<string, OpenApiResponse> => {
    const schema = options.ref ? { $ref: "#/components/schemas/Problem" } : problemSchema(options);
    const responses: Record<string, OpenApiResponse> = {};
    for (const { code, status, definition } of Object.values(errors)) {
        const known = definitions[status];
        const fallback = known?.message ?? unexpectedMessage;
        const given = options.params?.[code];
        const { message } = definition;
        let detail = typeof message === "string" ? message : fallback;
        if (typeof message === "function" && given !== undefined) {
            detail = message(given as never);
        }
        const title = definition.title ?? known?.phrase;
        const response = (responses[status] ??= {
            description: known?.phrase ?? "Error",
            content: { "application/problem+json": { schema, examples: {} } },
        });
        response.content["application/problem+json"].examples[code] = {
            summary: detail,
            value: {
                type: definition.type ?? "about:blank",
                ...(title !== undefined && { title }),
                status,
                detail,
                code,
                ...(given !== undefined && { params: given }),
            },
        };
    }
    return responses;
};
