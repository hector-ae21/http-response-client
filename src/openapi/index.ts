import { definitions, isBodiless, unexpectedMessage } from "../core/definitions.js";
import { describeMessage } from "../core/message.js";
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
                    required: ["detail", "pointer"],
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
 * and the default message of its status without them or when the function fails. The response
 * of a status without a body, such as 304, has an empty content. The validation option adds the
 * response of a failed validation, under 422 or 400.
 *
 * @param errors - A catalog, or a list of its entries.
 * @param options - OpenAPI version, use of components, params of the examples and validation.
 * @returns A responses object, keyed by status.
 */
export const errorResponses = (
    errors: DocumentedErrors,
    options: ErrorResponsesOptions = {},
): Record<string, OpenApiResponse> => {
    const schema = options.ref ? { $ref: "#/components/schemas/Problem" } : problemSchema(options);
    const responses: Record<string, OpenApiResponse> = {};
    const add = (status: number, code: string, detail: string, value: Record<string, unknown>) => {
        const response = (responses[status] ??= {
            description: definitions[status]?.phrase ?? "Error",
            content: isBodiless(status)
                ? ({} as OpenApiResponse["content"])
                : { "application/problem+json": { schema, examples: {} } },
        });
        if (isBodiless(status)) return;
        response.content["application/problem+json"].examples[code] = { summary: detail, value };
    };
    for (const { code, status, definition } of Object.values(errors)) {
        const known = definitions[status];
        const fallback = known?.message ?? unexpectedMessage;
        const given = options.params?.[code];
        const { message } = definition;
        const usable = typeof message === "string" || given !== undefined;
        const detail = (usable ? describeMessage(message, given) : undefined) ?? fallback;
        const title = definition.title ?? known?.phrase;
        add(status, code, detail, {
            type: definition.type ?? "about:blank",
            ...(title !== undefined && { title }),
            status,
            detail,
            code,
            ...(given !== undefined && { params: given }),
        });
    }
    if (options.validation) {
        const given = options.validation === true ? {} : options.validation;
        const status = given.status === 400 ? 400 : 422;
        const code = given.code ?? "VALIDATION_FAILED";
        const detail = "Validation failed";
        add(status, code, detail, {
            type: "about:blank",
            title: definitions[status]?.phrase,
            status,
            detail,
            code,
            errors: [
                {
                    detail: "Invalid value",
                    pointer: "#/name",
                    ...(given.in !== undefined && { in: given.in }),
                },
            ],
        });
    }
    return responses;
};
