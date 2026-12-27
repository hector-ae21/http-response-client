type Iterable = {
    forEach(callback: (value: unknown, name: unknown) => void): void;
};

const httpDate = /^[A-Za-z]{3,9},? /;

/**
 * Copies the headers of a response, from a Headers object, a plain object or an axios one.
 *
 * @param headers - Headers of any of those shapes.
 * @returns Text headers with lower-case names.
 */
export const readHeaders = (headers: unknown): Record<string, string> => {
    const entries: [string, string][] = [];
    const add = (name: unknown, value: unknown): void => {
        if (typeof name !== "string") return;
        const text = Array.isArray(value)
            ? value.filter((item) => typeof item === "string").join(", ")
            : typeof value === "number"
              ? String(value)
              : value;
        if (typeof text === "string") entries.push([name.toLowerCase(), text]);
    };
    try {
        if (typeof headers === "object" && headers !== null) {
            if (typeof (headers as Iterable).forEach === "function") {
                (headers as Iterable).forEach((value, name) => add(name, value));
            } else {
                for (const [name, value] of Object.entries(headers)) add(name, value);
            }
        }
    } catch {
        return Object.fromEntries(entries);
    }
    return Object.fromEntries(entries);
};

/**
 * Reads a retry-after header.
 *
 * @param value - Seconds or an HTTP date.
 * @returns Seconds from now, or undefined when the header is missing or not valid.
 */
export const retryAfterSeconds = (value: string | undefined): number | undefined => {
    const text = value?.trim() ?? "";
    if (/^\d+$/.test(text)) {
        const seconds = Number(text);
        return Number.isSafeInteger(seconds) ? seconds : undefined;
    }
    if (!httpDate.test(text)) return undefined;
    const date = Date.parse(text);
    return Number.isNaN(date) ? undefined : Math.max(0, Math.ceil((date - Date.now()) / 1000));
};
