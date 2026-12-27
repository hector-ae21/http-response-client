import { isRecord } from "../core/record.js";
import type { ValidationIssue } from "../types/validation.js";

/**
 * Reads the errors member of an error, such as one given by parseError or ensureOk. A response
 * of another server is not trusted: items without a text detail and pointer are left out, and
 * only the known members are copied.
 *
 * @param error - The thrown value.
 * @returns The issues, empty when there are none.
 */
export const validationIssues = (error: unknown): ValidationIssue[] => {
    try {
        const extensions = isRecord(error) ? error.extensions : undefined;
        const errors = isRecord(extensions) ? extensions.errors : undefined;
        if (!Array.isArray(errors)) return [];
        return errors.filter(isRecord).flatMap((item): ValidationIssue[] => {
            const { detail, pointer, in: location } = item;
            if (typeof detail !== "string" || typeof pointer !== "string") return [];
            return [{ detail, pointer, ...(typeof location === "string" && { in: location }) }];
        });
    } catch {
        return [];
    }
};
