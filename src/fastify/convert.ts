import { BadRequest } from "../core/client-errors.js";
import { createError } from "../core/create-error.js";
import type { HttpError } from "../core/http-error.js";
import { isError } from "../core/inspect.js";
import { escapeSegment, toFragment } from "../core/pointer.js";
import { isRecord } from "../core/record.js";
import { maxIssues, validationIssue } from "../core/validation-issue.js";

const text = (value: unknown): string | undefined =>
    typeof value === "string" && value !== "" ? value : undefined;

const toPointer = (failure: Record<string, unknown>): string => {
    const params = isRecord(failure.params) ? failure.params : {};
    const missing = text(params.missingProperty);
    return toFragment(
        (text(failure.instancePath) ?? "") +
            (missing === undefined ? "" : `/${escapeSegment(missing)}`),
    );
};

/**
 * Converts the errors that Fastify makes: failed schema validations, errors with an FST_ code
 * and the syntax error of a JSON body that cannot be parsed. Only a real Error is taken for one
 * of them, and at most 100 failures of a validation are listed.
 *
 * @param value - The thrown value.
 * @returns The HTTP error, or undefined for any other value.
 */
export const fromFastifyError = (value: unknown): HttpError | undefined => {
    if (!isError(value) || !isRecord(value)) return undefined;
    const { validation, validationContext, statusCode } = value;
    const message = text(value.message);
    const code = text(value.code);
    if (Array.isArray(validation) && typeof validationContext === "string") {
        const errors = validation
            .filter(isRecord)
            .slice(0, maxIssues)
            .map((failure) =>
                validationIssue(failure.message, toPointer(failure), validationContext),
            );
        return new BadRequest({ msg: message, code, cause: value, extensions: { errors } });
    }
    if (value instanceof SyntaxError && statusCode === 400) {
        return new BadRequest({ msg: message, cause: value });
    }
    const status = statusCode as number;
    if (!code?.startsWith("FST_") || !(status >= 400 && status <= 599)) return undefined;
    return createError(status, {
        msg: message,
        code: status < 500 ? code : undefined,
        cause: value,
    });
};
