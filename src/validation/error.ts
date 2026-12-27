import { createError } from "../core/create-error.js";
import type { HttpError } from "../core/http-error.js";
import { escapeSegment, toFragment } from "../core/pointer.js";
import {
    maxIssues as defaultMaxIssues,
    maxIssueText,
    validationIssue,
} from "../core/validation-issue.js";
import type { StandardIssue, ValidationErrorOptions } from "../types/validation.js";

const pointerOf = (path: StandardIssue["path"]): string => {
    let pointer = "";
    for (const segment of path ?? []) {
        const key = String(typeof segment === "object" ? segment.key : segment);
        if (pointer.length + key.length >= maxIssueText) {
            break;
        }
        pointer += `/${escapeSegment(key)}`;
    }
    return toFragment(pointer);
};

/**
 * Builds a validation error and keeps what caused it.
 *
 * @param issues - Problems found.
 * @param options - Error options.
 * @param cause - Underlying reason, never sent.
 * @returns The error.
 */
export const buildValidationError = (
    issues: ReadonlyArray<StandardIssue>,
    options: ValidationErrorOptions = {},
    cause?: unknown,
): HttpError => {
    const { status, code = "VALIDATION_FAILED", maxIssues = defaultMaxIssues } = options;
    const limit = Number.isInteger(maxIssues) && maxIssues >= 0 ? maxIssues : defaultMaxIssues;
    const errors = issues
        .slice(0, limit)
        .map(({ message, path }) => validationIssue(message, pointerOf(path), options.in));
    return createError(status === 400 ? 400 : 422, {
        message: "Validation failed",
        code,
        cause,
        extensions: { errors },
    });
};

/**
 * Builds a validation error by hand. Its errors member lists a detail and a JSON Pointer for
 * each issue. The message of an issue is sent as it is, so do not put private values in it.
 *
 * @param issues - Problems, each with a message and the path of the value.
 * @param options - Error options.
 * @returns A 422 error, or a 400 one.
 */
export const validationError = (
    issues: ReadonlyArray<StandardIssue>,
    options: ValidationErrorOptions = {},
): HttpError => buildValidationError(issues, options);
