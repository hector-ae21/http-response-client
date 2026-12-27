/**
 * Tells whether a value is an object that is not an array.
 *
 * @param value - Value to check.
 * @returns True for an object with members.
 */
export const isRecord = (value: unknown): value is Record<string, unknown> =>
    typeof value === "object" && value !== null && !Array.isArray(value);
