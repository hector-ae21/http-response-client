const visible = /^[!-~]{1,200}$/;

/**
 * Tells whether a value can be used as a request identifier.
 *
 * @param value - Value to check.
 * @returns True for a text of 1 to 200 visible ASCII characters.
 */
export const isRequestId = (value: unknown): value is string =>
    typeof value === "string" && visible.test(value);
