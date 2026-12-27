import { isError, isPlainObject } from "../core/inspect.js";
import { isRecord } from "../core/record.js";
import type { ErrorConversion } from "../types/conversion.js";
import type { StandardIssue, ValidationErrorOptions } from "../types/validation.js";
import { buildValidationError } from "./error.js";

const issueMembers = new Map([
    ["ZodError", "issues"],
    ["$ZodError", "issues"],
    ["ValiError", "issues"],
    ["SchemaError", "issues"],
    ["TraversalError", "arkErrors"],
]);

/** The arkErrors of arktype 2 are the issues. The ones of arktype 3 are an object that lists them. */
const listOf = (member: unknown): unknown =>
    isRecord(member) && !isPlainObject(member) ? member.issues : member;

/**
 * Mapper for the errors that validation libraries throw: ZodError of zod 3 and 4, ValiError of
 * valibot, TraversalError of arktype 2 and 3 and SchemaError of Standard Schema utilities. A plain
 * object, such as parsed JSON, is not taken for one of them. It cannot
 * tell where the value came from: a schema that fails on data of the server also becomes a 4xx
 * response. Prefer validate for the data of a request.
 *
 * @param options - Error options.
 * @returns A function for the map option.
 */
export const schemaErrors =
    (options: ValidationErrorOptions = {}): ErrorConversion =>
    (value) => {
        if (!isRecord(value) || (!isError(value) && isPlainObject(value))) return undefined;
        const member = issueMembers.get(value.name as string);
        const issues = member === undefined ? undefined : listOf(value[member]);
        if (!Array.isArray(issues) || !issues.every(isRecord)) return undefined;
        return buildValidationError(issues as unknown as StandardIssue[], options, value);
    };
