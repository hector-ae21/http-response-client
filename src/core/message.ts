import type { ErrorDefinition } from "../types/catalog.js";

/**
 * Reads the message of a catalog definition. It does not throw.
 *
 * @param message - A text, or a function of the params.
 * @param params - Params given to the function.
 * @returns The text, or undefined when the function fails or gives no text.
 */
export const describeMessage = (
    message: ErrorDefinition["message"],
    params: unknown,
): string | undefined => {
    if (typeof message === "string") return message;
    try {
        const text: unknown = message(params as never);
        return typeof text === "string" ? text : undefined;
    } catch {
        return undefined;
    }
};
