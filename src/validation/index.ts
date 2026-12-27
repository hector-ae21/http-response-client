import type {
    StandardOutput,
    StandardResult,
    StandardSchemaV1,
    ValidationErrorOptions,
} from "../types/validation.js";
import { validationError } from "./error.js";

export { validationError } from "./error.js";
export { validationIssues } from "./read.js";
export { schemaErrors } from "./schema-errors.js";
export type { ErrorConversion } from "../types/conversion.js";
export type * from "../types/validation.js";

const unwrap = <Output>(
    result: StandardResult<Output>,
    options: ValidationErrorOptions,
): Output => {
    if (result.issues) throw validationError(result.issues, options);
    return result.value;
};

/**
 * Validates a value with a Standard Schema, such as one of zod, valibot or arktype.
 *
 * @param schema - The schema, synchronous or asynchronous.
 * @param value - Value to check.
 * @param options - Options of the error.
 * @returns The value that the schema gives.
 * @throws HttpError 422, or 400, with the errors member when the value is not valid.
 */
export const validate = async <Schema extends StandardSchemaV1>(
    schema: Schema,
    value: unknown,
    options: ValidationErrorOptions = {},
): Promise<StandardOutput<Schema>> =>
    unwrap<StandardOutput<Schema>>(await schema["~standard"].validate(value), options);

/**
 * Validates a value with a synchronous Standard Schema.
 *
 * @param schema - The schema.
 * @param value - Value to check.
 * @param options - Options of the error.
 * @returns The value that the schema gives.
 * @throws HttpError 422, or 400, with the errors member when the value is not valid.
 * @throws TypeError when the schema is asynchronous.
 */
export const validateSync = <Schema extends StandardSchemaV1>(
    schema: Schema,
    value: unknown,
    options: ValidationErrorOptions = {},
): StandardOutput<Schema> => {
    const result = schema["~standard"].validate(value);
    if (typeof (result as PromiseLike<unknown>).then === "function") {
        (result as PromiseLike<unknown>).then(undefined, () => undefined);
        throw new TypeError("The schema is asynchronous: use validate");
    }
    return unwrap<StandardOutput<Schema>>(result as StandardResult<never>, options);
};
