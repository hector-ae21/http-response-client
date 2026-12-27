import type { ValidationIssue } from "../types/validation.js";

/** Largest number of items listed by default. */
export const maxIssues = 100;

/** Longest detail and pointer of an item, in characters. */
export const maxIssueText = 500;

const highSurrogateAtEnd = /[\uD800-\uDBFF]$/;

const cutDetail = (detail: string): string =>
    detail.length > maxIssueText
        ? `${detail.slice(0, maxIssueText - 3).replace(highSurrogateAtEnd, "")}...`
        : detail;

const cutPointer = (pointer: string): string =>
    pointer.length > maxIssueText
        ? pointer.slice(0, Math.max(1, pointer.lastIndexOf("/", maxIssueText)))
        : pointer;

/**
 * Builds one item of the errors member. A detail longer than 500 characters ends in "...", and a
 * longer pointer is cut to that of an ancestor of the value.
 *
 * @param detail - Message of the problem. A value that is not a text is replaced.
 * @param pointer - URI fragment of the value with the problem.
 * @param location - Part of the request.
 * @returns The item.
 */
export const validationIssue = (
    detail: unknown,
    pointer: string,
    location?: string,
): ValidationIssue => ({
    detail: typeof detail === "string" && detail !== "" ? cutDetail(detail) : "Invalid value",
    pointer: cutPointer(pointer),
    ...(location !== undefined && { in: location }),
});
